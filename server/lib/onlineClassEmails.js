import { sendTransactionalEmail } from './outboundEmail.js';
import { notificationShell } from '../services/notificationEmail.js';

/**
 * Emails sent when a student submits the Online Classes registration form (website):
 *  - every admin gets the full form,
 *  - the student gets a confirmation plus the paid-features note.
 * Failures are logged only; they never affect the saved registration.
 */

const FSC_GROUP_LABELS = { 'pre-engineering': 'Pre-Engineering', 'pre-medical': 'Pre-Medical' };
const FSC_PART_LABELS = { 'part-1': 'FSc Part 1', 'part-2': 'FSc Part 2' };
const SUBSCRIPTION_DAYS = 182;

const DEFAULT_PRICES = {
  tests: { title: 'Tests', price: 1000 },
  preparation: { title: 'Preparation Material', price: 1000 },
  community: { title: 'Community', price: 1000 },
  videos: { title: 'Videos', regularPrice: 6000, offerPrice: 3000, offerEndsOn: '2026-12-01' },
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function formatPkr(value) {
  return `PKR ${Math.round(value).toLocaleString('en-US')}`;
}

/** Same pricing the website shows: current Videos price + Tests + Preparation + Community. */
export function computeModulePricing(storedPlans, now = Date.now()) {
  const plans = storedPlans && typeof storedPlans === 'object' ? storedPlans : {};
  const pick = (key) => ({ ...DEFAULT_PRICES[key], ...(plans[key] && typeof plans[key] === 'object' ? plans[key] : {}) });
  const tests = pick('tests');
  const preparation = pick('preparation');
  const community = pick('community');
  const videos = pick('videos');
  const regular = num(videos.regularPrice, DEFAULT_PRICES.videos.regularPrice);
  const offer = num(videos.offerPrice, DEFAULT_PRICES.videos.offerPrice);
  const endsOn = String(videos.offerEndsOn || '').trim();
  const endsAt = /^\d{4}-\d{2}-\d{2}$/.test(endsOn) ? new Date(`${endsOn}T00:00:00+05:00`).getTime() : NaN;
  const videosPrice = Number.isFinite(endsAt) && now < endsAt && offer < regular ? offer : regular;
  const modules = [
    { title: String(videos.title || 'Videos'), price: videosPrice },
    { title: String(tests.title || 'Tests'), price: num(tests.price, 1000) },
    { title: String(preparation.title || 'Preparation Material'), price: num(preparation.price, 1000) },
    { title: String(community.title || 'Community'), price: num(community.price, 1000) },
  ];
  const total = modules.reduce((sum, m) => sum + m.price, 0);
  return { modules, total, perDay: Math.ceil(total / SUBSCRIPTION_DAYS) };
}

function formRows(reg) {
  return [
    ['Full Name', reg.fullName],
    ['WhatsApp Number', reg.whatsapp],
    ['Email Address', reg.email || '—'],
    ['City', reg.city],
    ['Group', FSC_GROUP_LABELS[reg.fscGroup] || reg.fscGroup],
    ['FSc', FSC_PART_LABELS[reg.fscPart] || reg.fscPart],
    ['Preferred Study Program / NUST Program', reg.preferredProgram || '—'],
    ['NET Attempt', reg.netAttempt || '—'],
    ['Subjects', (reg.subjects || []).join(', ')],
    ['Appeared in NET before', reg.appearedInNetBefore ? 'Yes' : 'No'],
    ...(reg.appearedInNetBefore
      ? [['Previous NET', reg.previousNet], ['Previous NET Year', reg.previousNetYear], ['Previous NET Score', reg.previousNetScore]]
      : []),
    ['NET360 Account', reg.accountEmail || '—'],
    ['Submitted', new Date(reg.createdAt || Date.now()).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })],
  ];
}

