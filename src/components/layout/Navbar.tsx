import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Menu, X, LogOut, User as UserIcon, LayoutDashboard, Trophy } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { hasRole } from '@/lib/roles';
import { isVITStudentEmail } from '@/lib/vitCampus';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isAdmin = profile?.role === 'admin';
  const isVitRoute = location.pathname.startsWith('/vit');
  const isVitDashboard = location.pathname === '/vit/dashboard';
  const isVitUser =
    isVITStudentEmail(user?.email ?? '') ||
    isVITStudentEmail(profile?.email ?? '') ||
    isVitRoute;

  const isProvider = hasRole(profile, 'provider') || isVitUser;
  const isReceiver = hasRole(profile, 'receiver') || isVitUser;

  const currentRole =
    searchParams.get('role') ||
    (typeof window !== 'undefined' ? localStorage.getItem('vit_dashboard_role') : null) ||
    'receiver';

  return (
    <header className="sticky top-0 z-50 border-b border-[#88BDF2]/40 bg-white/95 shadow-[0_2px_14px_rgba(136,189,242,0.18)] backdrop-blur-lg">
      <div className="w-full px-3 sm:px-6 lg:px-8">
        <div className="flex h-[4.5rem] items-center justify-between gap-2">
          <Link to={isVitRoute ? '/vit/dashboard' : '/'} className="flex items-center shrink-0">
            <Logo brandText={isVitRoute ? 'EVIT' : undefined} />
          </Link>

          <div className="hidden items-center gap-1.5 lg:flex">
            {user ? (
              <>
                <Link to="/profile">
                  <Button variant="outline" size="sm">
                    <UserIcon size={16} />
                    {profile?.full_name?.split(' ')[0] ?? 'Account'}
                  </Button>
                </Link>
                {!isAdmin && (
                  <Link to={isVitDashboard ? '/vit/dashboard' : '/dashboard-choice'}>
                    <Button variant="outline" size="sm">
                      <LayoutDashboard size={16} />
                      Overview
                    </Button>
                  </Link>
                )}
                {!isAdmin && (
                  <Link to="/impact">
                    <Button variant="outline" size="sm">
                      <Trophy size={16} className="text-[#2D72C4]" />
                      Eco Impact
                    </Button>
                  </Link>
                )}
                {isAdmin ? (
                  <Link to="/admin/dashboard">
                    <Button variant="outline" size="sm">
                      <LayoutDashboard size={16} />
                      Admin dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    {isProvider && (
                      <Link to={isVitDashboard ? '/vit/dashboard?role=provider' : '/provider/dashboard'}>
                        <Button
                          variant="outline"
                          size="sm"
                          className={
                            isVitDashboard && currentRole === 'provider'
                              ? '!bg-[#88BDF2] !text-[#0F172A] !border-[#88BDF2] font-bold shadow-[0_2px_10px_rgba(136,189,242,0.45)]'
                              : ''
                          }
                        >
                          <LayoutDashboard size={16} />
                          Lister
                        </Button>
                      </Link>
                    )}
                    {isReceiver && (
                      <Link to={isVitDashboard ? '/vit/dashboard?role=receiver' : '/receiver/dashboard'}>
                        <Button
                          variant="outline"
                          size="sm"
                          className={
                            isVitDashboard && currentRole === 'receiver'
                              ? '!bg-[#88BDF2] !text-[#0F172A] !border-[#88BDF2] font-bold shadow-[0_2px_10px_rgba(136,189,242,0.45)]'
                              : ''
                          }
                        >
                          <LayoutDashboard size={16} />
                          Seeker
                        </Button>
                      </Link>
                    )}
                  </>
                )}
                <Button variant="outline" size="sm" onClick={handleSignOut} aria-label="Sign out">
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
            className="rounded-lg p-2 text-[#2D72C4] transition hover:bg-[#88BDF2]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#88BDF2] lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[#88BDF2]/40 bg-white animate-fade-in shadow-xl">
          <div className="px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 pt-1">
              {user ? (
                <>
                  <Link to="/profile" onClick={() => setOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      <UserIcon size={16} /> Profile
                    </Button>
                  </Link>
                  {!isAdmin && (
                    <Link
                      to={isVitDashboard ? '/vit/dashboard' : '/dashboard-choice'}
                      onClick={() => setOpen(false)}
                    >
                      <Button variant="outline" size="sm" className="w-full">
                        <LayoutDashboard size={16} /> Overview
                      </Button>
                    </Link>
                  )}
                  {!isAdmin && (
                    <Link to="/impact" onClick={() => setOpen(false)}>
                      <Button variant="outline" size="sm" className="w-full">
                        <Trophy size={16} className="text-[#2D72C4]" /> Eco Impact
                      </Button>
                    </Link>
                  )}
                  {isAdmin ? (
                    <Link to="/admin/dashboard" onClick={() => setOpen(false)}>
                      <Button variant="outline" size="sm" className="w-full">
                        <LayoutDashboard size={16} /> Admin dashboard
                      </Button>
                    </Link>
                  ) : (
                    <>
                      {isProvider && (
                        <Link
                          to={isVitDashboard ? '/vit/dashboard?role=provider' : '/provider/dashboard'}
                          onClick={() => setOpen(false)}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className={`w-full ${
                              isVitDashboard && currentRole === 'provider'
                                ? '!bg-[#88BDF2] !text-[#0F172A] !border-[#88BDF2] font-bold'
                                : ''
                            }`}
                          >
                            <LayoutDashboard size={16} /> Lister
                          </Button>
                        </Link>
                      )}
                      {isReceiver && (
                        <Link
                          to={isVitDashboard ? '/vit/dashboard?role=receiver' : '/receiver/dashboard'}
                          onClick={() => setOpen(false)}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className={`w-full ${
                              isVitDashboard && currentRole === 'receiver'
                                ? '!bg-[#88BDF2] !text-[#0F172A] !border-[#88BDF2] font-bold'
                                : ''
                            }`}
                          >
                            <LayoutDashboard size={16} /> Seeker
                          </Button>
                        </Link>
                      )}
                    </>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setOpen(false);
                      void handleSignOut();
                    }}
                  >
                    <LogOut size={16} /> Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)}>
                    <Button variant="ghost" size="sm" className="w-full">Log in</Button>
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
