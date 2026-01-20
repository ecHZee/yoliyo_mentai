import { Navigate, useLocation } from "react-router-dom";
import { ReactNode } from "react";

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const location = useLocation();
  const admin = localStorage.getItem("admin_session");

  if (!admin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }


  return <>{children}</>;
}
