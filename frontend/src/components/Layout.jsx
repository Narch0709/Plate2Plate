import { NavLink, Outlet, useLocation } from "react-router-dom";
import { ChartNoAxesCombined, CirclePlus, ClipboardList, Handshake, LogOut, Settings, ShieldCheck, Store, Truck } from "lucide-react";
import { useAuth } from "../auth/session";
import Brand from "./Brand";
import Icon from "./Icon";
import LiveFeed from "./LiveFeed";

const navigation = {
  donor: [["/donor","Donations",ClipboardList],["/donor/new","Post food",CirclePlus]],
  ngo: [["/ngo","Marketplace",Store],["/ngo/pickups","Pickups",Truck],["/ngo/transfers","Transfers",Handshake]],
  admin: [["/admin","Operations",ShieldCheck]],
};
const roles = {donor:"Food donor",ngo:"NGO partner",admin:"Administrator"};

export default function Layout() {
  const {user,logout} = useAuth();
  const {pathname} = useLocation();
  const tabs = [...navigation[user.role],["/impact","Impact",ChartNoAxesCombined],["/settings","Settings",Settings]];
  const name = user.org_name || user.name;
  return <div className={"workspace "+user.role}>
    <aside className="rail">
      <NavLink to="/" className="rail-logo"><Brand/></NavLink>
      <p className="rail-label">{roles[user.role]}</p>
      <nav aria-label="Workspace">
        {tabs.map(([to,label,glyph])=><NavLink key={to} end to={to}>
          <Icon glyph={glyph} size={20}/>{label}
        </NavLink>)}
      </nav>
      <div className="rail-account">
        <NavLink to="/settings" className="identity">
          <span className="avatar">{name.slice(0,1).toUpperCase()}</span>
          <span className="truncate">{name}<small className="block truncate">{user.email}</small></span>
        </NavLink>
        <button onClick={logout}><Icon glyph={LogOut}/> Log out</button>
      </div>
    </aside>
    <div className="desk">
      <header className="topline">
        <NavLink to="/" className="mobile-logo"><Brand/></NavLink>
        <span className="context">{name}</span>
        <LiveFeed/>
        <button className="mobile-exit" aria-label="Log out" onClick={logout}><Icon glyph={LogOut}/></button>
      </header>
      <main key={pathname}><Outlet/></main>
    </div>
  </div>;
}
