import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogoutIcon, TicketIcon } from './icons';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
    isActive
      ? 'bg-ink text-paper-raised'
      : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
  }`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-ink/15 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link to={isAdmin ? '/admin' : '/'} className="group flex items-center gap-3">
          <span className="grid h-9 w-9 -rotate-3 place-items-center rounded-lg border-[1.5px] border-ink bg-accent text-paper-raised shadow-hard-sm transition-transform duration-200 group-hover:rotate-0">
            <TicketIcon className="h-5 w-5" />
          </span>
          <span className="display text-xl font-semibold tracking-tight text-ink">
            TicketWave
          </span>
        </Link>

        {/* Nav links drop to their own row on small screens (order-3 + w-full),
            and join the single row from sm up. Staff accounts get a console-focused
            nav; customers get the storefront tabs. */}
        {user && (
          <nav
            className="order-3 -mx-1 flex w-full items-center gap-1 sm:order-none sm:-mx-0 sm:w-auto"
            aria-label="Main navigation"
          >
            {isAdmin ? (
              <>
                <NavLink to="/admin" className={navLinkClass}>
                  Console
                </NavLink>
                <NavLink to="/" end className={navLinkClass}>
                  Storefront
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  Events
                </NavLink>
                <NavLink to="/my-bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
              </>
            )}
          </nav>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden items-center gap-2.5 sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-ink bg-paper-raised font-mono text-xs font-semibold text-ink">
                  {initials(user.name)}
                </span>
                <span className="text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{user.name}</span>
                  {user.role === 'ADMIN' && (
                    <span className="stamp ml-2 text-accent">Admin</span>
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost btn-sm"
              >
                <LogoutIcon className="h-3.5 w-3.5" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-accent btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
