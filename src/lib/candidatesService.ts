import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CandidateDraft,
  CandidateEvaluation,
  CandidateRecord,
  CandidateStatus,
  clampScore,
  computeTotalScore,
  EVALUATION_CRITERIA,
  FIELD_LIMITS,
  INTERVIEW_SECTIONS,
  STATUS_META,
} from '../types/interview';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const COLLECTION_NAME = 'candidates';
const VALID_STATUSES: CandidateStatus[] = ['en_attente', 'retenu', 'a_revoir', 'refuse'];

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeEvaluation(evaluation: CandidateEvaluation): CandidateEvaluation {
  return {
    presentation: clampScore(evaluation.presentation),
    oralExpression: clampScore(evaluation.oralExpression),
    motivation: clampScore(evaluation.motivation),
    punctuality: clampScore(evaluation.punctuality),
    discipline: clampScore(evaluation.discipline),
    experience: clampScore(evaluation.experience),
    teamSpirit: clampScore(evaluation.teamSpirit),
    availability: clampScore(evaluation.availability),
    notes: cleanString(evaluation.notes, FIELD_LIMITS.notes),
  };
}

function sanitizeStatus(status: CandidateStatus): CandidateStatus {
  return VALID_STATUSES.includes(status) ? status : 'en_attente';
}

