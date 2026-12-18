import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/session";
import Landing from "./Landing";

export default function Home() {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6" role="status">Checking your session...</p>;
  if (!user) return <Landing />;
  const routes = { donor: "/donor", ngo: "/ngo", admin: "/admin" };
  return <Navigate to={routes[user.role] || "/login"} replace />;
}
