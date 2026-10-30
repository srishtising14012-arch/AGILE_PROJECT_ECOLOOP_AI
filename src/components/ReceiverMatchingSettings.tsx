import { useEffect, useState } from 'react';
import { AlertCircle, MapPin, Save } from 'lucide-react';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import LocationMap from '@/components/LazyLocationMap';
import type { ResourceLocation } from '@/lib/location';
import {
  getReceiverMatchingPreferences,
  saveReceiverMatchingPreferences,
  type ReceiverMatchingPreferences,
} from '@/lib/matchingService';
import type { ResourceCategory, ResourceCondition } from '@/lib/types';

const MATERIALS: ResourceCategory[] = [
  'Plastic', 'Paper', 'Cardboard', 'Glass', 'Metal', 'Food Waste', 'Garden Waste',
  'E-Waste', 'Batteries', 'Furniture', 'Clothes/Textiles', 'Books', 'Appliances', 'Other',
];
const CONDITIONS: ResourceCondition[] = [
  'New', 'Good', 'Used - Reusable', 'Damaged', 'For Recycling', 'For Disposal',
];
const METHODS = ['Reuse', 'Recycle', 'Upcycle', 'Compost', 'Repair', 'Donate', 'Dispose safely'];
type PreferenceList = 'acceptsMaterials' | 'acceptsConditions' | 'recoveryMethods' | 'safetyApprovedMaterials';

const defaultFrom = new Date().toISOString().slice(0, 10);
const defaultUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default function ReceiverMatchingSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [preferences, setPreferences] = useState<ReceiverMatchingPreferences | null>(null);
  const [location, setLocation] = useState<ResourceLocation | null>(null);
  const [form, setForm] = useState({
    acceptsMaterials: [] as string[],
    acceptsConditions: [] as string[],
    recoveryMethods: [] as string[],
    safetyApprovedMaterials: [] as string[],
    maxCapacity: '',
    capacityUnit: 'kg',
    maxDistanceKm: '25',
    availabilityFrom: defaultFrom,
    availabilityUntil: defaultUntil,
  });

  useEffect(() => {
    let mounted = true;
    getReceiverMatchingPreferences()
      .then((current) => {
        if (!mounted || !current) return;
        setPreferences(current);
        setForm({
          acceptsMaterials: current.acceptsMaterials,
          acceptsConditions: current.acceptsConditions,
          recoveryMethods: current.recoveryMethods,
          safetyApprovedMaterials: current.safetyApprovedMaterials ?? [],
          maxCapacity: String(current.maxCapacity),
          capacityUnit: current.capacityUnit,
          maxDistanceKm: String(current.maxDistanceKm),
          availabilityFrom: current.availabilityFrom.slice(0, 10),
          availabilityUntil: current.availabilityUntil.slice(0, 10),
        });
        setLocation({
          address: current.address,
          latitude: current.latitude,
          longitude: current.longitude,
        });
      })
      .catch((reason: unknown) => {
        if (mounted) setError(reason instanceof Error ? reason.message : 'Unable to load match preferences.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const toggle = (field: PreferenceList, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].includes(value)
        ? current[field].filter((item) => item !== value)
        : [...current[field], value],
    }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!location) {
      setError('Select your collection location on the map.');
      return;
    }
    setSaving(true);
    try {
      await saveReceiverMatchingPreferences({
        ...form,
        maxCapacity: Number(form.maxCapacity),
        maxDistanceKm: Number(form.maxDistanceKm),
        availabilityFrom: new Date(`${form.availabilityFrom}T00:00:00.000Z`).toISOString(),
        availabilityUntil: new Date(`${form.availabilityUntil}T23:59:59.999Z`).toISOString(),
        latitude: location.latitude,
        longitude: location.longitude,
        address: location.address,
      });
      const current = await getReceiverMatchingPreferences();
      setPreferences(current);
      setSuccess('Private matching preferences saved. Your location is only used for matching.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save matching preferences.');
    } finally {
      setSaving(false);
    }
  };

  const choiceGroup = (title: string, field: PreferenceList, values: string[]) => (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-stone-800">{title}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {values.map((value) => (
          <label key={value} className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={form[field].includes(value)}
              onChange={() => toggle(field, value)}
            />
            {value}
          </label>
        ))}
      </div>
    </fieldset>
  );

  if (loading) return <Card className="p-6 text-stone-600">Loading private matching preferences…</Card>;

  return (
    <Card className="mt-6 p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="font-display text-xl font-bold text-stone-900">Smart Match Preferences</h2>
        <p className="mt-1 text-sm text-stone-600">
          Declare what your organization can accept. Preferences and exact collection coordinates are private to your account and the matching service.
        </p>
        {preferences?.verificationStatus && (
          <p className="mt-2 text-xs text-stone-500">
            Seeker verification is based on your verified EcoLoop email account.
          </p>
        )}
      </div>
      {error && <Alert type="error" message={error} className="mb-4" />}
      {success && <Alert type="success" message={success} className="mb-4" />}

      <form onSubmit={save} className="space-y-6">
        {choiceGroup('Accepted materials *', 'acceptsMaterials', MATERIALS)}
        {choiceGroup('Accepted conditions *', 'acceptsConditions', CONDITIONS)}
        {choiceGroup('Recovery capabilities *', 'recoveryMethods', METHODS)}
        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">
            <AlertCircle size={16} /> Safety approvals (required for batteries and e-waste)
          </legend>
          <div className="flex flex-wrap gap-3">
            {['Batteries', 'E-Waste'].map((material) => (
              <label key={material} className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                <input
                  type="checkbox"
                  checked={form.safetyApprovedMaterials.includes(material)}
                  onChange={() => toggle('safetyApprovedMaterials', material)}
                />
                {material}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Maximum available capacity *"
            type="number"
            min="0.01"
            step="any"
            value={form.maxCapacity}
            onChange={(event) => setForm((current) => ({ ...current, maxCapacity: event.target.value }))}
            required
          />
          <div>
            <label htmlFor="matching-capacity-unit" className="mb-1 block text-sm font-medium text-stone-700">Capacity unit *</label>
            <select
              id="matching-capacity-unit"
              value={form.capacityUnit}
              onChange={(event) => setForm((current) => ({ ...current, capacityUnit: event.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm"
            >
              {['kg', 'grams', 'litres', 'pieces', 'units'].map((unit) => <option key={unit}>{unit}</option>)}
            </select>
          </div>
          <Input
            label="Maximum collection distance (km) *"
            type="number"
            min="0.1"
            max="1000"
            step="any"
            value={form.maxDistanceKm}
            onChange={(event) => setForm((current) => ({ ...current, maxDistanceKm: event.target.value }))}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Available from *"
            type="date"
            value={form.availabilityFrom}
            onChange={(event) => setForm((current) => ({ ...current, availabilityFrom: event.target.value }))}
            required
          />
          <Input
            label="Available until *"
            type="date"
            value={form.availabilityUntil}
            onChange={(event) => setForm((current) => ({ ...current, availabilityUntil: event.target.value }))}
            required
          />
        </div>

        <div>
          <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-stone-800">
            <MapPin size={16} /> Collection area * (exact point stays private)
          </h3>
          <LocationMap value={location} onChange={setLocation} />
        </div>

        <Button
          type="submit"
          disabled={saving || form.acceptsMaterials.length === 0 || form.acceptsConditions.length === 0 || form.recoveryMethods.length === 0}
          className="bg-forest-700 text-white hover:bg-forest-800"
        >
          <Save size={16} /> {saving ? 'Saving preferences…' : 'Save Smart Match Preferences'}
        </Button>
      </form>
    </Card>
  );
}
