import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users2,
  Briefcase,
  Boxes,
  Receipt,
  ShieldCheck,
  LogOut,
  Building2,
  CalendarDays,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { username, role, isAdmin, logout } = useAuth();
  const initial = username ? username.charAt(0).toUpperCase() : '?';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <span className="ascend-mark ascend-mark--light">
            <span></span><span></span><span></span>
          </span>
          AscendERP
        </div>
        <span className="brand-sub">Operations console</span>
      </div>

      <nav>
        <div className="nav-group-label">Overview</div>
        <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={16} /> Dashboard
        </NavLink>

        <div className="nav-group-label">Operations</div>
        <NavLink to="/customers" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Users2 size={16} /> Customers
        </NavLink>
        <NavLink to="/vendors" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Building2 size={16} /> Vendors
        </NavLink>
        <NavLink to="/employees" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Briefcase size={16} /> Employees
        </NavLink>
        <NavLink to="/payroll-leave" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <CalendarDays size={16} /> Payroll & Leave
        </NavLink>
        <NavLink to="/inventory" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Boxes size={16} /> Inventory
        </NavLink>
        <NavLink to="/sales" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Receipt size={16} /> Sales
        </NavLink>

        {isAdmin && (
          <>
            <div className="nav-group-label">Admin</div>
            <NavLink to="/users" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={16} /> Users
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="avatar">{initial}</div>
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{username}</div>
            <div className="sidebar-user-role">{role || '...'}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={logout}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </aside>
  );
}
