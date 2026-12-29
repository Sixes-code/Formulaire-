import { ArrowLeft, Pencil, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CandidateRecord, INTERVIEW_SECTIONS } from '../types/interview';

interface DossierDetailViewProps {
  candidate: CandidateRecord;
  onBack: () => void;
  onEditForm: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}

export function DossierDetailView({
  candidate,
  onBack,
  onEditForm,
  onDelete,
  isDeleting,
}: DossierDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formattedDate = candidate.updatedAt
    ? candidate.updatedAt.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 print-surface">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 text-sm font-medium text-[#374151] hover:text-[#111827] hover:bg-[#EFEFEB] rounded-md transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Toutes les réponses</span>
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
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Pencil className="w-4 h-4" />
            <span>Modifier</span>
          </button>
        </div>
      </div>

      <article className="bg-white border border-[#E5E7EB] rounded-lg px-6 sm:px-10 py-8 sm:py-10 print-surface">
        <header className="pb-6 border-b border-[#E5E7EB]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] mb-2">
            {candidate.desiredRole && <span>{candidate.desiredRole}</span>}
            {candidate.desiredRole && formattedDate && <span aria-hidden="true">·</span>}
            {formattedDate && <span>Soumis le {formattedDate}</span>}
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
        </header>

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

        <footer className="no-print mt-8 pt-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-sm font-medium text-[#B91C1C] hover:text-[#991B1B] flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Supprimer ce formulaire</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-[#111827]">
                Confirmer la suppression définitive ?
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
