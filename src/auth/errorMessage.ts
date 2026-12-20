import { isApiError } from '@/api/errors';
import { ar } from '@/i18n/ar';

/**
 * Banner text for a failed sign-in / reset request. Every login refusal is a 422 under
 * `email` in the portal's own words (wrong credentials, a pending account, a banned account:
 * API.md, change 28), so that message is shown as it is.
 */
export function authErrorMessage(e: unknown): string {
  if (!isApiError(e)) return ar.common.serverError;
  switch (e.kind) {
    case 'validation':
      return e.fields.email ?? e.message ?? ar.auth.wrongCredentials;
    case 'unauthorized':
      return ar.auth.wrongCredentials;
    case 'throttled':
      return ar.auth.throttled;
    case 'network':
      return ar.offline.title;
    default:
      return ar.common.serverError;
  }
}
