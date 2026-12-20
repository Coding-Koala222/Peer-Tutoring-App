export interface AvailabilityWindow {
  /** Sunday is 0 and Saturday is 6. Times are program-local HH:mm. */
  weekday: number;
  start: string;
  end: string;
}

export interface AvailabilityException {
  date: string;
  /** An empty list means unavailable on this date. */
  windows: { start: string; end: string }[];
}

export function minutesFromTime(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function validateWindows(windows: { start: string; end: string }[]): string | null {
  for (const window of windows) {
    const start = minutesFromTime(window.start);
    const end = minutesFromTime(window.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
      return 'Each window needs a valid end time after its start time.';
  }
  return null;
}