function whatsappUrl(number) {
  let digits = String(number || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `92${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

function buildAdminEmail(reg, adminUrl) {
  const rows = formRows(reg);
  const table = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:12px;">
    ${rows.map(([k, v], i) => `<tr style="background:${i % 2 ? '#ffffff' : '#f8fafc'};">
      <td style="padding:10px 12px;font-size:13px;color:#64748b;width:42%;vertical-align:top;">${esc(k)}</td>
      <td style="padding:10px 12px;font-size:14px;color:#0f172a;font-weight:600;">${esc(v)}</td></tr>`).join('')}
  </table>`;
  const html = notificationShell({
    title: 'New Online Classes registration',
    greeting: 'Admin',
    paragraphs: [
      `<strong>${esc(reg.fullName)}</strong> from ${esc(reg.city)} has registered for NET360 Online Classes. Full form below:`,
      table,
      `Contact on WhatsApp: <a href="${esc(whatsappUrl(reg.whatsapp))}" style="color:#4f46e5;">${esc(reg.whatsapp)}</a>`,
    ],
    ctaLabel: 'Open Admin Panel',
    ctaUrl: adminUrl,
    footer: 'You are receiving this because you are a NET360 admin. Registrations are also listed in Admin → Settings → Online Classes — Registered Students.',
  });
  const text = [
    'New NET360 Online Classes registration',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `WhatsApp: ${whatsappUrl(reg.whatsapp)}`,
    `Admin panel: ${adminUrl}`,
  ].join('\n');
  return {
    subject: `[NET360 Online Classes] New registration: ${reg.fullName} (${reg.city})`,
    text,
    html,
  };
}

function buildStudentEmail(reg, pricing, subscriptionUrl) {
  const firstName = String(reg.fullName || '').split(' ')[0] || 'Student';
  const moduleList = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
    ${pricing.modules.map((m) => `<tr><td style="padding:6px 0;font-size:14px;color:#334155;">✔ ${esc(m.title)}</td>
      <td style="padding:6px 0;font-size:14px;color:#6d28d9;font-weight:600;text-align:right;">${esc(formatPkr(m.price))} / 6 months</td></tr>`).join('')}
  </table>`;
  const html = notificationShell({
    title: 'Online Classes registration received',
    greeting: esc(firstName),
    paragraphs: [
      'Thank you for registering for <strong>NET360 Online Classes</strong> with NUST alumni and gold medalists. '
        + `A member of our team will contact you on WhatsApp (<strong>${esc(reg.whatsapp)}</strong>) shortly to confirm your seat. Please keep your WhatsApp active.`,
      '<strong>Want to stand out in the crowd?</strong><br/>Classes teach you the concepts — practice is what gets you the merit. '
        + 'Thousands of students sit NET every year; these NET360 tools help you practise more, find your weak areas, and stay ahead of the competition.',
      moduleList,
      `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:14px;text-align:center;">
        All 4 modules together: <strong>${esc(formatPkr(pricing.total))}</strong> for 6 months<br/>
        <span style="font-size:20px;font-weight:800;color:#ea580c;">Just about PKR ${pricing.perDay} per day</span>
      </div>`,
    ],
    ctaLabel: 'View paid features',
    ctaUrl: subscriptionUrl,
    footer: 'You received this email because you registered for NET360 Online Classes. Please do not reply to this email; our team will reach you on WhatsApp.',
  });
  const text = [
    `Hi ${firstName},`,
    '',
    'Thank you for registering for NET360 Online Classes.',
    `A member of our team will contact you on WhatsApp (${reg.whatsapp}) shortly to confirm your seat.`,
    '',
    'Want to stand out in the crowd? These NET360 tools help you practise more and stay ahead:',
    ...pricing.modules.map((m) => `- ${m.title}: ${formatPkr(m.price)} / 6 months`),
    `All 4 modules: ${formatPkr(pricing.total)} for 6 months — just about PKR ${pricing.perDay} per day.`,
    '',
    `View paid features: ${subscriptionUrl}`,
  ].join('\n');
  return { subject: 'Your NET360 Online Classes registration is received', text, html };
}

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ''));

/**
 * Sends both emails. Never throws.
 * @returns {{ adminSent: number, studentSent: boolean }}
 */
export async function sendOnlineClassRegistrationEmails(reg, { listAdminEmails, webBaseUrl, storedPlans } = {}) {
  const base = String(webBaseUrl || 'https://net360preparation.com').replace(/\/$/, '');
  const result = { adminSent: 0, studentSent: false };

  try {
    const admins = typeof listAdminEmails === 'function' ? await listAdminEmails() : [];
    const message = buildAdminEmail(reg, `${base}/admin/system-config`);
    for (const to of admins.filter(isEmail)) {
      try {
        await sendTransactionalEmail({ to, ...message });
        result.adminSent += 1;
      } catch (error) {
        console.warn(`[online-classes] admin email to ${to} failed: ${error?.message || error}`);
      }
    }
  } catch (error) {
    console.warn(`[online-classes] admin email failed: ${error?.message || error}`);
  }

  const studentTo = isEmail(reg.email) ? reg.email : (isEmail(reg.accountEmail) ? reg.accountEmail : '');
  if (studentTo) {
    try {
      const message = buildStudentEmail(reg, computeModulePricing(storedPlans), `${base}/subscription`);
      await sendTransactionalEmail({ to: studentTo, ...message });
      result.studentSent = true;
    } catch (error) {
      console.warn(`[online-classes] student email to ${studentTo} failed: ${error?.message || error}`);
    }
  }

  return result;
}
