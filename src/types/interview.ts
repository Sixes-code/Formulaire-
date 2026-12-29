export interface CandidateIdentity {
  fullName: string;
  age: string;
  address: string;
  presentation: string;
  currentStatus: string;
  educationLevel: string;
  phone: string;
}

export interface CandidateMotivation {
  whyWorkHere: string;
  whyChooseUs: string;
  jobMotivation: string;
  jobExpectations: string;
  whyHireMe: string;
  readyToLearn: string;
  readyToLearnDetails: string;
}

export interface CandidateExperience {
  hasWorkedBefore: string;
  previousRole: string;
  previousResponsibilities: string;
  previousDuration: string;
  reasonForLeaving: string;
  workedInTeam: string;
  workedInTeamDetails: string;
}

export interface CandidateBehavior {
  isPunctual: string;
  angryClientReaction: string;
  difficultSituationHandling: string;
  workUnderPressure: string;
  workUnderPressureDetails: string;
  managerFeedbackReaction: string;
  respectInstructions: string;
  helpColleague: string;
}

export interface CandidateAvailability {
  availableImmediately: string;
  workWeekends: string;
  flexibleHours: string;
  commitments: string;
  respectRules: string;
}

export interface CandidatePosition {
  desiredRole: string;
  roleSkills: string;
  professionalQualities: string;
  areasToImprove: string;
  welcomeClients: string;
  manageStockAndShelves: string;
  workAtCheckout: string;
}

export interface CandidateSalary {
  expectedSalary: string;
  workingConditionsExpectations: string;
  openToSalaryDiscussion: string;
}

export interface CandidatePractical {
  insultedByClient: string;
  mistakeAtWork: string;
  arrivingLate: string;
  unfamiliarTask: string;
  twoYearsVision: string;
}

export interface CandidateDraft {
  identity: CandidateIdentity;
  motivation: CandidateMotivation;
  experience: CandidateExperience;
  behavior: CandidateBehavior;
  availability: CandidateAvailability;
  position: CandidatePosition;
  salary: CandidateSalary;
  practical: CandidatePractical;
}

export interface CandidateRecord extends CandidateDraft {
  id: string;
  ownerId: string;
  fullName: string;
  desiredRole: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  id: 128,
  fullName: 120,
  age: 30,
  address: 240,
  phone: 40,
  currentStatus: 120,
  educationLevel: 120,
  previousRole: 160,
  previousDuration: 120,
  desiredRole: 120,
  expectedSalary: 120,
  shortChoice: 80,
  mediumChoice: 120,
  detail: 1000,
  longText: 2000,
} as const;

export const INITIAL_DRAFT: CandidateDraft = {
  identity: {
    fullName: '',
    age: '',
    address: '',
    presentation: '',
    currentStatus: '',
    educationLevel: '',
    phone: '',
  },
  motivation: {
    whyWorkHere: '',
    whyChooseUs: '',
    jobMotivation: '',
    jobExpectations: '',
    whyHireMe: '',
    readyToLearn: '',
    readyToLearnDetails: '',
  },
  experience: {
    hasWorkedBefore: '',
    previousRole: '',
    previousResponsibilities: '',
    previousDuration: '',
    reasonForLeaving: '',
    workedInTeam: '',
    workedInTeamDetails: '',
  },
  behavior: {
    isPunctual: '',
    angryClientReaction: '',
    difficultSituationHandling: '',
    workUnderPressure: '',
    workUnderPressureDetails: '',
    managerFeedbackReaction: '',
    respectInstructions: '',
    helpColleague: '',
  },
  availability: {
    availableImmediately: '',
    workWeekends: '',
    flexibleHours: '',
    commitments: '',
    respectRules: '',
  },
  position: {
    desiredRole: '',
    roleSkills: '',
    professionalQualities: '',
    areasToImprove: '',
    welcomeClients: '',
    manageStockAndShelves: '',
    workAtCheckout: '',
  },
  salary: {
    expectedSalary: '',
    workingConditionsExpectations: '',
    openToSalaryDiscussion: '',
  },
  practical: {
    insultedByClient: '',
    mistakeAtWork: '',
    arrivingLate: '',
    unfamiliarTask: '',
    twoYearsVision: '',
  },
};

export type SectionId =
  | 'identity'
  | 'motivation'
  | 'experience'
  | 'behavior'
  | 'availability'
  | 'position'
  | 'salary'
  | 'practical';

