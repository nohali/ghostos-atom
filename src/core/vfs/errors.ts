export type ErrorSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export class AppError extends Error {
  constructor(
    public code: string,
    public severity: ErrorSeverity,
    message: string,
    public cause?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}
