import { type HTMLAttributes, type ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export default function Card({ children, className = '', ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-white border border-stone-200/80 shadow-sm shadow-stone-200/50 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
