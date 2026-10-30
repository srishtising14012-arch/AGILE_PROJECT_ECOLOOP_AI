import { useEffect } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { PickupTrip } from '@/lib/pickupTripService';

const startIcon = L.divIcon({
  className: 'pickup-route-start',
  html: '<span>S</span>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function numberIcon(number: number, status: string) {
  return L.divIcon({
    className: `pickup-route-stop pickup-route-stop-${status.toLowerCase()}`,
    html: `<span>${number}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function RouteViewport({ trip }: { trip: PickupTrip }) {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds(
      [
        ...trip.routeGeometry.coordinates.map(({ latitude, longitude }) => [latitude, longitude] as [number, number]),
        ...trip.stops.map((stop) => [stop.latitude, stop.longitude] as [number, number]),
      ]
    );
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 });
  }, [map, trip.routeGeometry.coordinates, trip.stops]);
  return null;
}

export default function PickupRouteMap({ trip, height = '420px' }: {
  trip: PickupTrip;
  height?: string;
}) {
  const path = trip.routeGeometry.coordinates.map(
    ({ latitude, longitude }) => [latitude, longitude] as [number, number]
  );
  return (
    <MapContainer
      center={[trip.startingLocation.latitude, trip.startingLocation.longitude]}
      zoom={11}
      scrollWheelZoom
      style={{ width: '100%', height, borderRadius: '0.75rem' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RouteViewport trip={trip} />
      <Polyline positions={path} pathOptions={{ color: 'var(--primary)', weight: 5, opacity: 0.8 }} />
      <Marker
        position={[trip.startingLocation.latitude, trip.startingLocation.longitude]}
        icon={startIcon}
      >
        <Popup><strong>Start</strong><br />{trip.startingLocation.address}</Popup>
      </Marker>
      {trip.stops.map((stop) => (
        <Marker
          key={stop.resourceId}
          position={[stop.latitude, stop.longitude]}
          icon={numberIcon(stop.stopNumber, stop.status)}
        >
          <Popup>
            <strong>{stop.stopNumber}. {stop.title}</strong>
            <br />{stop.category} · {stop.quantity} {stop.unit}
            <br />{stop.address}
            <br />{stop.status} · ETA {new Date(stop.estimatedArrival).toLocaleString()}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
