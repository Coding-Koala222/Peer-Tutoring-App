import type { Person } from '../modules/participants/types';
import type { Partnership } from '../modules/matching/types';
import type { SessionChangeRequest, SessionResponse, SessionSeries, TutoringSession } from '../modules/scheduling/types';

export interface Workspace {
  people: Person[];
  partnerships: Partnership[];
  sessions: TutoringSession[];
  changeRequests: SessionChangeRequest[];
  series: SessionSeries[];
  reminderPreferences: Record<string, number | null>;
  sessionResponses: SessionResponse[];
  demoResetAvailable?: boolean;
}
