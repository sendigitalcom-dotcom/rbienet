import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Database,
  Layers,
  LayoutDashboard,
  Mail,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_IMAGES } from '../data/demoData';
import {
  checkDemoSeededAdmin,
  cleanupLegacyDemoRecordsAdmin,
  deleteServiceAdmin,
  fetchAllAppointmentsAdmin,
  fetchAllClientsAdmin,
  fetchAllNotificationsAdmin,
  fetchAllProvidersAdmin,
  fetchAllRequestsAdmin,
  fetchAllServicesAdmin,
  fetchAllUsersAdmin,
  fetchContactInquiriesAdmin,
  markContactInquiryTreatedAdmin,
  markNotificationRead,
  saveServiceAdmin,
  seedDemoDataAdmin,
  updateAppointmentAdmin,
  updateProviderValidationAdmin,
  updateRequestAdmin,
  updateUserAccountAdmin,
} from '../lib/firestoreService';
import {
  APPOINTMENT_STATUSES,
  REQUEST_STATUSES,
  SERVICE_CATEGORIES,
  type Appointment,
  type AppointmentStatus,
  type ClientProfile,
  type ContactInquiry,
  type NotificationItem,
  type ProviderProfile,
  type RequestStatus,
  type ServiceCategory,
  type ServiceItem,
  type ServiceRequest,
  type UserAccount,
} from '../types/domain';
import { StatusText } from './StatusText';
import { WorkspaceShell, type NavTabItem } from './WorkspaceShell';

