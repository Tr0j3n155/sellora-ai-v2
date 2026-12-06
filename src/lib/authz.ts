export type Role = "owner" | "admin" | "editor" | "viewer";

export type Action =
  | "workspace.read" | "workspace.update" | "workspace.delete" | "member.invite" | "member.manage"
  | "brand.manage" | "content.write" | "content.approve" | "publish.execute" | "crm.write"
  | "order.write" | "inventory.write" | "automation.manage" | "ai.run" | "ai.approve"
  | "billing.manage" | "audit.read";

const MATRIX: Record<Role, Action[]> = {
  owner: [
    "workspace.read","workspace.update","workspace.delete","member.invite","member.manage","brand.manage",
    "content.write","content.approve","publish.execute","crm.write","order.write","inventory.write",
    "automation.manage","ai.run","ai.approve","billing.manage","audit.read",
  ],
  admin: [
    "workspace.read","workspace.update","member.invite","member.manage","brand.manage",
    "content.write","content.approve","publish.execute","crm.write","order.write","inventory.write",
    "automation.manage","ai.run","ai.approve","audit.read",
  ],
  editor: ["workspace.read","brand.manage","content.write","crm.write","order.write","inventory.write","ai.run"],
  viewer: ["workspace.read"],
};

export const can = (role: Role, action: Action): boolean => MATRIX[role].includes(action);

export const assertCan = (role: Role, action: Action): void => {
  if (!can(role, action)) throw new Error(`Role ${role} is not allowed to ${action}`);
};

export const isRole = (value: string): value is Role =>
  value === "owner" || value === "admin" || value === "editor" || value === "viewer";
