export type Role = 'tutor' | 'tutee' | 'project-manager';
export type Subject = 'Mathematics' | 'Biology' | 'Writing' | 'Chemistry' | 'History';

export interface Person {
  id: string;
  name: string;
  roles: Role[];
  offers: Subject[];
  needs: Subject[];
  availability: AvailabilityWindow[];
  exceptions: AvailabilityException[];
  active: boolean;
  color: string;
}

export const roleLabels: Record<Role, string> = {
  tutor: 'Tutor',
  tutee: 'Tutee',
  'project-manager': 'Project Manager',
};

export function selectRole(person: Person, requested?: Role): Role {
  if (requested && person.roles.includes(requested)) return requested;
  return person.roles[0];
}
import type { AvailabilityException, AvailabilityWindow } from '../availability/types';

