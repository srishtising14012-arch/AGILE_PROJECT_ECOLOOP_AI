import { Shield, Users, BarChart3, Flag, Clock, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Card from '@/components/ui/Card';

export default function AdminDashboard() {
  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform oversight, user management, and system health."
      icon={Shield}
      accent="bg-gradient-to-br from-amber-500 to-amber-700"
      quickActions={[
        { label: 'User management', icon: Users, soon: true },
        { label: 'Platform metrics', icon: BarChart3, soon: true },
        { label: 'Reports & flags', icon: Flag, soon: true },
        { label: 'System settings', icon: Shield, soon: true },
      ]}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Total users</p>
            <ArrowUpRight size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">0</p>
          <p className="text-xs text-stone-400 mt-1">Registered members</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Active loops</p>
            <ArrowUpRight size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">0</p>
          <p className="text-xs text-stone-400 mt-1">In progress</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Pending reports</p>
            <ArrowUpRight size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">0</p>
          <p className="text-xs text-stone-400 mt-1">Awaiting review</p>
        </Card>

        <Card className="p-8 lg:col-span-3 flex flex-col items-center justify-center text-center min-h-[260px] border-dashed">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
            <Clock className="text-amber-600" size={26} />
          </div>
          <h3 className="font-display font-bold text-lg text-stone-800 mb-1">Admin tools — coming in Module 2</h3>
          <p className="text-sm text-stone-500 max-w-md">
            User management, platform-wide metrics, content moderation, and system configuration
            will be available here.
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
}
