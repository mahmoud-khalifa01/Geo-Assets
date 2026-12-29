export interface Problem {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  fields?: Record<string, string>;
  retryAfterSeconds?: number;
}

export const HttpStatus = {
  OK: 200,
  Created: 201,
  NoContent: 204,
  BadRequest: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  Conflict: 409,
  ValidationError: 422,
  TooManyRequests: 429,
  AccountLocked: 423,
  ImageTypeNotAllowed: 415,
  ImageTooLarge: 413,
  ServerError: 500,
  ServiceUnavailable: 503,
} as const;
