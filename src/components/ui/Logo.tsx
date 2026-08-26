import { Recycle } from 'lucide-react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: { icon: 20, text: 'text-lg' },
  md: { icon: 26, text: 'text-xl' },
  lg: { icon: 34, text: 'text-3xl' },
};

export default function Logo({ className = '', showText = true, size = 'md' }: LogoProps) {
  const s = sizeMap[size];
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative">
        <div className="absolute inset-0 bg-forest-400/30 blur-md rounded-full" />
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 shadow-lg shadow-forest-900/20">
          <Recycle className="text-white" size={s.icon} strokeWidth={2.5} />
        </div>
      </div>
      {showText && (
        <span className={`font-display font-extrabold tracking-tight text-stone-900 ${s.text}`}>
          EcoLoop<span className="text-forest-600"> AI</span>
        </span>
      )}
    </div>
  );
}
