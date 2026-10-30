import { Link, useLocation } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function VITCampusEntryButton() {
  const location = useLocation();
  const { user } = useAuth();
  if (location.pathname.startsWith('/vit')) return null;

  return (
    <Link
      to="/vit/access"
      className="fixed bottom-4 right-4 z-[70] inline-flex min-h-12 items-center gap-2 rounded-full border border-[#88BDF2] bg-white px-4 py-3 text-sm font-extrabold tracking-wide text-[#1E4E8C] shadow-[0_4px_20px_rgba(136,189,242,0.45)] transition hover:-translate-y-0.5 hover:bg-[#F0F7FD] hover:shadow-[0_6px_24px_rgba(136,189,242,0.6)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#88BDF2] sm:bottom-6 sm:right-6 sm:px-5"
      aria-label="Open VIT Vellore Campus Community"
    >
      <GraduationCap size={19} className="text-[#2D72C4]" />
      <span>VIT VELLORE</span>
    </Link>
  );
}
