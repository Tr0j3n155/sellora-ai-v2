"use client";

import { useRouter } from "next/navigation";
import { Languages, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Topbar({
  title,
  workspaceName,
  userName,
  locale,
}: {
  title: string;
  workspaceName: string;
  userName: string;
  locale: string;
}) {
  const router = useRouter();

  const switchLocale = async (next: "en" | "ar") => {
    if (next === locale) return;
    await fetch("/api/auth/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    router.refresh();
  };

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-sm font-semibold">{title}</h1>
        <span className="text-xs text-muted-foreground">{workspaceName}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground" dir="auto">
          {userName}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => switchLocale(locale === "ar" ? "en" : "ar")}
          aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
        >
          <Languages aria-hidden />
          <span className="ms-1 text-xs">{locale === "ar" ? "EN" : "AR"}</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
          <LogOut aria-hidden />
        </Button>
      </div>
    </header>
  );
}
