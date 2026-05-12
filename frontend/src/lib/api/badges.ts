import axiosInstance from '@/lib/axios';
const api = axiosInstance;

export interface Badge {
  id: string;
  badgeId: string;
  participantName: string;
  participantEmail: string;
  specialty?: string;
  laboratoryName?: string;
  eventId: string;
  issuedAt: string;
  emailedAt?: string;
}

export async function generateBadgeForRegistration(registrationId: string): Promise<Badge> {
  const { data } = await api.post(`/badges/generate/registration/${registrationId}`);
  return data.badge;
}

export async function generateBadgeForSponsorship(priseEnChargeId: string): Promise<Badge> {
  const { data } = await api.post(`/badges/generate/sponsorship/${priseEnChargeId}`);
  return data.badge;
}

export async function getBadgesByEvent(eventId: string): Promise<Badge[]> {
  const { data } = await api.get(`/badges/event/${eventId}`);
  return data.badges;
}

export async function sendBadgeEmail(badgeId: string): Promise<void> {
  await api.post(`/badges/${badgeId}/send-email`);
}

export function getBadgeDownloadUrl(badgeId: string): string {
  return `${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/badges/${badgeId}/download`;
}
