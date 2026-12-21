import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEMO_PROVIDERS,
  DEMO_SERVICES,
  DEPRECATED_IMAGE_MAP,
  FIELD_LIMITS,
  isRemovedDuplicateService,
  stripDemoLabel,
} from '../data/demoData';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AccountStatus,
  AccountType,
  Appointment,
  AppointmentMode,
  AppointmentStatus,
  ClientProfile,
  ContactInquiry,
  NotificationItem,
  ProviderProfile,
  ProviderValidationStatus,
  RequestStatus,
  ServiceCategory,
  ServiceItem,
  ServiceRequest,
  UserAccount,
} from '../types/domain';

const clip = (val: string, max: number) => val.trim().slice(0, max);

// ============================================================================
// PUBLIC CATALOG & PROVIDERS
// ============================================================================

function normalizeService(item: ServiceItem): ServiceItem {
  return {
    ...item,
    title: stripDemoLabel(item.title),
    description: stripDemoLabel(item.description),
    imageUrl: DEPRECATED_IMAGE_MAP[item.imageUrl] || item.imageUrl,
  };
}

function normalizeProvider(item: ProviderProfile): ProviderProfile {
  return {
    ...item,
    professionalName: stripDemoLabel(item.professionalName),
    description: stripDemoLabel(item.description),
  };
}

