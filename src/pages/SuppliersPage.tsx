import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, LoaderCircle, MapPin, Recycle, Search } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { getSuppliers, type Supplier } from '@/lib/supplierService';

export default function SuppliersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getSuppliers(user?.id)
      .then((result) => { if (active) setSuppliers(result); })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load suppliers.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  const filtered = suppliers.filter((supplier) => (
    `${supplier.name} ${supplier.organizationName ?? ''} ${supplier.organizationType ?? ''} ${supplier.city ?? ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  ));

  return (
    <div className="flex min-h-screen flex-col bg-white text-stone-900 mesh-pattern">
      <Navbar />
      <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/receiver/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:text-forest-800">
          <ArrowLeft size={17} /> Seeker Dashboard
        </Link>
        <header className="mb-6">
          <h1 className="flex items-center gap-3 font-display text-3xl font-extrabold text-stone-900"><Building2 className="text-sage-700" /> Suppliers</h1>
          <p className="mt-2 text-sm text-stone-600">Find active EcoLoop listers and explore their available resources.</p>
        </header>
        <div className="mb-6 max-w-xl">
          <Input aria-label="Search suppliers" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by lister, organization, or city" icon={<Search size={17} />} />
        </div>
        {error && <Alert type="error" message={error} className="mb-5" />}
        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-stone-500"><LoaderCircle className="mr-2 animate-spin" /> Loading suppliers…</div>
        ) : filtered.length === 0 ? (
          <Card className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
            <Building2 size={36} className="text-sage-300" />
            <h2 className="mt-3 font-display text-xl font-bold text-stone-900">{search ? 'No suppliers match your search' : 'No suppliers available yet'}</h2>
            <p className="mt-2 text-sm text-stone-500">{search ? 'Try another name, organization, or city.' : 'Active listers will appear here when they join EcoLoop.'}</p>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((supplier) => (
              <Card key={supplier.id} className="flex flex-col p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
                    {supplier.organizationName ? <Building2 size={23} /> : <Recycle size={23} />}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold text-stone-900">{supplier.organizationName || supplier.name}</h2>
                    {supplier.organizationName && <p className="mt-0.5 text-sm text-stone-600">{supplier.name}</p>}
                    {supplier.organizationType && <p className="mt-1 text-xs text-stone-500">{supplier.organizationType}</p>}
                  </div>
                </div>
                {supplier.city && <p className="mt-4 flex items-center gap-1.5 text-sm text-stone-600"><MapPin size={15} />{supplier.city}</p>}
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3">
                  <div><p className="text-xs text-stone-500">Recovered</p><p className="mt-1 font-bold text-stone-800">{supplier.recovered}</p></div>
                  <div><p className="text-xs text-stone-500">Successful exchanges</p><p className="mt-1 font-bold text-stone-800">{supplier.exchanges}</p></div>
                </div>
                <Button className="mt-5 w-full bg-sage-600 text-white hover:bg-sage-700" onClick={() => navigate(`/receiver/discover?supplier=${encodeURIComponent(supplier.id)}`)}>
                  View available resources
                </Button>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
