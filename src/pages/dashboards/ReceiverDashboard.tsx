import { Search, Leaf, Package, Heart, Clock, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Card from '@/components/ui/Card';

export default function ReceiverDashboard() {
  return (
    <DashboardLayout
      title="Receiver Dashboard"
      subtitle="Discover available resources and manage your requests."
      icon={Leaf}
      accent="bg-gradient-to-br from-sage-500 to-sage-700"
      quickActions={[
        { label: 'Browse resources', icon: Search, soon: true },
        { label: 'Saved items', icon: Heart, soon: true },
        { label: 'My requests', icon: Package, soon: true },
        { label: 'Suppliers', icon: Leaf, soon: true },
      ]}
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Resources sourced</p>
            <ArrowUpRight size={16} className="text-sage-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">0</p>
          <p className="text-xs text-stone-400 mt-1">All time</p>
        </Card>

        <Card className="p-8 lg:col-span-2 flex flex-col items-center justify-center text-center min-h-[280px] border-dashed">
          <div className="w-14 h-14 rounded-2xl bg-sage-50 flex items-center justify-center mb-4">
            <Clock className="text-sage-600" size={26} />
          </div>
          <h3 className="font-display font-bold text-lg text-stone-800 mb-1">Resource marketplace — coming in Module 2</h3>
          <p className="text-sm text-stone-500 max-w-md">
            You'll be able to browse AI-matched surplus listings, save favorites, and request
            materials from providers across your region.
          </p>
        </Card>

        <Card className="p-6 lg:col-span-3">
          <h3 className="font-display font-bold text-stone-800 mb-4">Recommended for you</h3>
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-stone-400">No recommendations yet. Once you set your needs, matches will appear here.</p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
