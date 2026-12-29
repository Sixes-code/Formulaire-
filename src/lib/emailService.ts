import {
  CandidateDraft,
  computeTotalScore,
  EVALUATION_CRITERIA,
  getScoreBand,
  INTERVIEW_SECTIONS,
  STATUS_META,
} from '../types/interview';
import { clearCachedAccessToken, requestGmailAccessToken } from './firebase';

export const DEFAULT_RECIPIENT_EMAIL = 'chanceaguinchance@gmail.com';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function encodeBase64UrlUtf8(str: string): string {
  return encodeBase64Utf8(str)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeMimeHeader(value: string): string {
  // Strip CR/LF to prevent email header injection
  const clean = value.replace(/[\r\n]+/g, ' ').trim();
  return `=?UTF-8?B?${encodeBase64Utf8(clean)}?=`;
}

export function buildEmailSubject(draft: CandidateDraft): string {
  const name = draft.identity.fullName.trim() || 'Candidat sans nom';
  const role = draft.position.desiredRole.trim();
  const total = computeTotalScore(draft.evaluation);
  return role
    ? `Dossier d'entretien — ${name} (${role}) — ${total}/40`
    : `Dossier d'entretien — ${name} — ${total}/40`;
}

export function buildPlainTextSummary(draft: CandidateDraft): string {
  const total = computeTotalScore(draft.evaluation);
  const band = getScoreBand(total);
  const statusLabel = STATUS_META[draft.status].label;
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const lines: string[] = [
    "CAHIER D'ENTRETIEN — DOSSIER CANDIDAT",
    `Date : ${dateStr}`,
    `Candidat : ${draft.identity.fullName.trim() || 'Non renseigné'}`,
    `Poste recherché : ${draft.position.desiredRole.trim() || 'Non renseigné'}`,
    `Décision : ${statusLabel}`,
    `Note globale : ${total} / 40 (${band})`,
    '',
    '========================================',
    "FICHE D'ÉVALUATION DU CANDIDAT",
    '========================================',
  ];

  for (const crit of EVALUATION_CRITERIA) {
    lines.push(`- ${crit.label} : ${draft.evaluation[crit.key]} / 5`);
  }
  lines.push(`- TOTAL : ${total} / 40`);
  if (draft.evaluation.notes.trim()) {
    lines.push('', 'Observations du recruteur :', draft.evaluation.notes.trim());
  }

  for (const section of INTERVIEW_SECTIONS) {
    lines.push(
      '',
      '========================================',
      `${section.number}. ${section.title.toUpperCase()}`,
      '========================================'
    );
    const data = draft[section.id] as unknown as Record<string, string>;
    for (const q of section.questions) {
      const value = (data?.[q.key] ?? '').trim();
      const detail = q.detailKey ? (data?.[q.detailKey] ?? '').trim() : '';
      lines.push(`${q.label}`);
      lines.push(`→ ${value || 'Non renseigné'}`);
      if (detail) lines.push(`   Précision : ${detail}`);
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}

function buildHtmlBody(draft: CandidateDraft): string {
  const total = computeTotalScore(draft.evaluation);
  const band = getScoreBand(total);
  const statusLabel = STATUS_META[draft.status].label;
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const candidateName = escapeHtml(draft.identity.fullName.trim() || 'Candidat sans nom');
  const desiredRole = escapeHtml(draft.position.desiredRole.trim() || 'Non renseigné');

  const evalRows = EVALUATION_CRITERIA.map(
    (crit) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;">${escapeHtml(crit.label)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;text-align:right;font-family:monospace;">${draft.evaluation[crit.key]} / 5</td>
      </tr>`
  ).join('');

  const notesHtml = draft.evaluation.notes.trim()
    ? `<div style="margin-top:12px;padding:12px;background:#f8f8f6;border:1px solid #e5e7eb;border-radius:6px;">
         <div style="font-size:12px;font-weight:600;color:#4b5563;margin-bottom:4px;">Observations du recruteur</div>
         <div style="font-size:14px;color:#111827;white-space:pre-line;line-height:1.5;">${escapeHtml(draft.evaluation.notes.trim())}</div>
       </div>`
    : '';

  const sectionsHtml = INTERVIEW_SECTIONS.map((section) => {
    const data = draft[section.id] as unknown as Record<string, string>;
    const qRows = section.questions
      .map((q) => {
        const value = (data?.[q.key] ?? '').trim();
        const detail = q.detailKey ? (data?.[q.detailKey] ?? '').trim() : '';
        const answerHtml = value
          ? escapeHtml(value)
          : '<span style="color:#9ca3af;">Non renseigné</span>';
        const detailHtml = detail
          ? `<div style="color:#4b5563;margin-top:4px;font-size:13px;">${escapeHtml(detail)}</div>`
          : '';
        return `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0ec;vertical-align:top;width:44%;font-size:13px;font-weight:600;color:#4b5563;padding-right:16px;">${escapeHtml(q.label)}</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0ec;vertical-align:top;font-size:14px;color:#111827;line-height:1.5;white-space:pre-line;">${answerHtml}${detailHtml}</td>
          </tr>`;
      })
      .join('');

    return `
      <div style="margin-top:28px;">
        <h2 style="font-size:16px;font-weight:600;color:#111827;margin:0 0 10px 0;padding-bottom:6px;border-bottom:1px solid #e5e7eb;">
          ${escapeHtml(section.number)}. ${escapeHtml(section.title)}
        </h2>
        <table style="width:100%;border-collapse:collapse;">
          ${qRows}
        </table>
      </div>`;
  }).join('');

  return `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f8f8f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:32px;">
      <div style="border-bottom:1px solid #e5e7eb;padding-bottom:18px;margin-bottom:24px;">
        <div style="font-size:12px;color:#6b7280;margin-bottom:6px;">
          ${escapeHtml(statusLabel)} · ${desiredRole} · ${escapeHtml(dateStr)}
        </div>
        <h1 style="margin:0;font-size:26px;font-weight:600;color:#111827;">${candidateName}</h1>
        <div style="margin-top:8px;font-size:15px;color:#16423c;font-weight:600;">
          Note globale : <span style="font-family:monospace;">${total} / 40</span> — ${escapeHtml(band)}
        </div>
      </div>

      <h2 style="font-size:16px;font-weight:600;color:#111827;margin:0 0 10px 0;">
        Fiche d'évaluation du candidat
      </h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;">
        <thead>
          <tr style="background:#f8f8f6;">
            <th style="padding:8px 12px;text-align:left;font-size:12px;color:#4b5563;border-bottom:1px solid #e5e7eb;">Critères</th>
            <th style="padding:8px 12px;text-align:right;font-size:12px;color:#4b5563;border-bottom:1px solid #e5e7eb;">Note sur 5</th>
          </tr>
        </thead>
        <tbody>${evalRows}</tbody>
        <tfoot>
          <tr style="background:#f8f8f6;">
            <td style="padding:10px 12px;font-size:14px;font-weight:600;color:#111827;">Total</td>
            <td style="padding:10px 12px;font-size:15px;font-weight:700;color:#16423c;text-align:right;font-family:monospace;">${total} / 40</td>
          </tr>
        </tfoot>
      </table>
      ${notesHtml}
      ${sectionsHtml}
    </div>
  </body>
</html>`;
}

function buildRawMimeMessage(to: string, subject: string, plainText: string, html: string): string {
  const safeTo = to.replace(/[\r\n]+/g, '').trim();
  const boundary = `cahier_entretien_${Date.now().toString(36)}`;
  const lines = [
    `To: ${safeTo}`,
    `Subject: ${encodeMimeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeBase64Utf8(plainText),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeBase64Utf8(html),
    '',
    `--${boundary}--`,
  ];
  return lines.join('\r\n');
}

export async function sendDossierViaGmail(recipient: string, draft: CandidateDraft): Promise<void> {
  const cleanRecipient = recipient.trim();
  if (!isValidEmail(cleanRecipient)) {
    throw new Error("L'adresse e-mail du destinataire est invalide.");
  }

  const subject = buildEmailSubject(draft);
  const plainText = buildPlainTextSummary(draft);
  const html = buildHtmlBody(draft);
  const raw = encodeBase64UrlUtf8(buildRawMimeMessage(cleanRecipient, subject, plainText, html));

  const postMessage = async (token: string) =>
    fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

  let accessToken = await requestGmailAccessToken(false);
  let res = await postMessage(accessToken);

  // Retry once with fresh consent if token expired or lacked gmail.send scope
  if (res.status === 401 || res.status === 403) {
    clearCachedAccessToken();
    accessToken = await requestGmailAccessToken(true);
    res = await postMessage(accessToken);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      detail = errJson?.error?.message ?? '';
    } catch {
      // ignore json parse error
    }
    if (res.status === 401 || res.status === 403) {
      clearCachedAccessToken();
      throw new Error(
        "Autorisation Gmail refusée ou expirée. Veuillez réessayer et accepter l'envoi via Gmail."
      );
    }
    throw new Error(detail || "Impossible d'envoyer l'e-mail via Gmail.");
  }
}

export function buildMailtoHref(recipient: string, draft: CandidateDraft): string {
  const subject = buildEmailSubject(draft);
  const fullBody = buildPlainTextSummary(draft);
  // Keep mailto body reasonably compact for desktop/mobile mail clients
  const maxBodyLen = 1750;
  const body =
    fullBody.length > maxBodyLen
      ? `${fullBody.slice(0, maxBodyLen)}\n\n[Résumé tronqué — utilisez « Copier le résumé » ou l'envoi direct Gmail pour transmettre le dossier complet.]`
      : fullBody;
  return `mailto:${encodeURIComponent(recipient.trim())}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}
