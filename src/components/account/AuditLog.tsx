import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { translateAuditLog } from "@/lib/auditTranslator";
import {
  LogIn,
  LogOut,
  PackagePlus,
  Edit3,
  Truck,
  UserPlus,
  UserX,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";


/* ===============================
   TYPES
================================= */
type AuditLog = {
  id: number;
  actor: string;
  action: string;
  target: string | null;
  created_at: string;
  metadata?: Record<string, any>;
};

/* ===============================
   ACTION META
================================= */
function getActionMeta(action: string) {
  switch (action) {
    /* AUTH */
    case "LOGIN_SUCCESS":
      return {
        label: "LOGIN",
        color: "bg-green-600",
        icon: <LogIn className="w-3 h-3" />,
      };

    case "LOGIN_FAILED":
      return {
        label: "FAILED",
        color: "bg-red-600",
        icon: <XCircle className="w-3 h-3" />,
      };
    
    case "LOGOUT":
      return {
        label: "LOGOUT",
        color: "bg-slate-600",
        icon: <LogOut className="w-3 h-3" />,
      };

    /* PRODUCT */
    case "CREATE_PRODUCT":
      return {
        label: "CREATE",
        color: "bg-teal-600",
        icon: <PackagePlus className="w-3 h-3" />,
      };

    case "UPDATE_PRODUCT":
      return {
        label: "UPDATE",
        color: "bg-blue-600",
        icon: <Edit3 className="w-3 h-3" />,
      };

    case "ADD_STOCK":
      return {
        label: "STOCK",
        color: "bg-emerald-600",
        icon: <PackagePlus className="w-3 h-3" />,
      };

    /* ORDER */
    case "ORDER_STATUS_UPDATE":
      return {
        label: "ORDER",
        color: "bg-purple-600",
        icon: <Truck className="w-3 h-3" />,
      };

    case "ORDER_MARK_SHIPPED":
      return {
        label: "SHIPPED",
        color: "bg-indigo-600",
        icon: <Truck className="w-3 h-3" />,
      };

    /* ADMIN */
    case "CREATE_ADMIN":
      return {
        label: "ADMIN +",
        color: "bg-sky-600",
        icon: <UserPlus className="w-3 h-3" />,
      };

    case "DELETE_ADMIN":
      return {
        label: "ADMIN -",
        color: "bg-rose-600",
        icon: <UserX className="w-3 h-3" />,
      };

    case "UPDATE_ROLE":
      return {
        label: "ROLE",
        color: "bg-amber-600",
        icon: <ShieldCheck className="w-3 h-3" />,
      };

    /* FALLBACK */
    default:
      return {
        label: action,
        color: "bg-slate-500",
        icon: <ShieldAlert className="w-3 h-3" />,
      };
  }
}

/* ===============================
   COMPONENT
================================= */
export default function AuditLog() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);

    const { data } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (data) setLogs(data as AuditLog[]);
    setLoading(false);
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <CardTitle>Audit Log</CardTitle>
        <p className="text-sm text-muted-foreground">
          Riwayat aktivitas admin di dashboard
        </p>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <p className="px-6 py-6 text-sm text-muted-foreground">
            Loading logs...
          </p>
        ) : logs.length === 0 ? (
          <p className="px-6 py-6 text-sm text-muted-foreground">
            Belum ada aktivitas tercatat.
          </p>
        ) : (
          <div className="max-h-[70vh] overflow-y-auto border-t">
            <table className="w-full text-sm">
              <thead className="bg-muted sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold">
                    Activity
                  </th>
                  <th className="px-6 py-3 text-left font-semibold">
                    Detail
                  </th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => {
                  const meta = getActionMeta(log.action);
                  const initial = log.actor?.[0]?.toUpperCase() ?? "?";

                  return (
                    <tr
                      key={log.id}
                      className="border-b hover:bg-muted/40 align-top"
                    >
                      <td className="px-6 py-4 w-[360px]">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                              {initial}
                            </div>

                            <span className="font-medium">
                              {log.actor}
                            </span>

                            <Badge
                              className={`${meta.color} flex items-center gap-1`}
                            >
                              {meta.icon}
                              {meta.label}
                            </Badge>
                          </div>

                          <div className="text-xs text-muted-foreground">
                            <span>{log.target ?? "—"}</span>
                            <span className="mx-1">•</span>
                            <span>
                              {new Date(log.created_at).toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {translateAuditLog(log)}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
