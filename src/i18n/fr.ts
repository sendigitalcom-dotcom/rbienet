export const fr = {
  brand: 'WELLINK Com',
  nav: {
    services: 'Services',
    about: 'À propos',
    providers: 'Prestataires',
    contact: 'Contact',
    login: 'Connexion',
    workspace: 'Mon espace',
  },
  hero: {
    kicker: 'Agence hybride à Dakar · Santé, bien-être & digital',
    headline: 'La communication claire et les solutions digitales pour les acteurs de la santé.',
    subheadline:
      'WELLINK Com accompagne les cliniques, cabinets médicaux, pharmacies, structures de bien-être et professionnels de santé au Sénégal dans leur visibilité, leur transformation numérique et la coordination de leurs prestations.',
    ctaPrimary: 'Découvrir nos services',
    ctaSecondary: 'Demander un accompagnement',
    ctaCreateAccount: 'Créer un compte',
  },
  about: {
    title: 'Une agence hybride ancrée à Dakar, tournée vers tout le Sénégal',
    lead: 'Née pour répondre aux exigences spécifiques du secteur médical et du bien-être, WELLINK Com réunit stratégie éditoriale, ingénierie digitale, coordination de terrain et formation professionnelle.',
    p1: 'Notre implantation commerciale initiale à Dakar nous permet d’être au plus près des établissements de santé, des praticiens et des entreprises engagées dans la prévention et le mieux-être, avec une ambition de déploiement progressif dans les autres régions du Sénégal.',
    p2: 'Nous veillons à chaque étape au respect de la déontologie des professions de santé, à la rigueur de l’information et à l’efficacité opérationnelle des outils déployés.',
  },
  whyUs: {
    title: 'Pourquoi choisir WELLINK Com',
    subtitle: 'Une approche structurée qui relie l’expertise santé, le numérique utile et l’accompagnement humain.',
    items: [
      {
        index: '01',
        title: 'Double maîtrise santé et communication',
        desc: 'Des messages rigoureux, pédagogiques et respectueux du cadre déontologique des professions médicales et paramédicales.',
      },
      {
        index: '02',
        title: 'Plateforme centralisée et transparente',
        desc: 'Chaque demande, rendez-vous et mission est suivi en temps réel depuis un espace personnel dédié et sécurisé.',
      },
      {
        index: '03',
        title: 'Réseau de prestataires vérifiés',
        desc: 'Les intervenants et experts sont validés par l’administration avant d’être mobilisés sur vos projets.',
      },
      {
        index: '04',
        title: 'Proximité Dakar et déploiement national',
        desc: 'Des interventions en présentiel à Dakar et un accompagnement à distance structuré pour l’ensemble du territoire sénégalais.',
      },
    ],
  },
  howItWorks: {
    title: 'Comment ça marche',
    subtitle: 'Un parcours simple en quatre étapes, du premier besoin jusqu’au suivi de la prestation.',
    steps: [
      {
        num: '01',
        title: 'Créez votre espace personnel',
        desc: 'Inscrivez-vous par adresse email ou compte Google en tant que client ou prestataire.',
      },
      {
        num: '02',
        title: 'Formulez votre besoin ou rendez-vous',
        desc: 'Sélectionnez l’un des cinq domaines de services et précisez vos attentes ou disponibilités.',
      },
      {
        num: '03',
        title: 'Coordination et attribution ciblée',
        desc: 'L’équipe WELLINK Com étudie la demande et l’oriente vers le prestataire qualifié le plus adapté.',
      },
      {
        num: '04',
        title: 'Suivi continu et historique',
        desc: 'Suivez chaque étape d’avancement, confirmez vos rendez-vous et consultez votre historique à tout moment.',
      },
    ],
  },
  contact: {
    title: 'Parlons de votre projet',
    subtitle: 'Vous représentez une structure de santé, un cabinet, une entreprise ou un organisme de bien-être ? Transmettez-nous votre demande de renseignements.',
  },
  footer: {
    location: 'Dakar, Sénégal · Implantation initiale et accompagnement national',
    legal: 'Mentions légales & confidentialité',
    rights: '© 2026 WELLINK Com. Tous droits réservés.',
  },
} as const;

export type TranslationDictionary = typeof fr;
export type SupportedLocale = 'fr';
