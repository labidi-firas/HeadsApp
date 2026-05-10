import axiosInstance from '../axios';

export interface PriseEnCharge {
  id: string;
  nom: string;
  prenom: string;
  dateNaissance?: string;
  carteIdentite?: string;
  email?: string;
  specialite?: string;
  telephone?: string;
  ville?: string;
  codePostal?: string;
  adresse?: string;
  institution?: string;
  fonction?: string;
  notes?: string;
  source: string;
  statut: string;
  scoreSimilarite?: number;
  dateCreation: string;
  dateValidation?: string;
  laboratoireId: string;
  eventId: string;
  valideParId?: string;
  event?: {
    nom: string;
    dateDebut: string;
    dateFin: string;
    location: any;
  };
  laboratoire?: {
    nomLaboratoire: string;
    contactEmail: string;
  };
  correspondances?: any[];
}

export interface CreatePriseEnChargeData {
  nom: string;
  prenom: string;
  dateNaissance?: string;
  carteIdentite?: string;
  email?: string;
  specialite?: string;
  telephone?: string;
  ville?: string;
  codePostal?: string;
  adresse?: string;
  institution?: string;
  fonction?: string;
  notes?: string;
  eventId: string;
  laboratoireId: string;
  force?: boolean;
}

export interface UpdatePriseEnChargeData {
  nom?: string;
  prenom?: string;
  dateNaissance?: string;
  carteIdentite?: string;
  email?: string;
  specialite?: string;
  telephone?: string;
  ville?: string;
  codePostal?: string;
  adresse?: string;
  institution?: string;
  fonction?: string;
  notes?: string;
  statut?: string;
}

export interface PriseEnChargeStats {
  total: number;
  enAttente: number;
  valide: number;
  rejete: number;
}

/**
 * Create a new manual prise en charge
 */
export async function createPriseEnCharge(data: CreatePriseEnChargeData): Promise<PriseEnCharge> {
  const response = await axiosInstance.post('/prises-en-charge', data);
  return response.data.data;
}

/**
 * Get all prises en charge for a laboratory
 */
export async function getPrisesEnChargeByLab(
  laboratoireId: string,
  filters?: { eventId?: string; statut?: string }
): Promise<PriseEnCharge[]> {
  const params = new URLSearchParams();
  if (filters?.eventId) params.append('eventId', filters.eventId);
  if (filters?.statut) params.append('statut', filters.statut);

  const response = await axiosInstance.get(
    `/prises-en-charge/laboratory/${laboratoireId}?${params.toString()}`
  );
  return response.data.data;
}

/**
 * Get a single prise en charge by ID
 */
export async function getPriseEnChargeById(id: string): Promise<PriseEnCharge> {
  const response = await axiosInstance.get(`/prises-en-charge/${id}`);
  return response.data.data;
}

/**
 * Update a prise en charge
 */
export async function updatePriseEnCharge(
  id: string,
  data: UpdatePriseEnChargeData
): Promise<PriseEnCharge> {
  const response = await axiosInstance.put(`/prises-en-charge/${id}`, data);
  return response.data.data;
}

/**
 * Delete a prise en charge
 */
export async function deletePriseEnCharge(id: string): Promise<void> {
  await axiosInstance.delete(`/prises-en-charge/${id}`);
}

/**
 * Bulk delete multiple prises en charge
 */
export async function bulkDeletePrisesEnCharge(ids: string[]): Promise<{ deletedCount: number }> {
  const response = await axiosInstance.post('/prises-en-charge/bulk-delete', { ids });
  return response.data.data;
}

export interface AIMatchResult {
  bestScore: number;
  totalCandidates: number;
  autoValidated: boolean;
  newStatut: string;
  bestMatch: {
    eventRegistration: {
      id: string;
      nom: string;
      prenom: string;
      dateNaissance?: string;
      carteIdentite?: string;
      email?: string;
      specialty?: string;
    };
    scoreNom: number;
    scoreDateNaissance: number;
    scoreCIN: number;
    scoreEmail: number;
    overall: number;
  } | null;
  matches: AIMatchResult['bestMatch'][];
}

export interface BulkMatchResult {
  total: number;
  processed: number;
  autoValidated: number;
  failed: number;
}

/**
 * Run AI matching for a declaration against official participants of the event
 */
export async function runAIMatching(id: string): Promise<AIMatchResult> {
  const response = await axiosInstance.post(`/prises-en-charge/${id}/run-matching`);
  return response.data.data;
}

/**
 * Run AI matching on all pending declarations for a lab/event
 */
export async function bulkRunAIMatching(laboratoireId: string, eventId?: string): Promise<BulkMatchResult> {
  const response = await axiosInstance.post('/prises-en-charge/bulk-match', { laboratoireId, eventId });
  return response.data.data;
}

/**
 * Send validate (1) or reject (0) decision to AI for learning
 */
export async function sendAIFeedback(id: string, label: 0 | 1): Promise<void> {
  await axiosInstance.post(`/prises-en-charge/${id}/feedback`, { label });
}

export interface ModelStatus {
  trained: boolean;
  samples: number;
  minSamples: number;
  accuracy: number | null;
  modelUsed: 'learned' | 'weighted';
}

/**
 * Get AI model training status
 */
export async function getAIModelStatus(): Promise<ModelStatus> {
  const response = await axiosInstance.get('/prises-en-charge/model-status');
  return response.data.data;
}

/**
 * Get statistics for a laboratory's prises en charge
 */
export async function getPriseEnChargeStats(laboratoireId: string): Promise<PriseEnChargeStats> {
  const response = await axiosInstance.get(
    `/prises-en-charge/laboratory/${laboratoireId}/stats`
  );
  return response.data.data;
}

/**
 * Generate and email a PDF badge to the participant for a validated declaration.
 */
export async function sendBadge(id: string): Promise<{ message: string }> {
  const response = await axiosInstance.post(`/prises-en-charge/${id}/send-badge`);
  return response.data;
}
