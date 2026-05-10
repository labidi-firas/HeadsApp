// ─── User Roles ───────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'LABORATORY' | 'PARTICIPANT';

// ─── User ─────────────────────────────────────────────────────────────────────

export type LabRole = 'DELEGUE' | 'SUPERVISEUR';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  phone?: string;
  country?: string;
  address?: string;
  statut: string;           // ACTIVE | INACTIVE | BANNED
  role: UserRole;
  labRole?: LabRole;        // For LABORATORY users only
  supervisedLabId?: string; // For SUPERVISEUR: the lab they belong to
  dateInscription?: string;
  statutInscription?: string;
  biographie?: string;
  specialite?: string;
  fonction?: string;
  association?: string;
  isVerified: boolean;
  lastLogin?: string;
  createdAt?: string;
  updatedAt?: string;
  image?: string;
  laboratoireId?: string;   // For LABORATORY role users
  laboratoire?: Laboratoire;
}

// ─── Laboratoire ──────────────────────────────────────────────────────────────

export interface Laboratoire {
  id: string;
  userId: string;
  nomLaboratoire: string;
  contactEmail: string;
  telephone?: string;
  adresse?: string;
  domain?: string;          // e.g. "@adwya.com" — enforced on team member emails
}

// ─── Event ────────────────────────────────────────────────────────────────────

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';

export interface Event {
  id: string;
  nom: string;
  slug?: string;
  description?: string;
  status: EventStatus;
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

// ─── Event Registration ───────────────────────────────────────────────────────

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
  accountOption: 'auto' | 'manual' | 'skip';
  userId?: string;
  requestedLaboratoryId?: string;
  sponsorshipStatus: 'none' | 'pending' | 'approved' | 'rejected';
  sponsorshipNote?: string;
  sponsorshipDate?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export interface DashboardStats {
  // User stats
  totalUsers: number;
  activeUsers: number;
  laboratoryUsers: number;
  participantUsers: number;
  adminUsers: number;
  recentUsers: number;
  // Sponsorship stats (from mockData)
  totalDeclared?: number;
  validated?: number;
  pending?: number;
  rejected?: number;
  averageScore?: number;
  validationRate?: number;
}

// ─── Missing Types ───────────────────────────────────────────────────────────

export interface Participant {
  id: string;
  prenom: string;
  nom: string;
  dateOfBirth: string;
  identityCard: string;
  email: string;
  specialty: string;
  telephone?: string;
  ville?: string;
  codePostal?: string;
  adresse?: string;
  institution?: string;
  fonction?: string;
  notes?: string;
}

export interface MatchDetails {
  nameScore: number;
  dateOfBirthScore: number;
  identityCardScore: number;
  overallScore: number;
  explanation: string;
}

export interface Sponsorship {
  id: string;
  eventId: string;
  laboratoryId: string;
  participant: Participant;
  status: 'validated' | 'pending' | 'rejected';
  similarityScore: number;
  matchedParticipant?: {
    id: string;
    prenom: string;
    nom: string;
    dateOfBirth: string;
    identityCard: string;
    email: string;
    specialty: string;
  };
  matchDetails: MatchDetails;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: 'validation' | 'declaration' | 'rejection' | 'import';
  description: string;
  timestamp: string;
  participantName?: string;
}

export interface EventStats {
  total: number;
  draft: number;
  published: number;
  cancelled: number;
  completed: number;
  totalRegistrations: number;
}


// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface RegisterData {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  fonction?: string;
  specialite?: string;
}

export interface LoginData {
  email: string;
  password: string;
}
