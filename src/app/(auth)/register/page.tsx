import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create your workspace" };

export default function RegisterPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">Create your workspace</h1>
        <p className="text-sm text-muted-foreground">Start with one module. Add the rest when you need them.</p>
      </div>
      <AuthForm mode="register" />
    </div>
  );
}
