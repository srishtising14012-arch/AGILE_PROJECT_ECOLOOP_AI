import { type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

type AlertType = 'error' | 'success' | 'info';

interface AlertProps {
  type?: AlertType;
  message: string;
  className?: string;
}

const config: Record<AlertType, { icon: typeof Info; classes: string; iconColor: string }> = {
  error: { icon: AlertCircle, classes: 'bg-red-50 border-red-200 text-red-800', iconColor: 'text-red-500' },
  success: { icon: CheckCircle2, classes: 'bg-forest-50 border-forest-200 text-forest-800', iconColor: 'text-forest-600' },
  info: { icon: Info, classes: 'bg-sage-50 border-sage-200 text-sage-800', iconColor: 'text-sage-600' },
};

export default function Alert({ type = 'error', message, className = '' }: AlertProps) {
  const { icon: Icon, classes, iconColor } = config[type];
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm animate-fade-in ${classes} ${className}`}>
      <Icon size={18} className={`mt-0.5 shrink-0 ${iconColor}`} />
      <span className="font-medium leading-snug">{message}</span>
    </div>
  );
}