export function sanitizeDraftPayload(draft: CandidateDraft) {
  const identity = {
    fullName: cleanString(draft.identity.fullName, FIELD_LIMITS.fullName),
    age: cleanString(draft.identity.age, FIELD_LIMITS.age),
    address: cleanString(draft.identity.address, FIELD_LIMITS.address),
    presentation: cleanString(draft.identity.presentation, FIELD_LIMITS.longText),
    currentStatus: cleanString(draft.identity.currentStatus, FIELD_LIMITS.currentStatus),
    educationLevel: cleanString(draft.identity.educationLevel, FIELD_LIMITS.educationLevel),
    phone: cleanString(draft.identity.phone, FIELD_LIMITS.phone),
  };

  const motivation = {
    whyWorkHere: cleanString(draft.motivation.whyWorkHere, FIELD_LIMITS.longText),
    whyChooseUs: cleanString(draft.motivation.whyChooseUs, FIELD_LIMITS.longText),
    jobMotivation: cleanString(draft.motivation.jobMotivation, FIELD_LIMITS.longText),
    jobExpectations: cleanString(draft.motivation.jobExpectations, FIELD_LIMITS.longText),
    whyHireMe: cleanString(draft.motivation.whyHireMe, FIELD_LIMITS.longText),
    readyToLearn: cleanString(draft.motivation.readyToLearn, FIELD_LIMITS.mediumChoice),
    readyToLearnDetails: cleanString(draft.motivation.readyToLearnDetails, FIELD_LIMITS.detail),
  };

  const experience = {
    hasWorkedBefore: cleanString(draft.experience.hasWorkedBefore, FIELD_LIMITS.shortChoice),
    previousRole: cleanString(draft.experience.previousRole, FIELD_LIMITS.previousRole),
    previousResponsibilities: cleanString(draft.experience.previousResponsibilities, FIELD_LIMITS.longText),
    previousDuration: cleanString(draft.experience.previousDuration, FIELD_LIMITS.previousDuration),
    reasonForLeaving: cleanString(draft.experience.reasonForLeaving, FIELD_LIMITS.longText),
    workedInTeam: cleanString(draft.experience.workedInTeam, FIELD_LIMITS.shortChoice),
    workedInTeamDetails: cleanString(draft.experience.workedInTeamDetails, FIELD_LIMITS.detail),
  };

  const behavior = {
    isPunctual: cleanString(draft.behavior.isPunctual, FIELD_LIMITS.shortChoice),
    angryClientReaction: cleanString(draft.behavior.angryClientReaction, FIELD_LIMITS.longText),
    difficultSituationHandling: cleanString(draft.behavior.difficultSituationHandling, FIELD_LIMITS.longText),
    workUnderPressure: cleanString(draft.behavior.workUnderPressure, FIELD_LIMITS.shortChoice),
    workUnderPressureDetails: cleanString(draft.behavior.workUnderPressureDetails, FIELD_LIMITS.detail),
    managerFeedbackReaction: cleanString(draft.behavior.managerFeedbackReaction, FIELD_LIMITS.longText),
    respectInstructions: cleanString(draft.behavior.respectInstructions, FIELD_LIMITS.shortChoice),
    helpColleague: cleanString(draft.behavior.helpColleague, FIELD_LIMITS.longText),
  };

  const availability = {
    availableImmediately: cleanString(draft.availability.availableImmediately, FIELD_LIMITS.shortChoice),
    workWeekends: cleanString(draft.availability.workWeekends, FIELD_LIMITS.shortChoice),
    flexibleHours: cleanString(draft.availability.flexibleHours, FIELD_LIMITS.shortChoice),
    commitments: cleanString(draft.availability.commitments, FIELD_LIMITS.longText),
    respectRules: cleanString(draft.availability.respectRules, FIELD_LIMITS.shortChoice),
  };

  const position = {
    desiredRole: cleanString(draft.position.desiredRole, FIELD_LIMITS.desiredRole),
    roleSkills: cleanString(draft.position.roleSkills, FIELD_LIMITS.longText),
    professionalQualities: cleanString(draft.position.professionalQualities, FIELD_LIMITS.longText),
    areasToImprove: cleanString(draft.position.areasToImprove, FIELD_LIMITS.longText),
    welcomeClients: cleanString(draft.position.welcomeClients, FIELD_LIMITS.shortChoice),
    manageStockAndShelves: cleanString(draft.position.manageStockAndShelves, FIELD_LIMITS.shortChoice),
    workAtCheckout: cleanString(draft.position.workAtCheckout, FIELD_LIMITS.shortChoice),
  };

  const salary = {
    expectedSalary: cleanString(draft.salary.expectedSalary, FIELD_LIMITS.expectedSalary),
    workingConditionsExpectations: cleanString(draft.salary.workingConditionsExpectations, FIELD_LIMITS.longText),
    openToSalaryDiscussion: cleanString(draft.salary.openToSalaryDiscussion, FIELD_LIMITS.shortChoice),
  };

  const practical = {
    insultedByClient: cleanString(draft.practical.insultedByClient, FIELD_LIMITS.longText),
    mistakeAtWork: cleanString(draft.practical.mistakeAtWork, FIELD_LIMITS.longText),
    arrivingLate: cleanString(draft.practical.arrivingLate, FIELD_LIMITS.longText),
    unfamiliarTask: cleanString(draft.practical.unfamiliarTask, FIELD_LIMITS.longText),
    twoYearsVision: cleanString(draft.practical.twoYearsVision, FIELD_LIMITS.longText),
  };

  const evaluation = sanitizeEvaluation(draft.evaluation);
  const status = sanitizeStatus(draft.status);
  const totalScore = computeTotalScore(evaluation);

  return {
    fullName: identity.fullName,
    desiredRole: position.desiredRole,
    status,
    totalScore,
    identity,
    motivation,
    experience,
    behavior,
    availability,
    position,
    salary,
    practical,
    evaluation,
  };
}

function generateCandidateId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `cand_${ts}_${rand}`;
}

function mapDocToCandidate(id: string, data: Record<string, unknown>): CandidateRecord {
  const createdRaw = data.createdAt;
  const updatedRaw = data.updatedAt;
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    fullName: String(data.fullName ?? ''),
    desiredRole: String(data.desiredRole ?? ''),
    status: sanitizeStatus(data.status as CandidateStatus),
    totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
    identity: data.identity as CandidateRecord['identity'],
    motivation: data.motivation as CandidateRecord['motivation'],
    experience: data.experience as CandidateRecord['experience'],
    behavior: data.behavior as CandidateRecord['behavior'],
    availability: data.availability as CandidateRecord['availability'],
    position: data.position as CandidateRecord['position'],
    salary: data.salary as CandidateRecord['salary'],
    practical: data.practical as CandidateRecord['practical'],
    evaluation: data.evaluation as CandidateRecord['evaluation'],
    createdAt: createdRaw instanceof Timestamp ? createdRaw.toDate() : null,
    updatedAt: updatedRaw instanceof Timestamp ? updatedRaw.toDate() : null,
  };
}

