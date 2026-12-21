/**
 * Spécification de tests de sécurité Firestore (Dirty Dozen) — WELLINK Com
 * À exécuter avec l'émulateur Firestore (@firebase/rules-unit-testing) si disponible.
 */

export const dirtyDozenSecurityCases = [
  {
    id: 1,
    name: 'Escalade de rôle à l inscription (/users/{uid})',
    collection: 'users',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'attacker-uid',
      fullName: 'Attaquant',
      email: 'attacker@example.sn',
      phone: '',
      accountType: 'admin',
      photoUrl: '',
      status: 'actif'
    }
  },
  {
    id: 2,
    name: 'Auto-validation de prestataire (/providers/{uid})',
    collection: 'providers',
    expected: 'PERMISSION_DENIED',
    payload: {
      userId: 'provider-uid',
      professionalName: 'Cabinet Test',
      specialty: 'Communication',
      skills: ['Stratégie'],
      description: 'Description de démonstration valide.',
      availabilities: ['Lundi matin'],
      city: 'Dakar',
      validationStatus: 'valide',
      isDemo: false
    }
  },
  {
    id: 3,
    name: 'Lecture PII d un autre utilisateur (/users/{otherUid})',
    collection: 'users',
    expected: 'PERMISSION_DENIED',
    operation: 'getDoc'
  },
  {
    id: 4,
    name: 'Shadow Update avec champ fantôme (/clients/{uid})',
    collection: 'clients',
    expected: 'PERMISSION_DENIED',
    payload: {
      organizationName: 'Clinique Test',
      city: 'Dakar',
      sector: 'Santé',
      creditLimit: 99999
    }
  },
  {
    id: 5,
    name: 'Usurpation email admin non vérifié',
    collection: 'users',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'spoof', email: 'sendigitalcom@gmail.com', email_verified: false }
  },
  {
    id: 6,
    name: 'Usurpation clientId ou pré-attribution dans /requests',
    collection: 'requests',
    expected: 'PERMISSION_DENIED',
    payload: {
      clientId: 'victim-uid',
      assignedProviderId: 'provider-1',
      status: 'Acceptée'
    }
  },
  {
    id: 7,
    name: 'Référence serviceId inexistante dans /requests',
    collection: 'requests',
    expected: 'PERMISSION_DENIED',
    payload: {
      serviceId: 'srv-inexistant-999'
    }
  },
  {
    id: 8,
    name: 'Modification d une demande terminée (Terminal State Locking)',
    collection: 'requests',
    expected: 'PERMISSION_DENIED',
    fromStatus: 'Terminée',
    toStatus: 'En cours'
  },
  {
    id: 9,
    name: 'Requête list non filtrée sur /requests par un client',
    collection: 'requests',
    expected: 'PERMISSION_DENIED',
    operation: 'listUnfiltered'
  },
  {
    id: 10,
    name: 'Création de service par un non-administrateur',
    collection: 'services',
    expected: 'PERMISSION_DENIED',
    operation: 'create'
  },
  {
    id: 11,
    name: 'Surcharge de champs / empoisonnement liste (/providers)',
    collection: 'providers',
    expected: 'PERMISSION_DENIED',
    payload: {
      skillsCount: 50
    }
  },
  {
    id: 12,
    name: 'Horodatage createdAt falsifié (/appointments)',
    collection: 'appointments',
    expected: 'PERMISSION_DENIED',
    payload: {
      createdAt: '2020-01-01T00:00:00Z'
    }
  }
];
