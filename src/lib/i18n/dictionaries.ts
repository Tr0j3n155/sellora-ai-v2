export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];

export const direction = (locale: Locale): "ltr" | "rtl" => (locale === "ar" ? "rtl" : "ltr");

type Dictionary = Record<string, string>;

const en: Dictionary = {
  "app.name": "Sellora AI",
  "nav.overview": "Overview",
  "nav.command": "AI Command Center",
  "nav.content": "Content Studio",
  "nav.products": "Products",
  "nav.orders": "Orders",
  "nav.calendar": "Calendar",
  "nav.inbox": "Inbox",
  "nav.team": "Team",
  "nav.brands": "Brands",
  "nav.media": "Media",
  "nav.ads": "Ads",
  "nav.settings": "Settings",
  "workspace.switch": "Switch workspace",
  "overview.title": "Business overview",
  "overview.subtitle": "What needs you today, across every workspace module.",
  "overview.content.draft": "Drafts",
  "overview.content.scheduled": "Scheduled",
  "overview.content.published": "Published",
  "overview.orders.open": "Open orders",
  "overview.tasks.pending": "Tasks waiting for approval",
  "overview.empty": "Nothing here yet",
  "overview.emptyHint": "Create your first item and it will show up here.",
  "command.title": "AI Command Center",
  "command.placeholder": "Ask for anything: a campaign, captions in your brand voice, next week's schedule…",
  "command.plan": "Plan",
  "command.approve": "Approve",
  "command.run": "Run",
  "command.approvalNote": "Approving records your decision. Nothing external runs until you run it.",
  "content.title": "Content Studio",
  "content.new": "New draft",
  "calendar.empty": "Nothing scheduled",
  "calendar.emptyHint": "Schedule a content item to a channel and it lands on this calendar.",
  "inbox.empty": "No conversations",
  "inbox.emptyHint": "Messages from your connected channels appear here with their unread count.",
  "common.loading": "Loading…",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.error": "Something went wrong",
};

const ar: Dictionary = {
  "app.name": "سيلورا",
  "nav.overview": "نظرة عامة",
  "nav.command": "مركز الأوامر الذكي",
  "nav.content": "استوديو المحتوى",
  "nav.products": "المنتجات",
  "nav.orders": "الطلبات",
  "nav.calendar": "التقويم",
  "nav.inbox": "الوارد",
  "nav.team": "الفريق",
  "nav.brands": "العلامات",
  "nav.media": "الوسائط",
  "nav.ads": "الإعلانات",
  "nav.settings": "الإعدادات",
  "workspace.switch": "تغيير مساحة العمل",
  "overview.title": "نظرة عامة على النشاط",
  "overview.subtitle": "ما يحتاج انتباهك اليوم، عبر كل أقسام مساحة العمل.",
  "overview.content.draft": "مسودات",
  "overview.content.scheduled": "مجدول",
  "overview.content.published": "منشور",
  "overview.orders.open": "طلبات مفتوحة",
  "overview.tasks.pending": "مهام بانتظار الموافقة",
  "overview.empty": "لا يوجد شيء بعد",
  "overview.emptyHint": "أنشئ أول عنصر وسيظهر هنا.",
  "command.title": "مركز الأوامر الذكي",
  "command.placeholder": "اطلب أي شيء: حملة، أو نصوص بصوت علامتك، أو جدول الأسبوع القادم…",
  "command.plan": "الخطة",
  "command.approve": "موافقة",
  "command.run": "تنفيذ",
  "command.approvalNote": "الموافقة تسجل قرارك فقط. لا شيء يُنفَّذ خارجيًا قبل أن تضغط تنفيذ.",
  "content.title": "استوديو المحتوى",
  "content.new": "مسودة جديدة",
  "calendar.empty": "لا يوجد شيء مجدول",
  "calendar.emptyHint": "جدول عنصر محتوى لقناة وسيظهر في هذا التقويم.",
  "inbox.empty": "لا توجد محادثات",
  "inbox.emptyHint": "تظهر هنا رسائل قنواتك المتصلة مع عدد غير المقروء.",
  "common.loading": "جار التحميل…",
  "common.save": "حفظ",
  "common.cancel": "إلغاء",
  "common.error": "حدث خطأ",
};

const dictionaries: Record<Locale, Dictionary> = { en, ar };

export const getDictionary = (locale: Locale) => {
  const dict = dictionaries[locale] ?? dictionaries.en;
  return (key: string): string => dict[key] ?? dictionaries.en[key] ?? key;
};
