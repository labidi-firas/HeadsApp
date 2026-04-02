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
  prix?: number;
  nbrNuites?: number;
  nbrDiners?: number;
  programme?: string;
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
  prix?: number;
  nbrNuites?: number;
  nbrDiners?: number;
  programme?: string;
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

/**
 * Event Registration Types
 */
export interface EventRegistration {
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
  accountOption: string;
  userId?: string;
  selectedProgramme?: string[];
  requestedLaboratoryId?: string;
  requestedAmount?: number;
  sponsorshipStatus: string;
  sponsorshipNote?: string;
  sponsorshipDate?: string;
  sponsorshipAmount?: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  event?: {
    id: string;
    nom: string;
    dateDebut: string;
    dateFin: string;
    location?: any;
    status: string;
    programme?: string;
  };
}

/**
 * Update a registration (participant editable fields)
 */
export async function updateRegistration(
  id: string,
  data: { phone?: string; institution?: string; motivation?: string; specialty?: string; fonction?: string; selectedProgramme?: string[] }
): Promise<EventRegistration> {
  const response = await axiosInstance.put(`${API_URL}/registrations/${id}`, data);
  return response.data.data;
}

/**
 * Get user's event registrations
 */
export async function getMyRegistrations(userId: string, email?: string): Promise<EventRegistration[]> {
  const params = new URLSearchParams();
  params.append('userId', userId);
  if (email) {
    params.append('email', email);
  }
  const response = await axiosInstance.get(`${API_URL}/my-registrations?${params.toString()}`);
  return response.data.data;
}
