import { onAuthStateChanged, User } from 'firebase/auth';
import { CheckCircle2, LogOut, User as UserIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DossierDetailView } from './components/DossierDetailView';
import { DossiersListView } from './components/DossiersListView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InterviewFormView } from './components/InterviewFormView';
import {
  createCandidate,
  deleteCandidate,
  listCandidates,
  updateCandidateFull,
} from './lib/candidatesService';
import { auth, signInWithGoogle, signOutUser, testConnection } from './lib/firebase';
import {
  CandidateDraft,
  CandidateRecord,
  INITIAL_DRAFT,
  SectionId,
} from './types/interview';

type AppView = 'form' | 'submitted' | 'dossiers' | 'detail';

const DRAFT_STORAGE_KEY = 'cahier_entretien_draft_v2';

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
  const [submittedName, setSubmittedName] = useState<string>('');

  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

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
      setListError('Impossible de charger les réponses. Vérifiez votre connexion et réessayez.');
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
    }
  }, [authReady, user, refreshCandidates]);

  useEffect(() => {
    if (editingCandidateId || view === 'submitted') return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
        setLastLocalSave(
          new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        // ignore storage quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [draft, editingCandidateId, view]);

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
    showToast('Formulaire réinitialisé.', 'info');
  };

  const handleSubmitForm = async () => {
    const trimmedName = draft.identity.fullName.trim();
    if (!trimmedName) {
      setValidationError(
        'Veuillez renseigner votre nom complet (Section 01 : Comment vous appelez-vous ?) avant de valider.'
      );
      setActiveSectionId('identity');
      setView('form');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const snapshot: CandidateDraft = {
      identity: { ...draft.identity },
      motivation: { ...draft.motivation },
      experience: { ...draft.experience },
      behavior: { ...draft.behavior },
      availability: { ...draft.availability },
      position: { ...draft.position },
      salary: { ...draft.salary },
      practical: { ...draft.practical },
    };

    setIsSubmitting(true);
    setValidationError(null);
    try {
      if (editingCandidateId && user) {
        await updateCandidateFull(editingCandidateId, snapshot);
        await refreshCandidates();
        setSelectedDetailId(editingCandidateId);
        setEditingCandidateId(null);
        setDraft(loadDraftFromStorage());
        setView('detail');
        showToast('Réponses mises à jour avec succès.', 'success');
        return;
      }

      // Send submission directly to the server (never asks visitor for an email)
      const apiRes = await fetch('/api/submit-dossier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft: snapshot }),
      });
      const apiData = (await apiRes.json()) as { ok?: boolean; error?: string };
      if (!apiRes.ok || apiData.ok === false) {
        setValidationError(apiData.error || "L'envoi du formulaire a échoué. Veuillez réessayer.");
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Also persist to Firestore when signed in
      if (user) {
        await createCandidate(snapshot);
        await refreshCandidates();
      }

      setSubmittedName(trimmedName);
      setDraft(INITIAL_DRAFT);
      setActiveSectionId('identity');
      setLastLocalSave(null);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      setView('submitted');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setValidationError("Une erreur est survenue lors de l'envoi. Veuillez réessayer.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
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

  const handleDeleteCandidate = async (candidateId: string) => {
    setIsDeleting(true);
    try {
      await deleteCandidate(candidateId);
      await refreshCandidates();
      setSelectedDetailId(null);
      if (editingCandidateId === candidateId) setEditingCandidateId(null);
      setView('dossiers');
      showToast('Formulaire supprimé.', 'info');
    } catch (err) {
      console.error(err);
      showToast('Impossible de supprimer ce formulaire.', 'error');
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

  const handleNavClick = (target: 'form' | 'dossiers') => {
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isNavActive = (tab: 'form' | 'dossiers') => {
    if (tab === 'dossiers') return view === 'dossiers' || view === 'detail';
    return view === 'form' || view === 'submitted';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#111827]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavClick('form')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cahier d&apos;Entretien
          </button>

          <nav aria-label="Navigation principale" className="flex items-center gap-6 sm:gap-8">
            <button
              type="button"
              onClick={() => handleNavClick('form')}
              className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isNavActive('form') ? 'text-[#16423C]' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <span>Formulaire</span>
              {isNavActive('form') && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#16423C]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('dossiers')}
              className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isNavActive('dossiers') ? 'text-[#16423C]' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <span>Réponses</span>
              {isNavActive('dossiers') && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#16423C]"
                />
              )}
            </button>
          </nav>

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

      <main className="flex-1">
        {view === 'form' && (
          <InterviewFormView
            draft={draft}
            activeSectionId={activeSectionId}
            onSelectSection={setActiveSectionId}
            onUpdateField={handleUpdateField}
            onSubmitForm={() => void handleSubmitForm()}
            onResetDraft={handleResetDraft}
            isSubmitting={isSubmitting}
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

        {view === 'submitted' && (
          <div className="max-w-[640px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
            <div className="bg-white border border-[#E5E7EB] rounded-lg px-8 py-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#EAF1EF] flex items-center justify-center mb-5">
                <CheckCircle2 className="w-6 h-6 text-[#16423C]" />
              </div>
              <h1 className="font-display text-3xl font-medium tracking-tight text-[#111827]">
                Formulaire envoyé avec succès
              </h1>
              <p className="mt-3 text-[15px] text-[#4B5563] leading-relaxed">
                Merci{submittedName ? ` ${submittedName}` : ''}, vos réponses ont bien été transmises.
              </p>
              <div className="mt-8 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedName('');
                    setView('form');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer"
                >
                  Remplir un nouveau formulaire
                </button>
              </div>
            </div>
          </div>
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

      <footer className="no-print border-t border-[#E5E7EB] py-6 mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>Cahier d&apos;Entretien · Formulaire d&apos;inscription</span>
          <span>
            {user
              ? 'Les réponses enregistrées sont associées à votre compte.'
              : 'Vos réponses sont sauvegardées en brouillon avant validation.'}
          </span>
        </div>
      </footer>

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
