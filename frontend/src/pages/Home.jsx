import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Home() {
  const { user } = useAuth();
  if (user.role === "donor") return <Navigate to="/donor" replace />;
  if (user.role === "ngo") return <Navigate to="/ngo" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
}