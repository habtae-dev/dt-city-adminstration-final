import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, User, Newspaper, FileText, Briefcase, AlertCircle,
  Calendar, Bell, Image, Video, MapPin, TrendingUp, Landmark, Building2,
  Users, Info, ShieldAlert, LogOut, MapPinned, Mail, UserCog
} from 'lucide-react';
import axios from '../api';
import { getUser, canAccess, clearSession, ROLE_LABELS } from '../auth';

const MENU = [
  { label: 'Dashboard Home', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Admin Profile', path: '/admin/profile', icon: User },
  { label: 'News & Updates', path: '/admin/news', icon: Newspaper },
  { label: 'Tenders', path: '/admin/tenders', icon: FileText },
  { label: 'Job Vacancies', path: '/admin/vacancies', icon: Briefcase },
  { label: 'Citizen Complaints', path: '/admin/complaints', icon: AlertCircle },
  { label: 'Events', path: '/admin/events', icon: Calendar },
  { label: 'Noticeboard', path: '/admin/noticeboard', icon: Bell },
  { label: 'Photo Gallery', path: '/admin/photogallery', icon: Image },
  { label: 'Video Gallery', path: '/admin/videogallery', icon: Video },
  { label: 'Tourism Places', path: '/admin/places', icon: MapPin },
  { label: 'Doing Business', path: '/admin/business', icon: TrendingUp },
  { label: 'Projects', path: '/admin/projects', icon: Landmark },
  { label: 'City Council', path: '/admin/council', icon: Building2 },
  { label: 'Executive Cabinet', path: '/admin/executive', icon: ShieldAlert },
  { label: 'Sub-Cities', path: '/admin/subcities', icon: Users },
  { label: 'About City', path: '/admin/about', icon: Info },
  { label: 'City Facts', path: '/admin/cityfacts', icon: MapPinned },
  { label: 'E-mail Subscribers', path: '/admin/subscribers', icon: Mail },
  { label: 'Users & Roles', path: '/admin/users', icon: UserCog }
];

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const [user, setUser] = useState(getUser);

  // The role is re-read from the server on every load, so a role changed by the Central Admin shows up at once
  // (and a hand-edited localStorage value cannot widen the menu: the API still answers 403).
  useEffect(() => {
    axios.get('/api/auth/profile').then(({ data }) => {
      const fresh = data?.user;
      if (!fresh) return;
      const next = { id: fresh.id, username: fresh.username, email: fresh.email, role: fresh.role };
      localStorage.setItem('adminUser', JSON.stringify(next));
      setUser((prev) => (prev && prev.role === next.role && prev.username === next.username ? prev : next));
    }).catch(() => { /* 401 is handled by the api interceptor */ });
  }, []);

  const menu = MENU.filter((item) => canAccess(user, item.path));

  // close the mobile drawer after every navigation
  useEffect(() => { setOpen(false); }, [location.pathname]);

  const handleLogout = () => {
    clearSession();
    navigate('/admin/login');
  };

  const current = menu.find((m) => m.path === location.pathname);

  return (
    <div className="dt-shell">
      <div className={`dt-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />

      <aside className={`dt-sidebar${open ? ' open' : ''}`} aria-label="Main navigation">
        <div className="dt-brand">
          <small>Debre Tabor</small>
          <strong>City Admin Portal</strong>
        </div>
        <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
          {menu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`dt-nav-item${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div style={{ padding: '15px', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
          {user && (
            <div style={{ marginBottom: '10px', fontSize: '12px', color: '#bfdbfe', textAlign: 'center', overflowWrap: 'anywhere' }}>
              {user.username || user.email} · {ROLE_LABELS[user.role] || user.role}
            </div>
          )}
          <button
            onClick={handleLogout}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '10px', backgroundColor: '#cc0000', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, justifyContent: 'center' }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <div className="dt-main">
        <header className="dt-header">
          <button className="dt-menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <h1 style={{ fontSize: '18px', margin: 0, fontWeight: 700, flex: 1 }}>{current?.label || 'Admin Portal'}</h1>
          <span className="dt-org">Debre Tabor City Administration</span>
        </header>
        <main className="dt-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