export async function fetchPublishedServices(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      .filter((s) => !isRemovedDuplicateService(s))
      .map(normalizeService);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllServicesAdmin(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      .filter((s) => !isRemovedDuplicateService(s))
      .map(normalizeService);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchValidatedProviders(): Promise<ProviderProfile[]> {
  const path = 'providers';
  try {
    const q = query(
      collection(db, path),
      where('validationStatus', '==', 'valide'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeProvider(d.data() as ProviderProfile));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitContactInquiry(input: {
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  subject: string;
  message: string;
}): Promise<void> {
  const ref = doc(collection(db, 'contact_inquiries'));
  const path = `contact_inquiries/${ref.id}`;
  try {
    await setDoc(ref, {
      fullName: clip(input.fullName, FIELD_LIMITS.fullNameMax),
      email: clip(input.email, 150),
      phone: clip(input.phone, FIELD_LIMITS.phoneMax),
      organization: clip(input.organization, FIELD_LIMITS.organizationMax),
      subject: clip(input.subject, FIELD_LIMITS.subjectMax),
      message: clip(input.message, FIELD_LIMITS.messageMax),
      status: 'Nouveau',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// PROFILE UPDATES
// ============================================================================

export async function updateOwnUserAccount(
  uid: string,
  data: { fullName: string; phone: string; photoUrl: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: clip(data.fullName, FIELD_LIMITS.fullNameMax),
      phone: clip(data.phone, FIELD_LIMITS.phoneMax),
      photoUrl: clip(data.photoUrl, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateClientProfile(
  uid: string,
  data: {
    organizationName: string;
    address: string;
    city: string;
    sector: string;
    additionalInfo: string;
  }
): Promise<void> {
  const path = `clients/${uid}`;
  try {
    await updateDoc(doc(db, 'clients', uid), {
      organizationName: clip(data.organizationName || 'Particulier / Indépendant', FIELD_LIMITS.organizationMax),
      address: clip(data.address, FIELD_LIMITS.addressMax),
      city: clip(data.city || 'Dakar', FIELD_LIMITS.cityMax),
      sector: clip(data.sector || 'Santé & Bien-être', FIELD_LIMITS.sectorMax),
      additionalInfo: clip(data.additionalInfo, FIELD_LIMITS.additionalInfoMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProviderOwnProfile(
  uid: string,
  data: {
    professionalName: string;
    specialty: string;
    skills: string[];
    description: string;
    availabilities: string[];
    city: string;
  }
): Promise<void> {
  const path = `providers/${uid}`;
  const cleanSkills = data.skills
    .map((s) => clip(s, 80))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.skillsMaxCount);
  const cleanAvailabilities = data.availabilities
    .map((a) => clip(a, 80))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.availabilitiesMaxCount);

  try {
    await updateDoc(doc(db, 'providers', uid), {
      professionalName: clip(data.professionalName, FIELD_LIMITS.organizationMax),
      specialty: clip(data.specialty, FIELD_LIMITS.providerSpecialtyMax),
      skills: cleanSkills.length > 0 ? cleanSkills : ['Accompagnement santé'],
      description: clip(data.description, FIELD_LIMITS.providerDescMax),
      availabilities: cleanAvailabilities.length > 0 ? cleanAvailabilities : ['Sur rendez-vous'],
      city: clip(data.city || 'Dakar', FIELD_LIMITS.cityMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// REQUESTS (DEMANDES DE PRESTATION)
// ============================================================================

export async function createServiceRequest(input: {
  clientId: string;
  clientName: string;
  serviceId: string;
  serviceTitle: string;
  subject: string;
  description: string;
}): Promise<string> {
  const ref = doc(collection(db, 'requests'));
  const path = `requests/${ref.id}`;
  try {
    await setDoc(ref, {
      clientId: input.clientId,
      clientName: clip(input.clientName, 100),
      serviceId: input.serviceId,
      serviceTitle: clip(input.serviceTitle, FIELD_LIMITS.serviceTitleMax),
      assignedProviderId: '',
      assignedProviderName: '',
      subject: clip(input.subject, FIELD_LIMITS.subjectMax),
      description: clip(input.description, FIELD_LIMITS.requestDescMax),
      status: 'Nouvelle',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      recipientId: 'ADMIN',
      title: 'Nouvelle demande de prestation',
      message: `${clip(input.clientName, 60)} a soumis une demande pour « ${clip(input.serviceTitle, 60)} ».`,
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchClientRequests(clientId: string): Promise<ServiceRequest[]> {
  const path = 'requests';
  try {
    const q = query(
      collection(db, path),
      where('clientId', '==', clientId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequest, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProviderRequests(providerId: string): Promise<ServiceRequest[]> {
  const path = 'requests';
  try {
    const q = query(
      collection(db, path),
      where('assignedProviderId', '==', providerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequest, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRequestsAdmin(): Promise<ServiceRequest[]> {
  const path = 'requests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelOwnRequest(requestId: string): Promise<void> {
  const path = `requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'requests', requestId), {
      status: 'Annulée',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRequestStatusByProvider(
  request: ServiceRequest,
  status: 'Acceptée' | 'En cours' | 'Terminée'
): Promise<void> {
  const path = `requests/${request.id}`;
  try {
    await updateDoc(doc(db, 'requests', request.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientId: 'ADMIN',
      title: `Mission ${status.toLowerCase()}`,
      message: `Le prestataire ${request.assignedProviderName || 'attribué'} a passé la demande « ${request.subject} » au statut ${status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRequestAdmin(
  request: ServiceRequest,
  updates: {
    assignedProviderId: string;
    assignedProviderName: string;
    status: RequestStatus;
  }
): Promise<void> {
  const path = `requests/${request.id}`;
  try {
    await updateDoc(doc(db, 'requests', request.id), {
      assignedProviderId: updates.assignedProviderId,
      assignedProviderName: clip(updates.assignedProviderName, 120),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientId: request.clientId,
      title: 'Mise à jour de votre demande',
      message: `Votre demande « ${request.subject} » est désormais au statut : ${updates.status}.`,
    });
    if (updates.assignedProviderId && updates.assignedProviderId !== request.assignedProviderId) {
      await createNotification({
        recipientId: updates.assignedProviderId,
        title: 'Nouvelle mission attribuée',
        message: `Une demande de prestation (« ${request.subject} ») vous a été attribuée.`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// APPOINTMENTS (RENDEZ-VOUS)
// ============================================================================

export async function createAppointment(input: {
  clientId: string;
  clientName: string;
  providerId: string;
  providerName: string;
  subject: string;
  date: string;
  time: string;
  mode: AppointmentMode;
  locationOrLink: string;
}): Promise<string> {
  const ref = doc(collection(db, 'appointments'));
  const path = `appointments/${ref.id}`;
  try {
    await setDoc(ref, {
      clientId: input.clientId,
      clientName: clip(input.clientName, 100),
      providerId: input.providerId,
      providerName: clip(input.providerName, 120),
      subject: clip(input.subject, FIELD_LIMITS.subjectMax),
      date: input.date,
      time: input.time,
      mode: input.mode,
      locationOrLink: clip(input.locationOrLink, FIELD_LIMITS.locationMax),
      status: 'En attente',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientId: 'ADMIN',
      title: 'Nouvelle demande de rendez-vous',
      message: `${clip(input.clientName, 60)} souhaite un rendez-vous le ${input.date} à ${input.time} (${input.mode}).`,
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchClientAppointments(clientId: string): Promise<Appointment[]> {
  const path = 'appointments';
  try {
    const q = query(
      collection(db, path),
      where('clientId', '==', clientId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProviderAppointments(providerId: string): Promise<Appointment[]> {
  const path = 'appointments';
  try {
    const q = query(
      collection(db, path),
      where('providerId', '==', providerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAppointmentsAdmin(): Promise<Appointment[]> {
  const path = 'appointments';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelOwnAppointment(appointmentId: string): Promise<void> {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status: 'Annulé',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentProvider(
  appointmentId: string,
  status: 'Confirmé' | 'Terminé' | 'Annulé',
  locationOrLink: string
): Promise<void> {
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status,
      locationOrLink: clip(locationOrLink, FIELD_LIMITS.locationMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentAdmin(
  appointment: Appointment,
  updates: {
    providerId: string;
    providerName: string;
    date: string;
    time: string;
    mode: AppointmentMode;
    locationOrLink: string;
    status: AppointmentStatus;
  }
): Promise<void> {
  const path = `appointments/${appointment.id}`;
  try {
    await updateDoc(doc(db, 'appointments', appointment.id), {
      providerId: updates.providerId,
      providerName: clip(updates.providerName, 120),
      date: updates.date,
      time: updates.time,
      mode: updates.mode,
      locationOrLink: clip(updates.locationOrLink, FIELD_LIMITS.locationMax),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientId: appointment.clientId,
      title: 'Mise à jour de votre rendez-vous',
      message: `Votre rendez-vous « ${appointment.subject} » du ${updates.date} à ${updates.time} est ${updates.status.toLowerCase()}.`,
    });
    if (updates.providerId) {
      await createNotification({
        recipientId: updates.providerId,
        title: 'Rendez-vous assigné / mis à jour',
        message: `Rendez-vous « ${appointment.subject} » prévu le ${updates.date} à ${updates.time} (${updates.mode}).`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

export async function createNotification(input: {
  recipientId: string;
  title: string;
  message: string;
}): Promise<void> {
  const ref = doc(collection(db, 'notifications'));
  const path = `notifications/${ref.id}`;
  try {
    await setDoc(ref, {
      recipientId: input.recipientId,
      title: clip(input.title, 120),
      message: clip(input.message, 600),
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserNotifications(recipientId: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(
      collection(db, path),
      where('recipientId', '==', recipientId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllNotificationsAdmin(): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), {
      isRead: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// ADMIN MANAGEMENT & SEEDING
// ============================================================================

export async function fetchAllUsersAdmin(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllClientsAdmin(): Promise<ClientProfile[]> {
  const path = 'clients';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ClientProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProvidersAdmin(): Promise<ProviderProfile[]> {
  const path = 'providers';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeProvider(d.data() as ProviderProfile));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserAccountAdmin(
  user: UserAccount,
  updates: { accountType: AccountType; status: AccountStatus }
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      fullName: user.fullName,
      phone: user.phone,
      photoUrl: user.photoUrl,
      accountType: updates.accountType,
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
    if (updates.accountType === 'admin') {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        grantedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProviderValidationAdmin(
  provider: ProviderProfile,
  validationStatus: ProviderValidationStatus
): Promise<void> {
  const path = `providers/${provider.userId}`;
  try {
    await updateDoc(doc(db, 'providers', provider.userId), {
      validationStatus,
      updatedAt: serverTimestamp(),
    });
    if (!provider.isDemo) {
      await createNotification({
        recipientId: provider.userId,
        title: 'Statut de validation prestataire',
        message:
          validationStatus === 'valide'
            ? 'Votre profil prestataire a été validé par l’administration WELLINK Com.'
            : validationStatus === 'desactive'
              ? 'Votre profil prestataire a été désactivé par l’administration.'
              : 'Votre profil prestataire est en attente de validation.',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveServiceAdmin(
  input: {
    id?: string;
    title: string;
    category: ServiceCategory;
    description: string;
    imageUrl: string;
    indicativePrice: string;
    published: boolean;
  }
): Promise<void> {
  const ref = input.id ? doc(db, 'services', input.id) : doc(collection(db, 'services'));
  const path = `services/${ref.id}`;
  try {
    if (input.id) {
      await updateDoc(ref, {
        title: clip(input.title, FIELD_LIMITS.serviceTitleMax),
        category: input.category,
        description: clip(input.description, FIELD_LIMITS.serviceDescMax),
        imageUrl: clip(input.imageUrl, 500),
        indicativePrice: clip(input.indicativePrice || 'Sur devis personnalisé', 100),
        published: input.published,
        isDemo: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title: clip(input.title, FIELD_LIMITS.serviceTitleMax),
        category: input.category,
        description: clip(input.description, FIELD_LIMITS.serviceDescMax),
        imageUrl: clip(input.imageUrl, 500),
        indicativePrice: clip(input.indicativePrice || 'Sur devis personnalisé', 100),
        published: input.published,
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteServiceAdmin(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchContactInquiriesAdmin(): Promise<ContactInquiry[]> {
  const path = 'contact_inquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactInquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markContactInquiryTreatedAdmin(inquiryId: string): Promise<void> {
  const path = `contact_inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'contact_inquiries', inquiryId), {
      status: 'Traité',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkDemoSeededAdmin(): Promise<boolean> {
  const path = 'app_meta/seed';
  try {
    const snap = await getDoc(doc(db, 'app_meta', 'seed'));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedDemoDataAdmin(adminUid: string): Promise<boolean> {
  const sentinelPath = 'app_meta/seed';
  try {
    const existing = await getDoc(doc(db, 'app_meta', 'seed'));
    if (existing.exists()) {
      return false;
    }

    const batch = writeBatch(db);
    for (const srv of DEMO_SERVICES) {
      const { id, ...rest } = srv;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const prov of DEMO_PROVIDERS) {
      batch.set(doc(db, 'providers', prov.userId), {
        ...prov,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'app_meta', 'seed'), {
      seededBy: adminUid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sentinelPath);
  }
}

export async function cleanupLegacyDemoRecordsAdmin(): Promise<boolean> {
  let changed = false;
  try {
    const [srvSnap, provSnap] = await Promise.all([
      getDocs(query(collection(db, 'services'), limit(100))),
      getDocs(query(collection(db, 'providers'), limit(150))),
    ]);

    for (const d of srvSnap.docs) {
      const data = d.data() as Omit<ServiceItem, 'id'>;
      const item = { id: d.id, ...data };
      if (isRemovedDuplicateService(item)) {
        await deleteDoc(doc(db, 'services', d.id));
        changed = true;
        continue;
      }
      const nextTitle = clip(stripDemoLabel(data.title), FIELD_LIMITS.serviceTitleMax);
      const nextDesc = clip(stripDemoLabel(data.description), FIELD_LIMITS.serviceDescMax);
      const nextImage = DEPRECATED_IMAGE_MAP[data.imageUrl] || data.imageUrl;
      if (
        nextTitle !== data.title ||
        nextDesc !== data.description ||
        nextImage !== data.imageUrl
      ) {
        await updateDoc(doc(db, 'services', d.id), {
          title: nextTitle,
          category: data.category,
          description: nextDesc,
          imageUrl: clip(nextImage, 500),
          indicativePrice: data.indicativePrice,
          published: data.published,
          isDemo: data.isDemo,
          updatedAt: serverTimestamp(),
        });
        changed = true;
      }
    }

    for (const d of provSnap.docs) {
      const data = d.data() as ProviderProfile;
      const nextName = clip(stripDemoLabel(data.professionalName), 120);
      const nextDesc = clip(stripDemoLabel(data.description), FIELD_LIMITS.providerDescMax);
      if (nextName !== data.professionalName || nextDesc !== data.description) {
        await updateDoc(doc(db, 'providers', d.id), {
          professionalName: nextName,
          specialty: data.specialty,
          skills: data.skills,
          description: nextDesc,
          availabilities: data.availabilities,
          city: data.city,
          validationStatus: data.validationStatus,
          updatedAt: serverTimestamp(),
        });
        changed = true;
      }
    }
  } catch {
    // Non-blocking cleanup: read-side sanitization still guarantees clean UI
  }
  return changed;
}
