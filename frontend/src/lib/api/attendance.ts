import axiosInstance from '@/lib/axios';
const api = axiosInstance;

export interface AttendanceRecord {
  id: string;
  badgeId: string;
  eventId: string;
  participantName: string;
  participantEmail: string;
  specialty?: string;
  laboratoryName?: string;
  checkedInAt: string;
}

export interface AttendanceStats {
  total: number;
  today: number;
  totalBadges: number;
  remaining: number;
}

export interface CheckInResult {
  success: boolean;
  message: string;
  record?: AttendanceRecord;
  participant?: {
    name: string;
    email: string;
    specialty?: string;
    laboratoryName?: string;
    event?: string;
  };
  checkedInAt?: string;
}

export async function checkIn(token: string): Promise<CheckInResult> {
  const { data } = await api.post('/attendance/check-in', { token });
  return data;
}

export async function getAttendanceByEvent(eventId: string): Promise<AttendanceRecord[]> {
  const { data } = await api.get(`/attendance/event/${eventId}`);
  return data.records;
}

export async function getAttendanceStats(eventId: string): Promise<AttendanceStats> {
  const { data } = await api.get(`/attendance/event/${eventId}/stats`);
  return data.stats;
}
