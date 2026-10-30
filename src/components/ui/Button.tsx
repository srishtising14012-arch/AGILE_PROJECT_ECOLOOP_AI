import { type ButtonHTMLAttributes, type ReactNode, forwardRef } from 'react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-[#88BDF2] text-[#0F172A] font-bold border border-[#88BDF2] shadow-[0_3px_12px_rgba(136,189,242,0.4)] hover:bg-[#6BAAEB] hover:shadow-[0_4px_16px_rgba(136,189,242,0.6)] focus:ring-[#88BDF2] hover:-translate-y-0.5',
  secondary:
    'bg-[#F8FAFC] text-[#0F172A] border border-[#88BDF2]/40 hover:bg-[#88BDF2]/15 focus:ring-[#88BDF2]',
  outline:
    'border border-[#88BDF2] text-[#1E4E8C] hover:bg-[#88BDF2]/10 focus:ring-[#88BDF2]',
  ghost: 'text-[#64748B] hover:bg-[#88BDF2]/10 hover:text-[#1E4E8C] focus:ring-[#88BDF2]',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-900/20 focus:ring-red-500',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-4 py-2 text-sm rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-2xl gap-2',
  lg: 'px-7 py-3.5 text-base rounded-2xl gap-2.5',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, children, className = '', disabled, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`button-sheen inline-flex items-center justify-center font-semibold tracking-[0.01em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {loading && (
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
