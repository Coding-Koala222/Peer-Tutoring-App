import type { AvailabilityWindow } from './types';

export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatTime(time: string): string {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function formatAvailability(windows: AvailabilityWindow[]): string {
  if (!windows.length) return 'No weekly availability';
  return [...windows].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))
    .map((w) => `${weekdays[w.weekday].slice(0, 3)} ${formatTime(w.start)}–${formatTime(w.end)}`).join(' · ');
}
