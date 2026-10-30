import { describe, expect, it } from 'vitest';
import { canDecideResourceRequest, validateResourceInterestInput } from './requestWorkflow';

describe('resource request workflow', () => {
  it('accepts a valid request input', () => {
    expect(
      validateResourceInterestInput({
        resourceId: 'resource-1',
        resourceTitle: 'Cardboard boxes',
        providerId: 'provider-1',
        receiverId: 'receiver-1',
        message: 'We can collect next week.',
      })
    ).toBeNull();
  });

  it('rejects self-requests and overly long messages', () => {
    expect(
      validateResourceInterestInput({
        resourceId: 'resource-1',
        resourceTitle: 'Cardboard boxes',
        providerId: 'user-1',
        receiverId: 'user-1',
      })
    ).toBe('You cannot request your own resource.');

    expect(
      validateResourceInterestInput({
        resourceId: 'resource-1',
        resourceTitle: 'Cardboard boxes',
        providerId: 'provider-1',
        receiverId: 'receiver-1',
        message: 'a'.repeat(2001),
      })
    ).toBe('Request messages must be 2,000 characters or fewer.');
  });

  it('allows a provider decision only while a request is pending', () => {
    expect(canDecideResourceRequest('PENDING')).toBe(true);
    expect(canDecideResourceRequest('ACCEPTED')).toBe(false);
    expect(canDecideResourceRequest('REJECTED')).toBe(false);
    expect(canDecideResourceRequest('CANCELLED')).toBe(false);
  });
});
