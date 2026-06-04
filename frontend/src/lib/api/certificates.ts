import axiosInstance from '@/lib/axios';
const api = axiosInstance;

export interface CertificateTemplate {
  id: string;
  name: string;
  description: string;
  preview: string;
}

export interface Certificate {
  id: string;
  certificateId: string;
  verificationToken: string;
  recipientName: string;
  recipientEmail: string;
  specialty?: string;
  laboratoryName?: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  eventLocation?: string;
  templateId: string;
  pdfHash?: string;
  blockchainStatus: 'PENDING' | 'ANCHORED' | 'FAILED';
  blockchainTxHash?: string;
  blockchainAnchoredAt?: string;
  blockchainNetwork: string;
  issuedAt: string;
  emailedAt?: string;
}

export interface OfficialAttendee {
  id: string;
  eventId: string;
  badgeId?: string;
  fullName: string;
  email: string;
  specialty?: string;
  laboratoryName?: string;
  checkedInAt?: string;
  attendanceStatus: string;
  certificateGenerated: boolean;
}

export interface VerifyResult {
  valid: boolean;
  tampered: boolean;
  reason: string;
  certificate?: {
    certificateId: string;
    recipientName: string;
    specialty?: string;
    laboratoryName?: string;
    eventName: string;
    eventDate: string;
    eventLocation?: string;
    issuedAt: string;
    blockchainStatus: string;
    blockchainTxHash?: string;
    blockchainNetwork: string;
    blockchainAnchoredAt?: string;
  };
}

export async function getCertificateTemplates(): Promise<CertificateTemplate[]> {
  const { data } = await api.get('/certificates/templates');
  return data.templates;
}

export async function getCertificatesByEvent(eventId: string): Promise<Certificate[]> {
  const { data } = await api.get(`/certificates/event/${eventId}`);
  return data.certificates;
}

export async function generateCertificates(eventId: string, templateId: string): Promise<{ created: number; results: any[] }> {
  const { data } = await api.post(`/certificates/event/${eventId}/generate`, { templateId });
  return data;
}

export async function sendAllCertificateEmails(eventId: string): Promise<{ sent: number; total: number }> {
  const { data } = await api.post(`/certificates/event/${eventId}/send-all`);
  return data;
}

export async function anchorToBlockchain(eventId: string): Promise<{ anchored: number; total: number }> {
  const { data } = await api.post(`/certificates/event/${eventId}/anchor`);
  return data;
}

export async function sendSingleCertificateEmail(certId: string): Promise<void> {
  await api.post(`/certificates/${certId}/send-email`);
}

export async function verifyCertificate(token: string): Promise<VerifyResult> {
  const { data } = await api.get(`/certificates/verify/${token}`);
  return data;
}

export async function getMyCertificates(): Promise<Certificate[]> {
  const { data } = await api.get('/certificates/my');
  return data.certificates;
}

export async function downloadCertificate(certId: string, filename?: string): Promise<void> {
  const response = await api.get(`/certificates/${certId}/download`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename ?? `certificate-${certId}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function getOfficialAttendeesByEvent(eventId: string): Promise<OfficialAttendee[]> {
  const { data } = await api.get(`/official-attendees/event/${eventId}`);
  return data.attendees;
}

export async function manualAddAttendee(eventId: string, payload: { fullName: string; email: string; specialty?: string; laboratoryName?: string }): Promise<OfficialAttendee> {
  const { data } = await api.post(`/official-attendees/event/${eventId}`, payload);
  return data.attendee;
}

export async function removeAttendee(id: string): Promise<void> {
  await api.delete(`/official-attendees/${id}`);
}
