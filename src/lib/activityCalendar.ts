import type { ResourceInterestRequest, Resource } from '@/lib/types';

export type ActivityCalendarEventType = 'listing' | 'request';

export interface ActivityCalendarEvent {
  id: string;
  title: string;
  date: Date;
  type: ActivityCalendarEventType;
  details: string;
}

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildActivityCalendarEvents(
  resources: Resource[],
  requests: ResourceInterestRequest[],
  userId: string
): ActivityCalendarEvent[] {
  const listingEvents = resources.flatMap((resource) => {
    const date = parseDate(resource.created_at);
    if (!date) return [];
    return [{
      id: `listing-${resource.id}`,
      title: `Resource listed: ${resource.title}`,
      date,
      type: 'listing' as const,
      details: `${resource.category} · ${resource.quantity} ${resource.unit} · ${resource.status}`,
    }];
  });

  const requestEvents = requests.flatMap((request) => {
    const date = parseDate(request.createdAt);
    if (!date) return [];
    return [{
      id: `request-${request.id}`,
      title: `${request.receiverId === userId ? 'Request sent' : 'Request received'}: ${request.resourceTitle}`,
      date,
      type: 'request' as const,
      details: `Request ${request.status.toLowerCase()}`,
    }];
  });

  return [...listingEvents, ...requestEvents].sort(
    (left, right) => left.date.getTime() - right.date.getTime()
  );
}
