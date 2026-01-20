export type AdminSession = {
  id: number;
  username: string;
  role: "owner" | "admin";
};

export function getCurrentAdmin(): AdminSession | null {
  try {
    const raw = localStorage.getItem("admin_session");
    if (!raw) return null;
    return JSON.parse(raw) as AdminSession;
  } catch {
    return null;
  }
}
