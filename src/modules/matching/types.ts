export interface Partnership {
  id: string;
  tutorId: string;
  tuteeId: string;
  subject: import('../participants/types').Subject;
  status: 'active' | 'ended';
}
