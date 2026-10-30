import { useEffect, useState } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L, { type LeafletMouseEvent, type Marker as LeafletMarker } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  geocodeAddress,
  getCurrentPosition,
  isValidCoordinates,
  reverseGeocode,
  type Coordinates,
  type ResourceLocation,
} from '@/lib/location';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];

const resourceIcon = L.divIcon({
  className: 'ecoloop-map-marker',
  html: '<span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export interface MapResource {
  id: string;
  title: string;
  category: string;
  city: string;
  latitude: number;
  longitude: number;
}

export interface LocationMapProps {
  value?: ResourceLocation | null;
  onChange?: (location: ResourceLocation) => void;
  resources?: MapResource[];
  currentLocation?: Coordinates | null;
  selectedResourceId?: string | null;
  onSelectResource?: (resourceId: string) => void;
  markerInfo?: { title: string; category: string; city: string };
  height?: string;
}

function MapClickHandler({ onSelect }: { onSelect: (point: Coordinates) => void }) {
  useMapEvents({
    click(event: LeafletMouseEvent) {
      onSelect({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

function MapViewport({ point }: { point: Coordinates | null }) {
  const map = useMap();
  useEffect(() => {
    if (point && isValidCoordinates(point)) {
      map.flyTo([point.latitude, point.longitude], Math.max(map.getZoom(), 14));
    }
  }, [map, point]);
  return null;
}

function LocationMarker({
  value,
  onMove,
  editable,
  markerInfo,
}: {
  value: ResourceLocation;
  onMove?: (point: Coordinates) => void;
  editable: boolean;
  markerInfo?: { title: string; category: string; city: string };
}) {
  const markerRef = (marker: LeafletMarker | null) => {
    if (!editable || !onMove) return;
    if (!marker) return;
    marker.off('dragend');
    marker.on('dragend', () => {
      const position = marker.getLatLng();
      onMove({ latitude: position.lat, longitude: position.lng });
    });
  };

  return (
    <Marker
      ref={markerRef}
      position={[value.latitude, value.longitude]}
      draggable={editable}
      icon={resourceIcon}
    >
      <Popup>
        {markerInfo ? (
          <>
            <strong>{markerInfo.title}</strong>
            <br />
            {markerInfo.category} · {markerInfo.city}
          </>
        ) : (
          'Drag this marker or click the map to adjust the pickup location.'
        )}
      </Popup>
    </Marker>
  );
}

export default function LocationMap({
  value = null,
  onChange,
  resources = [],
  currentLocation = null,
  selectedResourceId = null,
  onSelectResource,
  markerInfo,
  height = '360px',
}: LocationMapProps) {
  const [searchText, setSearchText] = useState(value?.address ?? '');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (value) setSearchText(value.address);
  }, [value]);

  const setPoint = async (point: Coordinates, address?: string) => {
    if (!onChange || !isValidCoordinates(point)) return;
    setMapError(null);
    try {
      const resolvedAddress = address ?? (await reverseGeocode(point));
      setSearchText(resolvedAddress);
      onChange({ ...point, address: resolvedAddress });
    } catch (error) {
      setMapError(error instanceof Error ? error.message : 'Could not resolve this location.');
      if (address) onChange({ ...point, address });
    }
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    setSearching(true);
    setMapError(null);
    try {
      const result = await geocodeAddress(searchText);
      setSearchText(result.address);
      onChange?.(result);
    } catch (error) {
      setMapError(error instanceof Error ? error.message : 'Address search failed.');
    } finally {
      setSearching(false);
    }
  };

  const handleLocate = async () => {
    setLocating(true);
    setMapError(null);
    try {
      const point = await getCurrentPosition();
      await setPoint(point);
    } catch (error) {
      setMapError(error instanceof Error ? error.message : 'Could not determine your location.');
    } finally {
      setLocating(false);
    }
  };

  const hasResources = resources.length > 0;
  const center = value
    ? [value.latitude, value.longitude] as [number, number]
    : currentLocation
      ? [currentLocation.latitude, currentLocation.longitude] as [number, number]
      : hasResources
        ? [resources[0].latitude, resources[0].longitude] as [number, number]
        : DEFAULT_CENTER;
  const viewportPoint = value ?? currentLocation ?? (
    resources.length > 0
      ? { latitude: resources[0].latitude, longitude: resources[0].longitude }
      : null
  );

  return (
    <div className="space-y-3">
      {onChange && (
        <>
          <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search an address or landmark"
              aria-label="Search an address or landmark"
              disabled={searching}
            />
            <Button type="submit" disabled={searching || !searchText.trim()}>
              {searching ? 'Searching...' : 'Search'}
            </Button>
          </form>
          <Button type="button" onClick={handleLocate} disabled={locating}>
            {locating ? 'Finding location...' : 'Use My Current Location'}
          </Button>
        </>
      )}

      {mapError && <p role="alert" className="text-sm text-red-700">{mapError}</p>}

      <MapContainer
        center={center}
        zoom={value || currentLocation || hasResources ? 13 : 5}
        scrollWheelZoom
        style={{ height, width: '100%', borderRadius: '0.75rem' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewport point={viewportPoint} />
        {onChange && (
          <>
            <MapClickHandler onSelect={(point) => void setPoint(point)} />
          </>
        )}
        {value && (
          <LocationMarker
            value={value}
            editable={Boolean(onChange)}
            onMove={(point) => void setPoint(point)}
            markerInfo={markerInfo}
          />
        )}
        {currentLocation && (
          <Marker position={[currentLocation.latitude, currentLocation.longitude]}>
            <Popup>Your current location</Popup>
          </Marker>
        )}
        {resources.map((resource) => (
          <Marker
            key={resource.id}
            position={[resource.latitude, resource.longitude]}
            icon={resourceIcon}
            eventHandlers={{ click: () => onSelectResource?.(resource.id) }}
          >
            <Popup>
              <strong>{resource.title}</strong>
              <br />
              {resource.category} · {resource.city}
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {onChange && (
        <p className="text-xs text-stone-600">
          {value
            ? `Selected: ${value.address} (${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)})`
            : 'Search for an address, use your location, or click the map to choose a pickup point.'}
        </p>
      )}
      {selectedResourceId && (
        <span className="sr-only" aria-live="polite">Selected resource {selectedResourceId}</span>
      )}
    </div>
  );
}
