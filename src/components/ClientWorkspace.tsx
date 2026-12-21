import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Layers,
  Plus,
  Search,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_SERVICES, resolveServiceImage } from '../data/demoData';
import {
  cancelOwnAppointment,
  cancelOwnRequest,
  createAppointment,
  createServiceRequest,
  fetchClientAppointments,
  fetchClientRequests,
  fetchPublishedServices,
  fetchUserNotifications,
  fetchValidatedProviders,
  markNotificationRead,
  updateClientProfile,
  updateOwnUserAccount,
} from '../lib/firestoreService';
import {
  APPOINTMENT_MODES,
  SERVICE_CATEGORIES,
  type Appointment,
  type AppointmentMode,
  type NotificationItem,
  type ProviderProfile,
  type ServiceItem,
  type ServiceRequest,
} from '../types/domain';
import { ResilientImage } from './ResilientImage';
import { StatusText } from './StatusText';
import { WorkspaceShell, type NavTabItem } from './WorkspaceShell';

interface ClientWorkspaceProps {
  initialTab?: string;
  preselectedService?: ServiceItem | null;
  onBackToSite: () => void;
}

export function ClientWorkspace({
  initialTab = 'overview',
  preselectedService = null,
  onBackToSite,
}: ClientWorkspaceProps) {
  const { firebaseUser, userAccount, clientProfile, refreshProfile } = useAuth();
  const uid = firebaseUser?.uid || '';

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [requestSearch, setRequestSearch] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('Tous');
  const [catalogCategory, setCatalogCategory] = useState('Toutes');

  // New Service Request Form
  const [reqServiceId, setReqServiceId] = useState(preselectedService?.id || '');
  const [reqSubject, setReqSubject] = useState(
    preselectedService ? `Demande : ${preselectedService.title}` : ''
  );
  const [reqDesc, setReqDesc] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqMsg, setReqMsg] = useState<string | null>(null);

  // New Appointment Form
  const [aptProviderId, setAptProviderId] = useState('');
  const [aptSubject, setAptSubject] = useState('');
  const [aptDate, setAptDate] = useState('');
  const [aptTime, setAptTime] = useState('10:00');
  const [aptMode, setAptMode] = useState<AppointmentMode>('En ligne');
  const [aptLocation, setAptLocation] = useState('');
  const [aptSubmitting, setAptSubmitting] = useState(false);
  const [aptMsg, setAptMsg] = useState<string | null>(null);

  // Profile Form
  const [fullName, setFullName] = useState(userAccount?.fullName || '');
  const [phone, setPhone] = useState(userAccount?.phone || '');
  const [orgName, setOrgName] = useState(clientProfile?.organizationName || '');
  const [address, setAddress] = useState(clientProfile?.address || '');
  const [city, setCity] = useState(clientProfile?.city || 'Dakar');
  const [sector, setSector] = useState(clientProfile?.sector || 'Santé & Bien-être');
  const [additionalInfo, setAdditionalInfo] = useState(clientProfile?.additionalInfo || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userAccount) {
      setFullName(userAccount.fullName);
      setPhone(userAccount.phone);
    }
    if (clientProfile) {
      setOrgName(clientProfile.organizationName);
      setAddress(clientProfile.address);
      setCity(clientProfile.city);
      setSector(clientProfile.sector);
      setAdditionalInfo(clientProfile.additionalInfo);
    }
  }, [userAccount, clientProfile]);

  useEffect(() => {
    if (preselectedService) {
      setReqServiceId(preselectedService.id);
      setReqSubject(`Demande : ${preselectedService.title}`);
      setActiveTab('request');
    }
  }, [preselectedService]);

  const loadData = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [srvList, provList, reqList, aptList, notifList] = await Promise.all([
        fetchPublishedServices(),
        fetchValidatedProviders(),
        fetchClientRequests(uid),
        fetchClientAppointments(uid),
        fetchUserNotifications(uid),
      ]);
      const resolvedServices =
        srvList.length > 0
          ? srvList
          : DEMO_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }));
      setServices(resolvedServices);
      if (!reqServiceId && resolvedServices.length > 0) {
        setReqServiceId(resolvedServices[0].id);
      }
      setProviders(provList);
      setRequests(reqList);
      setAppointments(aptList);
      setNotifications(notifList);
    } finally {
      setLoading(false);
    }
  }, [uid, reqServiceId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const tabs: NavTabItem[] = [
    { id: 'overview', label: 'Vue d’ensemble', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'catalog', label: 'Catalogue services', icon: <Layers className="w-4 h-4" /> },
    { id: 'request', label: 'Mes demandes', icon: <ClipboardList className="w-4 h-4" />, badgeCount: requests.length },
    { id: 'appointment', label: 'Mes rendez-vous', icon: <Calendar className="w-4 h-4" />, badgeCount: appointments.length },
    { id: 'profile', label: 'Mon profil', icon: <User className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badgeCount: unreadNotifs },
  ];

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchesStatus = requestStatusFilter === 'Tous' || r.status === requestStatusFilter;
      const q = requestSearch.toLowerCase();
      const matchesSearch =
        !q ||
        r.subject.toLowerCase().includes(q) ||
        r.serviceTitle.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [requests, requestStatusFilter, requestSearch]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqMsg(null);
    const chosenService = services.find((s) => s.id === reqServiceId) || services[0];
    if (!chosenService || reqSubject.trim().length < 3 || reqDesc.trim().length < 10) {
      setReqMsg('Veuillez renseigner un objet (3 car. min.) et une description détaillée (10 car. min.).');
      return;
    }
    setReqSubmitting(true);
    try {
      await createServiceRequest({
        clientId: uid,
        clientName: userAccount?.fullName || 'Client WELLINK Com',
        serviceId: chosenService.id,
        serviceTitle: chosenService.title,
        subject: reqSubject,
        description: reqDesc,
      });
      setReqSubject('');
      setReqDesc('');
      setReqMsg('Votre demande de prestation a été transmise à l’équipe WELLINK Com.');
      await loadData();
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleSubmitAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAptMsg(null);
    if (!aptDate || !aptTime || aptSubject.trim().length < 3) {
      setAptMsg('Veuillez renseigner l’objet, la date et l’heure du rendez-vous.');
      return;
    }
    const chosenProv = providers.find((p) => p.userId === aptProviderId);
    setAptSubmitting(true);
    try {
      await createAppointment({
        clientId: uid,
        clientName: userAccount?.fullName || 'Client WELLINK Com',
        providerId: chosenProv?.isDemo ? '' : chosenProv?.userId || '',
        providerName: chosenProv?.professionalName || 'Coordination WELLINK Com',
        subject: aptSubject,
        date: aptDate,
        time: aptTime,
        mode: aptMode,
        locationOrLink:
          aptLocation.trim() ||
          (aptMode === 'Présentiel' ? 'Dakar (à confirmer)' : 'Lien visio communiqué après confirmation'),
      });
      setAptSubject('');
      setAptLocation('');
      setAptMsg('Votre demande de rendez-vous a été enregistrée.');
      await loadData();
    } finally {
      setAptSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      await Promise.all([
        updateOwnUserAccount(uid, {
          fullName,
          phone,
          photoUrl: userAccount?.photoUrl || '',
        }),
        updateClientProfile(uid, {
          organizationName: orgName,
          address,
          city,
          sector,
          additionalInfo,
        }),
      ]);
      await refreshProfile();
      setProfileMsg('Vos informations personnelles ont été enregistrées.');
    } finally {
      setProfileSaving(false);
    }
  };

  const breadcrumbMap: Record<string, string> = {
    overview: 'Vue d’ensemble Client',
    catalog: 'Catalogue des services',
    request: 'Demandes de prestations',
    appointment: 'Rendez-vous',
    profile: 'Profil personnel & organisation',
    notifications: 'Notifications',
  };

  return (
    <WorkspaceShell
      roleLabel="Espace Client"
      breadcrumb={breadcrumbMap[activeTab] || 'Espace Client'}
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToSite={onBackToSite}
      topAction={
        <button
          type="button"
          onClick={() => setActiveTab('request')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123447] text-white text-xs font-medium hover:bg-[#0D2736] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nouvelle demande</span>
        </button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Bonjour, {userAccount?.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Suivez l’avancement de vos prestations, planifiez vos rendez-vous et gérez votre profil.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-medium text-slate-500">Demandes actives</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#123447] mt-1">
                {requests.filter((r) => !['Terminée', 'Annulée'].includes(r.status)).length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-medium text-slate-500">Rendez-vous programmés</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#159A91] mt-1">
                {appointments.filter((a) => ['En attente', 'Confirmé'].includes(a.status)).length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-medium text-slate-500">Notifications non lues</div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                {unreadNotifs}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Dernières demandes</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('request')}
                  className="text-xs font-medium text-[#123447] hover:underline cursor-pointer"
                >
                  Tout voir
                </button>
              </div>
              {loading ? (
                <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
              ) : requests.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">
                  <p className="mb-3">Aucune demande soumise pour le moment.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('request')}
                    className="px-4 py-2 rounded-lg bg-[#123447] text-white text-xs font-medium cursor-pointer"
                  >
                    Effectuer ma première demande
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {requests.slice(0, 4).map((r) => (
                    <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{r.subject}</div>
                        <div className="text-xs text-slate-500 truncate">{r.serviceTitle}</div>
                      </div>
                      <StatusText status={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Prochains rendez-vous</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('appointment')}
                  className="text-xs font-medium text-[#123447] hover:underline cursor-pointer"
                >
                  Planifier
                </button>
              </div>
              {loading ? (
                <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
              ) : appointments.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">
                  <p className="mb-3">Aucun rendez-vous planifié.</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('appointment')}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    Demander un rendez-vous
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {appointments.slice(0, 4).map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{a.subject}</div>
                        <div className="font-mono-tabular text-xs text-slate-500">
                          {a.date} · {a.time} · {a.mode}
                        </div>
                      </div>
                      <StatusText status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'catalog' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Catalogue des services WELLINK Com</h1>
            <p className="text-sm text-slate-600 mt-1">
              Sélectionnez une prestation pour initier une demande d’accompagnement.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setCatalogCategory('Toutes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                catalogCategory === 'Toutes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Toutes
            </button>
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatalogCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  catalogCategory === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services
              .filter((s) => catalogCategory === 'Toutes' || s.category === catalogCategory)
              .map((s) => (
                <div
                  key={s.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100">
                    <ResilientImage
                      src={resolveServiceImage(s)}
                      alt={s.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs text-slate-500 mb-1.5">
                      {s.category} · <span className="text-[#159A91] font-medium">{s.indicativePrice}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mb-2">{s.title}</h3>
                    <p className="text-sm text-slate-600 flex-1 mb-4">{s.description}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setReqServiceId(s.id);
                        setReqSubject(`Demande : ${s.title}`);
                        setActiveTab('request');
                      }}
                      className="w-full py-2 px-4 rounded-lg bg-[#123447] text-white text-xs font-medium hover:bg-[#0D2736] transition-colors cursor-pointer"
                    >
                      Demander cette prestation
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {activeTab === 'request' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmitRequest}
              className="p-6 rounded-xl bg-white border border-slate-200 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">Nouvelle demande de prestation</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Service concerné
                </label>
                <select
                  value={reqServiceId}
                  onChange={(e) => setReqServiceId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Objet de la demande
                </label>
                <input
                  type="text"
                  required
                  value={reqSubject}
                  onChange={(e) => setReqSubject(e.target.value)}
                  placeholder="Ex. Refonte site web de la clinique"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description du besoin
                </label>
                <textarea
                  rows={4}
                  required
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="Précisez vos objectifs, votre contexte et vos délais souhaités..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
              {reqMsg && (
                <div className="p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{reqMsg}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={reqSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
              >
                {reqSubmitting ? 'Envoi en cours...' : 'Envoyer la demande'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <h2 className="text-lg font-bold text-slate-900">Historique & suivi</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={requestSearch}
                      onChange={(e) => setRequestSearch(e.target.value)}
                      placeholder="Rechercher..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <select
                    value={requestStatusFilter}
                    onChange={(e) => setRequestStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="Tous">Tous les statuts</option>
                    <option value="Nouvelle">Nouvelle</option>
                    <option value="En étude">En étude</option>
                    <option value="Acceptée">Acceptée</option>
                    <option value="En cours">En cours</option>
                    <option value="Terminée">Terminée</option>
                    <option value="Annulée">Annulée</option>
                  </select>
                </div>
              </div>

              {filteredRequests.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Aucune demande ne correspond à vos critères.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredRequests.map((req) => (
                    <div key={req.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{req.subject}</div>
                          <div className="text-xs text-slate-500">
                            {req.serviceTitle}
                            {req.assignedProviderName ? ` · Prestataire : ${req.assignedProviderName}` : ''}
                          </div>
                        </div>
                        <StatusText status={req.status} />
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{req.description}</p>
                      {req.status === 'Nouvelle' && (
                        <div>
                          <button
                            type="button"
                            onClick={async () => {
                              await cancelOwnRequest(req.id);
                              await loadData();
                            }}
                            className="text-xs text-red-700 hover:underline cursor-pointer"
                          >
                            Annuler la demande
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'appointment' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSubmitAppointment}
              className="p-6 rounded-xl bg-white border border-slate-200 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">Demander un rendez-vous</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Objet du rendez-vous
                </label>
                <input
                  type="text"
                  required
                  value={aptSubject}
                  onChange={(e) => setAptSubject(e.target.value)}
                  placeholder="Ex. Cadrage stratégie digitale"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interlocuteur souhaité (optionnel)
                </label>
                <select
                  value={aptProviderId}
                  onChange={(e) => setAptProviderId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">Coordination WELLINK Com (attribution auto)</option>
                  {providers.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {p.professionalName} — {p.specialty}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={aptDate}
                    onChange={(e) => setAptDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Heure</label>
                  <input
                    type="time"
                    required
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {APPOINTMENT_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAptMode(m)}
                      className={`py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                        aptMode === m
                          ? 'border-[#123447] bg-[#123447]/5 text-[#123447]'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lieu souhaité ou précision (optionnel)
                </label>
                <input
                  type="text"
                  value={aptLocation}
                  onChange={(e) => setAptLocation(e.target.value)}
                  placeholder={aptMode === 'Présentiel' ? 'Ex. Quartier Plateau, Dakar' : 'Ex. Google Meet / Teams'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              {aptMsg && (
                <div className="p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447]">
                  {aptMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={aptSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
              >
                {aptSubmitting ? 'Enregistrement...' : 'Demander ce rendez-vous'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="p-6 rounded-xl bg-white border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Mes rendez-vous</h2>
              {appointments.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Vous n’avez aucun rendez-vous enregistré.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {appointments.map((apt) => (
                    <div key={apt.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{apt.subject}</div>
                        <div className="font-mono-tabular text-xs text-slate-600 mt-0.5">
                          {apt.date} à {apt.time} · {apt.mode}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {apt.providerName || 'Coordination WELLINK Com'}
                          {apt.locationOrLink ? ` · ${apt.locationOrLink}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusText status={apt.status} />
                        {['En attente', 'Confirmé'].includes(apt.status) && (
                          <button
                            type="button"
                            onClick={async () => {
                              await cancelOwnAppointment(apt.id);
                              await loadData();
                            }}
                            className="text-xs text-red-700 hover:underline cursor-pointer"
                          >
                            Annuler
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl p-6 sm:p-8 rounded-xl bg-white border border-slate-200 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Informations personnelles & organisation</h2>
            <p className="text-xs text-slate-500 mt-1">
              Vos données personnelles sont strictement confidentielles et isolées.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nom et prénom</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Organisation / Entreprise
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Secteur d’activité</label>
              <input
                type="text"
                required
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Adresse</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ville</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Informations complémentaires
            </label>
            <textarea
              rows={3}
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          {profileMsg && (
            <div className="p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447]">
              {profileMsg}
            </div>
          )}
          <button
            type="submit"
            disabled={profileSaving}
            className="px-5 py-2.5 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
          >
            {profileSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </button>
        </form>
      )}

      {activeTab === 'notifications' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Notifications</h2>
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aucune notification pour le moment.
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
                        await loadData();
                      }}
                      className="text-xs font-medium text-[#123447] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Marquer comme lu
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
