import { describe, expect, it } from "vitest";
import { assertCan, can } from "@/lib/authz";

describe("authorization matrix", () => {
  it("only owners can manage billing or delete a workspace", () => {
    expect(can("owner", "billing.manage")).toBe(true);
    expect(can("admin", "billing.manage")).toBe(false);
    expect(can("owner", "workspace.delete")).toBe(true);
    expect(can("admin", "workspace.delete")).toBe(false);
  });

  it("editors write content but cannot approve or publish", () => {
    expect(can("editor", "content.write")).toBe(true);
    expect(can("editor", "content.approve")).toBe(false);
    expect(can("editor", "publish.execute")).toBe(false);
  });

  it("viewers are read only", () => {
    expect(can("viewer", "workspace.read")).toBe(true);
    expect(can("viewer", "content.write")).toBe(false);
    expect(can("viewer", "ai.run")).toBe(false);
  });

  it("assertCan throws with the role and action named", () => {
    expect(() => assertCan("viewer", "member.invite")).toThrow(/viewer.*member\.invite/);
  });
});
