import { Package, Plus, TrendingDown, Recycle, Clock, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Card from '@/components/ui/Card';

export default function ProviderDashboard() {
  return (
    <DashboardLayout
      title="Provider Dashboard"
      subtitle="Manage your surplus listings and track diversion impact."
      icon={Package}
      accent="bg-gradient-to-br from-forest-500 to-forest-700"
      quickActions={[
        { label: 'List new resource', icon: Plus, soon: true },
        { label: 'Active listings', icon: Package, soon: true },
        { label: 'Match requests', icon: Recycle, soon: true },
        { label: 'Impact report', icon: TrendingDown, soon: true },
      ]}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Stats */}
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Waste diverted</p>
            <ArrowUpRight size={16} className="text-forest-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">0 kg</p>
          <p className="text-xs text-stone-400 mt-1">All time</p>
        </Card>

        {/* Module placeholder */}
        <Card className="p-8 lg:col-span-2 flex flex-col items-center justify-center text-center min-h-[280px] border-dashed">
          <div className="w-14 h-14 rounded-2xl bg-forest-50 flex items-center justify-center mb-4">
            <Clock className="text-forest-600" size={26} />
          </div>
          <h3 className="font-display font-bold text-lg text-stone-800 mb-1">Resource listings — coming in Module 2</h3>
          <p className="text-sm text-stone-500 max-w-md">
            You'll be able to post surplus materials, browse AI-matched receivers, and track every
            completed exchange right here.
          </p>
        </Card>

        <Card className="p-6 lg:col-span-3">
          <h3 className="font-display font-bold text-stone-800 mb-4">Recent activity</h3>
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-stone-400">No activity yet. Your resource exchanges will appear here.</p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
