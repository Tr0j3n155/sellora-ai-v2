import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditEvents, conversations, messages } from "@/db/schema";
import { requireWorkspaceAction } from "@/lib/tenancy";
import { AppError } from "@/lib/errors";

const schema = z.object({ body: z.string().min(1).max(4000) });

const fail = (error: unknown) => {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Something went wrong" }, { status: 400 });
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string; conversationId: string }> },
) {
  const { workspaceId, conversationId } = await params;
  try {
    const context = await requireWorkspaceAction(workspaceId, "crm.write");
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Write a message first" }, { status: 422 });

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.workspaceId, workspaceId)))
      .limit(1);

    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    if (conversation.channel !== "whatsapp") {
      return NextResponse.json(
        { error: `Sending is not implemented for the ${conversation.channel} channel yet.` },
        { status: 501 },
      );
    }

    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    if (!phoneNumberId || !token) {
      return NextResponse.json(
        {
          error:
            "WhatsApp sending is not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN to enable it.",
        },
        { status: 503 },
      );
    }
    if (!conversation.externalThreadId) {
      return NextResponse.json(
        { error: "This conversation has no WhatsApp thread id, so the reply cannot be routed." },
        { status: 409 },
      );
    }

    const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: conversation.externalThreadId,
        type: "text",
        text: { body: parsed.data.body },
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };

    if (!response.ok) {
      return NextResponse.json(
        { error: payload.error?.message ?? `WhatsApp rejected the message with status ${response.status}` },
        { status: 502 },
      );
    }

    const externalMessageId = payload.messages?.[0]?.id ?? null;
    const [recorded] = await db
      .insert(messages)
      .values({
        workspaceId,
        conversationId,
        direction: "outbound",
        externalMessageId,
        body: parsed.data.body,
        deliveryStatus: externalMessageId ? "sent" : "unknown",
        authorUserId: context.session.user.id,
      })
      .returning();

    await db
      .update(conversations)
      .set({ lastMessageAt: new Date(), updatedAt: new Date() })
      .where(eq(conversations.id, conversationId));

    await db.insert(auditEvents).values({
      workspaceId,
      actorUserId: context.session.user.id,
      action: "message.sent",
      targetType: "conversation",
      targetId: conversationId,
      metadata: { channel: "whatsapp", externalMessageId },
      ip: request.headers.get("x-forwarded-for") ?? "",
    });

    return NextResponse.json({ message: recorded, delivered: Boolean(externalMessageId) }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
