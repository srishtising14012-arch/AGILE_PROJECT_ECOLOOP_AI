import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Users,
  BarChart3,
  Package,
  CheckCircle2,
  ArrowUpRight,
  RefreshCw,
  Search,
  CalendarDays,
  Trophy,
} from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface AdminStats {
  totalUsers: number;
  totalResources: number;
  activeListings: number;
  completedExchanges: number;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalResources: 0,
    activeListings: 0,
    completedExchanges: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [profilesSnap, resourcesSnap] = await Promise.all([
        getDocs(collection(db, 'profiles')).catch(() => ({ size: 0, docs: [] })),
        getDocs(collection(db, 'resources')).catch(() => ({ size: 0, docs: [] })),
      ]);

      const resources = resourcesSnap.docs.map((doc) => doc.data());
      const active = resources.filter((r) => r.status === 'AVAILABLE' || r.status === 'MATCHED').length;
      const completed = resources.filter((r) => r.status === 'COMPLETED' || r.status === 'COLLECTED').length;

      setStats({
        totalUsers: profilesSnap.size,
        totalResources: resourcesSnap.size,
        activeListings: active,
        completedExchanges: completed,
      });
    } catch (err) {
      console.warn('Could not fetch admin statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStats();
  }, []);

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform oversight, user management, and system health."
      icon={Shield}
      accent="bg-gradient-to-br from-amber-500 to-amber-700"
      quickActions={[
        { label: 'Browse marketplace', icon: Search, soon: false, onClick: () => navigate('/receiver/discover') },
        { label: 'Activity calendar', icon: CalendarDays, soon: false, onClick: () => navigate('/activity-calendar') },
        { label: 'Eco Impact & ESG', icon: Trophy, soon: false, onClick: () => navigate('/impact') },
        { label: 'VIT Campus Access', icon: Users, soon: false, onClick: () => navigate('/vit/access') },
      ]}
    >
      <div className="grid lg:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Registered Users</p>
            <Users size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">{loading ? '…' : stats.totalUsers}</p>
          <p className="text-xs text-stone-400 mt-1">Platform members</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Total Resources</p>
            <Package size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">{loading ? '…' : stats.totalResources}</p>
          <p className="text-xs text-stone-400 mt-1">Cataloged to date</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Active Loops</p>
            <ArrowUpRight size={16} className="text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">{loading ? '…' : stats.activeListings}</p>
          <p className="text-xs text-stone-400 mt-1">Available or matched</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-stone-500">Completed Exchanges</p>
            <CheckCircle2 size={16} className="text-green-500" />
          </div>
          <p className="text-3xl font-extrabold text-stone-900">{loading ? '…' : stats.completedExchanges}</p>
          <p className="text-xs text-stone-400 mt-1">Recovered materials</p>
        </Card>
      </div>

      <Card className="p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display font-bold text-lg text-stone-800">System Overview & Monitoring</h3>
            <p className="text-sm text-stone-500">
              Live status across authentication, AI classification, explainable matching, and pickup optimization.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchStats()}
            loading={loading}
          >
            <RefreshCw size={14} /> Refresh metrics
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">Auth & Profile Service</h4>
            </div>
            <p className="text-xs text-stone-500">Dual-role role-based access control with email verification.</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">Explainable AI Matching</h4>
            </div>
            <p className="text-xs text-stone-500">Multi-factor 100-point scoring algorithm with lock management.</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">Route & Pickup Planner</h4>
            </div>
            <p className="text-xs text-stone-500">OpenRouteService routing with capacity and stop constraints.</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">Gamification & Missions</h4>
            </div>
            <p className="text-xs text-stone-500">Points ledger, levels, weekly missions, and privacy-first leaderboards.</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">VIT Vellore Campus</h4>
            </div>
            <p className="text-xs text-stone-500">Institutional campus network with @vitstudent.ac.in Google verification.</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <h4 className="text-sm font-semibold text-stone-800">Activity Calendar</h4>
            </div>
            <p className="text-xs text-stone-500">Interactive calendar combining listing lifecycle and request handovers.</p>
          </div>
        </div>
      </Card>
    </DashboardLayout>
  );
}
