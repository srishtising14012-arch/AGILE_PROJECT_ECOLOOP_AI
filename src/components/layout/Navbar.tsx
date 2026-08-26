import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User as UserIcon, LayoutDashboard } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const dashboardPath = user
    ? profile?.role === 'admin'
      ? '/admin/dashboard'
      : profile?.role === 'provider'
        ? '/provider/dashboard'
        : '/receiver/dashboard'
    : '/login';

  const closeMenu = () => setOpen(false);
  const navLinks = (
    <>
      <Link to="/#how-it-works" onClick={closeMenu} className="text-sm font-medium text-stone-600 hover:text-forest-700 transition-colors">How it works</Link>
      <Link to="/#for-providers" onClick={closeMenu} className="text-sm font-medium text-stone-600 hover:text-forest-700 transition-colors">For Providers</Link>
      <Link to="/#for-receivers" onClick={closeMenu} className="text-sm font-medium text-stone-600 hover:text-forest-700 transition-colors">For Receivers</Link>
      <Link to="/#impact" onClick={closeMenu} className="text-sm font-medium text-stone-600 hover:text-forest-700 transition-colors">Impact</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-stone-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-8">{navLinks}</nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link to="/profile">
                  <Button variant="ghost" size="sm">
                    <UserIcon size={16} />
                    {profile?.full_name?.split(' ')[0] ?? 'Account'}
                  </Button>
                </Link>
                <Link to={dashboardPath}>
                  <Button variant="outline" size="sm">
                    <LayoutDashboard size={16} />
                    Dashboard
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleSignOut} aria-label="Sign out">
                  <LogOut size={16} />
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Log in</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="md:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-stone-200 bg-white animate-fade-in">
          <div className="px-4 py-4 space-y-3">
            <nav className="flex flex-col gap-3 py-2">{navLinks}</nav>
            <div className="flex flex-col gap-2 pt-3 border-t border-stone-200">
              {user ? (
                <>
                  <Link to="/profile" onClick={() => setOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      <UserIcon size={16} /> Profile
                    </Button>
                  </Link>
                  <Link to={dashboardPath} onClick={() => setOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      <LayoutDashboard size={16} /> Dashboard
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" className="w-full" onClick={handleSignOut}>
                    <LogOut size={16} /> Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">Log in</Button>
                  </Link>
                  <Link to="/register" onClick={() => setOpen(false)}>
                    <Button size="sm" className="w-full">Get started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