export async function listCandidates(): Promise<CandidateRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToCandidate(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    // Fallback without composite index if Firestore index is not yet created
    if (error instanceof Error && error.message.toLowerCase().includes('index')) {
      try {
        const qFallback = query(
          collection(db, COLLECTION_NAME),
          where('ownerId', '==', uid),
          limit(100)
        );
        const snap = await getDocs(qFallback);
        const items = snap.docs.map((d) => mapDocToCandidate(d.id, d.data() as Record<string, unknown>));
        return items.sort((a, b) => {
          const ta = a.updatedAt ? a.updatedAt.getTime() : 0;
          const tb = b.updatedAt ? b.updatedAt.getTime() : 0;
          return tb - ta;
        });
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, COLLECTION_NAME);
      }
    }
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function createCandidate(draft: CandidateDraft): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Connexion requise pour enregistrer le dossier.');
  }
  const sanitized = sanitizeDraftPayload(draft);
  if (!sanitized.fullName) {
    throw new Error('Le nom complet du candidat est obligatoire.');
  }
  const candidateId = generateCandidateId();
  const path = `${COLLECTION_NAME}/${candidateId}`;
  try {
    await setDoc(doc(db, COLLECTION_NAME, candidateId), {
      ownerId: uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return candidateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCandidateFull(candidateId: string, draft: CandidateDraft): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Connexion requise pour modifier le dossier.');
  }
  const sanitized = sanitizeDraftPayload(draft);
  if (!sanitized.fullName) {
    throw new Error('Le nom complet du candidat est obligatoire.');
  }
  const path = `${COLLECTION_NAME}/${candidateId}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, candidateId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCandidateEvaluation(
  candidateId: string,
  evaluation: CandidateEvaluation,
  status: CandidateStatus
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Connexion requise pour mettre à jour l'évaluation.");
  }
  const sanitizedEval = sanitizeEvaluation(evaluation);
  const sanitizedStatus = sanitizeStatus(status);
  const totalScore = computeTotalScore(sanitizedEval);
  const path = `${COLLECTION_NAME}/${candidateId}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, candidateId), {
      evaluation: sanitizedEval,
      totalScore,
      status: sanitizedStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCandidate(candidateId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Connexion requise pour supprimer le dossier.');
  }
  const path = `${COLLECTION_NAME}/${candidateId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, candidateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (str.includes(';') || str.includes('"') || str.includes(',')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCandidatesToCsv(candidates: CandidateRecord[]): void {
  const header: string[] = [
    'Nom complet',
    'Statut',
    'Poste recherché',
    'Total /40',
    ...EVALUATION_CRITERIA.map((c) => `${c.label} /5`),
    'Observations évaluateur',
    'Date de mise à jour',
  ];

  for (const section of INTERVIEW_SECTIONS) {
    for (const q of section.questions) {
      if (section.id === 'identity' && q.key === 'fullName') continue;
      if (section.id === 'position' && q.key === 'desiredRole') continue;
      header.push(q.label);
    }
  }

  const rows = candidates.map((c) => {
    const row: (string | number)[] = [
      c.fullName,
      STATUS_META[c.status].label,
      c.desiredRole,
      c.totalScore,
      ...EVALUATION_CRITERIA.map((crit) => c.evaluation[crit.key]),
      c.evaluation.notes,
      c.updatedAt ? c.updatedAt.toLocaleDateString('fr-FR') : '',
    ];
    for (const section of INTERVIEW_SECTIONS) {
      const sectionData = c[section.id] as unknown as Record<string, string>;
      for (const q of section.questions) {
        if (section.id === 'identity' && q.key === 'fullName') continue;
        if (section.id === 'position' && q.key === 'desiredRole') continue;
        let val = sectionData?.[q.key] ?? '';
        if (q.detailKey && sectionData?.[q.detailKey]) {
          val = val ? `${val} — ${sectionData[q.detailKey]}` : sectionData[q.detailKey];
        }
        row.push(val);
      }
    }
    return row.map(escapeCsvCell).join(';');
  });

  // UTF-8 BOM for proper French accent decoding in Microsoft Excel
  const csvContent = '\uFEFF' + [header.map(escapeCsvCell).join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateTag = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `cahier_entretien_dossiers_${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
