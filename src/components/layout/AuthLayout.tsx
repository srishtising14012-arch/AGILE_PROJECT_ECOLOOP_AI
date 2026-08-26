import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Recycle, Leaf, ArrowLeft } from 'lucide-react';
import Logo from '@/components/ui/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
}

export default function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-stone-50">
      {/* Left — branding panel */}
      <div className="hidden lg:flex lg:w-[44%] bg-gradient-to-br from-forest-800 to-forest-950 relative overflow-hidden">
        <div className="absolute inset-0 leaf-pattern opacity-40" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-forest-600/30 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-sage-600/20 rounded-full blur-3xl -translate-x-1/3 translate-y-1/3" />

        <div className="relative flex flex-col justify-between p-12 text-white w-full">
          <Link to="/" className="flex items-center gap-2.5 w-fit">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 backdrop-blur">
              <Recycle className="text-white" size={26} strokeWidth={2.5} />
            </div>
            <span className="font-display font-extrabold text-xl text-white">
              EcoLoop<span className="text-forest-400"> AI</span>
            </span>
          </Link>

          <div className="py-12">
            <Recycle className="text-forest-400 mb-6 animate-float" size={40} />
            <h2 className="font-display font-extrabold text-3xl text-white leading-tight text-balance">
              The circular resource exchange built for a zero-waste future.
            </h2>
            <p className="mt-4 text-forest-100 leading-relaxed max-w-md">
              Join 1,200+ organizations turning surplus into sustainability through AI-powered
              resource matching.
            </p>
            <div className="mt-8 space-y-3">
              {['AI-matched provider & receiver pairing', 'Real-time impact tracking & ESG metrics', 'Free to join — pay nothing to list'].map((t) => (
                <div key={t} className="flex items-center gap-2.5 text-sm text-forest-50">
                  <Leaf className="text-forest-400 shrink-0" size={16} />
                  {t}
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-forest-300">&copy; {new Date().getFullYear()} EcoLoop AI. All rights reserved.</p>
        </div>
      </div>

      {/* Right — form area */}
      <div className="flex-1 flex flex-col">
        <div className="lg:hidden p-5 border-b border-stone-200 bg-white">
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-forest-700">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="lg:hidden mb-8">
              <Logo size="lg" />
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-stone-900 mb-2">{title}</h1>
            <p className="text-stone-500 mb-8">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
