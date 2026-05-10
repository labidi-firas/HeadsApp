import axiosInstance from '@/lib/axios';

const API_URL = '/users';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  phone?: string;
  country?: string;
  address?: string;
  fonction?: string;
  specialite?: string;
  association?: string;
  biographie?: string;
  role: 'LABORATORY' | 'PARTICIPANT' | 'ADMIN';
  statut: 'ACTIVE' | 'INACTIVE' | 'BANNED';
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
  laboratoire?: {
    nomLaboratoire: string;
    contactEmail: string;
    telephone?: string;
    adresse?: string;
  };
}

export interface UserFilters {
  search?: string;
  role?: string;
  statut?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UsersResponse {
  users: User[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  laboratoryUsers: number;
  participantUsers: number;
  adminUsers: number;
  recentUsers: number;
}

export interface CreateUserData {
  nom: string;
  prenom: string;
  email: string;
  phone?: string;
  fonction?: string;
  specialite?: string;
  role: 'LABORATORY' | 'PARTICIPANT' | 'ADMIN';
  // Laboratory specific
  nomLaboratoire?: string;
  contactEmail?: string;
  telephone?: string;
  adresse?: string;
  domain?: string;
  // Optional custom password
  customPassword?: string;
}

export interface TeamMember {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  labRole: 'SUPERVISEUR';
  statut: string;
  createdAt: string;
  lastLogin?: string;
}

export interface UpdateUserData extends Partial<CreateUserData> {
  statut?: 'ACTIVE' | 'INACTIVE' | 'BANNED';
  country?: string;
  address?: string;
  biographie?: string;
  association?: string;
}

export interface ExternalLaboratoryRequest {
  registrationId: string;
  createdAt: string;
  requestedAmount?: number;
  participant: {
    prenom: string;
    nom: string;
    email: string;
    phone?: string;
    specialty?: string;
    fonction?: string;
    institution?: string;
  };
  event: {
    id: string;
    nom: string;
    dateDebut: string;
  } | null;
  laboratory: {
    name: string;
    email: string;
    phone?: string;
  };
}

/**
 * Get all users with optional filters
 */
export async function getAllUsers(filters: UserFilters = {}): Promise<UsersResponse> {
  const params = new URLSearchParams();

  if (filters.search) params.append('search', filters.search);
  if (filters.role) params.append('role', filters.role);
  if (filters.statut) params.append('statut', filters.statut);
  if (filters.limit) params.append('limit', String(filters.limit));
  if (filters.offset) params.append('offset', String(filters.offset));
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

  const response = await axiosInstance.get(`${API_URL}?${params.toString()}`);
  return response.data.data;
}

/**
 * Get user by ID
 */
export async function getUserById(id: string): Promise<User> {
  const response = await axiosInstance.get(`${API_URL}/${id}`);
  return response.data.data;
}

/**
 * Create a new user (Admin only)
 */
export async function createUser(userData: CreateUserData): Promise<{ user: User; emailSent: boolean; message: string }> {
  const response = await axiosInstance.post(API_URL, userData);
  return response.data.data;
}

/**
 * Update a user (Admin only)
 */
export async function updateUser(id: string, userData: UpdateUserData): Promise<User> {
  const response = await axiosInstance.put(`${API_URL}/${id}`, userData);
  return response.data.data;
}

/**
 * Delete a user (Admin only) - Soft delete
 */
export async function deleteUser(id: string): Promise<void> {
  await axiosInstance.delete(`${API_URL}/${id}`);
}

/**
 * Reset user password (Admin only)
 */
export async function resetUserPassword(id: string): Promise<{ message: string }> {
  const response = await axiosInstance.post(`${API_URL}/${id}/reset-password`);
  return response.data;
}

/**
 * Get user statistics
 */
export async function getUserStats(): Promise<UserStats> {
  const response = await axiosInstance.get(`${API_URL}/stats`);
  return response.data.data;
}

/**
 * Get external laboratory onboarding requests sent by participants
 */
export async function getExternalLaboratoryRequests(): Promise<ExternalLaboratoryRequest[]> {
  const response = await axiosInstance.get(`${API_URL}/external-laboratory-requests`);
  return response.data.data;
}

/**
 * Create/link a laboratory account directly from an external request
 */
export async function createLaboratoryFromExternalRequest(
  registrationId: string
): Promise<{ laboratoryId: string; emailSent: boolean; message: string }> {
  const response = await axiosInstance.post(`${API_URL}/external-laboratory-requests/${registrationId}/create-lab`);
  return {
    ...response.data.data,
    message: response.data.message,
  };
}

// ─── Team Member API (Delegué only) ──────────────────────────────────────────

export async function getTeamMembers(): Promise<TeamMember[]> {
  const response = await axiosInstance.get(`${API_URL}/team-members`);
  return response.data.data;
}

export async function createTeamMember(data: { nom: string; prenom: string; email: string }): Promise<{ message: string }> {
  const response = await axiosInstance.post(`${API_URL}/team-member`, data);
  return response.data;
}

export async function deleteTeamMember(id: string): Promise<void> {
  await axiosInstance.delete(`${API_URL}/team-member/${id}`);
}

/**
 * Get public laboratories for registration
 */
export async function getPublicLaboratories(): Promise<Array<{ id: string, name: string }>> {
  const response = await axiosInstance.get('/laboratories/public');
  // Map nomLaboratoire to name for consistency
  return response.data.data.map((lab: any) => ({
    id: lab.id,
    name: lab.nomLaboratoire,
    email: lab.contactEmail
  }));
}
