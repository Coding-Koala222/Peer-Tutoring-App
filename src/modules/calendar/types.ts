// Calendar export and synchronization are planned for Phase 4.
export interface CalendarLink {
  sessionId: string;
  externalEventId: string;
  status: 'pending' | 'synced' | 'failed';
}
