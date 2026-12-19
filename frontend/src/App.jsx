import Profile from "./pages/Profile";
import PendingApproval from "./components/PendingApproval";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import { useAuth } from "./auth/session";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Home from "./pages/Home";
import MyListings from "./pages/donor/MyListings";
import PostFood from "./pages/donor/PostFood";
import Available from "./pages/ngo/Available";
import Pickups from "./pages/ngo/Pickups";
import Transfers from "./pages/ngo/Transfers";
import {lazy,Suspense} from "react";
const AdminDashboard = lazy(()=>import("./pages/admin/AdminDashboard"));
import Impact from "./pages/Impact";

function Protected({ roles }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6 text-sm text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  if (user.role !== "admin" && user.is_verified === false) return <PendingApproval />;
  return <Outlet />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route path="/settings" element={<Profile />} />
              <Route path="/impact" element={<Impact />} />
              <Route element={<Protected roles={["donor"]} />}>
                <Route path="/donor" element={<MyListings />} />
                <Route path="/donor/new" element={<PostFood />} />
              </Route>
              <Route element={<Protected roles={["ngo"]} />}>
                <Route path="/ngo" element={<Available />} />
                <Route path="/ngo/pickups" element={<Pickups />} />
                <Route path="/ngo/transfers" element={<Transfers />} />
              </Route>
              <Route element={<Protected roles={["admin"]} />}>
                <Route path="/admin" element={<Suspense fallback={<p role="status">Loading operations...</p>}><AdminDashboard /></Suspense>} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}