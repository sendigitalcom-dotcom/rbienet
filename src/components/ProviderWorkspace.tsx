import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  Calendar,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchProviderAppointments,
  fetchProviderRequests,
  fetchUserNotifications,
  markNotificationRead,
  updateAppointmentProvider,
  updateOwnUserAccount,
  updateProviderOwnProfile,
  updateRequestStatusByProvider,
} from '../lib/firestoreService';
import type { Appointment, NotificationItem, ServiceRequest } from '../types/domain';
import { StatusText } from './StatusText';
import { WorkspaceShell, type NavTabItem } from './WorkspaceShell';

export function ProviderWorkspace({ onBackToSite }: { onBackToSite: () => void }) {
  const { firebaseUser, userAccount, providerProfile, refreshProfile } = useAuth();
  const uid = firebaseUser?.uid || '';

  const [activeTab, setActiveTab] = useState('overview');
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [fullName, setFullName] = useState(userAccount?.fullName || '');
  const [phone, setPhone] = useState(userAccount?.phone || '');
  const [professionalName, setProfessionalName] = useState(
    providerProfile?.professionalName || ''
  );
  const [specialty, setSpecialty] = useState(providerProfile?.specialty || '');
  const [city, setCity] = useState(providerProfile?.city || 'Dakar');
  const [description, setDescription] = useState(providerProfile?.description || '');
  const [skillsText, setSkillsText] = useState(
    providerProfile?.skills?.join(', ') || ''
  );
  const [availText, setAvailText] = useState(
    providerProfile?.availabilities?.join(', ') || ''
  );
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userAccount) {
      setFullName(userAccount.fullName);
      setPhone(userAccount.phone);
    }
    if (providerProfile) {
      setProfessionalName(providerProfile.professionalName);
      setSpecialty(providerProfile.specialty);
      setCity(providerProfile.city);
      setDescription(providerProfile.description);
      setSkillsText(providerProfile.skills.join(', '));
      setAvailText(providerProfile.availabilities.join(', '));
    }
  }, [userAccount, providerProfile]);

  const loadData = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [reqList, aptList, notifList] = await Promise.all([
        fetchProviderRequests(uid),
        fetchProviderAppointments(uid),
        fetchUserNotifications(uid),
      ]);
      setRequests(reqList);
      setAppointments(aptList);
      setNotifications(notifList);
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const tabs: NavTabItem[] = [
    { id: 'overview', label: 'Vue d’ensemble', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'missions', label: 'Missions attribuées', icon: <ClipboardList className="w-4 h-4" />, badgeCount: requests.length },
    { id: 'appointments', label: 'Rendez-vous', icon: <Calendar className="w-4 h-4" />, badgeCount: appointments.length },
    { id: 'profile', label: 'Profil & disponibilités', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badgeCount: unreadNotifs },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const availabilities = availText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      await Promise.all([
        updateOwnUserAccount(uid, {
          fullName,
          phone,
          photoUrl: userAccount?.photoUrl || '',
        }),
        updateProviderOwnProfile(uid, {
          professionalName,
          specialty,
          skills,
          description,
          availabilities,
          city,
        }),
      ]);
      await refreshProfile();
      setSaveMsg('Votre profil professionnel et vos disponibilités ont été enregistrés.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell
      roleLabel="Espace Prestataire"
      breadcrumb={
        activeTab === 'overview'
          ? 'Tableau de bord Prestataire'
          : activeTab === 'missions'
            ? 'Missions attribuées'
            : activeTab === 'appointments'
              ? 'Rendez-vous assignés'
              : activeTab === 'profile'
                ? 'Profil professionnel'
                : 'Notifications'
      }
      tabs={tabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToSite={onBackToSite}
    >
      {/* Validation status banner */}
      {providerProfile && providerProfile.validationStatus !== 'valide' && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong>Statut de votre profil : </strong>
            <StatusText status={providerProfile.validationStatus} />
            <p className="mt-1">
              Complétez votre profil professionnel et vos disponibilités. L’administrateur WELLINK Com procèdera à la validation avant publication sur la vitrine et attribution de missions.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {providerProfile?.professionalName || userAccount?.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Consultez les missions qui vous sont attribuées et mettez à jour votre suivi d’activité.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Missions en cours / à traiter</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#123447] mt-1">
                {requests.filter((r) => !['Terminée', 'Annulée'].includes(r.status)).length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Missions terminées</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#159A91] mt-1">
                {requests.filter((r) => r.status === 'Terminée').length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs text-slate-500">Rendez-vous assignés</div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                {appointments.filter((a) => ['En attente', 'Confirmé'].includes(a.status)).length}
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-white border border-slate-200">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Missions récentes</h2>
            {loading ? (
              <div className="h-24 bg-slate-100 rounded-lg animate-pulse" />
            ) : requests.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Aucune mission ne vous a encore été attribuée par l’administrateur.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {requests.slice(0, 5).map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{r.subject}</div>
                      <div className="text-xs text-slate-500">
                        Client : {r.clientName} · {r.serviceTitle}
                      </div>
                    </div>
                    <StatusText status={r.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'missions' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Missions attribuées</h2>
          {requests.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aucune demande attribuée pour le moment.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {requests.map((req) => (
                <div key={req.id} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{req.subject}</div>
                      <div className="text-xs text-slate-500">
                        Client : {req.clientName} · {req.serviceTitle}
                      </div>
                    </div>
                    <StatusText status={req.status} />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{req.description}</p>
                  {!['Terminée', 'Annulée'].includes(req.status) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {(['Acceptée', 'En cours', 'Terminée'] as const).map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={req.status === nextStatus}
                          onClick={async () => {
                            await updateRequestStatusByProvider(req, nextStatus);
                            await loadData();
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            req.status === nextStatus
                              ? 'bg-slate-100 text-slate-400 cursor-default'
                              : 'border border-slate-300 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          Passer à : {nextStatus}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="p-6 rounded-xl bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Rendez-vous assignés</h2>
          {appointments.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Aucun rendez-vous assigné.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {appointments.map((apt) => (
                <div key={apt.id} className="py-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{apt.subject}</div>
                      <div className="font-mono-tabular text-xs text-slate-600">
                        Client : {apt.clientName} · {apt.date} à {apt.time} · {apt.mode}
                      </div>
                      <div className="text-xs text-slate-500">
                        Lieu / lien : {apt.locationOrLink || 'À préciser'}
                      </div>
                    </div>
                    <StatusText status={apt.status} />
                  </div>
                  {!['Terminé', 'Annulé'].includes(apt.status) && (
                    <div className="flex flex-wrap gap-2">
                      {(['Confirmé', 'Terminé', 'Annulé'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={apt.status === st}
                          onClick={async () => {
                            await updateAppointmentProvider(apt.id, st, apt.locationOrLink);
                            await loadData();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl p-6 sm:p-8 rounded-xl bg-white border border-slate-200 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">Profil professionnel & disponibilités</h2>
            <p className="text-xs text-slate-500 mt-1">
              Présentez vos compétences et disponibilités. Vos coordonnées privées ne sont jamais exposées publiquement.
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Téléphone privé</label>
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
                Nom professionnel / Cabinet
              </label>
              <input
                type="text"
                required
                value={professionalName}
                onChange={(e) => setProfessionalName(e.target.value)}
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Spécialité principale</label>
            <input
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Compétences (séparées par des virgules, max 10)
            </label>
            <input
              type="text"
              required
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Stratégie éditoriale, Site web santé, Formation..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Disponibilités (séparées par des virgules, max 14)
            </label>
            <input
              type="text"
              required
              value={availText}
              onChange={(e) => setAvailText(e.target.value)}
              placeholder="Lundi matin, Mercredi après-midi, Vendredi..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Présentation professionnelle
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          {saveMsg && (
            <div className="p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447]">
              {saveMsg}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Enregistrement...' : 'Mettre à jour mon profil'}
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
