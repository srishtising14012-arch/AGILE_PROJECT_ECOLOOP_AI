import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '@/components/ui/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  variant?: 'default' | 'login';
  contentClassName?: string;
  brandText?: string;
  showBack?: boolean;
}

export default function AuthLayout({
  children,
  title,
  subtitle,
  variant = 'default',
  contentClassName = '',
  brandText,
  showBack = true,
}: AuthLayoutProps) {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-white text-stone-900">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#88BDF2]/20 blur-3xl" />
        <div className="absolute -right-40 top-1/4 h-[32rem] w-[32rem] rounded-full bg-[#88BDF2]/15 blur-3xl" />
        <div className="absolute bottom-[-12rem] left-1/3 h-[28rem] w-[28rem] rounded-full bg-[#88BDF2]/15 blur-3xl" />
      </div>
      {showBack && (
        <header className="relative p-5 sm:p-7">
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-[#2D72C4] transition-colors">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </header>
      )}
      <main className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className={`w-full max-w-md rounded-3xl border border-[#88BDF2]/50 bg-white p-6 shadow-[0_8px_30px_rgba(136,189,242,0.25)] sm:p-9 ${contentClassName}`} data-variant={variant}>
          <div className="mb-7 flex justify-center">
            <Logo size="lg" brandText={brandText} />
          </div>
          <h1 className="kinetic-word mb-2 block w-full text-center font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">{title}</h1>
          <p className="mb-6 text-center text-stone-600">{subtitle}</p>
          {variant === 'login' && (
            <p role="note" className="mb-7 rounded-xl border border-[#88BDF2]/40 bg-[#88BDF2]/10 px-4 py-3 text-center text-sm font-semibold text-[#1E4E8C]">
              Sign in securely with your EcoLoop AI account.
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
