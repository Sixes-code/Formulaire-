import { onAuthStateChanged, User } from 'firebase/auth';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DossierDetailView } from './components/DossierDetailView';
import { DossiersListView } from './components/DossiersListView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EvaluationSheetView } from './components/EvaluationSheetView';
import { InterviewFormView } from './components/InterviewFormView';
import { SendEmailModal } from './components/SendEmailModal';
import {
  createCandidate,
  deleteCandidate,
  listCandidates,
  updateCandidateEvaluation,
  updateCandidateFull,
} from './lib/candidatesService';
import { DEFAULT_RECIPIENT_EMAIL } from './lib/emailService';
import {
  auth,
  clearCachedAccessToken,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  CandidateDraft,
  CandidateEvaluation,
  CandidateRecord,
  CandidateStatus,
  EvaluationCriterionKey,
  INITIAL_DRAFT,
  SectionId,
} from './types/interview';

type AppView = 'form' | 'evaluation' | 'dossiers' | 'detail';

const DRAFT_STORAGE_KEY = 'cahier_entretien_draft_v1';

function loadDraftFromStorage(): CandidateDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return INITIAL_DRAFT;
    const parsed = JSON.parse(raw) as Partial<CandidateDraft>;
    return {
      identity: { ...INITIAL_DRAFT.identity, ...(parsed.identity ?? {}) },
      motivation: { ...INITIAL_DRAFT.motivation, ...(parsed.motivation ?? {}) },
      experience: { ...INITIAL_DRAFT.experience, ...(parsed.experience ?? {}) },
      behavior: { ...INITIAL_DRAFT.behavior, ...(parsed.behavior ?? {}) },
      availability: { ...INITIAL_DRAFT.availability, ...(parsed.availability ?? {}) },
      position: { ...INITIAL_DRAFT.position, ...(parsed.position ?? {}) },
      salary: { ...INITIAL_DRAFT.salary, ...(parsed.salary ?? {}) },
      practical: { ...INITIAL_DRAFT.practical, ...(parsed.practical ?? {}) },
      evaluation: { ...INITIAL_DRAFT.evaluation, ...(parsed.evaluation ?? {}) },
      status: parsed.status ?? 'en_attente',
    };
  } catch {
    return INITIAL_DRAFT;
  }
}

function recordToDraft(c: CandidateRecord): CandidateDraft {
  return {
    identity: { ...INITIAL_DRAFT.identity, ...c.identity },
    motivation: { ...INITIAL_DRAFT.motivation, ...c.motivation },
    experience: { ...INITIAL_DRAFT.experience, ...c.experience },
    behavior: { ...INITIAL_DRAFT.behavior, ...c.behavior },
    availability: { ...INITIAL_DRAFT.availability, ...c.availability },
    position: { ...INITIAL_DRAFT.position, ...c.position },
    salary: { ...INITIAL_DRAFT.salary, ...c.salary },
    practical: { ...INITIAL_DRAFT.practical, ...c.practical },
    evaluation: { ...INITIAL_DRAFT.evaluation, ...c.evaluation },
    status: c.status,
  };
}

interface ToastState {
  message: string;
  tone: 'success' | 'error' | 'info';
}

function MainApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [view, setView] = useState<AppView>('form');
  const [activeSectionId, setActiveSectionId] = useState<SectionId>('identity');

  const [draft, setDraft] = useState<CandidateDraft>(() => loadDraftFromStorage());
  const [lastLocalSave, setLastLocalSave] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  // Separate evaluation state when scoring an existing saved dossier directly
  const [evalTargetId, setEvalTargetId] = useState<string | null>(null);
  const [evalTargetDraft, setEvalTargetDraft] = useState<CandidateEvaluation>(INITIAL_DRAFT.evaluation);
  const [evalTargetStatus, setEvalTargetStatus] = useState<CandidateStatus>('en_attente');

  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [emailModalDraft, setEmailModalDraft] = useState<CandidateDraft | null>(null);
  const [serverEmailConfigured, setServerEmailConfigured] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState(DEFAULT_RECIPIENT_EMAIL);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  // Validate Firestore connectivity and check server email configuration on boot
  useEffect(() => {
    void testConnection();
    fetch('/api/email-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { serverEmailConfigured?: boolean; recipient?: string } | null) => {
        if (!data) return;
        setServerEmailConfigured(Boolean(data.serverEmailConfigured));
        if (data.recipient) setRecipientEmail(data.recipient);
      })
      .catch(() => {
        // Fallback silently to Gmail confirmation flow if API unreachable
      });
  }, []);

  // Track Firebase Auth readiness and clear cached OAuth token on sign-out
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        clearCachedAccessToken();
      }
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Fetch user's candidate dossiers when signed in
  const refreshCandidates = useCallback(async () => {
    if (!auth.currentUser) {
      setCandidates([]);
      setListError(null);
      return;
    }
    setIsLoadingList(true);
    setListError(null);
    try {
      const items = await listCandidates();
      setCandidates(items);
    } catch (err) {
      console.error(err);
      setListError('Impossible de charger les dossiers. Vérifiez votre connexion et réessayez.');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void refreshCandidates();
    } else {
      setCandidates([]);
      setSelectedDetailId(null);
      setEditingCandidateId(null);
      setEvalTargetId(null);
    }
  }, [authReady, user, refreshCandidates]);

  // Auto-save active draft to localStorage (only when not editing an existing cloud dossier)
  useEffect(() => {
    if (editingCandidateId) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
        setLastLocalSave(
          new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [draft, editingCandidateId]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Connexion réussie.', 'success');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') return;
      showToast('La connexion a échoué. Veuillez réessayer.', 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('Déconnexion effectuée.', 'info');
      if (view === 'detail') setView('form');
    } catch {
      showToast('Impossible de se déconnecter.', 'error');
    }
  };

  const handleUpdateField = (sectionId: SectionId, key: string, value: string) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [key]: value,
      },
    }));
  };

  const handleResetDraft = () => {
    setDraft(INITIAL_DRAFT);
    setEditingCandidateId(null);
    setActiveSectionId('identity');
    setValidationError(null);
    setLastLocalSave(null);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Brouillon réinitialisé.', 'info');
  };

  const dispatchValidatedDossier = async (payload: CandidateDraft): Promise<'server_sent' | 'needs_gmail_modal'> => {
    if (serverEmailConfigured) {
      try {
        const res = await fetch('/api/submit-dossier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ draft: payload }),
        });
        const data = (await res.json()) as { sent?: boolean; recipient?: string };
        if (res.ok && data.sent) {
          return 'server_sent';
        }
      } catch (err) {
        console.error('Server email submission error:', err);
      }
    }
    return 'needs_gmail_modal';
  };

  const handleSaveDossier = async () => {
    const trimmedName = draft.identity.fullName.trim();
    if (!trimmedName) {
      setValidationError(
        'Veuillez renseigner le nom complet du candidat (Section 01 : Comment vous appelez-vous ?) avant de valider.'
      );
      setActiveSectionId('identity');
      setView('form');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const submittedSnapshot: CandidateDraft = {
      identity: { ...draft.identity },
      motivation: { ...draft.motivation },
      experience: { ...draft.experience },
      behavior: { ...draft.behavior },
      availability: { ...draft.availability },
      position: { ...draft.position },
      salary: { ...draft.salary },
      practical: { ...draft.practical },
      evaluation: { ...draft.evaluation },
      status: draft.status,
    };

    // If visitor is signed out and server email is configured, send directly without requiring login
    if (!user && serverEmailConfigured) {
      setIsSaving(true);
      setValidationError(null);
      try {
        const outcome = await dispatchValidatedDossier(submittedSnapshot);
        if (outcome === 'server_sent') {
          setDraft(INITIAL_DRAFT);
          setActiveSectionId('identity');
          try {
            window.localStorage.removeItem(DRAFT_STORAGE_KEY);
          } catch {
            // ignore
          }
          showToast(`Formulaire validé et envoyé à ${recipientEmail}.`, 'success');
        } else {
          setEmailModalDraft(submittedSnapshot);
        }
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setIsSaving(true);
    setValidationError(null);
    try {
      let saved = false;
      if (user) {
        if (editingCandidateId) {
          await updateCandidateFull(editingCandidateId, submittedSnapshot);
          await refreshCandidates();
          setSelectedDetailId(editingCandidateId);
          setEditingCandidateId(null);
          setDraft(loadDraftFromStorage());
          setView('detail');
          saved = true;
        } else {
          const newId = await createCandidate(submittedSnapshot);
          await refreshCandidates();
          setDraft(INITIAL_DRAFT);
          setActiveSectionId('identity');
          try {
            window.localStorage.removeItem(DRAFT_STORAGE_KEY);
          } catch {
            // ignore
          }
          setSelectedDetailId(newId);
          setView('detail');
          saved = true;
        }
      }

      const outcome = await dispatchValidatedDossier(submittedSnapshot);
      if (outcome === 'server_sent') {
        if (!saved) {
          setDraft(INITIAL_DRAFT);
          setActiveSectionId('identity');
          try {
            window.localStorage.removeItem(DRAFT_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
        showToast(`Dossier validé et envoyé à ${recipientEmail}.`, 'success');
      } else {
        setEmailModalDraft(submittedSnapshot);
        if (saved) {
          showToast('Dossier enregistré. Confirmez l’envoi par e-mail.', 'info');
        }
      }
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de la validation du dossier.", 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectEvalCandidate = (candidateId: string | null) => {
    if (!candidateId) {
      setEvalTargetId(null);
      return;
    }
    const found = candidates.find((c) => c.id === candidateId);
    if (!found) return;
    setEvalTargetId(found.id);
    setEvalTargetDraft({ ...found.evaluation });
    setEvalTargetStatus(found.status);
  };

  const handleSaveEvaluation = async () => {
    if (evalTargetId) {
      if (!user) return;
      const target = candidates.find((c) => c.id === evalTargetId);
      setIsSaving(true);
      try {
        await updateCandidateEvaluation(evalTargetId, evalTargetDraft, evalTargetStatus);
        await refreshCandidates();
        setSelectedDetailId(evalTargetId);
        setView('detail');
        if (target) {
          const snapshot: CandidateDraft = {
            ...recordToDraft(target),
            evaluation: { ...evalTargetDraft },
            status: evalTargetStatus,
          };
          const outcome = await dispatchValidatedDossier(snapshot);
          if (outcome === 'server_sent') {
            showToast(`Évaluation validée et envoyée à ${recipientEmail}.`, 'success');
          } else {
            setEmailModalDraft(snapshot);
            showToast('Évaluation enregistrée. Confirmez l’envoi par e-mail.', 'info');
          }
        } else {
          showToast('Fiche d’évaluation enregistrée.', 'success');
        }
      } catch (err) {
        console.error(err);
        showToast("Impossible d'enregistrer l'évaluation.", 'error');
      } finally {
        setIsSaving(false);
      }
    } else {
      await handleSaveDossier();
    }
  };

  const handleOpenCandidate = (c: CandidateRecord) => {
    setSelectedDetailId(c.id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditCandidateForm = (c: CandidateRecord) => {
    setEditingCandidateId(c.id);
    setDraft(recordToDraft(c));
    setActiveSectionId('identity');
    setValidationError(null);
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditCandidateEval = (c: CandidateRecord) => {
    setEvalTargetId(c.id);
    setEvalTargetDraft({ ...c.evaluation });
    setEvalTargetStatus(c.status);
    setView('evaluation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCandidate = async (candidateId: string) => {
    setIsDeleting(true);
    try {
      await deleteCandidate(candidateId);
      await refreshCandidates();
      setSelectedDetailId(null);
      if (editingCandidateId === candidateId) setEditingCandidateId(null);
      if (evalTargetId === candidateId) setEvalTargetId(null);
      setView('dossiers');
      showToast('Dossier supprimé.', 'info');
    } catch (err) {
      console.error(err);
      showToast('Impossible de supprimer ce dossier.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const editingCandidate = editingCandidateId
    ? candidates.find((c) => c.id === editingCandidateId) ?? null
    : null;

  const selectedDetailCandidate = selectedDetailId
    ? candidates.find((c) => c.id === selectedDetailId) ?? null
    : null;

  const evalTargetCandidate = evalTargetId
    ? candidates.find((c) => c.id === evalTargetId) ?? null
    : null;

  const handleNavClick = (target: AppView) => {
    if (target === 'evaluation') {
      if (!evalTargetId && editingCandidateId) {
        // stay tied to draft being edited
      }
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isNavActive = (tab: AppView) => {
    if (tab === 'dossiers') return view === 'dossiers' || view === 'detail';
    return view === tab;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#111827]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('form')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cahier d&apos;Entretien
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav aria-label="Navigation principale" className="flex items-center gap-5 sm:gap-7">
            {(
              [
                { id: 'form', label: 'Formulaire' },
                { id: 'evaluation', label: 'Évaluation' },
                { id: 'dossiers', label: 'Dossiers' },
              ] as { id: AppView; label: string }[]
            ).map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#16423C]' : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#16423C]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary auth control */}
          <div className="flex items-center shrink-0">
            {!authReady ? (
              <div className="w-24 h-8 bg-[#F3F4F6] rounded-md animate-pulse" />
            ) : user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={user.email ?? 'Compte connecté'}
                className="px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#16423C]" />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.displayName?.split(' ')[0] ?? 'Mon compte'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[#6B7280]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Connexion
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main viewport */}
      <main className="flex-1">
        {view === 'form' && (
          <InterviewFormView
            draft={draft}
            activeSectionId={activeSectionId}
            onSelectSection={setActiveSectionId}
            onUpdateField={handleUpdateField}
            onGoToEvaluation={() => {
              setEvalTargetId(null);
              setView('evaluation');
            }}
            onSaveDossier={() => void handleSaveDossier()}
            onResetDraft={handleResetDraft}
            isSaving={isSaving}
            editingCandidateName={editingCandidate?.fullName ?? null}
            onCancelEdit={() => {
              setEditingCandidateId(null);
              setDraft(loadDraftFromStorage());
              setView('detail');
            }}
            lastLocalSave={editingCandidateId ? null : lastLocalSave}
            validationError={validationError}
          />
        )}

        {view === 'evaluation' && (
          <EvaluationSheetView
            candidateName={
              evalTargetCandidate
                ? evalTargetCandidate.fullName
                : draft.identity.fullName
            }
            desiredRole={
              evalTargetCandidate
                ? evalTargetCandidate.desiredRole
                : draft.position.desiredRole
            }
            evaluation={evalTargetId ? evalTargetDraft : draft.evaluation}
            status={evalTargetId ? evalTargetStatus : draft.status}
            onChangeScore={(key: EvaluationCriterionKey, score: number) => {
              if (evalTargetId) {
                setEvalTargetDraft((prev) => ({ ...prev, [key]: score }));
              } else {
                setDraft((prev) => ({
                  ...prev,
                  evaluation: { ...prev.evaluation, [key]: score },
                }));
              }
            }}
            onChangeNotes={(notes: string) => {
              if (evalTargetId) {
                setEvalTargetDraft((prev) => ({ ...prev, notes }));
              } else {
                setDraft((prev) => ({
                  ...prev,
                  evaluation: { ...prev.evaluation, notes },
                }));
              }
            }}
            onChangeStatus={(status: CandidateStatus) => {
              if (evalTargetId) {
                setEvalTargetStatus(status);
              } else {
                setDraft((prev) => ({ ...prev, status }));
              }
            }}
            onSave={() => void handleSaveEvaluation()}
            onBackToForm={() => {
              if (evalTargetCandidate) {
                handleEditCandidateForm(evalTargetCandidate);
              } else {
                setView('form');
              }
            }}
            isSaving={isSaving}
            isEditingExisting={Boolean(evalTargetId)}
            candidates={candidates}
            selectedCandidateId={evalTargetId}
            onSelectCandidate={handleSelectEvalCandidate}
            isSignedIn={Boolean(user)}
          />
        )}

        {view === 'dossiers' && (
          <DossiersListView
            candidates={candidates}
            isLoading={isLoadingList}
            error={listError}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onOpenCandidate={handleOpenCandidate}
            onNewInterview={() => {
              setEditingCandidateId(null);
              setEvalTargetId(null);
              setView('form');
            }}
            onRetry={() => void refreshCandidates()}
          />
        )}

        {view === 'detail' && selectedDetailCandidate && (
          <DossierDetailView
            candidate={selectedDetailCandidate}
            onBack={() => setView('dossiers')}
            onEditForm={() => handleEditCandidateForm(selectedDetailCandidate)}
            onEditEvaluation={() => handleEditCandidateEval(selectedDetailCandidate)}
            onDelete={() => void handleDeleteCandidate(selectedDetailCandidate.id)}
            isDeleting={isDeleting}
          />
        )}

        {view === 'detail' && !selectedDetailCandidate && (
          <DossiersListView
            candidates={candidates}
            isLoading={isLoadingList}
            error={listError}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onOpenCandidate={handleOpenCandidate}
            onNewInterview={() => setView('form')}
            onRetry={() => void refreshCandidates()}
          />
        )}
      </main>

      {/* Quiet footer */}
      <footer className="no-print border-t border-[#E5E7EB] py-6 mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>Cahier d&apos;Entretien · Guide d&apos;embauche et fiche d&apos;évaluation (/40)</span>
          <span>
            {user
              ? 'Les dossiers enregistrés sont privés et associés à votre compte.'
              : 'Le brouillon est conservé localement sur cet appareil.'}
          </span>
        </div>
      </footer>

      <SendEmailModal
        open={Boolean(emailModalDraft)}
        draft={emailModalDraft ?? draft}
        recipientEmail={recipientEmail}
        onClose={() => setEmailModalDraft(null)}
        onSent={(recipient) => {
          if (!user && !editingCandidateId) {
            setDraft(INITIAL_DRAFT);
            setActiveSectionId('identity');
            try {
              window.localStorage.removeItem(DRAFT_STORAGE_KEY);
            } catch {
              // ignore
            }
          }
          showToast(`Dossier transmis à ${recipient}.`, 'success');
        }}
      />

      {/* Subtle toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 text-sm font-medium rounded-md border shadow-sm max-w-sm ${
            toast.tone === 'success'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
              : toast.tone === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              : 'bg-white border-[#D1D5DB] text-[#111827]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
