import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'Cannot reach the server. Check that the backend is running on port 8080 and that CORS allows http://localhost:4200.';
  }

  const body = err.error;

  // Plain text error from the server
  if (typeof body === 'string' && body.trim() && !body.trim().startsWith('<') && body.length < 300) {
    return body;
  }

  if (body && typeof body === 'object') {
    // Field-level validation errors, e.g. { "errors": { "email": "must be a valid email" } }
    if (body.errors && typeof body.errors === 'object') {
      const items: string[] = Array.isArray(body.errors)
        ? body.errors.map((e: any) => (typeof e === 'string' ? e : e.defaultMessage ?? e.message ?? ''))
        : Object.entries(body.errors).map(([field, msg]) => `${field}: ${msg}`);
      const text = items.filter(Boolean).join('; ');
      if (text) {
        return body.message ? `${body.message}: ${text}` : text;
      }
    }
    if (typeof body.message === 'string' && body.message) {
      return body.message;
    }
    if (typeof body.error === 'string' && body.error) {
      return body.error;
    }
  }

  return `Request failed (status ${err.status}).`;
}