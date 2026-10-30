import { Recycle } from 'lucide-react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
  brandText?: string;
  accentText?: string;
}

const sizeMap = {
  sm: { icon: 20, text: 'text-lg' },
  md: { icon: 26, text: 'text-xl' },
  lg: { icon: 34, text: 'text-3xl' },
};

export default function Logo({
  className = '',
  showText = true,
  size = 'md',
  brandText,
  accentText,
}: LogoProps) {
  const s = sizeMap[size];
  const isEvit = brandText === 'EVIT';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-[#88BDF2]/30 blur-md" />
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#88BDF2] bg-[#88BDF2] shadow-[0_3px_12px_rgba(136,189,242,0.4)]">
          <Recycle className="text-white" size={s.icon} strokeWidth={2.5} />
        </div>
      </div>
      {showText && (
        <span className={`font-display font-extrabold tracking-tight text-[#0F172A] ${s.text}`}>
          {isEvit ? (
            <>
              E<span className="text-[#2D72C4]">VIT</span>
            </>
          ) : (
            <>
              {brandText ?? 'EcoLoop'}
              <span className="text-[#2D72C4]">{accentText ?? ' AI'}</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}
