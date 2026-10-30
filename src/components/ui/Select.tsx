import { type SelectHTMLAttributes, forwardRef, type ReactNode } from 'react';

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: string;
  error?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  children?: ReactNode;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, required, options, placeholder, className = '', id, children, ...props }, ref) => {
    const selectId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-semibold text-stone-800 mb-1.5">
            {label}
            {required && <span className="text-[#2D72C4] ml-0.5">*</span>}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`w-full rounded-xl border border-[#88BDF2]/60 bg-white px-4 py-3 text-sm text-[#0F172A] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#88BDF2]/40 focus:border-[#88BDF2] appearance-none bg-no-repeat ${
            error ? 'border-red-400 focus:ring-red-500/40 focus:border-red-500' : ''
          } ${className}`}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%232D72C4' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' viewBox='0 0 24 24'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")",
            backgroundPosition: 'right 1rem center',
            backgroundSize: '16px',
            paddingRight: '2.75rem',
          }}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options ? (
            options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          ) : (
            children
          )}
        </select>
        {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
export default Select;
