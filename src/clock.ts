export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

export class FixedClock implements Clock {
  private readonly instant: Date;

  constructor(value: string | Date) {
    const instant = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    if (Number.isNaN(instant.getTime())) {
      throw new Error("ATLAS_FIXED_NOW must be a valid ISO timestamp.");
    }
    this.instant = instant;
  }

  now(): Date {
    return new Date(this.instant.getTime());
  }
}

export function createClock(fixedNow?: string): Clock {
  return fixedNow ? new FixedClock(fixedNow) : new SystemClock();
}

export function toTimestamp(value: Date): string {
  return value.toISOString();
}
