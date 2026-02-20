import axiosInstance from '@/lib/axios';

const API_URL = '/events';

export interface Event {
  id: string;
  nom: string;
  slug?: string;
  description?: string;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
  dateDebut: string;
  dateFin: string;
  image?: string;
  imageForm?: string;
  association?: string;
  contactPhoneNumber?: string;
  contactEmail?: string;
  location?: any;
  metadata?: any;
  capacity?: number;
  participantCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventFilters {
  search?: string;
  status?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface EventsResponse {
  events: Event[];
  total: number;
  limit: number;
  offset: number;
}

export interface EventStats {
  total: number;
  draft: number;
  published: number;
  cancelled: number;
  completed: number;
  totalRegistrations: number;
}

export interface CreateEventData {
  nom: string;
  slug?: string;
  description?: string;
  status?: string;
  dateDebut: string;
  dateFin: string;
  image?: string;
  imageForm?: string;
  association?: string;
  contactPhoneNumber?: string;
  contactEmail?: string;
  location?: any;
  metadata?: any;
  capacity?: number;
}

export interface UpdateEventData extends Partial<CreateEventData> { }

/**
 * Get all events with optional filters
 */
export async function getAllEvents(filters: EventFilters = {}): Promise<EventsResponse> {
  const params = new URLSearchParams();

  if (filters.search) params.append('search', filters.search);
  if (filters.status) params.append('status', filters.status);
  if (filters.limit) params.append('limit', String(filters.limit));
  if (filters.offset) params.append('offset', String(filters.offset));
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

  const response = await axiosInstance.get(`${API_URL}?${params.toString()}`);
  return response.data.data;
}

/**
 * Get event by ID
 */
export async function getEventById(id: string): Promise<Event> {
  const response = await axiosInstance.get(`${API_URL}/${id}`);
  return response.data.data;
}

/**
 * Create a new event (Admin only)
 */
export async function createEvent(eventData: CreateEventData): Promise<Event> {
  const response = await axiosInstance.post(API_URL, eventData);
  return response.data.data;
}

/**
 * Update an event (Admin only)
 */
export async function updateEvent(id: string, eventData: UpdateEventData): Promise<Event> {
  const response = await axiosInstance.put(`${API_URL}/${id}`, eventData);
  return response.data.data;
}

/**
 * Delete an event (Admin only)
 */
export async function deleteEvent(id: string): Promise<void> {
  await axiosInstance.delete(`${API_URL}/${id}`);
}

/**
 * Get event statistics
 */
export async function getEventStats(): Promise<EventStats> {
  const response = await axiosInstance.get(`${API_URL}/stats`);
  return response.data.data;
}

/**
 * Update event statuses (Admin only)
 */
export async function updateEventStatuses(): Promise<void> {
  await axiosInstance.post(`${API_URL}/update-statuses`);
}
