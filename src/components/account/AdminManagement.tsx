import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { logAudit } from "@/lib/auditLogger"; // 🔥 GLOBAL AUDIT LOGGER

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

import { Plus, Ban, Eye, EyeOff } from "lucide-react";

/* ================= TYPES ================= */
type Admin = {
  id: number;
  username: string;
  role: "owner" | "admin";
  auth_user_id: string;
};

type Session = {
  username: string;
  last_active_at: string;
};

/* ================= COMPONENT ================= */
export default function AdminManagement() {
  const navigate = useNavigate();

  const [admins, setAdmins] = useState<Admin[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [me, setMe] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  const [openCreate, setOpenCreate] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [targetDelete, setTargetDelete] = useState<Admin | null>(null);

  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"owner" | "admin">("admin");
  const [showPassword, setShowPassword] = useState(false);

  /* ================= INIT / GUARD ================= */
  useEffect(() => {
    init();
    const interval = setInterval(fetchSessions, 30_000);
    return () => clearInterval(interval);
  }, []);

  const init = async () => {
    setLoading(true);

    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) {
      navigate("/login");
      return;
    }

    const { data: admin } = await supabase
      .from("admins")
      .select("id, username, role, auth_user_id")
      .eq("auth_user_id", auth.user.id)
      .single();

    if (!admin || admin.role !== "owner") {
      await supabase.auth.signOut();
      navigate("/login");
      return;
    }

    setMe(admin);
    await Promise.all([fetchAdmins(), fetchSessions()]);
    setLoading(false);
  };

  /* ================= FETCH ================= */
  const fetchAdmins = async () => {
    const { data } = await supabase
      .from("admins")
      .select("id, username, role, auth_user_id")
      .order("id");

    if (data) setAdmins(data as Admin[]);
  };

  const fetchSessions = async () => {
    const { data } = await supabase
      .from("admin_sessions")
      .select("username, last_active_at")
      .is("logout_at", null)
      .order("last_active_at", { ascending: false });

    if (data) setSessions(data as Session[]);
  };

  /* ================= DERIVED ================= */
  const primaryOwnerId = useMemo(() => {
    const owners = admins.filter((a) => a.role === "owner");
    return owners.length ? Math.min(...owners.map((o) => o.id)) : null;
  }, [admins]);

  const getSessionInfo = (username: string) => {
    const s = sessions.find((x) => x.username === username);
    if (!s) return { online: false, last: null };

    const last = new Date(s.last_active_at);
    const online = Date.now() - last.getTime() < 120_000;

    return { online, last };
  };

  /* ================= SECURITY ================= */
  const forceLogoutAdmin = async (adminId: number) => {
    await supabase
      .from("admin_sessions")
      .update({
        logout_at: new Date().toISOString(),
        is_active: false,
      })
      .eq("admin_id", adminId)
      .is("logout_at", null);
  };

  /* ================= ACTIONS ================= */
  const addAdmin = async () => {
    if (!me) return;

    await supabase.from("admins").insert({
      username: newUsername,
      password: newPassword,
      role: newRole,
    } as any);

    // 🔥 AUDIT LOG — CREATE ADMIN
    await logAudit({
      actor: me.username,
      actorRole: me.role,
      module: "ACCOUNT",
      action: "CREATE_ADMIN",
      target: `admin:${newUsername}`,
      metadata: {
        role: newRole,
      },
    });

    resetForm();
    setOpenCreate(false);
    fetchAdmins();
  };

  const updateRole = async (admin: Admin, role: "owner" | "admin") => {
    if (!me || admin.role === role) return;

    if (admin.id === me.id) {
      toast({
        title: "Action denied",
        description: "You cannot change your own role.",
        variant: "destructive",
      });
      return;
    }

    if (admin.id === primaryOwnerId) {
      toast({
        title: "Protected account",
        description: "Primary owner role cannot be changed.",
        variant: "destructive",
      });
      return;
    }

    const beforeRole = admin.role;

    await supabase
      .from("admins")
      .update({ role })
      .eq("id", admin.id);

    await forceLogoutAdmin(admin.id);

    // 🔥 AUDIT LOG — UPDATE ROLE
    await logAudit({
      actor: me.username,
      actorRole: me.role,
      module: "ACCOUNT",
      action: "UPDATE_ROLE",
      target: `admin:${admin.username}`,
      metadata: {
        from: beforeRole,
        to: role,
      },
    });

    toast({
      title: "Role updated",
      description: "User must login again to apply changes.",
    });

    fetchAdmins();
  };

  const confirmDelete = async () => {
    if (!targetDelete || !me) return;
    if (targetDelete.id === primaryOwnerId) return;

    await forceLogoutAdmin(targetDelete.id);
    await supabase.from("admins").delete().eq("id", targetDelete.id);

    // 🔥 AUDIT LOG — DELETE ADMIN
    await logAudit({
      actor: me.username,
      actorRole: me.role,
      module: "ACCOUNT",
      action: "DELETE_ADMIN",
      target: `admin:${targetDelete.username}`,
    });

    setOpenDelete(false);
    setTargetDelete(null);
    fetchAdmins();
  };

  const resetForm = () => {
    setNewUsername("");
    setNewPassword("");
    setNewRole("admin");
    setShowPassword(false);
  };

  /* ================= RENDER ================= */
  if (loading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Loading admin management…
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="max-w-6xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Admin Management</CardTitle>
            <p className="text-sm text-muted-foreground">
              Manage admin accounts and enforce security access
            </p>
          </div>

          <Dialog
            open={openCreate}
            onOpenChange={(o) => {
              setOpenCreate(o);
              if (o) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus size={16} />
                Add Admin
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Admin</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <Input
                  placeholder="Username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                />

                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-muted-foreground"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <Select
                  value={newRole}
                  onValueChange={(v) =>
                    setNewRole(v as "owner" | "admin")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="owner">Owner</SelectItem>
                  </SelectContent>
                </Select>

                <Button onClick={addAdmin} className="w-full">
                  Create Admin
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-2 text-left">Username</th>
                  <th className="px-4 py-2 text-left">Role</th>
                  <th className="px-4 py-2 text-left">Last Login</th>
                  <th className="px-4 py-2 text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {admins.map((admin) => {
                  const isPrimaryOwner = admin.id === primaryOwnerId;
                  const session = getSessionInfo(admin.username);

                  return (
                    <tr key={admin.id} className="border-t">
                      <td className="px-4 py-2 font-medium">
                        {admin.username}
                      </td>

                      <td className="px-4 py-2">
                        {isPrimaryOwner ? (
                          <Badge>Owner (Primary)</Badge>
                        ) : (
                          <Select
                            value={admin.role}
                            onValueChange={(v) =>
                              updateRole(admin, v as "owner" | "admin")
                            }
                          >
                            <SelectTrigger className="w-[140px] h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="owner">Owner</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </td>

                      <td className="px-4 py-2">
                        {session.last ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                session.online
                                  ? "bg-green-500"
                                  : "bg-gray-400"
                              }`}
                            />
                            <span className="text-xs">
                              {session.online
                                ? "Online"
                                : session.last.toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Never logged in
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-2 text-right">
                        {isPrimaryOwner ? (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setTargetDelete(admin);
                              setOpenDelete(true);
                            }}
                          >
                            <Ban size={14} />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={openDelete} onOpenChange={setOpenDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable Admin</DialogTitle>
          </DialogHeader>

          <p className="text-sm text-muted-foreground">
            Admin <b>{targetDelete?.username}</b> will lose dashboard access.
            This action cannot be undone.
          </p>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setOpenDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Yes, Disable
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
