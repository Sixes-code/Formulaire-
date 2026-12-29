import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CandidateDraft,
  clampScore,
  computeTotalScore,
  EVALUATION_CRITERIA,
  FIELD_LIMITS,
  getScoreBand,
  INTERVIEW_SECTIONS,
  STATUS_META,
} from './src/types/interview.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_RECIPIENT = 'chanceaguinchance@gmail.com';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeIncomingDraft(raw: unknown): CandidateDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const getMap = (key: string): Record<string, unknown> => {
    const val = obj[key];
    return val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
  };

  const identityRaw = getMap('identity');
  const fullName = cleanStr(identityRaw.fullName, FIELD_LIMITS.fullName);
  if (!fullName) return null;

  const motivationRaw = getMap('motivation');
  const experienceRaw = getMap('experience');
  const behaviorRaw = getMap('behavior');
  const availabilityRaw = getMap('availability');
  const positionRaw = getMap('position');
  const salaryRaw = getMap('salary');
  const practicalRaw = getMap('practical');
  const evalRaw = getMap('evaluation');

  const validStatuses = ['en_attente', 'retenu', 'a_revoir', 'refuse'] as const;
  const statusRaw = typeof obj.status === 'string' ? obj.status : 'en_attente';
  const status = (validStatuses as readonly string[]).includes(statusRaw)
    ? (statusRaw as CandidateDraft['status'])
    : 'en_attente';

  return {
    identity: {
      fullName,
      age: cleanStr(identityRaw.age, FIELD_LIMITS.age),
      address: cleanStr(identityRaw.address, FIELD_LIMITS.address),
      presentation: cleanStr(identityRaw.presentation, FIELD_LIMITS.longText),
      currentStatus: cleanStr(identityRaw.currentStatus, FIELD_LIMITS.currentStatus),
      educationLevel: cleanStr(identityRaw.educationLevel, FIELD_LIMITS.educationLevel),
      phone: cleanStr(identityRaw.phone, FIELD_LIMITS.phone),
    },
    motivation: {
      whyWorkHere: cleanStr(motivationRaw.whyWorkHere, FIELD_LIMITS.longText),
      whyChooseUs: cleanStr(motivationRaw.whyChooseUs, FIELD_LIMITS.longText),
      jobMotivation: cleanStr(motivationRaw.jobMotivation, FIELD_LIMITS.longText),
      jobExpectations: cleanStr(motivationRaw.jobExpectations, FIELD_LIMITS.longText),
      whyHireMe: cleanStr(motivationRaw.whyHireMe, FIELD_LIMITS.longText),
      readyToLearn: cleanStr(motivationRaw.readyToLearn, FIELD_LIMITS.mediumChoice),
      readyToLearnDetails: cleanStr(motivationRaw.readyToLearnDetails, FIELD_LIMITS.detail),
    },
    experience: {
      hasWorkedBefore: cleanStr(experienceRaw.hasWorkedBefore, FIELD_LIMITS.shortChoice),
      previousRole: cleanStr(experienceRaw.previousRole, FIELD_LIMITS.previousRole),
      previousResponsibilities: cleanStr(experienceRaw.previousResponsibilities, FIELD_LIMITS.longText),
      previousDuration: cleanStr(experienceRaw.previousDuration, FIELD_LIMITS.previousDuration),
      reasonForLeaving: cleanStr(experienceRaw.reasonForLeaving, FIELD_LIMITS.longText),
      workedInTeam: cleanStr(experienceRaw.workedInTeam, FIELD_LIMITS.shortChoice),
      workedInTeamDetails: cleanStr(experienceRaw.workedInTeamDetails, FIELD_LIMITS.detail),
    },
    behavior: {
      isPunctual: cleanStr(behaviorRaw.isPunctual, FIELD_LIMITS.shortChoice),
      angryClientReaction: cleanStr(behaviorRaw.angryClientReaction, FIELD_LIMITS.longText),
      difficultSituationHandling: cleanStr(behaviorRaw.difficultSituationHandling, FIELD_LIMITS.longText),
      workUnderPressure: cleanStr(behaviorRaw.workUnderPressure, FIELD_LIMITS.shortChoice),
      workUnderPressureDetails: cleanStr(behaviorRaw.workUnderPressureDetails, FIELD_LIMITS.detail),
      managerFeedbackReaction: cleanStr(behaviorRaw.managerFeedbackReaction, FIELD_LIMITS.longText),
      respectInstructions: cleanStr(behaviorRaw.respectInstructions, FIELD_LIMITS.shortChoice),
      helpColleague: cleanStr(behaviorRaw.helpColleague, FIELD_LIMITS.longText),
    },
    availability: {
      availableImmediately: cleanStr(availabilityRaw.availableImmediately, FIELD_LIMITS.shortChoice),
      workWeekends: cleanStr(availabilityRaw.workWeekends, FIELD_LIMITS.shortChoice),
      flexibleHours: cleanStr(availabilityRaw.flexibleHours, FIELD_LIMITS.shortChoice),
      commitments: cleanStr(availabilityRaw.commitments, FIELD_LIMITS.longText),
      respectRules: cleanStr(availabilityRaw.respectRules, FIELD_LIMITS.shortChoice),
    },
    position: {
      desiredRole: cleanStr(positionRaw.desiredRole, FIELD_LIMITS.desiredRole),
      roleSkills: cleanStr(positionRaw.roleSkills, FIELD_LIMITS.longText),
      professionalQualities: cleanStr(positionRaw.professionalQualities, FIELD_LIMITS.longText),
      areasToImprove: cleanStr(positionRaw.areasToImprove, FIELD_LIMITS.longText),
      welcomeClients: cleanStr(positionRaw.welcomeClients, FIELD_LIMITS.shortChoice),
      manageStockAndShelves: cleanStr(positionRaw.manageStockAndShelves, FIELD_LIMITS.shortChoice),
      workAtCheckout: cleanStr(positionRaw.workAtCheckout, FIELD_LIMITS.shortChoice),
    },
    salary: {
      expectedSalary: cleanStr(salaryRaw.expectedSalary, FIELD_LIMITS.expectedSalary),
      workingConditionsExpectations: cleanStr(salaryRaw.workingConditionsExpectations, FIELD_LIMITS.longText),
      openToSalaryDiscussion: cleanStr(salaryRaw.openToSalaryDiscussion, FIELD_LIMITS.shortChoice),
    },
    practical: {
      insultedByClient: cleanStr(practicalRaw.insultedByClient, FIELD_LIMITS.longText),
      mistakeAtWork: cleanStr(practicalRaw.mistakeAtWork, FIELD_LIMITS.longText),
      arrivingLate: cleanStr(practicalRaw.arrivingLate, FIELD_LIMITS.longText),
      unfamiliarTask: cleanStr(practicalRaw.unfamiliarTask, FIELD_LIMITS.longText),
      twoYearsVision: cleanStr(practicalRaw.twoYearsVision, FIELD_LIMITS.longText),
    },
    evaluation: {
      presentation: clampScore(Number(evalRaw.presentation)),
      oralExpression: clampScore(Number(evalRaw.oralExpression)),
      motivation: clampScore(Number(evalRaw.motivation)),
      punctuality: clampScore(Number(evalRaw.punctuality)),
      discipline: clampScore(Number(evalRaw.discipline)),
      experience: clampScore(Number(evalRaw.experience)),
      teamSpirit: clampScore(Number(evalRaw.teamSpirit)),
      availability: clampScore(Number(evalRaw.availability)),
      notes: cleanStr(evalRaw.notes, FIELD_LIMITS.notes),
    },
    status,
  };
}

