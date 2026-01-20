import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import productImage from "@/assets/dimsum-mentai-hero.jpg";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/auditLogger";

/* ================= TYPES ================= */
type AdminProfile = {
  id: number;
  username: string;
  role: "owner" | "admin";
};

export default function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    /* ======================
       1. AUTH LOGIN
    ====================== */
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

    if (authError || !authData.user) {
      await logAudit({
        actor: formData.email,
        actorRole: "unknown",
        module: "AUTH",
        action: "LOGIN_FAILED",
        target: "dashboard",
        metadata: { reason: "Invalid credentials" },
      });

      toast({
        title: "Login gagal",
        description: "Email atau password salah",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const userId = authData.user.id;

    /* ======================
       2. FETCH ADMIN PROFILE
    ====================== */
    const { data: admin, error: adminError } = await supabase
      .from("admins")
      .select("id, username, role")
      .eq("auth_user_id", userId)
      .single<AdminProfile>(); // 🔥 FIX PENTING

    if (adminError || !admin) {
      await supabase.auth.signOut();

      await logAudit({
        actor: formData.email,
        actorRole: "unknown",
        module: "AUTH",
        action: "LOGIN_DENIED",
        target: "dashboard",
        metadata: { reason: "Not an admin account" },
      });

      toast({
        title: "Akses ditolak",
        description: "Akun ini bukan admin dashboard",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    /* ======================
      3. SAVE SESSION CONTEXT
    ====================== */
    localStorage.setItem(
      "admin_session",
      JSON.stringify({
        id: admin.id,
        username: admin.username,
        role: admin.role,
      })
    );


    // 🔥 AUDIT LOG — LOGIN SUCCESS
    await logAudit({
      actor: admin.username,
      actorRole: admin.role,
      module: "AUTH",
      action: "LOGIN_SUCCESS",
      target: "dashboard",
    });

    toast({
      title: "Welcome Back 👋",
      description: "Login successful",
    });

    navigate("/dashboard");
    setLoading(false);

  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-8 items-center">
        {/* LEFT IMAGE */}
        <div className="hidden md:block">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl">
            <img
              src={productImage}
              alt="YoLiYo Mentai Dimsum"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex items-end p-8">
              <div className="text-white">
                <h2 className="text-4xl font-bold mb-2">YoLiYo Mentai</h2>
                <p className="text-lg opacity-90">
                  Authentic Dimsum Experience
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* LOGIN CARD */}
        <Card className="w-full shadow-xl">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-bold">
              Admin Dashboard
            </CardTitle>
            <CardDescription>
              Sign in to manage your YoLiYo Mentai business
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  autoComplete="off"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      password: e.target.value,
                    }))
                  }
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12"
              >
                {loading ? "Logging in..." : "Login"}
              </Button>

              <div className="text-center pt-2">
                <span className="text-sm text-muted-foreground">
                  dibuat dengan Hati
                </span>
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-border text-center">
              <p className="text-sm text-muted-foreground">
                © 2026 YoLiYo Mentai. All rights reserved.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
