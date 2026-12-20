import type { Person } from '../modules/participants/types';

export function Avatar({ person, large = false }: { person: Person; large?: boolean }) {
  return <span aria-hidden="true" className={`avatar ${person.color} ${large ? 'avatar-large' : ''}`}>
    {person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
  </span>;
}
