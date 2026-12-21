import type { ProviderProfile, ServiceItem } from '../types/domain';

export const HERO_IMAGE_URL = '/src/assets/images/hero_wellink_dakar_team_1797820290250.jpg';
export const ABOUT_TEAM_IMAGE_URL = '/src/assets/images/about_wellink_team_1797353587409.jpg';

export const CATEGORY_IMAGES: Record<string, string> = {
  'Communication et marketing santé et bien-être':
    '/src/assets/images/service_communication_sante_1797353585562.jpg',
  'Création de sites web et solutions digitales': HERO_IMAGE_URL,
  'Coordination de prestations de bien-être':
    '/src/assets/images/service_coordination_bienetre_dakar_1797820290294.jpg',
  'Formation professionnelle et digitale':
    '/src/assets/images/service_formation_conseil_1797353588371.jpg',
  'Conseil et accompagnement des professionnels de santé':
    '/src/assets/images/about_wellink_team_1797353587409.jpg',
};

export const DEPRECATED_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/hero_dakar_health_agency_1797353585539.jpg': HERO_IMAGE_URL,
  '/src/assets/images/service_coordination_bienetre_1797353587300.jpg':
    '/src/assets/images/service_coordination_bienetre_dakar_1797820290294.jpg',
  '/src/assets/images/service_solutions_digitales_1797353586640.jpg': HERO_IMAGE_URL,
};

export function stripDemoLabel(text: string): string {
  return (text || '')
    .replace(/\s*\(?\s*Donn[eé]e\s+de\s+d[eé]monstration\s*\)?/gi, '')
    .replace(/\s*\(\s*D[eé]monstration\s*\)/gi, '')
    .replace(/^Profil\s+de\s+d[eé]monstration\s+/i, 'Expertise ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function isRemovedDuplicateService(
  service: Pick<ServiceItem, 'id' | 'title'>
): boolean {
  if (service.id === 'srv-web-digital') return true;
  const cleanedTitle = stripDemoLabel(service.title).toLowerCase();
  return cleanedTitle === 'portails web & solutions digitales de santé';
}

export function resolveServiceImage(service: Pick<ServiceItem, 'imageUrl' | 'category'>): string {
  const raw = service.imageUrl?.trim();
  if (raw && DEPRECATED_IMAGE_MAP[raw]) {
    return DEPRECATED_IMAGE_MAP[raw];
  }
  return raw || CATEGORY_IMAGES[service.category] || ABOUT_TEAM_IMAGE_URL;
}

export interface SocialLinkItem {
  id: 'linkedin' | 'instagram' | 'facebook' | 'youtube';
  label: string;
  href: string;
  hint: string;
}

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/',
    hint: 'Suivre nos actualités professionnelles',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    hint: 'Découvrir nos réalisations visuelles',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    hint: 'Rejoindre notre communauté',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/',
    hint: 'Voir nos capsules et formations',
  },
];

export const DEMO_SERVICES: Omit<ServiceItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'srv-comm-sante',
    title: 'Stratégie & communication médicale',
    category: 'Communication et marketing santé et bien-être',
    description:
      'Conception de campagnes de sensibilisation, identité institutionnelle pour cliniques, cabinets et pharmacies, et lignes éditoriales conformes à la déontologie médicale au Sénégal.',
    imageUrl: '/src/assets/images/service_communication_sante_1797353585562.jpg',
    indicativePrice: 'Sur devis personnalisé',
    published: true,
    isDemo: true,
  },
  {
    id: 'srv-coord-bienetre',
    title: 'Coordination de programmes bien-être en entreprise',
    category: 'Coordination de prestations de bien-être',
    description:
      'Organisation clé en main de journées prévention, ateliers santé au travail, séances d’ergonomie et parcours bien-être avec des intervenants qualifiés à Dakar et en région.',
    imageUrl: '/src/assets/images/service_coordination_bienetre_dakar_1797820290294.jpg',
    indicativePrice: 'Sur devis personnalisé',
    published: true,
    isDemo: true,
  },
  {
    id: 'srv-formation-pro',
    title: 'Formation digitale & communication des équipes',
    category: 'Formation professionnelle et digitale',
    description:
      'Ateliers pratiques destinés aux professionnels de santé et gestionnaires d’établissements sur la communication responsable, l’accueil patient et la maîtrise des outils numériques.',
    imageUrl: '/src/assets/images/service_formation_conseil_1797353588371.jpg',
    indicativePrice: 'Sur devis personnalisé',
    published: true,
    isDemo: true,
  },
  {
    id: 'srv-conseil-sante',
    title: 'Conseil & structuration de projets santé',
    category: 'Conseil et accompagnement des professionnels de santé',
    description:
      'Accompagnement stratégique des praticiens, porteurs de projets médicaux et centres de soins dans leur positionnement, leur organisation et leur développement territorial.',
    imageUrl: '/src/assets/images/about_wellink_team_1797353587409.jpg',
    indicativePrice: 'Sur devis personnalisé',
    published: true,
    isDemo: true,
  },
];

export const DEMO_PROVIDERS: Omit<ProviderProfile, 'createdAt' | 'updatedAt'>[] = [
  {
    userId: 'demo-provider-comm',
    professionalName: 'Pôle Communication Santé Dakar',
    specialty: 'Communication médicale & campagnes de prévention',
    skills: ['Stratégie éditoriale santé', 'Identité visuelle', 'Sensibilisation publique'],
    description:
      'Expertise en communication santé pour cliniques, laboratoires et campagnes de prévention au Sénégal.',
    availabilities: ['Lundi matin', 'Mercredi après-midi', 'Jeudi matin'],
    city: 'Dakar',
    validationStatus: 'valide',
    isDemo: true,
  },
  {
    userId: 'demo-provider-digital',
    professionalName: 'Studio Solutions Digitales Santé',
    specialty: 'Sites web médicaux & parcours numériques',
    skills: ['Architecture web', 'Ergonomie patient', 'Intégration prise de rendez-vous'],
    description:
      'Expertise dédiée à la création de portails institutionnels et d’outils digitaux accessibles pour les professionnels de santé.',
    availabilities: ['Mardi matin', 'Jeudi après-midi', 'Vendredi matin'],
    city: 'Dakar',
    validationStatus: 'valide',
    isDemo: true,
  },
  {
    userId: 'demo-provider-bienetre',
    professionalName: 'Réseau Coordination Bien-être',
    specialty: 'Prévention & qualité de vie au travail',
    skills: ['Ateliers bien-être', 'Prévention santé', 'Coordination logistique'],
    description:
      'Expertise dédiée à la coordination d’interventions bien-être et de sessions préventives au sein d’organisations et entreprises.',
    availabilities: ['Mardi après-midi', 'Vendredi après-midi', 'Samedi matin'],
    city: 'Dakar & régions',
    validationStatus: 'valide',
    isDemo: true,
  },
];

// Volumetric constraints matching firebase-blueprint.json
export const FIELD_LIMITS = {
  fullNameMax: 100,
  phoneMax: 30,
  organizationMax: 120,
  addressMax: 200,
  cityMax: 80,
  sectorMax: 100,
  additionalInfoMax: 1000,
  providerSpecialtyMax: 120,
  providerDescMax: 1500,
  skillsMaxCount: 10,
  availabilitiesMaxCount: 14,
  serviceTitleMax: 120,
  serviceDescMax: 2000,
  subjectMax: 150,
  requestDescMax: 2500,
  locationMax: 300,
  messageMax: 2000,
} as const;
