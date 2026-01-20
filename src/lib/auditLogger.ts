import { supabase } from "@/integrations/supabase/client";
import { getCurrentAdmin } from "./adminSession";

export type AuditPayload = {
  actor?: string;
  actorRole?: "owner" | "admin" | string;
  module: string;
  action: string;
  target: string;
  metadata?: Record<string, any>;
};

export async function logAudit(payload: {
  module: string;
  action: string;
  target: string;
  metadata?: Record<string, any>;
}) {
  try {
    const raw = localStorage.getItem("admin_session");
    const admin = raw ? JSON.parse(raw) : null;

    await supabase.from("audit_logs").insert({
      actor: admin?.username ?? "unknown",
      actor_role: admin?.role ?? "unknown",
      module: payload.module,
      action: payload.action,
      target: payload.target,
      metadata: payload.metadata ?? {},
    });
  } catch (err) {
    console.error("[AUDIT_LOG_FAILED]", err);
  }
}

