import { ArrowLeft, Mail, Save } from 'lucide-react';
import {
  CandidateEvaluation,
  CandidateRecord,
  CandidateStatus,
  computeTotalScore,
  EVALUATION_CRITERIA,
  EvaluationCriterionKey,
  FIELD_LIMITS,
  getScoreBand,
  STATUS_META,
} from '../types/interview';

interface EvaluationSheetViewProps {
  candidateName: string;
  desiredRole: string;
  evaluation: CandidateEvaluation;
  status: CandidateStatus;
  onChangeScore: (key: EvaluationCriterionKey, score: number) => void;
  onChangeNotes: (notes: string) => void;
  onChangeStatus: (status: CandidateStatus) => void;
  onSave: () => void;
  onSendEmail: () => void;
  onBackToForm: () => void;
  isSaving: boolean;
  isEditingExisting: boolean;
  candidates: CandidateRecord[];
  selectedCandidateId: string | null;
  onSelectCandidate: (candidateId: string | null) => void;
  isSignedIn: boolean;
}

const SCORE_OPTIONS = [0, 1, 2, 3, 4, 5];
const STATUS_OPTIONS: CandidateStatus[] = ['en_attente', 'retenu', 'a_revoir', 'refuse'];

export function EvaluationSheetView({
  candidateName,
  desiredRole,
  evaluation,
  status,
  onChangeScore,
  onChangeNotes,
  onChangeStatus,
  onSave,
  onSendEmail,
  onBackToForm,
  isSaving,
  isEditingExisting,
  candidates,
  selectedCandidateId,
  onSelectCandidate,
  isSignedIn,
}: EvaluationSheetViewProps) {
  const total = computeTotalScore(evaluation);
  const band = getScoreBand(total);
  const percentage = Math.round((total / 40) * 100);

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs text-[#6B7280] mb-1.5">
            {candidateName ? `${candidateName}${desiredRole ? ` · ${desiredRole}` : ''}` : 'Brouillon en cours'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#111827]">
            Fiche d&apos;évaluation du candidat
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToForm}
            className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Formulaire</span>
          </button>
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
            onClick={onSave}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSaving
                ? 'Enregistrement…'
                : isEditingExisting
                ? "Enregistrer l'évaluation"
                : 'Enregistrer le dossier'}
            </span>
          </button>
        </div>
      </div>

      {/* Candidate switcher when signed in and dossiers exist */}
      {isSignedIn && candidates.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="eval_candidate_select" className="text-sm font-medium text-[#374151]">
            Dossier évalué
          </label>
          <select
            id="eval_candidate_select"
            value={selectedCandidateId ?? '__draft__'}
            onChange={(e) => {
              const val = e.target.value;
              onSelectCandidate(val === '__draft__' ? null : val);
            }}
            className="sm:w-[340px] px-3.5 py-2 text-sm text-[#111827] bg-white border border-[#D1D5DB] rounded-md focus:outline-none focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15"
          >
            <option value="__draft__">Brouillon actuel ({candidateName || 'Sans nom'})</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.totalScore}/40 ({STATUS_META[c.status].label})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Main rubric sheet */}
      <div className="mt-6 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8F8F6]">
                <th className="py-3.5 px-5 sm:px-6 text-xs font-semibold text-[#4B5563]">
                  Critères
                </th>
                <th className="py-3.5 px-4 text-xs font-semibold text-[#4B5563] text-center">
                  Barème (0 à 5)
                </th>
                <th className="py-3.5 px-5 sm:px-6 text-xs font-semibold text-[#4B5563] text-right">
                  Note sur 5
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {EVALUATION_CRITERIA.map((criterion) => {
                const currentScore = evaluation[criterion.key];
                return (
                  <tr key={criterion.key} className="hover:bg-[#FAFAF8] transition-colors">
                    <td className="py-4 px-5 sm:px-6 align-middle">
                      <div className="text-[15px] font-medium text-[#111827]">
                        {criterion.label}
                      </div>
                      <div className="text-xs text-[#6B7280] mt-0.5">
                        {criterion.description}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-middle">
                      <div
                        className="flex items-center justify-center gap-1"
                        role="radiogroup"
                        aria-label={`Note pour ${criterion.label}`}
                      >
                        {SCORE_OPTIONS.map((num) => {
                          const selected = currentScore === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => onChangeScore(criterion.key, num)}
                              className={`w-9 h-9 sm:w-10 sm:h-10 text-sm font-mono tabular-nums font-medium rounded-md border transition-colors cursor-pointer shrink-0 ${
                                selected
                                  ? 'bg-[#16423C] border-[#16423C] text-white'
                                  : 'bg-white border-[#D1D5DB] text-[#374151] hover:border-[#16423C] hover:text-[#16423C]'
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-4 px-5 sm:px-6 text-right align-middle whitespace-nowrap">
                      <span className="font-mono text-base font-semibold tabular-nums text-[#111827]">
                        {currentScore}
                      </span>
                      <span className="font-mono text-sm text-[#6B7280]"> / 5</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#111827]/15 bg-[#F8F8F6]">
                <td className="py-5 px-5 sm:px-6">
                  <div className="text-base font-semibold text-[#111827]">Total</div>
                  <div className="text-xs text-[#4B5563] mt-0.5">
                    Appréciation : {band}
                  </div>
                </td>
                <td className="py-5 px-4">
                  <div className="max-w-[240px] mx-auto">
                    <div className="h-2 bg-[#E5E7EB] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16423C] transition-all duration-200"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-5 px-5 sm:px-6 text-right whitespace-nowrap">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#16423C]">
                    {total}
                  </span>
                  <span className="font-mono text-sm text-[#6B7280]"> / 40</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Decision & notes */}
      <div className="mt-6 bg-white border border-[#E5E7EB] rounded-lg px-6 py-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-[#111827] mb-3">
            Décision sur la candidature
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Décision">
            {STATUS_OPTIONS.map((opt) => {
              const meta = STATUS_META[opt];
              const selected = status === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeStatus(opt)}
                  className={`min-h-[42px] px-3 py-2 text-sm font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                      : 'bg-white border-[#D1D5DB] text-[#4B5563] hover:text-[#111827] hover:bg-[#F8F8F6]'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-6 border-t border-[#E5E7EB]">
          <label htmlFor="eval_notes" className="block text-sm font-medium text-[#111827] mb-2">
            Observations du recruteur
          </label>
          <textarea
            id="eval_notes"
            rows={4}
            maxLength={FIELD_LIMITS.notes}
            value={evaluation.notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Points forts remarqués, réserves éventuelles, suite à donner…"
            className="w-full px-3.5 py-2.5 text-[15px] text-[#111827] placeholder:text-[#9CA3AF] bg-[#F8F8F6] border border-[#D1D5DB] rounded-md focus:outline-none focus:bg-white focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15 transition-colors resize-y leading-relaxed"
          />
          {evaluation.notes.length > FIELD_LIMITS.notes * 0.8 && (
            <div className="mt-1.5 text-right text-xs font-mono tabular-nums text-[#6B7280]">
              {evaluation.notes.length} / {FIELD_LIMITS.notes}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
