import { describe, expect, it } from 'vitest';
import { buildActivityCalendarEvents, localDateKey } from '@/lib/activityCalendar';
import type { ResourceInterestRequest, Resource } from '@/lib/types';

const resource = {
  id: 'resource-1',
  title: 'Cardboard',
  category: 'Cardboard',
  quantity: 12,
  unit: 'kg',
  status: 'AVAILABLE',
  created_at: '2026-10-09T10:30:00.000Z',
} as Resource;

const request = {
  id: 'request-1',
  resourceId: 'resource-2',
  resourceTitle: 'Glass jars',
  providerId: 'provider-1',
  receiverId: 'receiver-1',
  message: 'I can collect these.',
  status: 'ACCEPTED',
  createdAt: '2026-10-10T08:00:00.000Z',
  updatedAt: '2026-10-10T10:00:00.000Z',
} as ResourceInterestRequest;

const secondRequest = {
  ...request,
  id: 'request-2',
  createdAt: '2026-10-11T08:00:00.000Z',
} as ResourceInterestRequest;

describe('activity calendar', () => {
  it('converts dates to local calendar day keys', () => {
    expect(localDateKey(new Date(2026, 9, 10))).toBe('2026-10-10');
  });

  it('includes resource listings and sent requests in chronological order', () => {
    const events = buildActivityCalendarEvents([resource], [request, secondRequest], 'receiver-1');

    expect(events.map(({ id, type }) => [id, type])).toEqual([
      ['listing-resource-1', 'listing'],
      ['request-request-1', 'request'],
      ['request-request-2', 'request'],
    ]);
    expect(events[1].title).toBe('Request sent: Glass jars');
  });
});
