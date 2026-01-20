import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import AdminManagement from "@/components/account/AdminManagement";
import AuditLog from "@/components/account/AuditLog";

type TabType = "detail" | "admin" | "audit";

export default function Account() {
  const admin = JSON.parse(localStorage.getItem("admin_session") || "null");
  if (!admin) return null;

  const isOwner = admin.role?.toLowerCase() === "owner";
  const [activeTab, setActiveTab] = useState<TabType>("detail");

  return (
    <div className="w-full space-y-8">
      {/* ================= HEADER ================= */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">
          Account
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage account and admin access
        </p>
      </div>

      {/* ================= TABS ================= */}
      <div className="border-b border-border">
        <div className="flex gap-8">
          <button
            onClick={() => setActiveTab("detail")}
            className={`pb-3 text-sm font-medium transition border-b-2 ${
              activeTab === "detail"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Detail Account
          </button>

          {isOwner && (
            <>
              <button
                onClick={() => setActiveTab("admin")}
                className={`pb-3 text-sm font-medium transition border-b-2 ${
                  activeTab === "admin"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Admin Management
              </button>

              <button
                onClick={() => setActiveTab("audit")}
                className={`pb-3 text-sm font-medium transition border-b-2 ${
                  activeTab === "audit"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Audit Log
              </button>
            </>
          )}
        </div>
      </div>

      {/* ================= TAB CONTENT ================= */}
      {activeTab === "detail" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <span className="text-xl font-semibold">
                {admin.username}
              </span>
              <Badge
                className="capitalize"
                variant={
                  admin.role === "owner" ? "destructive" : "secondary"
                }
              >
                {admin.role}
              </Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <div>
              <p className="text-xs text-muted-foreground">
                Username
              </p>
              <p className="font-medium">
                {admin.username}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Role
              </p>
              <p className="font-medium capitalize">
                {admin.role}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Last Login
              </p>
              <p className="font-medium">
                {admin.lastLogin
                  ? new Date(admin.lastLogin).toLocaleString("id-ID")
                  : "First login session"}
              </p>
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                This account is currently active in the admin dashboard.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "admin" && isOwner && (
        <div className="w-full">
          <AdminManagement />
        </div>
      )}

      {activeTab === "audit" && isOwner && (
        <div className="w-full">
          <AuditLog />
        </div>
      )}
    </div>
  );
}
