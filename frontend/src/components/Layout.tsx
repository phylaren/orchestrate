import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from './Avatar';
import { Button } from './ui';
import './layout.css';

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(location.pathname);

  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <header className={open ? 'site-header open' : 'site-header'}>
        <div className="site-header-inner">
          <Link to="/households" className="brand">
            <img src="/favicon.svg" alt="" />
            Orchestrate
          </Link>
          <Button
            variant="ghost"
            className="menu-toggle"
            aria-label="Меню"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            ☰
          </Button>
          <nav className="site-nav">
            <NavLink to="/households">Домогосподарства</NavLink>
            <NavLink to="/profile">Профіль</NavLink>
            {isAdmin && <NavLink to="/admin">Адміністрування</NavLink>}
          </nav>
          <div className="site-user">
            {isAdmin && <span className="badge badge-primary">Адміністратор</span>}
            <Avatar name={user?.displayName} />
            <span className="site-user-name">{user?.displayName}</span>
            <Button size="sm" onClick={handleLogout}>
              Вийти
            </Button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
