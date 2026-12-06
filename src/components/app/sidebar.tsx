"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-config";

export function Sidebar({ workspaceSlug, labels }: { workspaceSlug: string; labels: Record<string, string> }) {
  const pathname = usePathname();
  const base = `/app/${workspaceSlug}`;

  return (
    <nav aria-label="Primary" className="flex h-full w-60 shrink-0 flex-col gap-1 bg-sidebar p-3 text-sidebar-foreground">
      <div className="mb-4 flex items-center gap-2 px-2 pt-2">
        <span aria-hidden className="grid size-7 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
          S
        </span>
        <span className="text-sm font-semibold tracking-tight">{labels["app.name"] ?? "Sellora AI"}</span>
      </div>
      {NAV_ITEMS.map((item) => {
        const href = `${base}${item.href}`;
        const active = item.href === "" ? pathname === base : pathname.startsWith(href);
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-muted transition-colors hover:bg-white/5 hover:text-sidebar-foreground",
              active && "bg-white/10 text-white",
            )}
          >
            <Icon className={cn("size-4", active && "text-[hsl(var(--sidebar-active))]")} aria-hidden />
            {labels[item.labelKey] ?? item.labelKey}
          </Link>
        );
      })}
    </nav>
  );
}