export function AdminDashboard({ onBackToSite }: { onBackToSite: () => void }) {
  const { firebaseUser } = useAuth();
  const adminUid = firebaseUser?.uid || '';

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [demoSeeded, setDemoSeeded] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  // Filters
  const [reqSearch, setReqSearch] = useState('');
  const [reqFilter, setReqFilter] = useState('Tous');
  const [userSearch, setUserSearch] = useState('');

  // Service Editor
  const [editingServiceId, setEditingServiceId] = useState<string | undefined>(undefined);
  const [srvTitle, setSrvTitle] = useState('');
  const [srvCategory, setSrvCategory] = useState<ServiceCategory>(SERVICE_CATEGORIES[0]);
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPrice, setSrvPrice] = useState('Sur devis personnalisé');
  const [srvPublished, setSrvPublished] = useState(true);
  const [srvSaving, setSrvSaving] = useState(false);

  const cleanupRanRef = useRef(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      if (!cleanupRanRef.current) {
        cleanupRanRef.current = true;
        await cleanupLegacyDemoRecordsAdmin();
      }
      const [u, c, p, s, r, a, inq, notifs, seeded] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAllClientsAdmin(),
        fetchAllProvidersAdmin(),
        fetchAllServicesAdmin(),
        fetchAllRequestsAdmin(),
        fetchAllAppointmentsAdmin(),
        fetchContactInquiriesAdmin(),
        fetchAllNotificationsAdmin(),
        checkDemoSeededAdmin(),
      ]);
      setUsers(u);
      setClients(c);
      setProviders(p);
      setServices(s);
      setRequests(r);
      setAppointments(a);
      setInquiries(inq);
      setNotifications(notifs);
      setDemoSeeded(seeded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const validatedProviders = useMemo(
    () => providers.filter((p) => p.validationStatus === 'valide'),
    [providers]
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchStatus = reqFilter === 'Tous' || r.status === reqFilter;
      const q = reqSearch.toLowerCase();
      const matchSearch =
        !q ||
        r.subject.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        r.serviceTitle.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [requests, reqFilter, reqSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.accountType.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleSeedDemo = async () => {
    if (!adminUid) return;
    const created = await seedDemoDataAdmin(adminUid);
    setSeedMessage(
      created
        ? 'Catalogue et profils initialisés dans Firestore.'
        : 'Le catalogue initial est déjà enregistré.'
    );
    await loadAll();
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (srvTitle.trim().length < 2 || srvDesc.trim().length < 10) return;
    setSrvSaving(true);
    try {
      await saveServiceAdmin({
        id: editingServiceId,
        title: srvTitle,
        category: srvCategory,
        description: srvDesc,
        imageUrl: CATEGORY_IMAGES[srvCategory] || '',
        indicativePrice: srvPrice,
        published: srvPublished,
      });
      setEditingServiceId(undefined);
      setSrvTitle('');
      setSrvDesc('');
      setSrvPrice('Sur devis personnalisé');
      setSrvPublished(true);
      await loadAll();
    } finally {
      setSrvSaving(false);
    }
  };

  const unreadAdminNotifs = notifications.filter((n) => !n.isRead).length;

  const tabs: NavTabItem[] = [
    { id: 'overview', label: 'Vue globale', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'requests', label: 'Demandes', icon: <ClipboardList className="w-4 h-4" />, badgeCount: requests.length },
    { id: 'appointments', label: 'Rendez-vous', icon: <Calendar className="w-4 h-4" />, badgeCount: appointments.length },
    { id: 'users', label: 'Utilisateurs & prestataires', icon: <Users className="w-4 h-4" />, badgeCount: users.length },
    { id: 'services', label: 'Services & catégories', icon: <Layers className="w-4 h-4" />, badgeCount: services.length },
    { id: 'inquiries', label: 'Demandes contact', icon: <Mail className="w-4 h-4" />, badgeCount: inquiries.filter((i) => i.status === 'Nouveau').length },
    { id: 'notifications', label: 'Activité & notifications', icon: <Bell className="w-4 h-4" />, badgeCount: unreadAdminNotifs },
  ];

  return (
    <WorkspaceShell
      roleLabel="Administration WELLINK Com"
      breadcrumb="Tableau de bord Administrateur"
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToSite={onBackToSite}
      topAction={
        !demoSeeded ? (
          <button
            type="button"
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#123447] text-[#123447] text-xs font-medium hover:bg-[#123447]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Initialiser démo</span>
          </button>
        ) : undefined
      }
    >
      {seedMessage && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{seedMessage}</span>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Pilotage de la plateforme</h1>
            <p className="text-sm text-slate-600 mt-1">
              Indicateurs clés, affectation des demandes et validation des comptes prestataires.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Clients inscrits</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#123447] mt-1">
                {clients.length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Prestataires</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#159A91] mt-1">
                {providers.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {providers.filter((p) => p.validationStatus === 'en_attente').length} en attente
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Demandes totales</div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                {requests.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {requests.filter((r) => r.status === 'En cours').length} en cours ·{' '}
                {requests.filter((r) => r.status === 'Terminée').length} terminées
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Rendez-vous</div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                {appointments.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Demandes récentes</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="text-xs font-medium text-[#123447] hover:underline cursor-pointer"
                >
                  Gérer
                </button>
              </div>
              {loading ? (
                <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
              ) : requests.length === 0 ? (
                <div className="text-sm text-slate-500 py-6 text-center">
                  Aucune demande enregistrée.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {requests.slice(0, 5).map((r) => (
                    <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{r.subject}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {r.clientName} · {r.assignedProviderName || 'Non attribuée'}
                        </div>
                      </div>
                      <StatusText status={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Prestataires à valider
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="text-xs font-medium text-[#123447] hover:underline cursor-pointer"
                >
                  Voir tous
                </button>
              </div>
              {providers.filter((p) => p.validationStatus === 'en_attente').length === 0 ? (
                <div className="text-sm text-slate-500 py-6 text-center">
                  Aucun profil prestataire en attente de validation.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {providers
                    .filter((p) => p.validationStatus === 'en_attente')
                    .map((p) => (
                      <div key={p.userId} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {p.professionalName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {p.specialty} · {p.city}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateProviderValidationAdmin(p, 'valide');
                            await loadAll();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#159A91] hover:bg-[#117A73] text-white text-xs font-medium cursor-pointer shrink-0 transition-colors"
                        >
                          Valider
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Toutes les demandes de prestations</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={reqSearch}
                  onChange={(e) => setReqSearch(e.target.value)}
                  placeholder="Rechercher client ou objet..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <select
                value={reqFilter}
                onChange={(e) => setReqFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="Tous">Tous statuts</option>
                {REQUEST_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Demande & Client</th>
                  <th className="py-2.5 pr-4 font-medium">Service</th>
                  <th className="py-2.5 pr-4 font-medium">Prestataire attribué</th>
                  <th className="py-2.5 pr-4 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 align-top">
                      <div className="font-semibold text-slate-900">{req.subject}</div>
                      <div className="text-slate-500">{req.clientName}</div>
                      <div className="text-slate-600 mt-1 max-w-md">{req.description}</div>
                    </td>
                    <td className="py-3 pr-4 align-top text-slate-700">{req.serviceTitle}</td>
                    <td className="py-3 pr-4 align-top">
                      <select
                        value={req.assignedProviderId}
                        onChange={async (e) => {
                          const provId = e.target.value;
                          const prov = validatedProviders.find((p) => p.userId === provId);
                          await updateRequestAdmin(req, {
                            assignedProviderId: provId,
                            assignedProviderName: prov?.professionalName || '',
                            status: provId && req.status === 'Nouvelle' ? 'En étude' : req.status,
                          });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs max-w-[200px]"
                      >
                        <option value="">Non attribuée</option>
                        {validatedProviders.map((p) => (
                          <option key={p.userId} value={p.userId}>
                            {p.professionalName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <select
                        value={req.status}
                        onChange={async (e) => {
                          await updateRequestAdmin(req, {
                            assignedProviderId: req.assignedProviderId,
                            assignedProviderName: req.assignedProviderName,
                            status: e.target.value as RequestStatus,
                          });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredRequests.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                Aucune demande trouvée.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Gestion des rendez-vous</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Objet & Client</th>
                  <th className="py-2.5 pr-4 font-medium">Date & Mode</th>
                  <th className="py-2.5 pr-4 font-medium">Prestataire</th>
                  <th className="py-2.5 pr-4 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {appointments.map((apt) => (
                  <tr key={apt.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{apt.subject}</div>
                      <div className="text-slate-500">{apt.clientName}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono-tabular text-slate-700">
                      {apt.date} · {apt.time} · {apt.mode}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={apt.providerId}
                        onChange={async (e) => {
                          const provId = e.target.value;
                          const prov = validatedProviders.find((p) => p.userId === provId);
                          await updateAppointmentAdmin(apt, {
                            providerId: provId,
                            providerName: prov?.professionalName || 'Coordination WELLINK Com',
                            date: apt.date,
                            time: apt.time,
                            mode: apt.mode,
                            locationOrLink: apt.locationOrLink,
                            status: apt.status,
                          });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="">Coordination WELLINK Com</option>
                        {validatedProviders.map((p) => (
                          <option key={p.userId} value={p.userId}>
                            {p.professionalName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={apt.status}
                        onChange={async (e) => {
                          await updateAppointmentAdmin(apt, {
                            providerId: apt.providerId,
                            providerName: apt.providerName,
                            date: apt.date,
                            time: apt.time,
                            mode: apt.mode,
                            locationOrLink: apt.locationOrLink,
                            status: e.target.value as AppointmentStatus,
                          });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        {APPOINTMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {appointments.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                Aucun rendez-vous enregistré.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Comptes utilisateurs</h2>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filtrer par nom, email, rôle..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Nom & Email</th>
                    <th className="py-2.5 pr-4 font-medium">Type de compte</th>
                    <th className="py-2.5 pr-4 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900">{u.fullName}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 pr-4 capitalize text-slate-700">{u.accountType}</td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.status}
                          onChange={async (e) => {
                            await updateUserAccountAdmin(u, {
                              accountType: u.accountType,
                              status: e.target.value as 'actif' | 'en_attente' | 'suspendu',
                            });
                            await loadAll();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          <option value="actif">actif</option>
                          <option value="en_attente">en_attente</option>
                          <option value="suspendu">suspendu</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Validation des comptes prestataires</h2>
            <div className="divide-y divide-slate-200">
              {providers.map((p) => (
                <div key={p.userId} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{p.professionalName}</div>
                    <div className="text-xs text-slate-500">
                      {p.specialty} · {p.city}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusText status={p.validationStatus} />
                    <button
                      type="button"
                      onClick={async () => {
                        await updateProviderValidationAdmin(p, 'valide');
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#159A91] hover:bg-[#117A73] text-white text-xs font-medium cursor-pointer transition-colors"
                    >
                      Valider
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateProviderValidationAdmin(p, 'desactive');
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-medium cursor-pointer"
                    >
                      Désactiver
                    </button>
                  </div>
                </div>
              ))}
              {providers.length === 0 && (
                <div className="py-6 text-center text-sm text-slate-500">
                  Aucun prestataire enregistré.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveService}
              className="p-6 rounded-xl bg-white border border-slate-200 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {editingServiceId ? 'Modifier un service' : 'Ajouter un service'}
              </h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nom du service</label>
                <input
                  type="text"
                  required
                  value={srvTitle}
                  onChange={(e) => setSrvTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Catégorie</label>
                <select
                  value={srvCategory}
                  onChange={(e) => setSrvCategory(e.target.value as ServiceCategory)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tarif indicatif</label>
                <input
                  type="text"
                  required
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={srvPublished}
                  onChange={(e) => setSrvPublished(e.target.checked)}
                />
                <span>Publier sur le site vitrine</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={srvSaving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingServiceId ? 'Mettre à jour' : 'Ajouter'}</span>
                </button>
                {editingServiceId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingServiceId(undefined);
                      setSrvTitle('');
                      setSrvDesc('');
                    }}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Services enregistrés</h2>
              {services.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  Aucun service en base. Utilisez « Initialiser démo » ou ajoutez un service à gauche.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {services.map((s) => (
                    <div key={s.id} className="py-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{s.title}</div>
                        <div className="text-xs text-slate-500">
                          {s.category} · {s.published ? 'Publié' : 'Brouillon'} · {s.indicativePrice}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{s.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceId(s.id);
                            setSrvTitle(s.title);
                            setSrvCategory(s.category);
                            setSrvDesc(s.description);
                            setSrvPrice(s.indicativePrice);
                            setSrvPublished(s.published);
                          }}
                          className="text-xs font-medium text-[#123447] hover:underline cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          aria-label="Supprimer service"
                          onClick={async () => {
                            await deleteServiceAdmin(s.id);
                            await loadAll();
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inquiries' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Demandes de renseignements (Contact public)
          </h2>
          {inquiries.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aucune demande de renseignements reçue.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {inquiries.map((inq) => (
                <div key={inq.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{inq.subject}</div>
                    <div className="text-xs text-slate-500">
                      {inq.fullName} · {inq.email}
                      {inq.phone ? ` · ${inq.phone}` : ''}
                      {inq.organization ? ` · ${inq.organization}` : ''}
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{inq.message}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={inq.status} />
                    {inq.status === 'Nouveau' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markContactInquiryTreatedAdmin(inq.id);
                          await loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#123447] text-white text-xs font-medium cursor-pointer"
                      >
                        Marquer traité
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Activité globale & notifications</h2>
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aucune notification enregistrée.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {notifications.map((n) => (
                <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markNotificationRead(n.id);
                        await loadAll();
                      }}
                      className="text-xs font-medium text-[#123447] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Marquer lu
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
