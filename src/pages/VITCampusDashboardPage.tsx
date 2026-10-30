import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Package,
  Search,
  Sparkles,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/context/AuthContext';
import {
  getMyVITCampusItems,
  getVITCampusItems,
  type VITCampusItem,
} from '@/lib/vitCampusService';

export default function VITCampusDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // If query param is present, seamlessly redirect to dedicated page
  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam === 'provider') {
      navigate('/vit/provider', { replace: true });
    } else if (roleParam === 'receiver') {
      navigate('/vit/receiver', { replace: true });
    }
  }, [searchParams, navigate]);

  // Optional background count fetching (does not block rendering)
  const [itemCount, setItemCount] = useState<number | null>(null);
  const [myCount, setMyCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const fetchCounts = async () => {
      try {
        const [all, mine] = await Promise.all([
          getVITCampusItems(),
          user ? getMyVITCampusItems(user.id) : Promise.resolve([] as VITCampusItem[]),
        ]);
        if (active) {
          setItemCount(all.filter((i) => i.status === 'ACTIVE').length);
          setMyCount(mine.length);
        }
      } catch {
        // Non-blocking for landing view
      }
    };
    void fetchCounts();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-white mesh-pattern text-stone-900">
      <Navbar />

      <main className="w-full px-4 py-8 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8">
        {/* Top Header Banner Card */}
        <div className="glass-panel rounded-3xl p-8 sm:p-10 border border-[#88BDF2]/40 bg-white relative text-center shadow-lg shadow-[#88BDF2]/10">
          <div className="text-center max-w-3xl mx-auto py-2">
            <h1 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-stone-900 leading-tight">
              VIT Vellore.
              <span className="block text-[#2D72C4] mt-1 sm:mt-2">
                Share more. Waste less.
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base lg:text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
              A student-only place to pass useful things along, find everyday essentials nearby, and keep good stuff in circulation across campus.
            </p>

            <div className="mt-6 pt-5 border-t border-[#88BDF2]/30 max-w-2xl mx-auto">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900">
                Share, Lend or Sell Campus Essentials
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
                Pass along textbooks, calculators, cycle locks, and hostel appliances to fellow VITians across hostel blocks.
              </p>

              {/* TWO OPTIONS AT CENTER SIDE BY SIDE (Buttons inside hero) */}
              <div className="mt-6 pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/vit/provider"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#88BDF2] px-8 py-3.5 text-sm font-bold text-[#0F172A] shadow-[0_4px_16px_rgba(136,189,242,0.4)] hover:bg-[#6BAAEB] hover:shadow-[0_6px_22px_rgba(136,189,242,0.55)] hover:scale-105 transition-all duration-200"
                >
                  <Package size={18} />
                  <span>Lister</span>
                </Link>

                <Link
                  to="/vit/receiver"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#88BDF2] bg-white px-8 py-3.5 text-sm font-bold text-[#1E4E8C] hover:bg-[#F0F7FD] hover:shadow-[0_4px_16px_rgba(136,189,242,0.3)] hover:scale-105 transition-all duration-200"
                >
                  <Search size={18} />
                  <span>Seeker</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* TWO OPTIONS AT CENTER SIDE BY SIDE (Interactive Cards) */}
        <div className="space-y-4">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-[#1E4E8C] border border-[#88BDF2]/40 bg-[#E1EFFB]">
              <Sparkles size={13} className="text-[#2D72C4]" />
              Select Your Campus Workspace
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-4xl mx-auto">
            {/* Option 1: Provider Card */}
            <Link
              to="/vit/provider"
              className="glass-panel group relative flex flex-col justify-between rounded-3xl border-2 border-[#88BDF2]/40 bg-white p-7 sm:p-8 text-left transition-all duration-300 hover:border-[#88BDF2] hover:shadow-[0_8px_30px_rgba(136,189,242,0.25)] hover:-translate-y-1.5 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#88BDF2]/40 bg-[#F0F7FD] text-[#2D72C4] transition-all duration-300 group-hover:scale-110 group-hover:bg-[#88BDF2] group-hover:text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.2)]">
                    <Package size={28} />
                  </div>
                  <span className="rounded-full border border-[#88BDF2]/40 bg-[#E1EFFB] px-3 py-1 text-xs font-bold text-[#1E4E8C]">
                    {myCount !== null ? `${myCount} active listings` : 'Lister Dashboard'}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-stone-900 group-hover:text-[#2D72C4] transition-colors">
                    Campus Lister
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Pass along textbooks, calculators, cycle locks, lab coats, and hostel appliances to fellow VITians.
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-stone-600 border-t border-[#88BDF2]/20 pt-4">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>List items for giveaway, lending, or student sale</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>Tag your Mens or Ladies hostel block for pickup</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>Manage active offers, status & student requests</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-[#88BDF2]/20 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500 group-hover:text-stone-900 transition-colors">
                  Open Lister Dashboard
                </span>
                <div className="flex items-center gap-2 rounded-xl bg-[#88BDF2] px-4 py-2 text-xs font-bold text-[#0F172A] transition-all duration-200 group-hover:translate-x-1 group-hover:shadow-[0_2px_12px_rgba(136,189,242,0.4)]">
                  <span>Enter</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </Link>

            {/* Option 2: Receiver Card */}
            <Link
              to="/vit/receiver"
              className="glass-panel group relative flex flex-col justify-between rounded-3xl border-2 border-[#88BDF2]/40 bg-white p-7 sm:p-8 text-left transition-all duration-300 hover:border-[#88BDF2] hover:shadow-[0_8px_30px_rgba(136,189,242,0.25)] hover:-translate-y-1.5 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#88BDF2]/40 bg-[#F0F7FD] text-[#2D72C4] transition-all duration-300 group-hover:scale-110 group-hover:bg-[#88BDF2] group-hover:text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.2)]">
                    <Search size={28} />
                  </div>
                  <span className="rounded-full border border-[#88BDF2]/40 bg-[#E1EFFB] px-3 py-1 text-xs font-bold text-[#1E4E8C]">
                    {itemCount !== null ? `${itemCount} available items` : 'Seeker Dashboard'}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-stone-900 group-hover:text-[#2D72C4] transition-colors">
                    Campus Seeker
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Find everyday essentials nearby from peers across Mens & Ladies hostel blocks and save money.
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-stone-600 border-t border-[#88BDF2]/20 pt-4">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>Browse textbooks, calculators, gear & study tools</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>Filter by hostel block, availability & category</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#88BDF2] shrink-0" />
                    <span>Direct peer-to-peer campus handoffs</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-[#88BDF2]/20 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500 group-hover:text-stone-900 transition-colors">
                  Open Seeker Dashboard
                </span>
                <div className="flex items-center gap-2 rounded-xl bg-[#88BDF2] px-4 py-2 text-xs font-bold text-[#0F172A] transition-all duration-200 group-hover:translate-x-1 group-hover:shadow-[0_2px_12px_rgba(136,189,242,0.4)]">
                  <span>Enter</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
