import { isRecord } from './isRecord';

/*** Validate one serialized picker state. */
export function isRepositoryColorState(value: unknown): value is {
  readonly defaultColor: string;
  readonly primaryColor: string;
  readonly dialogOpen?: boolean;
  readonly harmony?: string;
  readonly popoverOpen?: boolean;
  readonly tone?: string;
} {
  return (
    isRecord(value) &&
    typeof value.defaultColor === 'string' &&
    typeof value.primaryColor === 'string'
  );
}
