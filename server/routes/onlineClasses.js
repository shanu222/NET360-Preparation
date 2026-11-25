import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { OnlineClassRegistrationModel } from '../models/OnlineClassRegistration.js';
import { sendOnlineClassRegistrationEmails } from '../lib/onlineClassEmails.js';

const CONFIG_KEY = 'ONLINE_CLASSES_CONTENT';

const FSC_GROUPS = ['pre-engineering', 'pre-medical'];
const FSC_PARTS = ['part-1', 'part-2'];
const NET_ATTEMPTS = ['NET-I', 'NET-II', 'NET-III', 'NET-IV'];
const SUBJECT_OPTIONS = ['All Subjects', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Intelligence'];
const REGISTRATION_STATUSES = ['new', 'contacted', 'enrolled', 'not_interested'];

function cleanText(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Validates the public registration form. Returns { data } or { error }. */
function parseRegistration(body) {
  const source = body && typeof body === 'object' ? body : {};
  const fullName = cleanText(source.fullName, 80);
  const whatsapp = cleanText(source.whatsapp, 20);
  const email = cleanText(source.email, 120).toLowerCase();
  const city = cleanText(source.city, 60);
  const preferredProgram = cleanText(source.preferredProgram, 100);
  const netAttempt = cleanText(source.netAttempt, 10);
  const fscGroup = cleanText(source.fscGroup, 20);
  const fscPart = cleanText(source.fscPart, 10);
  const appearedInNetBefore = source.appearedInNetBefore === true;
  const subjects = Array.isArray(source.subjects)
    ? [...new Set(source.subjects.map((s) => cleanText(s, 30)).filter((s) => SUBJECT_OPTIONS.includes(s)))]
    : [];

  if (fullName.length < 2) return { error: 'Please enter your full name.' };
  if (!/^\+?[0-9][0-9 -]{8,17}$/.test(whatsapp)) return { error: 'Please enter a valid WhatsApp number.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' };
  if (!city) return { error: 'Please enter your city.' };
  if (!FSC_GROUPS.includes(fscGroup)) return { error: 'Please choose Pre-Engineering or Pre-Medical.' };
  if (!FSC_PARTS.includes(fscPart)) return { error: 'Please choose FSc Part 1 or Part 2.' };
  if (netAttempt && !NET_ATTEMPTS.includes(netAttempt)) return { error: 'Please choose a valid NET attempt.' };
  if (!subjects.length) return { error: 'Please choose at least one subject.' };

  let previousNet = '';
  let previousNetYear = '';
  let previousNetScore = '';
  if (appearedInNetBefore) {
    previousNet = cleanText(source.previousNet, 10);
    previousNetYear = cleanText(source.previousNetYear, 4);
    previousNetScore = cleanText(source.previousNetScore, 10);
    const currentYear = new Date().getFullYear();
    if (!NET_ATTEMPTS.includes(previousNet)) return { error: 'Please choose which NET you appeared in.' };
    if (!/^\d{4}$/.test(previousNetYear) || Number(previousNetYear) < 2010 || Number(previousNetYear) > currentYear) {
      return { error: 'Please choose the year of your previous NET.' };
    }
    const score = Number(previousNetScore);
    if (!previousNetScore || !Number.isFinite(score) || score < 0 || score > 200) {
      return { error: 'Please enter your previous NET score (0–200).' };
    }
  }

  return {
    data: {
      fullName,
      whatsapp,
      email,
      city,
      preferredProgram,
      netAttempt,
      subjects: subjects.includes('All Subjects') ? ['All Subjects'] : subjects,
      fscGroup,
      fscPart,
      appearedInNetBefore,
      previousNet,
      previousNetYear,
      previousNetScore,
    },
  };
}

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  message: { error: 'Too many registration attempts. Please try again later.' },
});

const SCHEMA = {
  title: { type: 'text', max: 80, required: true },
  description: { type: 'longText', max: 800 },
  registrationMessage: { type: 'longText', max: 600 },
};

class ValidationError extends Error {}

function sanitizeContent(input) {
  const source = input && typeof input === 'object' ? input : {};
  const out = {};
  for (const [key, rule] of Object.entries(SCHEMA)) {
    const text = String(source[key] ?? '').trim();
    if (rule.required && !text) throw new ValidationError(`${key} is required.`);
    if (text.length > rule.max) throw new ValidationError(`${key} must be ${rule.max} characters or fewer.`);
    out[key] = text;
  }
  return out;
}

