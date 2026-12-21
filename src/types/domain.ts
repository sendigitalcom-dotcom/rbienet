import type { Timestamp } from 'firebase/firestore';

export type AccountType = 'client' | 'prestataire' | 'admin';
export type AccountStatus = 'actif' | 'en_attente' | 'suspendu';
export type ProviderValidationStatus = 'en_attente' | 'valide' | 'desactive';

export const SERVICE_CATEGORIES = [
  'Communication et marketing santé et bien-être',
  'Création de sites web et solutions digitales',
  'Coordination de prestations de bien-être',
  'Formation professionnelle et digitale',
  'Conseil et accompagnement des professionnels de santé',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const REQUEST_STATUSES = [
  'Nouvelle',
  'En étude',
  'Acceptée',
  'En cours',
  'Terminée',
  'Annulée',
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const APPOINTMENT_MODES = ['Présentiel', 'En ligne'] as const;
export type AppointmentMode = (typeof APPOINTMENT_MODES)[number];

export const APPOINTMENT_STATUSES = [
  'En attente',
  'Confirmé',
  'Terminé',
  'Annulé',
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface UserAccount {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  accountType: AccountType;
  photoUrl: string;
  status: AccountStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClientProfile {
  userId: string;
  organizationName: string;
  address: string;
  city: string;
  sector: string;
  additionalInfo: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProviderProfile {
  userId: string;
  professionalName: string;
  specialty: string;
  skills: string[];
  description: string;
  availabilities: string[];
  city: string;
  validationStatus: ProviderValidationStatus;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: ServiceCategory;
  description: string;
  imageUrl: string;
  indicativePrice: string;
  published: boolean;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceRequest {
  id: string;
  clientId: string;
  clientName: string;
  serviceId: string;
  serviceTitle: string;
  assignedProviderId: string;
  assignedProviderName: string;
  subject: string;
  description: string;
  status: RequestStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Appointment {
  id: string;
  clientId: string;
  clientName: string;
  providerId: string;
  providerName: string;
  subject: string;
  date: string;
  time: string;
  mode: AppointmentMode;
  locationOrLink: string;
  status: AppointmentStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ContactInquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  subject: string;
  message: string;
  status: 'Nouveau' | 'Traité';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
