import { lazy, Suspense } from 'react';
import type { LocationMapProps } from '@/components/LocationMap';

const LocationMap = lazy(() => import('@/components/LocationMap'));

export default function LazyLocationMap(props: LocationMapProps) {
  return (
    <Suspense fallback={<div className="h-[360px] animate-pulse rounded-xl bg-stone-100" aria-label="Loading map" />}>
      <LocationMap {...props} />
    </Suspense>
  );
}
