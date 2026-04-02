import axiosInstance from '@/lib/axios';

export interface SponsorshipRequest {
  id: string;
  eventId: string;
  prenom: string;
  nom: string;
  email: string;
  phone?: string;
  specialty: string;
  fonction: string;
  institution?: string;
  motivation?: string;
  requestedLaboratoryId: string;
  requestedAmount?: number;
  sponsorshipStatus: 'none' | 'pending' | 'approved' | 'rejected';
  sponsorshipNote?: string;
  sponsorshipDate?: Date;
  sponsorshipAmount?: number;
  createdAt: Date;
  event?: {
    nom: string;
    dateDebut: Date;
    location: any;
    prix?: number;
  };
}

export interface SponsorshipStats {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

/**
 * Get pending sponsorship requests for a laboratory
 */
export async function getPendingSponsorships(
  laboratoryId: string
): Promise<SponsorshipRequest[]> {
  const response = await axiosInstance.get(
    `/sponsorships/laboratory/${laboratoryId}/pending`
  );
  return response.data.data;
}

/**
 * Get all sponsorship requests for a laboratory
 */
export async function getAllSponsorships(
  laboratoryId: string
): Promise<SponsorshipRequest[]> {
  const response = await axiosInstance.get(
    `/sponsorships/laboratory/${laboratoryId}`
  );
  return response.data.data;
}

/**
 * Get sponsorship statistics for a laboratory
 */
export async function getSponsorshipStats(
  laboratoryId: string
): Promise<SponsorshipStats> {
  const response = await axiosInstance.get(
    `/sponsorships/laboratory/${laboratoryId}/stats`
  );
  return response.data.data;
}

/**
 * Approve a sponsorship request
 */
export async function approveSponorship(
  registrationId: string,
  note?: string,
  sponsorshipAmount?: number
): Promise<SponsorshipRequest> {
  const response = await axiosInstance.put(
    `/sponsorships/${registrationId}/approve`,
    { note, sponsorshipAmount }
  );
  return response.data.data;
}

/**
 * Reject a sponsorship request
 */
export async function rejectSponorship(
  registrationId: string,
  note?: string
): Promise<SponsorshipRequest> {
  const response = await axiosInstance.put(
    `/sponsorships/${registrationId}/reject`,
    { note }
  );
  return response.data.data;
}
