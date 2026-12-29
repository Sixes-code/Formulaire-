import { ArrowLeft, ArrowRight, Check, Mail, RotateCcw, Save } from 'lucide-react';
import {
  CandidateDraft,
  computeTotalScore,
  countSectionCompletion,
  countTotalCompletion,
  INTERVIEW_SECTIONS,
  QuestionDef,
  SectionId,
} from '../types/interview';

interface InterviewFormViewProps {
  draft: CandidateDraft;
  activeSectionId: SectionId;
  onSelectSection: (sectionId: SectionId) => void;
  onUpdateField: (sectionId: SectionId, key: string, value: string) => void;
  onGoToEvaluation: () => void;
  onSaveDossier: () => void;
  onSendEmail: () => void;
  onResetDraft: () => void;
  isSaving: boolean;
  editingCandidateName: string | null;
  onCancelEdit?: () => void;
  lastLocalSave: string | null;
  validationError: string | null;
}

export function InterviewFormView({
  draft,
  activeSectionId,
  onSelectSection,
  onUpdateField,
  onGoToEvaluation,
  onSaveDossier,
  onSendEmail,
  onResetDraft,
  isSaving,
  editingCandidateName,
  onCancelEdit,
  lastLocalSave,
  validationError,
}: InterviewFormViewProps) {
  const activeIndex = INTERVIEW_SECTIONS.findIndex((s) => s.id === activeSectionId);
  const activeSection = INTERVIEW_SECTIONS[activeIndex] ?? INTERVIEW_SECTIONS[0];
  const totalCompletion = countTotalCompletion(draft);
  const totalScore = computeTotalScore(draft.evaluation);
  const progressPct = totalCompletion.total > 0
    ? Math.round((totalCompletion.filled / totalCompletion.total) * 100)
    : 0;

  const isFirst = activeIndex === 0;
  const isLast = activeIndex === INTERVIEW_SECTIONS.length - 1;

  const handlePrev = () => {
    if (!isFirst) {
      onSelectSection(INTERVIEW_SECTIONS[activeIndex - 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNext = () => {
    if (!isLast) {
      onSelectSection(INTERVIEW_SECTIONS[activeIndex + 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onGoToEvaluation();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderQuestion = (q: QuestionDef, sectionId: SectionId, index: number) => {
    const sectionData = draft[sectionId] as unknown as Record<string, string>;
    const value = sectionData[q.key] ?? '';
    const detailValue = q.detailKey ? sectionData[q.detailKey] ?? '' : '';
    const inputId = `${sectionId}_${q.key}`;
    const showCharCount = value.length > q.maxLength * 0.8;

    return (
      <div
        key={q.key}
        className={`py-6 ${index > 0 ? 'border-t border-[#E5E7EB]' : ''}`}
      >
        <label
          htmlFor={inputId}
          className="block text-[15px] font-medium text-[#111827] leading-snug mb-3"
        >
          <span>{q.label}</span>
          {q.required && (
            <span className="text-[#B91C1C] ml-1" aria-hidden="true">*</span>
          )}
        </label>

        {q.type === 'text' && (
          <div>
            <input
              id={inputId}
              type="text"
              value={value}
              maxLength={q.maxLength}
              required={q.required}
              placeholder={q.placeholder}
              onChange={(e) => onUpdateField(sectionId, q.key, e.target.value)}
              className="w-full px-3.5 py-2.5 text-[15px] text-[#111827] placeholder:text-[#9CA3AF] bg-[#F8F8F6] border border-[#D1D5DB] rounded-md focus:outline-none focus:bg-white focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15 transition-colors"
            />
            {q.suggestions && q.suggestions.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {q.suggestions.map((suggestion) => {
                  const selected = value === suggestion;
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => onUpdateField(sectionId, q.key, suggestion)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-[#EAF1EF] border-[#16423C] text-[#16423C]'
                          : 'bg-white border-[#E5E7EB] text-[#4B5563] hover:border-[#9CA3AF] hover:text-[#111827]'
                      }`}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {q.type === 'textarea' && (
          <textarea
            id={inputId}
            rows={3}
            value={value}
            maxLength={q.maxLength}
            placeholder={q.placeholder}
            onChange={(e) => onUpdateField(sectionId, q.key, e.target.value)}
            className="w-full px-3.5 py-2.5 text-[15px] text-[#111827] placeholder:text-[#9CA3AF] bg-[#F8F8F6] border border-[#D1D5DB] rounded-md focus:outline-none focus:bg-white focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15 transition-colors resize-y min-h-[88px] leading-relaxed"
          />
        )}

        {q.type === 'choice' && q.options && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={q.label}>
              {q.options.map((option) => {
                const isSelected = value === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() =>
                      onUpdateField(sectionId, q.key, isSelected ? '' : option)
                    }
                    className={`min-h-[40px] px-4 py-2 text-sm font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#16423C] border-[#16423C] text-white'
                        : 'bg-white border-[#D1D5DB] text-[#374151] hover:border-[#16423C]/50 hover:text-[#111827]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
            {q.detailKey && (
              <input
                type="text"
                value={detailValue}
                maxLength={1000}
                placeholder={q.detailPlaceholder ?? 'Précisions (optionnel)…'}
                onChange={(e) => onUpdateField(sectionId, q.detailKey!, e.target.value)}
                className="w-full px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] bg-[#F8F8F6] border border-[#D1D5DB] rounded-md focus:outline-none focus:bg-white focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15 transition-colors"
              />
            )}
          </div>
        )}

        {showCharCount && (
          <div className="mt-1.5 text-right text-xs font-mono tabular-nums text-[#6B7280]">
            {value.length} / {q.maxLength}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Page title row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs text-[#6B7280] mb-1.5 tabular-nums">
            {editingCandidateName
              ? `Modification du dossier · ${editingCandidateName}`
              : "Guide d'entretien d'embauche · 8 sections · 45 questions"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#111827]">
            {editingCandidateName ? 'Mettre à jour le dossier' : "Formulaire d'inscription"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {editingCandidateName && onCancelEdit ? (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Annuler
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetDraft}
              className="px-3.5 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] hover:bg-[#EFEFEB] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
              title="Réinitialiser le brouillon"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSendEmail}
            className="px-3.5 py-2 text-sm font-medium text-[#16423C] bg-white border border-[#16423C]/40 hover:bg-[#EAF1EF] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>Envoyer par e-mail</span>
          </button>
          <button
            type="button"
            onClick={onSaveDossier}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Enregistrement…' : editingCandidateName ? 'Mettre à jour' : 'Enregistrer le dossier'}</span>
          </button>
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
        >
          {validationError}
        </div>
      )}

      {/* Mobile horizontal step navigation */}
      <div className="lg:hidden mt-5 overflow-x-auto pb-2 -mx-4 px-4">
        <div className="flex items-center gap-1.5 w-max">
          {INTERVIEW_SECTIONS.map((sec) => {
            const c = countSectionCompletion(draft, sec.id);
            const active = sec.id === activeSectionId;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onSelectSection(sec.id)}
                className={`px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[#16423C] border-[#16423C] text-white'
                    : 'bg-white border-[#E5E7EB] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {sec.number}. {sec.shortTitle} ({c.filled}/{c.total})
              </button>
            );
          })}
          <button
            type="button"
            onClick={onGoToEvaluation}
            className="px-3 py-2 text-xs font-medium rounded-md border border-[#E5E7EB] bg-white text-[#16423C] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            Évaluation ({totalScore}/40)
          </button>
        </div>
      </div>

      {/* Two-column workspace */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8 items-start">
        {/* Left editorial rail */}
        <aside className="hidden lg:block sticky top-24">
          <div className="mb-5">
            <div className="flex items-baseline justify-between text-xs text-[#6B7280] mb-2">
              <span>Progression</span>
              <span className="font-mono tabular-nums text-[#111827] font-medium">
                {totalCompletion.filled}/{totalCompletion.total} · {progressPct}%
              </span>
            </div>
            <div className="h-1.5 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#16423C] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <nav aria-label="Sections du guide d'entretien" className="divide-y divide-[#ECECE8]">
            {INTERVIEW_SECTIONS.map((sec) => {
              const c = countSectionCompletion(draft, sec.id);
              const isActive = sec.id === activeSectionId;
              const isDone = c.filled === c.total;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    onSelectSection(sec.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-full flex items-center justify-between gap-2 py-2.5 px-2.5 text-left text-sm transition-colors cursor-pointer rounded-md ${
                    isActive
                      ? 'bg-[#EAF1EF] text-[#16423C] font-semibold'
                      : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#EFEFEB]/70 font-medium'
                  }`}
                >
                  <span className="truncate">
                    <span className="font-mono text-xs mr-2 opacity-75">{sec.number}</span>
                    {sec.shortTitle}
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isDone ? 'text-[#15803D]' : 'text-[#6B7280]'
                    }`}
                  >
                    {c.filled}/{c.total}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                onGoToEvaluation();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full flex items-center justify-between gap-2 py-3 px-2.5 text-left text-sm font-medium text-[#16423C] hover:bg-[#EAF1EF]/60 rounded-md transition-colors cursor-pointer mt-1"
            >
              <span className="truncate">
                <span className="font-mono text-xs mr-2 opacity-75">09</span>
                Évaluation
              </span>
              <span className="font-mono text-xs tabular-nums shrink-0">
                {totalScore}/40
              </span>
            </button>
          </nav>

          {lastLocalSave && (
            <p className="mt-5 px-2.5 text-xs text-[#6B7280] leading-relaxed">
              Brouillon sauvegardé localement à {lastLocalSave}.
            </p>
          )}
        </aside>

        {/* Active section form sheet */}
        <section className="bg-white border border-[#E5E7EB] rounded-lg px-6 sm:px-8 py-7 sm:py-8">
          <div className="pb-6 border-b border-[#E5E7EB]">
            <p className="font-mono text-xs text-[#6B7280] tabular-nums mb-1.5">
              Section {activeSection.number} sur 08
            </p>
            <h2 className="font-display text-2xl sm:text-[28px] font-medium tracking-tight text-[#111827] leading-tight">
              {activeSection.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
              {activeSection.description}
            </p>
          </div>

          <div>
            {activeSection.questions.map((q, idx) =>
              renderQuestion(q, activeSection.id, idx)
            )}
          </div>

          {/* Bottom step actions */}
          <div className="mt-6 pt-6 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handlePrev}
              disabled={isFirst}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Précédent</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[42px] px-5 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <span>{isLast ? "Passer à l'évaluation" : 'Section suivante'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
