export interface CreateResourceInterestInput {
  resourceId: string;
  resourceTitle: string;
  providerId: string;
  receiverId: string;
  message?: string;
}

export function validateResourceInterestInput(input: CreateResourceInterestInput): string | null {
  if (!input.resourceId || !input.providerId || !input.receiverId) {
    return 'A valid resource request is required.';
  }
  if (input.providerId === input.receiverId) {
    return 'You cannot request your own resource.';
  }
  if (!input.resourceTitle.trim()) return 'Resource title is required.';
  if ((input.message?.trim().length ?? 0) > 2000) {
    return 'Request messages must be 2,000 characters or fewer.';
  }
  return null;
}

export function canDecideResourceRequest(status: unknown): boolean {
  return status === 'PENDING';
}
