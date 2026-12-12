/**
 * Application error with an HTTP status code.
 * Services throw AppError for expected business failures; the central error
 * handler turns it into a clean JSON response.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
