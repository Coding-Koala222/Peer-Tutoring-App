export interface TutoringSession {
  id: string;
  partnershipId: string;
  startsAt: string;
  durationMinutes: number;
  location: string;
  status?: 'scheduled' | 'cancelled';
  seriesId?: string;
  occurrenceIndex?: number;
  isException?: boolean;
  meetingUrl?: string;
}

export interface SessionResponse {
  sessionId: string;
  personId: string;
  attendance: 'attending' | 'unavailable' | null;
  meetRequested: boolean;
}

export interface SessionSeries {
  id: string;
  partnershipId: string;
  intervalWeeks: number;
}

export interface SessionChangeRequest {
  id: string;
  sessionId: string;
  personId: string;
  kind: 'cancel' | 'reschedule';
  startsAt?: string;
  status: 'pending' | 'approved' | 'declined';
}
