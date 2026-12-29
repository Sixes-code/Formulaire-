import { Check, Copy, Mail, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  buildEmailSubject,
  buildMailtoHref,
  buildPlainTextSummary,
  DEFAULT_RECIPIENT_EMAIL,
  sendDossierViaGmail,
} from '../lib/emailService';
import {
  CandidateDraft,
  computeTotalScore,
  countTotalCompletion,
  STATUS_META,
} from '../types/interview';

interface SendEmailModalProps {
  open: boolean;
  draft: CandidateDraft;
  recipientEmail?: string;
  onClose: () => void;
  onSent: (recipient: string) => void;
}

export function SendEmailModal({
  open,
  draft,
  recipientEmail = DEFAULT_RECIPIENT_EMAIL,
  onClose,
  onSent,
}: SendEmailModalProps) {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const recipient = recipientEmail || DEFAULT_RECIPIENT_EMAIL;
  const subject = buildEmailSubject(draft);
  const totalScore = computeTotalScore(draft.evaluation);
  const completion = countTotalCompletion(draft);
  const candidateName = draft.identity.fullName.trim() || 'Candidat sans nom';

  const handleConfirmSend = async () => {
    setError(null);
    setIsSending(true);
    try {
      await sendDossierViaGmail(recipient, draft);
      onSent(recipient);
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError("La fenêtre d'autorisation Google a été fermée avant la fin.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "L'envoi automatique a échoué. Veuillez réessayer."
        );
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary(draft));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Impossible de copier automatiquement dans le presse-papiers.');
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-email-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSending) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#16423C]" />
            <h2
              id="send-email-modal-title"
              className="font-display text-xl font-medium text-[#111827]"
            >
              Transmettre le dossier validé
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            aria-label="Fermer"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] rounded-md transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-[#374151] leading-relaxed">
            Votre formulaire est validé. Confirmez la transmission de l&apos;ensemble des réponses et de la fiche d&apos;évaluation vers <span className="font-semibold text-[#111827]">{recipient}</span>.
          </p>

          <div className="bg-[#F8F8F6] border border-[#E5E7EB] rounded-md p-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#6B7280] shrink-0">Destinataire</span>
              <span className="text-[#111827] font-medium text-right">{recipient}</span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-[#E5E7EB]">
              <span className="text-[#6B7280] shrink-0">Objet</span>
              <span className="text-[#111827] text-right">{subject}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B7280]">Candidat</span>
              <span className="text-[#111827]">{candidateName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B7280]">Réponses renseignées</span>
              <span className="font-mono tabular-nums text-[#111827]">
                {completion.filled} / {completion.total}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B7280]">Note et décision</span>
              <span className="font-mono tabular-nums text-[#111827]">
                {totalScore} / 40 · {STATUS_META[draft.status].label}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="text-[#4B5563] hover:text-[#111827] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Résumé copié' : 'Copier le résumé'}</span>
            </button>
            <a
              href={buildMailtoHref(recipient, draft)}
              className="text-[#4B5563] hover:text-[#111827] font-medium flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Ouvrir dans ma messagerie</span>
            </a>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F8F8F6] border-t border-[#E5E7EB] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] disabled:opacity-50 transition-colors cursor-pointer"
          >
            Plus tard
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmSend()}
            disabled={isSending}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] disabled:opacity-60 rounded-md transition-colors cursor-pointer flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? 'Transmission…' : 'Confirmer et envoyer'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
