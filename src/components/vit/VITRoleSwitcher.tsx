import { ArrowLeft, Package, Search } from 'lucide-react';

export type VITDashboardRole = 'provider' | 'receiver' | null;

interface VITRoleSwitcherProps {
  currentRole: VITDashboardRole;
  onRoleChange: (role: VITDashboardRole) => void;
  myListingsCount: number;
  availableItemsCount: number;
}

export default function VITRoleSwitcher({
  currentRole,
  onRoleChange,
  myListingsCount,
  availableItemsCount,
}: VITRoleSwitcherProps) {
  return (
    <div className="glass-panel flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-3xl border border-[#88BDF2]/40 bg-white p-3 shadow-md shadow-[#88BDF2]/10 backdrop-blur-md">
      <button
        type="button"
        onClick={() => onRoleChange(null)}
        className="flex items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-[#F0F7FD] border border-[#88BDF2]/30 transition-all"
        title="Back"
      >
        <ArrowLeft size={15} className="text-[#2D72C4]" />
        <span>Back</span>
      </button>

      <div className="flex items-center justify-center gap-3">
        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onRoleChange('provider')}
            className={`flex items-center justify-center gap-2.5 rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              currentRole === 'provider'
                ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.4)] border border-[#88BDF2]'
                : 'bg-[#F0F7FD] text-stone-600 hover:bg-[#88BDF2]/20 hover:text-stone-900 border border-[#88BDF2]/30'
            }`}
          >
            <Package size={16} className={currentRole === 'provider' ? 'text-[#0F172A]' : 'text-[#2D72C4]'} />
            <span>Campus Lister</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                currentRole === 'provider' ? 'bg-white/60 text-[#0F172A]' : 'bg-white text-stone-600 border border-[#88BDF2]/20'
              }`}
            >
              {myListingsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onRoleChange('receiver')}
            className={`flex items-center justify-center gap-2.5 rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              currentRole === 'receiver'
                ? 'bg-[#88BDF2] text-[#0F172A] shadow-[0_2px_12px_rgba(136,189,242,0.4)] border border-[#88BDF2]'
                : 'bg-[#F0F7FD] text-stone-600 hover:bg-[#88BDF2]/20 hover:text-stone-900 border border-[#88BDF2]/30'
            }`}
          >
            <Search size={16} className={currentRole === 'receiver' ? 'text-[#0F172A]' : 'text-[#2D72C4]'} />
            <span>Campus Seeker</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                currentRole === 'receiver' ? 'bg-white/60 text-[#0F172A]' : 'bg-white text-stone-600 border border-[#88BDF2]/20'
              }`}
            >
              {availableItemsCount}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
