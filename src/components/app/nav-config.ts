import { Boxes, CalendarDays, Image, Inbox, LayoutDashboard, Megaphone, Package, Receipt, Settings, Sparkles, Tag, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = { key: string; href: string; labelKey: string; icon: LucideIcon; module: string };

export const NAV_ITEMS: NavItem[] = [
  { key: "overview", href: "", labelKey: "nav.overview", icon: LayoutDashboard, module: "overview" },
  { key: "command", href: "/command", labelKey: "nav.command", icon: Sparkles, module: "ai" },
  { key: "content", href: "/content", labelKey: "nav.content", icon: Boxes, module: "marketing" },
  { key: "calendar", href: "/calendar", labelKey: "nav.calendar", icon: CalendarDays, module: "marketing" },
  { key: "inbox", href: "/inbox", labelKey: "nav.inbox", icon: Inbox, module: "marketing" },
  { key: "products", href: "/products", labelKey: "nav.products", icon: Package, module: "sales" },
  { key: "orders", href: "/orders", labelKey: "nav.orders", icon: Receipt, module: "sales" },
  { key: "ads", href: "/ads", labelKey: "nav.ads", icon: Megaphone, module: "marketing" },
  { key: "media", href: "/media", labelKey: "nav.media", icon: Image, module: "marketing" },
  { key: "brands", href: "/brands", labelKey: "nav.brands", icon: Tag, module: "marketing" },
  { key: "team", href: "/team", labelKey: "nav.team", icon: Users, module: "settings" },
  { key: "settings", href: "/settings", labelKey: "nav.settings", icon: Settings, module: "settings" },
];
