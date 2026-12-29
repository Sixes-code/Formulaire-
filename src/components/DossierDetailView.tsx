import { ArrowLeft, ClipboardCheck, Mail, Pencil, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  CandidateRecord,
  EVALUATION_CRITERIA,
  getScoreBand,
  INTERVIEW_SECTIONS,
  STATUS_META,
} from '../types/interview';

interface DossierDetailViewProps {
  candidate: CandidateRecord;
  onBack: () => void;
  onEditForm: () => void;
  onEditEvaluation: () => void;
  onSendEmail: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

export function DossierDetailView({
  candidate,
  onBack,
  onEditForm,
  onEditEvaluation,
  onSendEmail,
  onDelete,
  isDeleting,
}: DossierDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const statusMeta = STATUS_META[candidate.status];
  const scoreBand = getScoreBand(candidate.totalScore);

  const formattedDate = candidate.updatedAt
    ? candidate.updatedAt.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 print-surface">
      {/* Top actions (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 text-sm font-medium text-[#374151] hover:text-[#111827] hover:bg-[#EFEFEB] rounded-md transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tous les dossiers</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer / PDF</span>
          </button>
          <button
            type="button"
            onClick={onEditForm}
            className="px-3.5 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Pencil className="w-4 h-4" />
            <span>Modifier</span>
          </button>
          <button
            type="button"
            onClick={onSendEmail}
            className="px-3.5 py-2 text-sm font-medium text-[#16423C] bg-white border border-[#16423C]/40 hover:bg-[#EAF1EF] rounded-md transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Mail className="w-4 h-4" />
            <span>Envoyer par e-mail</span>
          </button>
          <button
            type="button"
            onClick={onEditEvaluation}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Évaluer</span>
          </button>
        </div>
      </div>

      {/* Main dossier document */}
      <article className="bg-white border border-[#E5E7EB] rounded-lg px-6 sm:px-10 py-8 sm:py-10 print-surface">
        {/* Document header */}
        <header className="pb-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] mb-2">
              <span className={`font-medium ${statusMeta.textClass}`}>
                {statusMeta.label}
              </span>
              {candidate.desiredRole && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{candidate.desiredRole}</span>
                </>
              )}
              {formattedDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Mis à jour le {formattedDate}</span>
                </>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#111827]">
              {candidate.fullName}
            </h1>
            {(candidate.identity.age || candidate.identity.address || candidate.identity.phone) && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#4B5563]">
                {candidate.identity.age && <span>{candidate.identity.age}</span>}
                {candidate.identity.age && candidate.identity.address && <span aria-hidden="true">·</span>}
                {candidate.identity.address && <span>{candidate.identity.address}</span>}
                {(candidate.identity.age || candidate.identity.address) && candidate.identity.phone && (
                  <span aria-hidden="true">·</span>
                )}
                {candidate.identity.phone && (
                  <span className="font-mono tabular-nums text-[13px]">{candidate.identity.phone}</span>
                )}
              </div>
            )}
          </div>

          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs text-[#6B7280]">Note globale</div>
            <div className="font-mono text-3xl font-semibold tabular-nums text-[#16423C] leading-tight">
              {candidate.totalScore}
              <span className="text-base font-normal text-[#6B7280]"> / 40</span>
            </div>
            <div className="text-xs text-[#4B5563] mt-0.5">{scoreBand}</div>
          </div>
        </header>

        {/* Evaluation rubric table */}
        <section className="py-8 border-b border-[#E5E7EB] print-break-inside-avoid">
          <h2 className="font-display text-xl font-medium text-[#111827] mb-4">
            Fiche d&apos;évaluation du candidat
          </h2>
          <div className="border border-[#E5E7EB] rounded-md overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F8F6] border-b border-[#E5E7EB] text-xs font-semibold text-[#4B5563]">
                  <th className="py-2.5 px-4">Critères</th>
                  <th className="py-2.5 px-4 text-right">Note sur 5</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {EVALUATION_CRITERIA.map((crit) => (
                  <tr key={crit.key}>
                    <td className="py-2.5 px-4 text-[#111827] font-medium">{crit.label}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#111827]">
                      {candidate.evaluation[crit.key]} / 5
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#F8F8F6] border-t border-[#E5E7EB] font-semibold text-sm">
                  <td className="py-3 px-4 text-[#111827]">Total</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#16423C]">
                    {candidate.totalScore} / 40
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {candidate.evaluation.notes && (
            <div className="mt-4 pt-4">
              <div className="text-xs font-semibold text-[#4B5563] mb-1">
                Observations du recruteur
              </div>
              <p className="text-sm text-[#111827] leading-relaxed whitespace-pre-line">
                {candidate.evaluation.notes}
              </p>
            </div>
          )}
        </section>

        {/* All 8 interview sections */}
        <div className="divide-y divide-[#E5E7EB]">
          {INTERVIEW_SECTIONS.map((section) => {
            const data = candidate[section.id] as unknown as Record<string, string>;
            return (
              <section key={section.id} className="py-7 print-break-inside-avoid">
                <h2 className="font-display text-xl font-medium text-[#111827] mb-5">
                  <span className="font-mono text-sm text-[#6B7280] mr-2">{section.number}.</span>
                  {section.title}
                </h2>
                <dl className="space-y-4">
                  {section.questions.map((q) => {
                    const value = (data?.[q.key] ?? '').trim();
                    const detail = q.detailKey ? (data?.[q.detailKey] ?? '').trim() : '';
                    return (
                      <div key={q.key} className="grid grid-cols-1 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] gap-1 md:gap-6">
                        <dt className="text-sm font-medium text-[#4B5563] leading-snug">
                          {q.label}
                        </dt>
                        <dd className="text-sm text-[#111827] leading-relaxed whitespace-pre-line">
                          {value || <span className="text-[#9CA3AF]">Non renseigné</span>}
                          {detail && (
                            <span className="block text-[#4B5563] mt-1">{detail}</span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
            );
          })}
        </div>

        {/* Delete zone (hidden when printing) */}
        <footer className="no-print mt-8 pt-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-sm font-medium text-[#B91C1C] hover:text-[#991B1B] flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Supprimer ce dossier</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-[#111827]">
                Confirmer la suppression définitive de ce dossier ?
              </span>
              <button
                type="button"
                onClick={onDelete}
                disabled={isDeleting}
                className="px-3.5 py-1.5 text-sm font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 rounded-md cursor-pointer"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={isDeleting}
                className="px-3.5 py-1.5 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] rounded-md cursor-pointer"
              >
                Annuler
              </button>
            </div>
          )}
        </footer>
      </article>
    </div>
  );
}