function buildEmailSubject(draft: CandidateDraft): string {
  const name = draft.identity.fullName || 'Candidat sans nom';
  const role = draft.position.desiredRole;
  const total = computeTotalScore(draft.evaluation);
  return role
    ? `Dossier d'entretien — ${name} (${role}) — ${total}/40`
    : `Dossier d'entretien — ${name} — ${total}/40`;
}

function buildPlainTextBody(draft: CandidateDraft): string {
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
    `Candidat : ${draft.identity.fullName}`,
    `Poste recherché : ${draft.position.desiredRole || 'Non renseigné'}`,
    `Décision : ${statusLabel}`,
    `Note globale : ${total} / 40 (${band})`,
    '',
    "FICHE D'ÉVALUATION DU CANDIDAT",
    ...EVALUATION_CRITERIA.map((c) => `- ${c.label} : ${draft.evaluation[c.key]} / 5`),
    `- TOTAL : ${total} / 40`,
  ];

  if (draft.evaluation.notes) {
    lines.push('', 'Observations du recruteur :', draft.evaluation.notes);
  }

  for (const section of INTERVIEW_SECTIONS) {
    lines.push('', `${section.number}. ${section.title.toUpperCase()}`);
    const data = draft[section.id] as unknown as Record<string, string>;
    for (const q of section.questions) {
      const value = (data?.[q.key] ?? '').trim();
      const detail = q.detailKey ? (data?.[q.detailKey] ?? '').trim() : '';
      lines.push(`${q.label}`);
      lines.push(`→ ${value || 'Non renseigné'}`);
      if (detail) lines.push(`   Précision : ${detail}`);
    }
  }

  return lines.join('\n');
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

  const evalRows = EVALUATION_CRITERIA.map(
    (crit) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;">${escapeHtml(crit.label)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;text-align:right;font-family:monospace;">${draft.evaluation[crit.key]} / 5</td>
      </tr>`
  ).join('');

  const notesHtml = draft.evaluation.notes
    ? `<div style="margin-top:12px;padding:12px;background:#f8f8f6;border:1px solid #e5e7eb;border-radius:6px;">
         <div style="font-size:12px;font-weight:600;color:#4b5563;margin-bottom:4px;">Observations du recruteur</div>
         <div style="font-size:14px;color:#111827;white-space:pre-line;line-height:1.5;">${escapeHtml(draft.evaluation.notes)}</div>
       </div>`
    : '';

  const sectionsHtml = INTERVIEW_SECTIONS.map((section) => {
    const data = draft[section.id] as unknown as Record<string, string>;
    const qRows = section.questions
      .map((q) => {
        const value = (data?.[q.key] ?? '').trim();
        const detail = q.detailKey ? (data?.[q.detailKey] ?? '').trim() : '';
        return `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0ec;vertical-align:top;width:44%;font-size:13px;font-weight:600;color:#4b5563;padding-right:16px;">${escapeHtml(q.label)}</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0ec;vertical-align:top;font-size:14px;color:#111827;line-height:1.5;white-space:pre-line;">${
              value ? escapeHtml(value) : '<span style="color:#9ca3af;">Non renseigné</span>'
            }${
              detail ? `<div style="color:#4b5563;margin-top:4px;font-size:13px;">${escapeHtml(detail)}</div>` : ''
            }</td>
          </tr>`;
      })
      .join('');

    return `
      <div style="margin-top:28px;">
        <h2 style="font-size:16px;font-weight:600;color:#111827;margin:0 0 10px 0;padding-bottom:6px;border-bottom:1px solid #e5e7eb;">
          ${escapeHtml(section.number)}. ${escapeHtml(section.title)}
        </h2>
        <table style="width:100%;border-collapse:collapse;">${qRows}</table>
      </div>`;
  }).join('');

  return `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f8f8f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:32px;">
      <div style="border-bottom:1px solid #e5e7eb;padding-bottom:18px;margin-bottom:24px;">
        <div style="font-size:12px;color:#6b7280;margin-bottom:6px;">
          ${escapeHtml(statusLabel)} · ${escapeHtml(draft.position.desiredRole || 'Non renseigné')} · ${escapeHtml(dateStr)}
        </div>
        <h1 style="margin:0;font-size:26px;font-weight:600;color:#111827;">${escapeHtml(draft.identity.fullName)}</h1>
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

