import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Brand from "./Brand";

const TABS = {
  donor: [
    { to: "/donor", label: "My Listings", icon: "📋", end: true },
    { to: "/donor/new", label: "Post Food", icon: "➕" },
    { to: "/impact", label: "Impact", icon: "🌱" },
  ],
  ngo: [
    { to: "/ngo", label: "Available Food", icon: "🍲", end: true },
    { to: "/ngo/pickups", label: "My Pickups", icon: "🚚" },
    { to: "/ngo/transfers", label: "NGO Transfers", icon: "🤝" },
    { to: "/impact", label: "Impact", icon: "🌱" },
  ],
  admin: [
    { to: "/admin", label: "Admin Console", icon: "🛡️", end: true },
    { to: "/impact", label: "Impact", icon: "🌱" },
  ],
};

const ROLE_BADGES = {
  donor: { label: "Donor Partner", bg: "bg-amber-50 text-amber-800 border-amber-200" },
  ngo: { label: "Verified NGO", bg: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  admin: { label: "Platform Admin", bg: "bg-purple-50 text-purple-800 border-purple-200" },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const tabs = TABS[user?.role] || [];
  const roleBadge = ROLE_BADGES[user?.role] || { label: user?.role, bg: "bg-gray-100 text-gray-800" };

  return (
    <div className="min-h-screen bg-[#fbfaf8] text-ink antialiased flex flex-col">
      {/* Top Navigation Bar: Responsive across phone & laptop */}
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <Brand className="text-xl sm:text-2xl" />
            <span className="hidden lg:inline-block text-[11px] font-medium uppercase tracking-wider text-muted border-l border-line pl-3">
              Food Redistribution Network
            </span>
          </div>

          {/* Desktop / Laptop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-brand text-white shadow-xs"
                      : "text-muted hover:bg-paper hover:text-ink"
                  }`
                }
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* User profile & logout */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-ink leading-tight">
                {user?.org_name || user?.name}
              </span>
              <span className={`mt-0.5 inline-block self-end rounded px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wide border ${roleBadge.bg}`}>
                {roleBadge.label}
              </span>
            </div>

            <button
              onClick={logout}
              title="Log out"
              className="flex items-center gap-1 rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted hover:border-danger hover:text-danger hover:bg-red-50 transition-colors"
            >
              <span>Log out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 md:pb-12">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar (Hidden on Laptop / Desktop md:hidden) */}
      {tabs.length > 1 && (
        <nav className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-md shadow-lg">
          <div
            className="mx-auto grid max-w-md"
            style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}
          >
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-2.5 text-[11px] font-semibold transition-colors ${
                    isActive ? "text-brand border-t-2 border-brand -mt-px" : "text-muted hover:text-ink"
                  }`
                }
              >
                <span className="text-base leading-none mb-1">{t.icon}</span>
                <span>{t.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
