import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import AuthLayout from '@/components/layout/AuthLayout';

export default function AuthChoicePage() {
  return (
    <AuthLayout title="Welcome to EcoLoop AI" subtitle="Choose how you would like to continue.">
      <div className="space-y-4">
        <Link
          to="/login"
          className="button-sheen inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-forest-600 px-7 py-3.5 text-base font-semibold tracking-[0.01em] text-white shadow-lg shadow-forest-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-500 focus:ring-offset-2 active:scale-[0.97]"
        >
          <LogIn size={18} />
          Log in
          <ArrowRight size={18} />
        </Link>

        <Link
          to="/register"
          className="button-sheen inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-forest-600 px-7 py-3.5 text-base font-semibold tracking-[0.01em] text-forest-700 transition-all duration-200 hover:bg-forest-50/70 focus:outline-none focus:ring-2 focus:ring-forest-500 focus:ring-offset-2 active:scale-[0.97]"
        >
          <UserPlus size={18} />
          Create an account
          <ArrowRight size={18} />
        </Link>
      </div>
    </AuthLayout>
  );
}
