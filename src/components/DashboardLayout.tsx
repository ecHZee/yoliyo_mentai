import { Outlet, useNavigate, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  BarChart3,
  LogOut,
} from "lucide-react";
import { useOrderNotifications } from "@/hooks/useOrderNotification";
import { logAudit } from "@/lib/auditLogger";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Orders", href: "/orders", icon: ShoppingCart },
  { name: "Products & Inventory", href: "/products", icon: Package },
  { name: "Customers & Contacts", href: "/customers", icon: Users },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Account", href: "/account", icon: Users },
];

// ⏱️ MAX IDLE (menit)
const MAX_IDLE_MINUTES = 60;

export default function DashboardLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<any>(() =>
    JSON.parse(localStorage.getItem("admin_session") || "null")
  );

  // 🔔 GLOBAL ORDER NOTIFICATION
  useOrderNotifications();

  // 🔒 AUTH GUARD
  useEffect(() => {
    if (!admin) {
      navigate("/login");
    }
  }, [admin, navigate]);

  // 🫀 HEARTBEAT (update last_active_at)
  useEffect(() => {
    if (!admin) return;

    const interval = setInterval(async () => {
      await supabase
        .from("admin_sessions")
        .update({
          last_active_at: new Date().toISOString(),
        })
        .eq("admin_id", admin.id)
        .is("logout_at", null);
    }, 60_000);

    return () => clearInterval(interval);
  }, [admin]);

  // ⏱️ AUTO LOGOUT CHECKER
  useEffect(() => {
    if (!admin) return;

    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("admin_sessions")
        .select("last_active_at")
        .eq("admin_id", admin.id)
        .is("logout_at", null)
        .single();

      if (!data?.last_active_at) return;

      const lastActive = new Date(data.last_active_at).getTime();
      const now = Date.now();
      const diffMinutes = (now - lastActive) / 1000 / 10;

      if (diffMinutes >= MAX_IDLE_MINUTES) {
        // 🔥 AUDIT AUTO LOGOUT
        await logAudit({
          actor: admin.username,
          actorRole: admin.role,
          module: "AUTH",
          action: "LOGOUT_AUTO",
          target: `admin:${admin.id}`,
          metadata: {
            reason: "AFK timeout",
            idle_minutes: Math.floor(diffMinutes),
          },
        });

        // update session
        await supabase
          .from("admin_sessions")
          .update({
            logout_at: new Date().toISOString(),
            is_active: false,
          })
          .eq("admin_id", admin.id)
          .is("logout_at", null);

        localStorage.removeItem("admin_session");
        setAdmin(null);
        navigate("/login");
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [admin, navigate]);

  // 🚪 MANUAL LOGOUT
  const handleLogout = async () => {
    if (!admin) return;

    // 🔥 AUDIT MANUAL LOGOUT
    await logAudit({
      actor: admin.username,
      actorRole: admin.role,
      module: "AUTH",
      action: "LOGOUT",
      target: `admin:${admin.id}`,
      metadata: {
        username: admin.username,
      },
    });

    await supabase
      .from("admin_sessions")
      .update({
        logout_at: new Date().toISOString(),
        is_active: false,
      })
      .eq("admin_id", admin.id)
      .is("logout_at", null);

    localStorage.removeItem("admin_session");
    setAdmin(null);
    navigate("/login");
  };

  if (!admin) return null;

  return (
    <div className="flex h-screen bg-background">
      {/* SIDEBAR */}
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-primary">YoLiYo Mentai</h1>
          <p className="text-xs text-muted-foreground">Admin Dashboard</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                [
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-primary text-white"
                    : "text-foreground hover:bg-muted",
                ].join(" ")
              }
            >
              <item.icon size={18} />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t">
          <div className="p-3 rounded-xl bg-muted">
            <p className="text-sm font-medium">{admin.username}</p>
            <p className="text-xs text-muted-foreground capitalize">
              {admin.role}
            </p>
          </div>
        </div>

        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-red-500 hover:underline"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      {/* CONTENT */}
      <main className="flex-1 overflow-y-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
