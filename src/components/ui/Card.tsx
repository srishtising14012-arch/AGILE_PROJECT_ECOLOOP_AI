import { type HTMLAttributes, type ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export default function Card({ children, className = '', ...props }: CardProps) {
  return (
    <div
      className={`glass-panel rounded-2xl shadow-[0_4px_20px_rgba(136,189,242,0.15)] border border-[#88BDF2]/30 bg-white text-stone-900 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