function parseStored(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Shared Online Classes dashboard-card copy (RuntimeConfig).
 * Web and Android both read GET /api/public/online-classes.
 */
export function createOnlineClassesRouter({
  authMiddleware,
  requireAdmin,
  readConfigValue,
  writeConfigValue,
  deleteConfigValue,
  listAdminNotificationEmails,
  resolveWebBaseUrl,
}) {
  const router = express.Router();

  const readRecord = async () => parseStored(await readConfigValue(CONFIG_KEY).catch(() => ''));

  router.get('/public/online-classes', async (_req, res) => {
    const record = await readRecord();
    res.set('Cache-Control', 'no-store');
    res.json({ content: record?.content || null });
  });

  router.get('/admin/online-classes', authMiddleware, requireAdmin, async (_req, res) => {
    const record = await readRecord();
    res.json({
      content: record?.content || null,
      updatedAt: record?.updatedAt || null,
      updatedByEmail: record?.updatedByEmail || '',
    });
  });

  router.put('/admin/online-classes', authMiddleware, requireAdmin, async (req, res) => {
    let content;
    try {
      content = sanitizeContent(req.body?.content);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      throw error;
    }
    const record = {
      content,
      updatedAt: new Date().toISOString(),
      updatedByEmail: String(req.user?.email || ''),
    };
    try {
      await writeConfigValue(CONFIG_KEY, JSON.stringify(record), {
        description: 'Online Classes dashboard card content',
        updatedByEmail: record.updatedByEmail,
      });
      res.json({ ok: true, ...record });
    } catch (error) {
      res.status(error?.statusCode || 500).json({ error: error?.message || 'Could not save Online Classes content.' });
    }
  });

  router.delete('/admin/online-classes', authMiddleware, requireAdmin, async (_req, res) => {
    try {
      await deleteConfigValue(CONFIG_KEY);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error?.message || 'Could not reset Online Classes content.' });
    }
  });

  /* ---------- Student registrations (website form) ---------- */

  router.post('/online-classes/registrations', registrationLimiter, authMiddleware, async (req, res) => {
    const parsed = parseRegistration(req.body);
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const doc = await OnlineClassRegistrationModel.create({
        ...parsed.data,
        userId: req.user?._id || null,
        accountEmail: String(req.user?.email || ''),
        source: 'web',
      });
      res.status(201).json({ ok: true, id: String(doc._id) });

      // Notify admins + the student by email after responding (never blocks or fails the request).
      void (async () => {
        let storedPlans = null;
        try {
          const raw = await readConfigValue('WEB_SUBSCRIPTION_PLANS');
          storedPlans = raw ? JSON.parse(raw)?.plans || null : null;
        } catch {
          storedPlans = null;
        }
        let webBaseUrl = '';
        try {
          webBaseUrl = typeof resolveWebBaseUrl === 'function' ? resolveWebBaseUrl() : '';
        } catch {
          webBaseUrl = '';
        }
        const reg = typeof doc.toObject === 'function' ? doc.toObject() : doc;
        const result = await sendOnlineClassRegistrationEmails(reg, {
          listAdminEmails: listAdminNotificationEmails,
          webBaseUrl,
          storedPlans,
        });
        await OnlineClassRegistrationModel.updateOne(
          { _id: doc._id },
          { $set: { adminEmailsSent: result.adminSent, studentEmailSent: result.studentSent } },
        ).catch(() => undefined);
      })().catch((error) => console.warn(`[online-classes] notification failed: ${error?.message || error}`));
    } catch (error) {
      res.status(500).json({ error: error?.message || 'Could not save your registration. Please try again.' });
    }
  });

  router.get('/admin/online-classes/registrations', authMiddleware, requireAdmin, async (_req, res) => {
    try {
      const rows = await OnlineClassRegistrationModel.find({}).sort({ createdAt: -1 }).limit(1000).lean();
      res.json({
        registrations: rows.map((row) => ({
          ...row,
          id: String(row._id),
          _id: undefined,
          userId: row.userId ? String(row.userId) : null,
        })),
      });
    } catch (error) {
      res.status(500).json({ error: error?.message || 'Could not load registrations.' });
    }
  });

  router.patch('/admin/online-classes/registrations/:id', authMiddleware, requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid registration id.' });
      return;
    }
    const update = {};
    if (req.body?.status !== undefined) {
      if (!REGISTRATION_STATUSES.includes(req.body.status)) {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }
      update.status = req.body.status;
    }
    if (req.body?.adminNote !== undefined) update.adminNote = cleanText(req.body.adminNote, 500);
    try {
      const doc = await OnlineClassRegistrationModel.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
      if (!doc) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error?.message || 'Could not update registration.' });
    }
  });

  router.delete('/admin/online-classes/registrations/:id', authMiddleware, requireAdmin, async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid registration id.' });
      return;
    }
    try {
      await OnlineClassRegistrationModel.findByIdAndDelete(id);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error?.message || 'Could not delete registration.' });
    }
  });

  return router;
}