function getRecipientEmail(): string {
  const configured = (process.env.RECIPIENT_EMAIL ?? '').trim();
  return EMAIL_REGEX.test(configured) ? configured : DEFAULT_RECIPIENT;
}

function isServerEmailConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY ?? '').trim());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Simple in-memory rate limiter (max 10 submissions per IP per 10 minutes)
  const submitLog = new Map<string, number[]>();
  const RATE_WINDOW_MS = 10 * 60 * 1000;
  const RATE_MAX = 10;

  app.get('/api/email-status', (_req: Request, res: Response) => {
    res.json({
      serverEmailConfigured: isServerEmailConfigured(),
      recipient: getRecipientEmail(),
    });
  });

  app.post('/api/submit-dossier', async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (submitLog.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX) {
      res.status(429).json({
        sent: false,
        error: 'Trop de soumissions récentes. Veuillez patienter quelques minutes.',
      });
      return;
    }

    const draft = sanitizeIncomingDraft(req.body?.draft);
    if (!draft) {
      res.status(400).json({
        sent: false,
        error: 'Le nom complet du candidat est requis.',
      });
      return;
    }

    const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
    if (!apiKey) {
      res.json({
        sent: false,
        reason: 'not_configured',
        recipient: getRecipientEmail(),
      });
      return;
    }

    const from = (process.env.MAIL_FROM ?? '').trim() || "Cahier d'Entretien <onboarding@resend.dev>";
    const to = getRecipientEmail();
    const subject = buildEmailSubject(draft);
    const text = buildPlainTextBody(draft);
    const html = buildHtmlBody(draft);

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        console.error('Resend API error:', response.status);
        res.status(502).json({
          sent: false,
          error: "L'envoi automatique côté serveur a échoué.",
        });
        return;
      }

      recent.push(now);
      submitLog.set(ip, recent);

      res.json({
        sent: true,
        recipient: to,
      });
    } catch (err) {
      console.error('Server email send failed:', err);
      res.status(502).json({
        sent: false,
        error: "Erreur réseau lors de l'envoi automatique de l'e-mail.",
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build missing');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