export interface QuestionDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'choice';
  placeholder?: string;
  required?: boolean;
  maxLength: number;
  options?: string[];
  detailKey?: string;
  detailPlaceholder?: string;
  suggestions?: string[];
}

export interface SectionDef {
  id: SectionId;
  number: string;
  shortTitle: string;
  title: string;
  description: string;
  questions: QuestionDef[];
}

export const INTERVIEW_SECTIONS: SectionDef[] = [
  {
    id: 'identity',
    number: '01',
    shortTitle: 'Identité',
    title: 'Identité et présentation',
    description: 'Informations de base et première présentation du candidat.',
    questions: [
      {
        key: 'fullName',
        label: 'Comment vous appelez-vous ?',
        type: 'text',
        placeholder: 'Nom et prénom complets',
        required: true,
        maxLength: FIELD_LIMITS.fullName,
      },
      {
        key: 'age',
        label: 'Quel âge avez-vous ?',
        type: 'text',
        placeholder: 'Ex. 24 ans',
        maxLength: FIELD_LIMITS.age,
      },
      {
        key: 'address',
        label: 'Où habitez-vous ?',
        type: 'text',
        placeholder: 'Quartier, commune ou ville',
        maxLength: FIELD_LIMITS.address,
      },
      {
        key: 'phone',
        label: 'Numéro de téléphone (optionnel)',
        type: 'text',
        placeholder: 'Pour recontacter le candidat',
        maxLength: FIELD_LIMITS.phone,
      },
      {
        key: 'presentation',
        label: 'Pouvez-vous vous présenter brièvement ?',
        type: 'textarea',
        placeholder: 'Parcours, personnalité, objectifs…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'currentStatus',
        label: 'Quelle est votre situation actuelle ?',
        type: 'choice',
        options: ['Sans emploi', 'En poste', 'Étudiant(e)', 'Indépendant(e)', 'En reconversion'],
        maxLength: FIELD_LIMITS.currentStatus,
      },
      {
        key: 'educationLevel',
        label: "Quel est votre niveau d'études ?",
        type: 'choice',
        options: ['Primaire', 'Collège / BEPC', 'Lycée / Baccalauréat', 'Bac+2 (BTS / DUT)', 'Bac+3 (Licence)', 'Bac+4/5 (Master)', 'Autre'],
        maxLength: FIELD_LIMITS.educationLevel,
      },
    ],
  },
  {
    id: 'motivation',
    number: '02',
    shortTitle: 'Motivation',
    title: 'Motivation',
    description: "Intérêt pour l'entreprise, projection dans le poste et volonté d'apprendre.",
    questions: [
      {
        key: 'whyWorkHere',
        label: 'Pourquoi souhaitez-vous travailler dans notre entreprise ?',
        type: 'textarea',
        placeholder: 'Vos motivations principales…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'whyChooseUs',
        label: 'Pourquoi avez-vous choisi notre entreprise ?',
        type: 'textarea',
        placeholder: "Ce qui vous attire vers notre entreprise…",
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'jobMotivation',
        label: "Qu'est-ce qui vous motive à chercher un emploi ?",
        type: 'textarea',
        placeholder: 'Raisons personnelles ou professionnelles…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'jobExpectations',
        label: "Qu'attendez-vous de ce travail ?",
        type: 'textarea',
        placeholder: 'Évolution, stabilité, environnement, apprentissage…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'whyHireMe',
        label: 'Pourquoi devrions-nous vous recruter ?',
        type: 'textarea',
        placeholder: 'Vos atouts et votre valeur ajoutée…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'readyToLearn',
        label: 'Êtes-vous prêt à apprendre de nouvelles choses ?',
        type: 'choice',
        options: ['Oui, totalement', 'Oui, avec accompagnement', 'Non'],
        maxLength: FIELD_LIMITS.mediumChoice,
        detailKey: 'readyToLearnDetails',
        detailPlaceholder: 'Précisions éventuelles…',
      },
    ],
  },
  {
    id: 'experience',
    number: '03',
    shortTitle: 'Expériences',
    title: 'Expériences professionnelles',
    description: 'Parcours antérieur, responsabilités exercées et habitude du travail collectif.',
    questions: [
      {
        key: 'hasWorkedBefore',
        label: 'Avez-vous déjà travaillé dans une entreprise ?',
        type: 'choice',
        options: ['Oui', 'Non', 'Stages uniquement'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'previousRole',
        label: 'Quel poste avez-vous déjà occupé ?',
        type: 'text',
        placeholder: 'Ex. Vendeur, caissier, magasinier…',
        maxLength: FIELD_LIMITS.previousRole,
      },
      {
        key: 'previousResponsibilities',
        label: 'Quelles étaient vos responsabilités ?',
        type: 'textarea',
        placeholder: 'Missions quotidiennes, tâches réalisées…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'previousDuration',
        label: 'Combien de temps avez-vous travaillé dans cette entreprise ?',
        type: 'text',
        placeholder: 'Ex. 18 mois, 2 ans…',
        maxLength: FIELD_LIMITS.previousDuration,
      },
      {
        key: 'reasonForLeaving',
        label: 'Pourquoi avez-vous quitté votre ancien emploi ?',
        type: 'textarea',
        placeholder: 'Motif de départ ou fin de contrat…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'workedInTeam',
        label: 'Avez-vous déjà travaillé en équipe ?',
        type: 'choice',
        options: ['Oui', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
        detailKey: 'workedInTeamDetails',
        detailPlaceholder: "Taille de l'équipe, rôle occupé, expérience…",
      },
    ],
  },
  {
    id: 'behavior',
    number: '04',
    shortTitle: 'Comportement',
    title: 'Comportement et discipline',
    description: 'Attitude professionnelle, gestion des clients et respect du cadre de travail.',
    questions: [
      {
        key: 'isPunctual',
        label: 'Êtes-vous ponctuel ?',
        type: 'choice',
        options: ['Oui, toujours', 'En général', 'Parfois difficile'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'angryClientReaction',
        label: "Comment réagissez-vous lorsqu'un client est mécontent ?",
        type: 'textarea',
        placeholder: 'Écoute, calme, recherche de solution…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'difficultSituationHandling',
        label: 'Comment gérez-vous une situation difficile ?',
        type: 'textarea',
        placeholder: 'Méthode, sang-froid, adaptation…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'workUnderPressure',
        label: 'Êtes-vous capable de travailler sous pression ?',
        type: 'choice',
        options: ['Oui', 'Moyennement', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
        detailKey: 'workUnderPressureDetails',
        detailPlaceholder: 'Exemple concret ou contexte vécu…',
      },
      {
        key: 'managerFeedbackReaction',
        label: "Comment réagissez-vous lorsqu'un responsable vous fait une remarque ?",
        type: 'textarea',
        placeholder: 'Réaction face aux retours constructifs…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'respectInstructions',
        label: 'Êtes-vous respectueux des consignes ?',
        type: 'choice',
        options: ['Oui, totalement', 'Oui, en général', 'Cela dépend'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'helpColleague',
        label: "Que faites-vous lorsqu'un collègue rencontre une difficulté ?",
        type: 'textarea',
        placeholder: 'Entraide, relais, soutien…',
        maxLength: FIELD_LIMITS.longText,
      },
    ],
  },
  {
    id: 'availability',
    number: '05',
    shortTitle: 'Disponibilité',
    title: 'Disponibilité',
    description: 'Prise de poste, horaires, week-ends et engagement envers le règlement intérieur.',
    questions: [
      {
        key: 'availableImmediately',
        label: 'Êtes-vous disponible immédiatement ?',
        type: 'choice',
        options: ['Oui', 'Sous préavis', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'workWeekends',
        label: 'Êtes-vous prêt à travailler les week-ends si nécessaire ?',
        type: 'choice',
        options: ['Oui', 'Occasionnellement', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'flexibleHours',
        label: 'Êtes-vous flexible concernant les horaires ?',
        type: 'choice',
        options: ['Oui', 'Sous conditions', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'commitments',
        label: 'Avez-vous des engagements qui pourraient empêcher votre disponibilité ?',
        type: 'textarea',
        placeholder: 'Études, contraintes, autre activité… (ou écrire Aucun)',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'respectRules',
        label: "Êtes-vous prêt à respecter le règlement intérieur de l'entreprise ?",
        type: 'choice',
        options: ['Oui', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
    ],
  },
  {
    id: 'position',
    number: '06',
    shortTitle: 'Poste',
    title: 'Poste recherché',
    description: 'Compétences opérationnelles, accueil client, rayons et caisse.',
    questions: [
      {
        key: 'desiredRole',
        label: 'Quel poste souhaitez-vous occuper ?',
        type: 'text',
        placeholder: 'Ex. Vendeur, caissier, magasinier…',
        maxLength: FIELD_LIMITS.desiredRole,
        suggestions: [
          'Vendeur / Conseiller',
          'Hôte(sse) de caisse',
          'Magasinier / Mise en rayon',
          'Accueil / Réception',
          'Responsable de rayon',
        ],
      },
      {
        key: 'roleSkills',
        label: 'Quelles sont vos compétences pour ce poste ?',
        type: 'textarea',
        placeholder: 'Savoir-faire techniques et relationnels…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'professionalQualities',
        label: 'Quelles sont vos qualités professionnelles ?',
        type: 'textarea',
        placeholder: 'Vos points forts…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'areasToImprove',
        label: 'Quels sont vos points à améliorer ?',
        type: 'textarea',
        placeholder: 'Axes sur lesquels vous souhaitez progresser…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'welcomeClients',
        label: "Êtes-vous capable d'accueillir et d'orienter les clients ?",
        type: 'choice',
        options: ['Oui', 'Avec formation', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'manageStockAndShelves',
        label: 'Savez-vous gérer les marchandises et les rayons ?',
        type: 'choice',
        options: ['Oui', 'Notions de base', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
      {
        key: 'workAtCheckout',
        label: 'Savez-vous travailler à la caisse ?',
        type: 'choice',
        options: ['Oui', 'Notions de base', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
    ],
  },
  {
    id: 'salary',
    number: '07',
    shortTitle: 'Salaire',
    title: 'Prétentions salariales',
    description: 'Attentes financières, conditions de travail et ouverture à la négociation.',
    questions: [
      {
        key: 'expectedSalary',
        label: 'Quel salaire souhaitez-vous recevoir ?',
        type: 'text',
        placeholder: 'Montant mensuel souhaité et devise',
        maxLength: FIELD_LIMITS.expectedSalary,
      },
      {
        key: 'workingConditionsExpectations',
        label: 'Quelles sont vos attentes concernant les conditions de travail ?',
        type: 'textarea',
        placeholder: 'Cadre, horaires, transport, avantages, contrat…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'openToSalaryDiscussion',
        label: "Seriez-vous prêt à discuter du salaire proposé par l'entreprise ?",
        type: 'choice',
        options: ['Oui', 'Sous conditions', 'Non'],
        maxLength: FIELD_LIMITS.shortChoice,
      },
    ],
  },
  {
    id: 'practical',
    number: '08',
    shortTitle: 'Mises en situation',
    title: "Questions pratiques pour terminer l'entretien",
    description: 'Scénarios concrets de terrain et projection professionnelle à deux ans.',
    questions: [
      {
        key: 'insultedByClient',
        label: 'Si un client vous insulte, comment réagissez-vous ?',
        type: 'textarea',
        placeholder: 'Votre réaction…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'mistakeAtWork',
        label: 'Si vous constatez une erreur dans votre travail, que faites-vous ?',
        type: 'textarea',
        placeholder: 'Votre réaction…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'arrivingLate',
        label: 'Si vous arrivez en retard, quelle sera votre réaction ?',
        type: 'textarea',
        placeholder: 'Votre réaction…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'unfamiliarTask',
        label: 'Si votre responsable vous confie une tâche que vous ne maîtrisez pas, que faites-vous ?',
        type: 'textarea',
        placeholder: 'Votre réaction…',
        maxLength: FIELD_LIMITS.longText,
      },
      {
        key: 'twoYearsVision',
        label: 'Où vous voyez-vous professionnellement dans deux ans ?',
        type: 'textarea',
        placeholder: 'Vos objectifs et projections…',
        maxLength: FIELD_LIMITS.longText,
      },
    ],
  },
];

export function countSectionCompletion(draft: CandidateDraft, sectionId: SectionId): { filled: number; total: number } {
  const section = INTERVIEW_SECTIONS.find((s) => s.id === sectionId);
  if (!section) return { filled: 0, total: 0 };
  const data = draft[sectionId] as unknown as Record<string, string>;
  let filled = 0;
  for (const q of section.questions) {
    const val = (data[q.key] ?? '').trim();
    if (val.length > 0) filled += 1;
  }
  return { filled, total: section.questions.length };
}

export function countTotalCompletion(draft: CandidateDraft): { filled: number; total: number } {
  let filled = 0;
  let total = 0;
  for (const section of INTERVIEW_SECTIONS) {
    const c = countSectionCompletion(draft, section.id);
    filled += c.filled;
    total += c.total;
  }
  return { filled, total };
}
