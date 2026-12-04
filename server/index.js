const allowedOrigins = [
  "https://net360preparation.com",
  "https://www.net360preparation.com",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
  "http://10.0.2.2",
  "http://127.0.0.1"
];

import dotenv from 'dotenv';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import path from 'node:path';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { applicationDefault, cert, getApps as getFirebaseAdminApps, initializeApp as initializeFirebaseAdminApp } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth } from 'firebase-admin/auth';
import OpenAI from 'openai';
import nodemailer from 'nodemailer';
import Twilio from 'twilio';
import PDFDocument from 'pdfkit';
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import mammoth from 'mammoth';
import multer from 'multer';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import http from 'node:http';
import { connectMongo, getMongoHealth } from './lib/mongo.js';
import { registerClosingMeritRoutes } from './routes/closingMerits.js';
import {
  classifyStudentDeletionChannelSync,
  normalizeAuthProviderDetail,
  resolveStudentDeletionChannel,
} from './lib/studentDeletionChannel.js';
import {
  accountNeedsEmailVerification,
  applyVerificationTokenToUser,
  evaluateVerificationSendLimit,
  generateEmailVerifyRawToken,
  isGoogleSignInProvider,
  markEmailVerified,
  clearEmailVerificationToken,
} from './lib/emailVerification.js';
import { sendWelcomeEmailOnce } from './lib/welcomeEmail.js';
import { isPermanentRecipientError, sendTransactionalEmail } from './lib/outboundEmail.js';
import { applySharedNotificationPreferences, notificationAllowed, resolveSharedNotificationPreferences } from './lib/unifiedNotificationPreferences.js';
import { retryIncompleteVideoPublicationEmails } from './lib/videoPublishNotify.js';
import { getBuildInfo } from './lib/buildInfo.js';
import { logAuthDebug, normalizeAuthDebugRoute, shouldAuthDebugRoute } from './lib/authDebug.js';
import { getRedisMain, isRedisConfigured, isRedisReady, isSocketIoRedisAdapterReady } from './services/redis.js';
import { cacheGetJson, cacheSetJson, cacheKey, cacheDel, invalidateCommunityLeaderboardCache, invalidateQuizLeaderboardCache, invalidateUserSubscriptionCache } from './utils/cache.js';
import {
  initSocketIo,
  emitSocketSyncToStudentUser,
  emitSocketSyncToStudents,
  emitSocketSyncToAdmins,
  mirrorBroadcastSyncEvent,
  getIo,
  emitSubscriptionRefresh,
  disconnectStudentSocketsWithStaleSession,
  disconnectAllStudentSockets,
  countStudentSockets,
} from './services/socket.js';
import {
  upsertPresence,
  removePresence,
  listPresence,
  sweepExpiredPresence,
} from './services/communityPresence.js';
import { notificationShell } from './services/notificationEmail.js';
import {
  applyAchievementNotices,
  buildAchievementCertificatePdf,
  buildCommunityAchievementBadges,
  catalogEntry,
  serializeAchievementBadges,
  unlockedAtForBadge,
} from './lib/communityAchievements.js';
import { subscriptionExpiryRefresh, requireTrialOrPremiumContent } from './middleware/subscriptionGate.js';
import {
  mergedSubscription,
  trialIsActive,
  hasPremiumSurfaceAccess,
  buildPremiumBadgeState,
  surfaceAccessDetail,
  finalizeStaleSubscription,
  addMonths,
  payfastCheckoutDisabled,
  premiumSurfaceBypassEnabled,
  DEFAULT_MANUAL_SUBSCRIPTION_WHATSAPP_DIGITS,
} from './lib/subscriptionAccess.js';
import { grantTrialIfFirstTime, grantPaidPlanAfterPayment, syncTrialStateFromLedger } from './lib/subscriptionPayments.js';
import {
  payfastConfigured,
  payfastGetBearer,
  payfastPostTransaction,
  payfastGetTransactionByBasket,
  isPayfastSuccessPayload,
} from './services/payfastClient.js';
import { createUploadRouter } from './routes/upload.js';
import { createVideosRouter } from './routes/videos.js';
import { createSitePromoImagesRouter } from './routes/sitePromoImages.js';
import { createSubscriptionPlansRouter } from './routes/subscriptionPlans.js';
import { createOnlineClassesRouter } from './routes/onlineClasses.js';
import { demoStatusPayload, startDemoMode } from './lib/demoMode.js';
import { ensureR2Cors } from './lib/r2.js';
import { buildMcqContentFingerprint } from './lib/mcqIdentity.js';
import { encryptSecurityAnswerPlaintext, decryptSecurityAnswerCiphertext } from './lib/securityAnswerCrypto.js';
import { UserModel } from './models/User.js';
import { GlobalAccessGrantModel } from './models/GlobalAccessGrant.js';
import { PaymentTransactionModel } from './models/PaymentTransaction.js';
import { MCQModel } from './models/MCQ.js';
import { TestSessionModel } from './models/TestSession.js';
import { AttemptModel } from './models/Attempt.js';
import { AIUsageModel } from './models/AIUsage.js';
import { PracticeBoardQuestionModel } from './models/PracticeBoardQuestion.js';
import { NustAdmissionSnapshotModel } from './models/NustAdmissionSnapshot.js';
import {
  NUST_UG_PORTAL_URL,
  buildNustContentHash,
  extractNustAdmissionsFromHtml,
  isSelectionListNotice,
} from './lib/nustAdmissionsExtract.js';
import { QuestionSubmissionModel } from './models/QuestionSubmission.js';
import { ContributionPolicyModel } from './models/ContributionPolicy.js';
import { SubmissionRestrictionModel } from './models/SubmissionRestriction.js';
import { CommunityProfileModel } from './models/CommunityProfile.js';
import { CommunityConnectionRequestModel } from './models/CommunityConnectionRequest.js';
import { CommunityConnectionModel } from './models/CommunityConnection.js';
import { CommunityMessageModel } from './models/CommunityMessage.js';
import { CommunityReportModel } from './models/CommunityReport.js';
import { CommunityBlockModel } from './models/CommunityBlock.js';
import { CommunityRoomPostModel } from './models/CommunityRoomPost.js';
import { CommunityQuizChallengeModel } from './models/CommunityQuizChallenge.js';
import {
  COMMUNITY_FILE_ALLOWED_MIME_TYPES,
  COMMUNITY_FILE_MAX_BYTES,
  COMMUNITY_NOTIFY_LOOKBACK_MS,
  claimChatNotificationWindow,
  claimCommunityNotificationDelivery,
  communityChatWindowKey,
  communityFileMimeMatchesKind,
  communityNotifyEvent,
  isRecentCommunityEvent,
  markChatNotificationSpeaker,
  supportChatWindowKey,
  safeCommunityAttachmentContentType,
  sniffCommunityFileKind,
} from './lib/communityNotifications.js';
import { SignupRequestModel } from './models/SignupRequest.js';
import { SignupTokenModel } from './models/SignupToken.js';
import { PremiumSubscriptionRequestModel } from './models/PremiumSubscriptionRequest.js';
import { PremiumActivationTokenModel } from './models/PremiumActivationToken.js';
import { PasswordRecoveryRequestModel } from './models/PasswordRecoveryRequest.js';
import { SupportChatMessageModel } from './models/SupportChatMessage.js';
import { AccountDeletionTokenModel } from './models/AccountDeletionToken.js';
import { FreeTrialLedgerModel } from './models/FreeTrialLedger.js';
import { SecurityAuditEventModel } from './models/SecurityAuditEvent.js';
import { RuntimeConfigModel } from './models/RuntimeConfig.js';
import {
  ACCESS_TYPES,
  buildGlobalGrantMap,
  buildPreparationSurfaceForClient,
  defaultManualGrant,
  finalizeExpiredGlobalAccess,
  finalizeExpiredManualAccess,
  finalizeExpiredPaidServices,
  isGrantActive,
  migrateSharedSubscriptionToIndependentPaidServices,
  normalizeManualGrant,
  PAID_SERVICE_TYPES,
  resolvePaidServices,
  resolveRequestedServiceAccess,
  resolveUserEntitlements,
} from './lib/subscriptionEntitlements.js';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

function parseCookies(headerValue) {
  const source = String(headerValue || '').trim();
  if (!source) return {};
  return source.split(';').reduce((acc, chunk) => {
    const [rawKey, ...rawValueParts] = String(chunk || '').split('=');
    const key = String(rawKey || '').trim();
    if (!key) return acc;
    const value = rawValueParts.join('=').trim();
    acc[key] = decodeURIComponent(value || '');
    return acc;
  }, {});
}

function readCookie(req, key) {
  const cookies = parseCookies(req?.headers?.cookie);
  return String(cookies?.[key] || '').trim();
}

function resolveAuthCookieDomainForHost(req) {
  const configured = String(AUTH_COOKIE_DOMAIN || '').trim();
  if (!configured) return '';
  const host = String(req?.headers?.host || '').split(':')[0].trim().toLowerCase();
  if (!host) return '';
  const normalized = configured.replace(/^\./, '').toLowerCase();
  if (host === normalized || host.endsWith(`.${normalized}`)) {
    return configured;
  }
  return '';
}

function buildAuthCookieOptions(maxAgeMs, req) {
  const options = {
    httpOnly: true,
    secure: AUTH_COOKIE_SECURE,
    sameSite: AUTH_COOKIE_SECURE ? 'none' : 'lax',
    path: '/',
    maxAge: Math.max(1000, Math.floor(Number(maxAgeMs || 0))),
  };
  const cookieDomain = resolveAuthCookieDomainForHost(req);
  if (cookieDomain) {
    options.domain = cookieDomain;
  }
  return options;
}

function setAuthCookies(res, accessToken, refreshToken, req) {
  if (accessToken) {
    res.cookie(ACCESS_TOKEN_COOKIE_NAME, String(accessToken), buildAuthCookieOptions(ACCESS_TOKEN_COOKIE_MAX_AGE_MS, req));
  }
  if (refreshToken) {
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, String(refreshToken), buildAuthCookieOptions(REFRESH_TOKEN_TTL_MS, req));
  }
}

function setAuthTransportDiagnosticsHeaders(req, res, payload) {
  const hasAccessCookie = Boolean(payload?.token);
  const hasRefreshCookie = Boolean(payload?.refreshToken);
  const bodyMode = ISSUE_AUTH_BODY_TOKENS || isNativeAppRequest(req) ? 'body+cookie' : 'cookie-only';
  res.setHeader('X-Net360-Auth-Transport', bodyMode);
  res.setHeader('X-Net360-Auth-Cookies-Set', `access=${hasAccessCookie ? '1' : '0'};refresh=${hasRefreshCookie ? '1' : '0'}`);
}

function clearAuthCookies(res, req) {
  const expiredOptions = {
    ...buildAuthCookieOptions(1, req),
    maxAge: 0,
  };
  res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, expiredOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, expiredOptions);
}

function isAdminPanelRequest(req) {
  try {
    const clientPlatform = String(req.headers['x-net360-client-platform'] || '').trim().toLowerCase();
    return clientPlatform === 'admin-web';
  } catch {
    return false;
  }
}

function isNativeAppRequest(req) {
  try {
    const clientPlatform = String(req.headers['x-net360-client-platform'] || '').trim().toLowerCase();
    if (clientPlatform === 'android-native' || clientPlatform === 'ios-native') {
      return true;
    }
    const origin = String(req.headers.origin || '').trim().toLowerCase();
    if (
      origin === 'capacitor://localhost'
      || origin === 'ionic://localhost'
      || origin === 'app://localhost'
      || origin === 'http://localhost'
      || origin === 'https://localhost'
    ) {
      return true;
    }
    const ua = String(req.headers['user-agent'] || '').toLowerCase();
    return ua.includes(' wv') || ua.includes('android') && ua.includes('version/');
  } catch {
    return false;
  }
}

function isCrossSiteBrowserRequest(req) {
  try {
    const origin = String(req?.headers?.origin || '').trim();
    if (!origin) return false;
    const originHost = new URL(origin).hostname.toLowerCase();
    const apiHost = String(req?.headers?.host || '').split(':')[0].trim().toLowerCase();
    if (!originHost || !apiHost) return false;
    return originHost !== apiHost;
  } catch {
    return false;
  }
}

function buildAuthJsonBody(req, payload) {
  if (!payload || typeof payload !== 'object') return payload;
  // Cross-site browsers (www → Railway), native WebViews, and admin can drop cookies. Always include body tokens.
  if (
    ISSUE_AUTH_BODY_TOKENS
    || isNativeAppRequest(req)
    || isAdminPanelRequest(req)
    || isCrossSiteBrowserRequest(req)
  ) {
    return payload;
  }
  return { user: payload.user };
}

const loginBodySchema = z.object({
  email: z.string().max(254),
  password: z.union([z.string().max(500), z.null(), z.undefined()]).optional(),
  firebaseIdToken: z.union([z.string().max(5000), z.null(), z.undefined()]).optional(),
  deviceId: z.union([z.string().max(400), z.null(), z.undefined()]).optional(),
  forceLogoutOtherDevice: z.union([z.boolean(), z.null(), z.undefined()]).optional(),
  forceLogin: z.union([z.boolean(), z.null(), z.undefined()]).optional(),
});

const NODE_ENV = String(process.env.NODE_ENV || 'development').toLowerCase();
const IS_PRODUCTION = NODE_ENV === 'production';
const PORT = Number(process.env.PORT || process.env.API_PORT || 5000);
const MONGODB_URI = String(process.env.MONGODB_URI || process.env.DATABASE_URL || process.env.MONGO_URI || '').trim();
const JWT_SECRET_RAW = String(process.env.JWT_SECRET || '').trim();
const JWT_REFRESH_SECRET_RAW = String(process.env.JWT_REFRESH_SECRET || '').trim();
const JWT_SECRET = JWT_SECRET_RAW || (!IS_PRODUCTION ? 'dev-secret-change-me' : '');
const JWT_REFRESH_SECRET = JWT_REFRESH_SECRET_RAW || (!IS_PRODUCTION ? `${JWT_SECRET}-refresh` : '');

if (!IS_PRODUCTION) {
  console.log('[env] Mongo configured:', Boolean(MONGODB_URI));
  console.log('[env] JWT_SECRET configured:', Boolean(JWT_SECRET_RAW));
  console.log('[env] JWT_REFRESH_SECRET configured:', Boolean(JWT_REFRESH_SECRET_RAW));
  console.log(`[env] MONGODB_URI resolved: ${MONGODB_URI ? 'yes' : 'empty (dev)'}`);
}
if (IS_PRODUCTION) {
  const missingRequired = [];
  if (!MONGODB_URI) missingRequired.push('MONGODB_URI (or DATABASE_URL / MONGO_URI)');
  if (!JWT_SECRET_RAW) missingRequired.push('JWT_SECRET');
  if (!JWT_REFRESH_SECRET_RAW) missingRequired.push('JWT_REFRESH_SECRET');
  if (missingRequired.length) {
    console.error('[env] Missing required environment variables:', missingRequired.join(', '));
    console.error('[env] The server will continue to run; configure these values for database and authentication to work.');
  }
  console.log('[env] MONGODB_URI resolved:', MONGODB_URI ? 'yes' : 'MISSING');
}
const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || '12h';
const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30);
const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
const ACCESS_TOKEN_COOKIE_MAX_AGE_MS = clamp(Number(process.env.ACCESS_TOKEN_COOKIE_MAX_AGE_MS || 15 * 60 * 1000), 60_000, 24 * 60 * 60 * 1000);
const ACCESS_TOKEN_COOKIE_NAME = String(process.env.ACCESS_TOKEN_COOKIE_NAME || 'net360_access_token').trim() || 'net360_access_token';
const REFRESH_TOKEN_COOKIE_NAME = String(process.env.REFRESH_TOKEN_COOKIE_NAME || 'net360_refresh_token').trim() || 'net360_refresh_token';
const AUTH_COOKIE_DOMAIN = String(process.env.AUTH_COOKIE_DOMAIN || '').trim();
/** Production uses HTTPS + cross-site cookies; development uses lax + non-secure. */
const AUTH_COOKIE_SECURE = IS_PRODUCTION;
const ENV_ADMIN_LOGIN_EMAIL_RAW = String(
  process.env.ADMIN_LOGIN_EMAIL
  || process.env.ADMIN_EMAIL
  || process.env.BOOTSTRAP_ADMIN_EMAIL
  || '',
).trim();
const ENV_ADMIN_LOGIN_PASSWORD = String(
  process.env.ADMIN_LOGIN_PASSWORD
  || process.env.ADMIN_PASSWORD
  || process.env.BOOTSTRAP_ADMIN_PASSWORD
  || '',
);
const BOOTSTRAP_ADMIN_EMAIL_RAW = String(process.env.BOOTSTRAP_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').trim();
const BOOTSTRAP_ADMIN_PASSWORD = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '');
const BOOTSTRAP_ADMIN_FORCE_PASSWORD_RESET = String(process.env.BOOTSTRAP_ADMIN_FORCE_PASSWORD_RESET || 'true').toLowerCase() === 'true';
const AI_DAILY_LIMIT = Number(process.env.SMART_DAILY_LIMIT || process.env.AI_DAILY_LIMIT || 50);
const OPENAI_MODEL = process.env.MODEL_PROVIDER_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';
const SIGNUP_TOKEN_TTL_MINUTES = Number(
  process.env.SIGNUP_TOKEN_TTL_MINUTES
  || (Number(process.env.SIGNUP_TOKEN_TTL_HOURS || 0) > 0 ? Number(process.env.SIGNUP_TOKEN_TTL_HOURS) * 60 : 0)
  || 15,
);
const PREMIUM_TOKEN_TTL_HOURS = Number(process.env.PREMIUM_TOKEN_TTL_HOURS || 24);
const NUST_UPDATES_CACHE_MS = Number(process.env.NUST_UPDATES_CACHE_MS || 60 * 1000);
const NUST_ADMISSIONS_REFRESH_MS = clamp(Number(process.env.NUST_ADMISSIONS_REFRESH_MS || 45 * 60 * 1000), 30 * 60 * 1000, 60 * 60 * 1000);
/** Community leaderboard Redis cache TTL (seconds). */
const COMMUNITY_LEADERBOARD_CACHE_TTL_SEC = clamp(Number(process.env.COMMUNITY_LEADERBOARD_CACHE_TTL_SEC || 45), 15, 180);
const QUIZ_LEADERBOARD_CACHE_TTL_SEC = clamp(Number(process.env.QUIZ_LEADERBOARD_CACHE_TTL_SEC || 50), 20, 180);
const MAX_JSON_BODY_MB = clamp(Number(process.env.MAX_JSON_BODY_MB || 10), 1, 20);
const REQUEST_TIMEOUT_MS = clamp(Number(process.env.REQUEST_TIMEOUT_MS || 30_000), 5_000, 120_000);
const AI_PARSE_MAX_FILE_MB = clamp(Number(process.env.AI_PARSE_MAX_FILE_MB || 20), 1, 50);
const AI_PARSE_MAX_FILE_BYTES = AI_PARSE_MAX_FILE_MB * 1024 * 1024;
const rawIssueAuthBodyTokens = process.env.ISSUE_AUTH_BODY_TOKENS;
const ISSUE_AUTH_BODY_TOKENS =
  rawIssueAuthBodyTokens != null && String(rawIssueAuthBodyTokens).trim() !== ''
    ? String(rawIssueAuthBodyTokens).toLowerCase() === 'true'
    : true;

const rawAllowQueryTokenAuth = process.env.ALLOW_QUERY_TOKEN_AUTH;
const ALLOW_QUERY_TOKEN_AUTH =
  rawAllowQueryTokenAuth != null && String(rawAllowQueryTokenAuth).trim() !== ''
    ? String(rawAllowQueryTokenAuth).toLowerCase() === 'true'
    : !IS_PRODUCTION;

const MODEL_PROVIDER_KEY = process.env.MODEL_PROVIDER_API_KEY || process.env.OPENAI_API_KEY || '';
function unquoteEnv(value) {
  return String(value || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}
const SMTP_HOST = unquoteEnv(process.env.SMTP_HOST || process.env.MAIL_HOST || process.env.EMAIL_HOST || '');
const SMTP_PORT = Number(unquoteEnv(process.env.SMTP_PORT || process.env.MAIL_PORT || '587'));
const SMTP_SECURE = unquoteEnv(process.env.SMTP_SECURE || '').toLowerCase() === 'true'
  || Number(SMTP_PORT) === 465;
const SMTP_USER = unquoteEnv(process.env.SMTP_USER || process.env.EMAIL_USER || process.env.MAIL_USER || '');
const SMTP_PASS = unquoteEnv(
  process.env.SMTP_PASS
  || process.env.SMTP_PASSWORD
  || process.env.EMAIL_PASS
  || process.env.MAIL_PASS
  || '',
);
const SMTP_FROM_EMAIL = unquoteEnv(
  process.env.SMTP_FROM_EMAIL
  || process.env.MAIL_FROM
  || process.env.EMAIL_FROM
  || SMTP_USER,
);
const RESEND_API_KEY = unquoteEnv(process.env.RESEND_API_KEY || '');
const RESEND_FROM_EMAIL = unquoteEnv(
  process.env.RESEND_FROM_EMAIL
  || SMTP_FROM_EMAIL
  || 'NET360 Preparation <beth.t@example.com>',
);
const NET360_PUBLIC_APP_URL = String(
  process.env.NET360_PUBLIC_APP_URL
  || process.env.PUBLIC_APP_URL
  || process.env.APP_PUBLIC_URL
  || '',
).trim();
const TWILIO_ACCOUNT_SID = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
const TWILIO_AUTH_TOKEN = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
const TWILIO_PHONE_NUMBER = String(process.env.TWILIO_PHONE_NUMBER || '').trim();
const TWILIO_WHATSAPP_FROM = String(process.env.TWILIO_WHATSAPP_FROM || '').trim();
const CONFIG_ENCRYPTION_KEY = String(process.env.CONFIG_ENCRYPTION_KEY || JWT_SECRET || '').trim();
const CONFIG_CRYPTO_KEY = CONFIG_ENCRYPTION_KEY
  ? crypto.createHash('sha256').update(CONFIG_ENCRYPTION_KEY).digest()
  : null;

const runtimeConfigCache = {
  valueByKey: new Map(),
  fetchedAt: 0,
};

const RUNTIME_CONFIG_CACHE_MS = 10_000;

const smtpMissingEnv = [];
if (!SMTP_HOST) smtpMissingEnv.push('SMTP_HOST');
if (!Number.isFinite(SMTP_PORT) || SMTP_PORT <= 0) smtpMissingEnv.push('SMTP_PORT');
if (!SMTP_USER) smtpMissingEnv.push('SMTP_USER');
if (!SMTP_PASS) smtpMissingEnv.push('SMTP_PASS');
if (!SMTP_FROM_EMAIL) smtpMissingEnv.push('SMTP_FROM_EMAIL');

const smtpRuntime = {
  enabled: smtpMissingEnv.length === 0,
  verifyAttempted: false,
  verified: false,
  verifyError: '',
  activePort: 0,
};

const RESEND_TEST_FROM_EMAIL = 'NET360 Preparation <beth.t@example.com>';
const resendRuntime = {
  lastStatus: 0,
  lastError: '',
  lastFrom: '',
  lastAt: '',
  domains: [],
};

function sanitizeResendError(error) {
  let message = error instanceof Error ? error.message : String(error || 'Resend error');
  if (RESEND_API_KEY) message = message.split(RESEND_API_KEY).join('[resend-key]');
  return message.replace(/re_[A-Za-z0-9_]+/g, '[resend-key]').slice(0, 220);
}

function addResendFromCandidate(list, seen, from) {
  const value = String(from || '').trim();
  if (!value) return;
  const key = value.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  list.push(value);
}

async function fetchResendDomains() {
  if (!RESEND_API_KEY) return [];
  const response = await fetch('https://api.resend.com/domains', {
    method: 'GET',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}` },
  });
  const body = await response.text().catch(() => '');
  if (!response.ok) {
    resendRuntime.lastStatus = response.status;
    resendRuntime.lastError = sanitizeResendError(new Error(`Resend domains ${response.status}: ${String(body || '').slice(0, 160)}`));
    return [];
  }
  try {
    const parsed = JSON.parse(body);
    const rows = Array.isArray(parsed?.data) ? parsed.data : Array.isArray(parsed) ? parsed : [];
    resendRuntime.domains = rows.map((row) => ({
      name: String(row?.name || ''),
      status: String(row?.status || ''),
    })).filter((row) => row.name);
    return rows;
  } catch {
    return [];
  }
}

async function listResendFromCandidates() {
  const seen = new Set();
  const list = [];
  const domains = await fetchResendDomains();
  for (const row of domains) {
    const name = String(row?.name || '').trim().toLowerCase();
    const status = String(row?.status || '').trim().toLowerCase();
    if (!name || !/verified/.test(status)) continue;
    addResendFromCandidate(list, seen, `NET360 Preparation <noreply@${name}>`);
  }
  addResendFromCandidate(list, seen, RESEND_FROM_EMAIL);
  addResendFromCandidate(list, seen, SMTP_FROM_EMAIL);
  addResendFromCandidate(list, seen, 'NET360 Preparation <noreply@net360preparation.com>');
  addResendFromCandidate(list, seen, RESEND_TEST_FROM_EMAIL);
  return list;
}

function sanitizeSmtpError(error) {
  let message = error instanceof Error ? error.message : String(error || 'SMTP error');
  if (SMTP_USER) message = message.split(SMTP_USER).join('[smtp-user]');
  if (SMTP_PASS) message = message.split(SMTP_PASS).join('[smtp-pass]');
  return message.replace(/pass(word)?=[^,\s]+/gi, 'pass=[redacted]').slice(0, 220);
}

function createSmtpTransport(port, secure) {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    requireTLS: !secure && Number(port) === 587,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
    tls: {
      minVersion: 'TLSv1.2',
    },
    family: 4,
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 20_000,
  });
}

const smtpTransports = smtpRuntime.enabled
  ? {
    primary: createSmtpTransport(SMTP_PORT, SMTP_SECURE),
    fallback465: SMTP_PORT === 465
      ? null
      : createSmtpTransport(465, true),
  }
  : { primary: null, fallback465: null };

const smtpTransporter = smtpTransports.primary;

async function sendSmtpMail(mail) {
  if (!smtpTransports.primary) {
    throw new Error('SMTP transporter is not configured.');
  }
  const preferSsl = String(SMTP_HOST || '').toLowerCase().includes('privateemail.com') && SMTP_PORT !== 465;
  const attempts = preferSsl
    ? [
      smtpTransports.fallback465 ? { port: 465, transporter: smtpTransports.fallback465 } : null,
      { port: SMTP_PORT, transporter: smtpTransports.primary },
    ]
    : [
      { port: SMTP_PORT, transporter: smtpTransports.primary },
      smtpTransports.fallback465 ? { port: 465, transporter: smtpTransports.fallback465 } : null,
    ];
  let lastError = null;
  for (const attempt of attempts.filter(Boolean)) {
    try {
      await attempt.transporter.sendMail(mail);
      smtpRuntime.verified = true;
      smtpRuntime.verifyError = '';
      smtpRuntime.activePort = attempt.port;
      return;
    } catch (error) {
      lastError = error;
      smtpRuntime.verified = false;
      smtpRuntime.verifyError = sanitizeSmtpError(error);
      console.warn(`[smtp] sendMail failed port=${attempt.port}: ${smtpRuntime.verifyError}`);
    }
  }
  throw lastError || new Error('SMTP send failed.');
}

async function verifySmtpTransport(reason = 'startup') {
  if (!smtpTransports.primary) return false;
  if (smtpRuntime.verified) return true;
  smtpRuntime.verifyAttempted = true;
  const preferSsl = String(SMTP_HOST || '').toLowerCase().includes('privateemail.com') && SMTP_PORT !== 465;
  const attempts = preferSsl
    ? [
      smtpTransports.fallback465 ? { port: 465, transporter: smtpTransports.fallback465 } : null,
      { port: SMTP_PORT, transporter: smtpTransports.primary },
    ]
    : [
      { port: SMTP_PORT, transporter: smtpTransports.primary },
      smtpTransports.fallback465 ? { port: 465, transporter: smtpTransports.fallback465 } : null,
    ];
  for (const attempt of attempts.filter(Boolean)) {
    try {
      await attempt.transporter.verify();
      smtpRuntime.verified = true;
      smtpRuntime.verifyError = '';
      smtpRuntime.activePort = attempt.port;
      console.log(`[smtp] transporter verified (${reason}) port=${attempt.port}`);
      return true;
    } catch (error) {
      smtpRuntime.verified = false;
      smtpRuntime.verifyError = sanitizeSmtpError(error);
      console.warn(`[smtp] transporter verify failed (${reason}) port=${attempt.port}: ${smtpRuntime.verifyError}`);
    }
  }
  return false;
}

if (!smtpRuntime.enabled) {
  const missing = smtpMissingEnv.length ? smtpMissingEnv.join(', ') : 'unknown';
  console.warn(`[smtp] disabled. Missing env: ${missing}`);
} else {
  console.log(`[smtp] enabled host=${SMTP_HOST || 'n/a'} port=${SMTP_PORT} secure=${SMTP_SECURE ? 'true' : 'false'} from=${SMTP_FROM_EMAIL || 'n/a'}`);
  void verifySmtpTransport('startup');
}

const twilioClient = TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN
  ? Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
  : null;

/**
 * Railway-safe Firebase Admin credentials (prefer secrets; no repo JSON file).
 * Order: FIREBASE_SERVICE_ACCOUNT_JSON → BASE64 → PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY → ADC file path.
 */
function resolveFirebaseAdminCredential() {
  const jsonRaw = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_ADMIN_CREDENTIALS_JSON || '').trim();
  if (jsonRaw) {
    try {
      return { credential: cert(JSON.parse(jsonRaw)), source: 'FIREBASE_SERVICE_ACCOUNT_JSON' };
    } catch (error) {
      console.error('[firebase-admin] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', error?.message || error);
    }
  }

  const b64 = String(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '').trim();
  if (b64) {
    try {
      const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      return { credential: cert(parsed), source: 'FIREBASE_SERVICE_ACCOUNT_BASE64' };
    } catch (error) {
      console.error('[firebase-admin] Invalid FIREBASE_SERVICE_ACCOUNT_BASE64:', error?.message || error);
    }
  }

  const projectId = String(process.env.FIREBASE_PROJECT_ID || process.env.FIREBASE_ADMIN_PROJECT_ID || '').trim();
  const clientEmail = String(process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '').trim();
  const privateKeyRaw = String(process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').trim();
  const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return {
      credential: cert({ projectId, clientEmail, privateKey }),
      source: 'FIREBASE_PROJECT_ID+CLIENT_EMAIL+PRIVATE_KEY',
    };
  }

  const adcPath = String(process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
  if (adcPath && existsSync(adcPath)) {
    return { credential: applicationDefault(), source: 'GOOGLE_APPLICATION_CREDENTIALS' };
  }

  return null;
}

function getMissingFirebaseAdminEnvVars() {
  if (resolveFirebaseAdminCredential()) return [];
  return [
    'FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_SERVICE_ACCOUNT_BASE64 or FIREBASE_PROJECT_ID+FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY)',
  ];
}

const firebaseAdminAuth = (() => {
  const resolved = resolveFirebaseAdminCredential();
  if (!resolved) {
    return null;
  }
  try {
    if (!getFirebaseAdminApps().length) {
      initializeFirebaseAdminApp({
        credential: resolved.credential,
      });
    }
    console.log(`[firebase-admin] initialized successfully via ${resolved.source}`);
    return getFirebaseAdminAuth();
  } catch (err) {
    console.error('[firebase-admin] initialization failed', err?.message || err);
    return null;
  }
})();

const SUBSCRIPTION_PLANS = {
  premium_6m: {
    id: 'premium_6m',
    name: 'NET360 Premium',
    tier: 'premium',
    billingCycle: 'six_month',
    pricePkr: 1000,
    dailyAiLimit: 200,
    features: [
      'Full tests & mock papers',
      'Preparation materials & study plans',
      'Community, chat & quiz PK battles',
      'Smart Study Mentor daily guidance',
    ],
    expiresInMonths: 6,
    expiresInDays: 183,
  },
  basic_monthly: {
    id: 'basic_monthly',
    name: 'Basic Plan',
    tier: 'basic',
    billingCycle: 'monthly',
    pricePkr: 500,
    dailyAiLimit: 50,
    features: ['Image upload solving', 'Structured concept + steps + final answer', 'Basic explanations'],
    expiresInDays: 30,
  },
  pro_monthly: {
    id: 'pro_monthly',
    name: 'Pro Plan',
    tier: 'pro',
    billingCycle: 'monthly',
    pricePkr: 900,
    dailyAiLimit: 200,
    features: ['Faster guided processing priority', 'Advanced step explanations', 'Shortcut solving tricks'],
    expiresInDays: 30,
  },
  basic_yearly: {
    id: 'basic_yearly',
    name: 'Basic Yearly',
    tier: 'basic',
    billingCycle: 'yearly',
    pricePkr: 5000,
    dailyAiLimit: 50,
    features: ['Image upload solving', 'Structured concept + steps + final answer', 'Yearly discounted billing'],
    expiresInDays: 365,
  },
  pro_yearly: {
    id: 'pro_yearly',
    name: 'Pro Yearly',
    tier: 'pro',
    billingCycle: 'yearly',
    pricePkr: 9000,
    dailyAiLimit: 200,
    features: ['Faster guided processing priority', 'Advanced explanations + tricks', 'Yearly discounted billing'],
    expiresInDays: 365,
  },
};

/** Default checkout plan for automated PKR wallet payments */
const PREMIUM_CHECKOUT_PLAN_ID = 'premium_6m';
const PAYFAST_WALLET_ACCOUNT_TYPE_ID = String(process.env.PAYFAST_WALLET_ACCOUNT_TYPE_ID || '4').trim();

const app = express();

// CORS is configured once below (corsMiddleware). Multiple CORS layers were removed
// to avoid duplicate Access-Control-* headers that break some browser/HTTP2 responses.


const aiParseUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: AI_PARSE_MAX_FILE_BYTES },
});

const sseClients = {
  student: new Map(),
  admin: new Map(),
};

function buildCspDirectives() {
  const connectSources = ["'self'", 'https:', 'http:', 'ws:', 'wss:'];
  return {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
    imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
    mediaSrc: ["'self'", 'blob:', 'https:'],
    fontSrc: ["'self'", 'data:', 'blob:', 'https://fonts.gstatic.com'],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    // CWE-829: external JS only from same origin or jsDelivr (MathJax); no other script hosts
    scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
    connectSrc: connectSources,
    upgradeInsecureRequests: IS_PRODUCTION ? [] : null,
  };
}

async function logSecurityEvent(req, {
  eventType,
  severity = 'warning',
  actorUserId = null,
  actorEmail = '',
  metadata = {},
}) {
  try {
    await SecurityAuditEventModel.create({
      eventType,
      severity,
      actorUserId,
      actorEmail: String(actorEmail || '').trim().toLowerCase(),
      ipAddress: String(req.ip || ''),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 250),
      path: String(req.originalUrl || req.path || ''),
      method: String(req.method || '').toUpperCase(),
      metadata,
      occurredAt: new Date(),
    });
  } catch {
    // Avoid blocking user flows when audit storage is unavailable.
  }
}

/**
 * Community presence. The shared record lives in Redis (services/communityPresence.js) and
 * only exists while the client heartbeats; this map only tracks the realtime connections
 * (Socket.IO sockets + SSE streams) held by THIS instance so a closed tab can go offline
 * right away instead of waiting for the TTL.
 */
const studentPresenceClientIdsByUser = new Map();
const studentLastSeenPersistedAt = new Map();
/** First-seen identity snapshot so Redis records can list a name without a Mongo round-trip every beat. */
const studentPresenceIdentityByUser = new Map();
const STUDENT_PRESENCE_LAST_SEEN_PERSIST_MS = 5 * 60_000;
/** A page reload closes the old socket and opens a new one; don't flash "offline" for that. */
const STUDENT_PRESENCE_DISCONNECT_GRACE_MS = 5_000;

function emitStudentPresenceEvent(action, userId, record = null) {
  const data = { type: 'community.presence', action, userId: String(userId) };
  if (record && action !== 'offline') {
    data.status = record.status;
    data.activity = record.activity;
    data.studyingSubject = record.studyingSubject;
    data.displayName = String(record.displayName || '');
    data.username = String(record.username || '');
    data.lastSeenAt = new Date(record.lastSeen).toISOString();
  }
  broadcastSyncEvent({ role: 'student', event: 'sync', data });
}

function persistStudentLastSeen(uid, force = false) {
  const now = Date.now();
  if (!force && now - Number(studentLastSeenPersistedAt.get(uid) || 0) < STUDENT_PRESENCE_LAST_SEEN_PERSIST_MS) return;
  studentLastSeenPersistedAt.set(uid, now);
  CommunityProfileModel.updateOne({ userId: uid }, { $set: { lastSeenAt: new Date(now) } }).catch(() => {});
}

/**
 * Heartbeat / activity from the authenticated user (never a client-supplied id). Broadcasts
 * `online` when the record is new and `update` only when status/activity actually changed.
 * @param {string} userId
 * @param {{ away?: boolean, activity?: string, studyingSubject?: string }} [patch]
 */
async function loadPresenceIdentity(userId) {
  const uid = String(userId || '').trim();
  if (!uid) return {};
  const cached = studentPresenceIdentityByUser.get(uid);
  if (cached) return cached;
  try {
    const [u, p] = await Promise.all([
      UserModel.findById(uid).select('firstName lastName').lean(),
      CommunityProfileModel.findOne({ userId: uid }).select('username hideOnlineStatus').lean(),
    ]);
    const identity = {
      displayName: [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim(),
      username: String(p?.username || ''),
      hideOnlineStatus: Boolean(p?.hideOnlineStatus),
    };
    studentPresenceIdentityByUser.set(uid, identity);
    return identity;
  } catch {
    return {};
  }
}

async function touchStudentPresence(userId, patch = {}) {
  const uid = String(userId || '').trim();
  if (!uid) return null;
  try {
    const identity = patch.displayName || patch.username ? (studentPresenceIdentityByUser.get(uid) || {}) : await loadPresenceIdentity(uid);
    const { record, previous } = await upsertPresence(uid, {
      displayName: identity.displayName,
      username: identity.username,
      ...patch,
    });
    persistStudentLastSeen(uid);
    // Students who hide online status stay in Redis for their own session, but are not announced.
    if (identity.hideOnlineStatus) return record;
    if (!previous) {
      emitStudentPresenceEvent('online', uid, record);
    } else if (
      previous.status !== record.status
      || previous.activity !== record.activity
      || previous.studyingSubject !== record.studyingSubject
      || previous.displayName !== record.displayName
      || previous.username !== record.username
    ) {
      emitStudentPresenceEvent('update', uid, record);
    }
    return record;
  } catch (error) {
    console.warn('[presence] touch failed:', error?.message || error);
    return null;
  }
}

async function endStudentPresence(userId) {
  const uid = String(userId || '').trim();
  if (!uid) return;
  try {
    const removed = await removePresence(uid);
    persistStudentLastSeen(uid, true);
    studentLastSeenPersistedAt.delete(uid);
    studentPresenceIdentityByUser.delete(uid);
    if (removed) emitStudentPresenceEvent('offline', uid);
  } catch (error) {
    console.warn('[presence] end failed:', error?.message || error);
  }
}

function registerStudentPresence(userId, clientId) {
  const uid = String(userId || '').trim();
  if (!uid) return;
  let set = studentPresenceClientIdsByUser.get(uid);
  if (!set) {
    set = new Set();
    studentPresenceClientIdsByUser.set(uid, set);
  }
  set.add(clientId);
  void touchStudentPresence(uid);
}

function unregisterStudentPresence(userId, clientId) {
  const uid = String(userId || '').trim();
  if (!uid) return;
  const set = studentPresenceClientIdsByUser.get(uid);
  if (set) {
    set.delete(clientId);
    if (!set.size) studentPresenceClientIdsByUser.delete(uid);
  }
  setTimeout(() => {
    void (async () => {
      if (studentPresenceClientIdsByUser.get(uid)?.size) return;
      // Other API instances may still hold a socket for this user (Redis adapter); if that
      // lookup fails, leave it to the heartbeat TTL rather than guessing.
      const remote = await countStudentSockets(uid);
      if (remote !== 0) return;
      await endStudentPresence(uid);
    })();
  }, STUDENT_PRESENCE_DISCONNECT_GRACE_MS).unref?.();
}

function heartbeatStudentPresence(userId, { away = false, activity } = {}) {
  void touchStudentPresence(userId, { away, activity });
}

const STUDENT_PRESENCE_SWEEP_MS = 15_000;
setInterval(() => {
  // SSE streams (older clients) are a live connection too: keep their record fresh.
  const sseUserIds = new Set(Array.from(sseClients.student.values()).map((client) => String(client.userId || '')));
  for (const uid of sseUserIds) {
    if (uid) void touchStudentPresence(uid);
  }
  void sweepExpiredPresence()
    .then((expired) => {
      for (const uid of expired) {
        studentLastSeenPersistedAt.delete(uid);
        studentPresenceIdentityByUser.delete(uid);
        emitStudentPresenceEvent('offline', uid);
      }
    })
    .catch(() => {});
}, STUDENT_PRESENCE_SWEEP_MS).unref();

function broadcastCommunityEventsToUserIds(targetUserIds, data) {
  const idSet = new Set(targetUserIds.map((x) => String(x || '')));
  const payload = `event: sync\ndata: ${JSON.stringify({ ...data, ts: Date.now() })}\n\n`;
  for (const [clientId, client] of sseClients.student.entries()) {
    if (idSet.has(String(client.userId || ''))) {
      try {
        client.res.write(payload);
      } catch {
        sseClients.student.delete(clientId);
      }
    }
  }
  for (const uid of idSet) {
    if (uid) {
      emitSocketSyncToStudentUser(uid, data);
    }
  }
}

/** Push subscription/access updates to a specific student (SSE + Socket.IO). */
function notifySubscriptionRefresh(userId, payload = {}) {
  const uid = String(userId || '').trim();
  if (!uid) return;
  const data = { type: 'subscription.refresh', ...payload };
  broadcastCommunityEventsToUserIds([uid], data);
  emitSubscriptionRefresh(uid, payload);
}

/** SSE + Socket.IO + disconnect stale sockets when sessionId rotates (new login / takeover). */
function notifyRevokedStudentSession(userId, previousSessionId) {
  const uid = String(userId || '').trim();
  const prev = String(previousSessionId || '').trim();
  if (!uid || !prev) return;
  const payload = { type: 'auth.session_revoked', previousSessionId: prev, userId: uid };
  broadcastCommunityEventsToUserIds([uid], payload);
  void disconnectStudentSocketsWithStaleSession(uid, prev);
}

/** Optional Redis mirror for observability / future auth workers (Mongo remains source of truth). */
function mirrorStudentSessionRedis(userId, sessionId, deviceId) {
  if (!isRedisConfigured()) return;
  const uid = String(userId || '').trim();
  const sid = String(sessionId || '').trim();
  if (!uid || !sid) return;
  void cacheSetJson(
    cacheKey(`studentSession:${uid}`),
    { sessionId: sid, deviceId: String(deviceId || '').slice(0, 200), at: Date.now() },
    Math.min(86400, Math.max(120, REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60)),
  ).catch(() => {});
}

function addSseClient(role, userId, res) {
  const streamRole = role === 'admin' ? 'admin' : 'student';
  const clientId = crypto.randomUUID();
  const bucket = sseClients[streamRole];
  const uid = String(userId || '');
  bucket.set(clientId, { userId: uid, res });

  if (streamRole === 'student' && uid) {
    registerStudentPresence(uid, clientId);
  }

  res.write(`event: sync\ndata: ${JSON.stringify({ type: 'connected', role: streamRole, ts: Date.now() })}\n\n`);
  if (typeof res.flush === 'function') res.flush();

  reqCleanup(res, () => {
    bucket.delete(clientId);
    if (streamRole === 'student' && uid) {
      unregisterStudentPresence(uid, clientId);
    }
  });

  return clientId;
}

function reqCleanup(res, cb) {
  res.on('close', cb);
  res.on('finish', cb);
}

function broadcastSyncEvent({ role = 'all', event = 'sync', data = {} }) {
  const payload = `event: ${event}\ndata: ${JSON.stringify({ ...data, ts: Date.now() })}\n\n`;
  const targets = [];

  if (role === 'all' || role === 'student') {
    targets.push(...Array.from(sseClients.student.entries()));
  }
  if (role === 'all' || role === 'admin') {
    targets.push(...Array.from(sseClients.admin.entries()));
  }

  targets.forEach(([clientId, client]) => {
    try {
      client.res.write(payload);
      if (typeof client.res.flush === 'function') client.res.flush();
    } catch {
      if (sseClients.student.has(clientId)) {
        sseClients.student.delete(clientId);
      }
      if (sseClients.admin.has(clientId)) {
        sseClients.admin.delete(clientId);
      }
    }
  });

  if (event === 'sync') {
    mirrorBroadcastSyncEvent(role, data);
  }
}

setInterval(() => {
  broadcastSyncEvent({ role: 'all', event: 'heartbeat', data: { type: 'heartbeat' } });
}, 15000).unref();

const PAYMENT_PROOF_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);
const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024;
// Render sits behind a proxy and forwards client IP in X-Forwarded-For.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.set('query parser', 'simple');

const expressCorsDisabled = String(process.env.DISABLE_EXPRESS_CORS || '').toLowerCase() === 'true';

/**
 * Optional production hardening: comma-separated exact browser origins
 * (e.g. https://net360preparation.com,https://www.net360preparation.com).
 * When unset, behavior matches historical cors({ origin: true }) (reflect request Origin).
 */
function parseCorsAllowedOriginsList() {
  const raw = String(process.env.CORS_ALLOWED_ORIGINS || process.env.NET360_CORS_ORIGINS || '').trim();
  const fromEnv = raw
    ? raw.split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
    : [];
  const hardcoded = allowedOrigins.map((s) => String(s || '').trim().replace(/\/+$/, '')).filter(Boolean);
  const list = [...new Set([...fromEnv, ...hardcoded])];
  return list.length ? list : null;
}

/**
 * If the allowlist only included apex OR www, browsers on the other host would get CORS failures.
 * For typical two-label hosts (e.g. net360preparation.com), mirror www <-> apex automatically.
 * Skips multi-label subdomains like app.example.com.
 */
function expandWwwApexCorsOrigins(list) {
  if (!list || !list.length) return list;
  const set = new Set(list);
  for (const o of list) {
    try {
      const u = new URL(o);
      const proto = u.protocol;
      if (proto !== 'http:' && proto !== 'https:') continue;
      const host = u.hostname.toLowerCase();
      if (!host || /^\d+\.\d+\.\d+\.\d+$/.test(host)) continue;
      if (host.startsWith('www.')) {
        const rest = host.slice(4);
        if (rest.split('.').length === 2) {
          set.add(`${proto}//${rest}`);
        }
      } else if (host.split('.').length === 2) {
        set.add(`${proto}//www.${host}`);
      }
    } catch {
      /* keep entry as-is */
    }
  }
  return Array.from(set);
}

const corsAllowedOriginsListRaw = parseCorsAllowedOriginsList();
const corsAllowedOriginsList = corsAllowedOriginsListRaw
  ? expandWwwApexCorsOrigins(corsAllowedOriginsListRaw)
  : null;

/**
 * Origins always permitted even when `CORS_ALLOWED_ORIGINS` is set (local dev + Capacitor shells).
 * Capacitor / Ionic use non-http(s) origins; local dev uses localhost with common Vite / dev-server ports.
 * Fixed strings only (not `*`): the browser only sends these `Origin` values for pages served from
 * those URLs, so this does not grant access to arbitrary third-party websites.
 */
function isTrustedNativeAppOrigin(origin) {
  const o = String(origin || '').trim().toLowerCase();
  if (!o) return false;
  const trusted = new Set([
    'http://localhost',
    'https://localhost',
    'http://localhost:3000',
    'https://localhost:3000',
    'http://localhost:5173',
    'https://localhost:5173',
    'http://127.0.0.1',
    'https://127.0.0.1',
    'http://127.0.0.1:3000',
    'https://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'https://127.0.0.1:5173',
    'capacitor://localhost',
    'ionic://localhost',
    'app://localhost',
  ]);
  return trusted.has(o);
}

if (corsAllowedOriginsList && IS_PRODUCTION) {
  console.log('[cors] Using explicit allowlist with', corsAllowedOriginsList.length, 'origins (www/apex expanded where applicable)');
}

const corsOriginResolver = corsAllowedOriginsList
  ? (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (isTrustedNativeAppOrigin(origin)) {
        callback(null, true);
        return;
      }
      const normalizedOrigin = origin.toLowerCase().replace(/\/+$/, '');
      if (corsAllowedOriginsList.some((allowed) => allowed.toLowerCase() === normalizedOrigin)) {
        callback(null, true);
        return;
      }
      if (IS_PRODUCTION) {
      } else {
      }
      callback(null, false);
    }
  : true;

/**
 * CORS / preflight (OPTIONS)
 * -------------------------
 * The SPA (`src/app/lib/api.ts`) sets `X-Net360-Client-Platform` on fetch (web vs native). Any
 * non-simple header triggers a CORS preflight: the browser sends OPTIONS with
 * `Access-Control-Request-Headers: ...`. If the response omits those names in
 * `Access-Control-Allow-Headers`, the real POST/GET is never sent â†’ console shows the header
 * "is not allowed" and `net::ERR_FAILED` for the follow-up request.
 *
 * We use an explicit `allowedHeaders` list (not `*`) because credentialed requests require
 * concrete header names in the preflight response.
 *
 * Origins: if `CORS_ALLOWED_ORIGINS` is unset, `origin: true` makes the `cors` package reflect
 * the request `Origin` (not `Access-Control-Allow-Origin: *`), which preserves cookie auth for
 * known frontends. When `CORS_ALLOWED_ORIGINS` is set, requests must match the allowlist (with
 * www/apex expansion) or `isTrustedNativeAppOrigin` â€” set the env in production to restrict origins.
 *
 * `app.options('*', corsMiddleware)` plus `skip` on rate-limiters for OPTIONS avoids 429s on
 * preflight without CORS headers.
 */
const corsMiddleware = cors({
  origin: corsOriginResolver,
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'x-net360-client-platform',
      'x-net360-client-version',
      'x-requested-with',
      'X-Net360-Auth-Transport-Preference',
      'x-net360-auth-transport-preference',
      'x-net360-device-id',
      'X-Net360-Device-Id',
    ],
  exposedHeaders: ['Content-Length', 'Content-Type', 'X-Net360-Auth-Transport', 'X-Net360-Auth-Cookies-Set'],
  maxAge: 86_400,
  optionsSuccessStatus: 204,
});

if (!expressCorsDisabled) {
  app.use(corsMiddleware);
  app.options('*', corsMiddleware);
} else {
  console.warn(
    '[net360] Express CORS disabled (DISABLE_EXPRESS_CORS=true). Set Access-Control-* exactly once at your reverse proxy or you will break browsers.',
  );
}

app.use(compression({
  level: 6,
  threshold: 512,
  filter(req, res) {
    // SSE must stay uncompressed. Gzip buffering on this long-lived response is what
    // Railway's HTTP/2 proxy surfaces as ERR_HTTP2_PROTOCOL_ERROR after a 200.
    if (req.path === '/api/stream' || String(req.originalUrl || '').startsWith('/api/stream')) return false;
    const type = String(res.getHeader('Content-Type') || '');
    if (type.includes('text/event-stream')) return false;
    return typeof compression.filter === 'function' ? compression.filter(req, res) : true;
  },
}));
const hstsHttpsOnly = helmet.hsts({
  maxAge: 86400,
  includeSubDomains: false,
  preload: false,
});
app.use(
  helmet({
    // This API is fetched cross-origin from www. COOP/origin-agent-cluster are
    // document policies; sending them on API responses makes Chrome drop the
    // response and report a missing Access-Control-Allow-Origin header.
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    xContentTypeOptions: true,
    xFrameOptions: { action: 'deny' },
    strictTransportSecurity: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: buildCspDirectives(),
    },
  }),
);
app.use((req, res, next) => {
  if (!req.secure) {
    next();
    return;
  }
  hstsHttpsOnly(req, res, next);
});

function sanitizePrimitive(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\u0000/g, '');
}

function sanitizePayload(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item));
  }

  if (value && typeof value === 'object') {
    const out = {};
    Object.entries(value).forEach(([key, nested]) => {
      const safeKey = String(key || '').trim();
      if (!safeKey) return;
      if (safeKey === '__proto__' || safeKey === 'constructor' || safeKey === 'prototype') return;
      if (safeKey.startsWith('$')) return;
      out[safeKey] = sanitizePayload(nested);
    });
    return out;
  }

  return sanitizePrimitive(value);
}

function redactRequestUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '/';
  const [pathOnly] = value.split('?');
  return pathOnly || '/';
}

if (!IS_PRODUCTION || String(process.env.NET360_LOG_REQUESTS || '').trim() === '1') {
  app.use((req, res, next) => {
    console.log('[request]', req.method, redactRequestUrl(req.originalUrl || req.url));
    next();
  });
}
app.use(express.json({
  limit: `${MAX_JSON_BODY_MB}mb`,
}));
app.use(express.urlencoded({ extended: false, limit: `${MAX_JSON_BODY_MB}mb` }));
app.use((req, res, next) => {
  req.body = sanitizePayload(req.body);
  req.query = sanitizePayload(req.query);
  req.params = sanitizePayload(req.params);
  res.setTimeout(REQUEST_TIMEOUT_MS);
  next();
});

app.get('/', (req, res) => res.send('API is running'));

app.get('/api/public/media-config', (_req, res) => {
  // Static assets are bundled in the web/Android frontend (same-origin).
  // Optional absolute overrides via PUBLIC_* only — no AWS defaults.
  const mediaBaseUrl = String(process.env.PUBLIC_MEDIA_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const withBase = (suffix) => {
    const s = suffix.startsWith('/') ? suffix : `/${suffix}`;
    if (!mediaBaseUrl) return s;
    return `${mediaBaseUrl}${s}`;
  };
  const appPromoAssetVersion = String(process.env.PUBLIC_APP_PROMO_ASSET_VERSION || '20260510').trim();
  const mediaAssetVersion = String(process.env.PUBLIC_MEDIA_ASSET_VERSION || '').trim();
  const appPromoDefaultBase = withBase('images/app-promo.png');
  const appPromoDefault = appPromoDefaultBase && appPromoAssetVersion
    ? `${appPromoDefaultBase}${appPromoDefaultBase.includes('?') ? '&' : '?'}v=${encodeURIComponent(appPromoAssetVersion)}`
    : appPromoDefaultBase;
  res.json({
    mediaBaseUrl: mediaBaseUrl || '',
    // Legacy client alias — same value as mediaBaseUrl (not AWS S3).
    s3BaseUrl: mediaBaseUrl || '',
    ...(mediaAssetVersion ? { mediaAssetVersion } : {}),
    brandLogoUrl: String(process.env.PUBLIC_BRAND_LOGO_URL || '').trim() || '/net360-logo.png',
    userGuideVideoUrl: String(process.env.PUBLIC_USER_GUIDE_VIDEO_URL || '').trim() || '/assets/videos/net360-guide.mp4',
    loginBannerUrl: String(process.env.PUBLIC_LOGIN_BANNER_URL || '').trim() || withBase('images/login-banner.png'),
    appPromoImageUrl: String(process.env.PUBLIC_APP_PROMO_IMAGE_URL || '').trim() || appPromoDefault,
    faviconUrl: String(process.env.PUBLIC_FAVICON_URL || '').trim() || '/favicon-32.png',
    schoolsPathPrefix: String(process.env.PUBLIC_SCHOOLS_PATH_PREFIX || '').trim() || withBase('schools'),
  });
});

/**
 * Minimum Android versionCode that may keep using the app.
 * Set ANDROID_MIN_VERSION_CODE on the server when a Play release must be required.
 * 0 means no minimum, so a missing setting does not lock anyone out.
 */
app.get('/api/public/android-release', (_req, res) => {
  const parsed = Number(String(process.env.ANDROID_MIN_VERSION_CODE || '').trim());
  const minVersionCode = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  res.set('Cache-Control', 'no-store');
  res.json({ minVersionCode });
});

/** Browsers must not get 429 on OPTIONS; without CORS headers that breaks preflight. */
function skipOptionsPreflightForRateLimit(req) {
  return req.method === 'OPTIONS';
}

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 800,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many requests. Please try again later.' },
  }),
);

app.use(
  '/api/auth',
  rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many auth attempts. Please try again shortly.' },
  }),
);

app.use(
  '/api/auth/login',
  rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many login attempts. Please wait a minute and try again.' },
  }),
);

app.use(
  '/api/auth/forgot-password',
  rateLimit({
    windowMs: 30 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many reset requests. Please wait before retrying.' },
  }),
);

app.use(
  '/api/auth/reset-password',
  rateLimit({
    windowMs: 30 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many password reset attempts. Please try again later.' },
  }),
);

app.use(
  '/api/auth/delete-account',
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 6,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many delete-account attempts. Please try again later.' },
  }),
);

app.use(
  '/api/auth/request-delete-link',
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 8,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many account deletion link requests. Please try again later.' },
  }),
);

app.use(
  '/api/auth/resend-verification',
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 8,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many verification email requests. Please try again later.' },
  }),
);

app.use(
  '/api/auth/verify-email',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many email verification attempts. Please try again later.' },
  }),
);

app.use(
  '/api/auth/verify-delete-token',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many token verification attempts. Please try again later.' },
  }),
);

app.use(
  '/api/auth/confirm-delete',
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 12,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many account deletion confirmations. Please try again later.' },
  }),
);

app.use(
  '/api/ai',
  rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'AI endpoint rate limit reached. Please wait a moment and retry.' },
  }),
);

app.use(
  '/api/upload',
  rateLimit({
    windowMs: 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipOptionsPreflightForRateLimit,
    message: { error: 'Too many uploads. Please wait and try again.' },
  }),
  createUploadRouter({ authMiddleware, requireAdmin }),
);

const mcqsReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: IS_PRODUCTION ? 90 : 400,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipOptionsPreflightForRateLimit,
  keyGenerator: (req) => String(req.user?._id || req.ip || 'unknown'),
  message: { error: 'Too many MCQ data requests. Please try again later.' },
});

const nustUpdatesCache = {
  fetchedAt: 0,
  lastAttemptAt: 0,
  lastSuccessAt: 0,
  refreshInFlight: false,
  lastError: '',
  contentHash: '',
  sessionLabel: '',
  dates: [],
  notices: [],
  updates: [],
};

const CONTENT_RESTRICTION_MESSAGE = 'Your submission contains content that does not meet the platform guidelines.\nUpload access has been temporarily restricted.\nPlease contact the administration if you believe this action was taken by mistake.';
const SUPPORTED_SUBJECTS = new Set([
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'english',
  'computer-science',
  'intelligence',
  'quantitative mathematics',
  'quantitative-mathematics',
  'design aptitude',
  'design-aptitude',
]);
const DEFAULT_CONTRIBUTION_POLICY = {
  maxSubmissionsPerDay: 5,
  maxFilesPerSubmission: 3,
  maxFileSizeBytes: 1024 * 1024,
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  blockDurationMinutes: 180,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function parsePositiveInt(value, fallback, min = 1, max = 500) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  if (Number.isNaN(parsed)) return fallback;
  return clamp(parsed, min, max);
}

function readPagination(query, options = {}) {
  const defaultLimit = options.defaultLimit ?? 50;
  const maxLimit = options.maxLimit ?? 200;
  const page = parsePositiveInt(query?.page, 1, 1, 10_000);
  const limit = parsePositiveInt(query?.limit, defaultLimit, 1, maxLimit);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function escapeRegexLiteral(value, maxLen = 80) {
  const normalized = String(value || '').trim().slice(0, maxLen);
  if (!normalized) return '';
  return normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsRegex(value, maxLen = 80) {
  const escaped = escapeRegexLiteral(value, maxLen);
  if (!escaped) return null;
  return { $regex: escaped, $options: 'i' };
}

async function hashPassword(plain) {
  return bcrypt.hash(String(plain || ''), 12);
}

const COMMUNITY_PROFILE_SELECT = 'userId username shareProfilePicture profilePictureUrl favoriteSubjects targetNetType subjectsNeedHelp preparationLevel studyTimePreference testScoreRange bio hideOnlineStatus doNotDisturb lastSeenAt communityInterests quizStats createdAt';
const COMMUNITY_USER_SELECT = 'firstName lastName targetProgram city progress.averageScore progress.weakTopics role';
const COMMUNITY_CONNECTION_SELECT = 'participantA participantB createdAt blockedByUserIds';
const COMMUNITY_REQUEST_SELECT = 'fromUserId toUserId status createdAt';
const COMMUNITY_MESSAGE_SELECT = 'connectionId senderUserId messageType text attachment voiceMeta callInvite reactions createdAt readByUserIds';
const COMMUNITY_ROOM_POST_SELECT = 'roomId authorUserId type title text subject upvotes answers flagged createdAt';
const MCQ_SELECT = 'externalId contentFingerprint subject part chapter section topic question questionImageUrl questionImage options optionMedia answer tip explanationText explanationImage shortTrickText shortTrickImage difficulty source createdAt subject_id part_id chapter_id section_id topic_id question_text question_image_url option_a option_b option_c option_d correct_answer explanation level';
const PRACTICE_BOARD_SELECT = 'subject difficulty questionText questionFile questionImageUrl solutionText solutionFile solutionImageUrl source createdAt';
const PRACTICE_BOARD_CLIENT_SELECT = 'subject difficulty questionText solutionText questionImageUrl solutionImageUrl source createdAt questionFile.name questionFile.mimeType questionFile.size solutionFile.name solutionFile.mimeType solutionFile.size';

const CHAT_ATTACHMENT_MAX_FILE_BYTES = COMMUNITY_FILE_MAX_BYTES;
const CHAT_ATTACHMENT_ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
]);

const PRACTICE_BOARD_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const PRACTICE_BOARD_MAX_FILE_BYTES = 8 * 1024 * 1024;
const MCQ_ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/bmp',
  'image/avif',
  'image/tiff',
]);
const MCQ_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MCQ_PART_REQUIRED_SUBJECTS = new Set(['mathematics', 'physics', 'chemistry', 'biology', 'english']);
const MCQ_FLAT_TOPIC_SUBJECTS = new Set(['quantitative-mathematics', 'design-aptitude']);
const COMMUNITY_PROFILE_PICTURE_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);
const COMMUNITY_PROFILE_PICTURE_MAX_BYTES = 3 * 1024 * 1024;

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hashToken(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizeSubjectKey(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '-');
}

const SUBJECT_CANONICAL_ALIAS_MAP = {
  math: 'mathematics',
  maths: 'mathematics',
  mathematics: 'mathematics',
  physics: 'physics',
  english: 'english',
  bio: 'biology',
  biology: 'biology',
  chem: 'chemistry',
  chemistry: 'chemistry',
  cs: 'computer-science',
  'computer-science': 'computer-science',
  'computer-sciences': 'computer-science',
  'computer-science-engineering': 'computer-science',
  'computer-science-and-engineering': 'computer-science',
  intelligence: 'intelligence',
  'quantitative-math': 'quantitative-mathematics',
  quantitative: 'quantitative-mathematics',
  'quantitative-mathematics': 'quantitative-mathematics',
  'design-aptitude': 'design-aptitude',
};

const SUBJECT_QUERY_VARIANTS = {
  mathematics: ['mathematics', 'math', 'maths'],
  physics: ['physics'],
  english: ['english'],
  biology: ['biology', 'bio'],
  chemistry: ['chemistry', 'chem'],
  'computer-science': ['computer-science', 'computer science', 'cs'],
  intelligence: ['intelligence'],
  'quantitative-mathematics': ['quantitative-mathematics', 'quantitative mathematics', 'quantitative-math', 'quantitative math', 'quantitative'],
  'design-aptitude': ['design-aptitude', 'design aptitude'],
};

function canonicalizeSubject(value) {
  const normalized = normalizeSubjectKey(value);
  if (!normalized) return '';
  return SUBJECT_CANONICAL_ALIAS_MAP[normalized] || normalized;
}

function buildSubjectMatcher(value) {
  const canonical = canonicalizeSubject(value);
  const variants = SUBJECT_QUERY_VARIANTS[canonical] || (canonical ? [canonical] : []);
  const escaped = variants
    .map((item) => escapeRegexLiteral(item, 60))
    .filter(Boolean);

  if (!escaped.length) return null;
  return new RegExp(`^(?:${escaped.join('|')})$`, 'i');
}

function buildSubjectInMatchers(values) {
  const rows = Array.isArray(values) ? values : [];
  const matchers = rows
    .map((item) => buildSubjectMatcher(item))
    .filter(Boolean);

  const deduped = Array.from(new Set(matchers.map((item) => item.source))).map((source) => new RegExp(source, 'i'));
  return deduped;
}

function buildAdminMcqIdentifierFallbackQuery(identifier) {
  const normalized = String(identifier || '').trim();
  if (!normalized) return null;
  return {
    $or: [
      { externalId: normalized },
      { contentFingerprint: normalized },
      { id: normalized },
    ],
  };
}

function buildAdminMcqSubjectClause(subject) {
  const matcher = buildSubjectMatcher(subject);
  if (!matcher) return null;
  return {
    $or: [
      { subject: matcher },
      { subject_id: matcher },
    ],
  };
}

function buildAdminMcqPartClause(part) {
  const normalizedPart = String(part || '').trim().toLowerCase();
  if (!normalizedPart) return null;

  const partMatcher = normalizedPart === 'part1'
    ? /^(?:part[\s_-]*)?1$/i
    : normalizedPart === 'part2'
      ? /^(?:part[\s_-]*)?2$/i
      : null;

  if (!partMatcher) return null;

  return {
    $or: [
      { part: partMatcher },
      { part_id: partMatcher },
    ],
  };
}

function buildAdminMcqChapterClause(chapter) {
  const expr = containsRegex(chapter, 100);
  if (!expr) return null;
  return {
    $or: [
      { chapter: expr },
      { chapter_id: expr },
    ],
  };
}

function buildAdminMcqSectionClause(section) {
  const expr = containsRegex(section, 100);
  if (!expr) return null;
  return {
    $or: [
      { section: expr },
      { section_id: expr },
      { topic: expr },
      { topic_id: expr },
    ],
  };
}

function buildAdminMcqTopicClause(topic) {
  const expr = containsRegex(topic, 100);
  if (!expr) return null;
  return {
    $or: [
      { topic: expr },
      { topic_id: expr },
      { section: expr },
      { section_id: expr },
    ],
  };
}

function buildAdminMcqFilterFromClauses(clauses) {
  const normalized = (Array.isArray(clauses) ? clauses : []).filter(Boolean);
  if (!normalized.length) return {};
  if (normalized.length === 1) return normalized[0];
  return { $and: normalized };
}

async function findMcqByAdminIdentifier(identifier, { lean = false } = {}) {
  const normalized = String(identifier || '').trim();
  if (!normalized) return null;

  if (isValidObjectId(normalized)) {
    const byId = lean
      ? await MCQModel.findById(normalized).lean()
      : await MCQModel.findById(normalized);
    if (byId) return byId;
  }

  const fallbackQuery = buildAdminMcqIdentifierFallbackQuery(normalized);
  if (!fallbackQuery) return null;

  return lean
    ? MCQModel.findOne(fallbackQuery).lean()
    : MCQModel.findOne(fallbackQuery);
}

function isPartSelectionRequiredSubject(value) {
  return MCQ_PART_REQUIRED_SUBJECTS.has(canonicalizeSubject(value));
}

function normalizeContributionActorKey(params) {
  const userId = String(params?.submittedByUserId || '').trim();
  if (userId) return `user:${userId}`;

  const clientId = String(params?.submittedByClientId || '').trim();
  if (clientId) return `client:${clientId}`;

  const email = String(params?.submittedByEmail || '').trim().toLowerCase();
  if (email) return `email:${email}`;

  const ip = String(params?.ipAddress || '').trim();
  const ua = String(params?.userAgent || '').trim();
  return `guest:${hashToken(`${ip}|${ua}`)}`;
}

async function getContributionPolicy() {
  const existing = await ContributionPolicyModel.findOne({ key: 'default' }).lean();
  if (existing) {
    return {
      maxSubmissionsPerDay: clamp(Number(existing.maxSubmissionsPerDay) || DEFAULT_CONTRIBUTION_POLICY.maxSubmissionsPerDay, 1, 100),
      maxFilesPerSubmission: clamp(Number(existing.maxFilesPerSubmission) || DEFAULT_CONTRIBUTION_POLICY.maxFilesPerSubmission, 1, 10),
      maxFileSizeBytes: clamp(Number(existing.maxFileSizeBytes) || DEFAULT_CONTRIBUTION_POLICY.maxFileSizeBytes, 64 * 1024, 10 * 1024 * 1024),
      allowedMimeTypes: Array.isArray(existing.allowedMimeTypes) && existing.allowedMimeTypes.length
        ? existing.allowedMimeTypes
        : DEFAULT_CONTRIBUTION_POLICY.allowedMimeTypes,
      blockDurationMinutes: clamp(Number(existing.blockDurationMinutes) || DEFAULT_CONTRIBUTION_POLICY.blockDurationMinutes, 5, 10080),
      updatedByEmail: String(existing.updatedByEmail || '').trim(),
    };
  }

  const created = await ContributionPolicyModel.create({ key: 'default', ...DEFAULT_CONTRIBUTION_POLICY });
  return {
    maxSubmissionsPerDay: created.maxSubmissionsPerDay,
    maxFilesPerSubmission: created.maxFilesPerSubmission,
    maxFileSizeBytes: created.maxFileSizeBytes,
    allowedMimeTypes: created.allowedMimeTypes,
    blockDurationMinutes: created.blockDurationMinutes,
    updatedByEmail: String(created.updatedByEmail || '').trim(),
  };
}

function moderateQuestionSubmission(params) {
  const subject = String(params?.subject || '').trim().toLowerCase();
  const normalizedSubject = normalizeSubjectKey(subject);
  const questionText = String(params?.questionText || '').trim();
  const questionDescription = String(params?.questionDescription || '').trim();
  const questionSource = String(params?.questionSource || '').trim();
  const submissionReason = String(params?.submissionReason || '').trim();
  const attachments = Array.isArray(params?.attachments) ? params.attachments : [];

  const blob = [
    normalizedSubject,
    questionText,
    questionDescription,
    questionSource,
    submissionReason,
    ...attachments.map((item) => `${item.name} ${item.mimeType} ${String(item.extractedSnippet || '')}`),
  ]
    .join(' ')
    .toLowerCase();

  const reasons = [];
  let score = 0;

  if (!SUPPORTED_SUBJECTS.has(normalizedSubject)) {
    reasons.push('Subject is not part of supported academic categories.');
    score += 50;
  }

  const blockedPatterns = [
    /(casino|betting|loan scam|crypto signal|porn|adult|escort|hack|malware|ransomware)/i,
    /(<script|javascript:|onerror=|drop table|union select|--\s)/i,
    /(buy now|free money|click here|subscribe now|whatsapp group)/i,
  ];
  blockedPatterns.forEach((pattern) => {
    if (pattern.test(blob)) {
      reasons.push('Contains malicious, offensive, spam, or fraudulent patterns.');
      score += 50;
    }
  });

  const educationalSignals = /(equation|theorem|proof|mcq|numerical|past paper|chapter|syllabus|concept|net|engineering|science|question)/i;
  if (!educationalSignals.test(blob)) {
    reasons.push('Submission appears non-educational or unrelated to platform scope.');
    score += 35;
  }

  if (questionText.length && questionText.length < 10 && attachments.length === 0) {
    reasons.push('Question text is too short to be useful for review.');
    score += 20;
  }

  const normalizedReasons = Array.from(new Set(reasons));
  const result = normalizedReasons.length ? 'rejected' : 'approved';
  const finalScore = normalizedReasons.length ? Math.min(100, score || 60) : 0;
  return { result, reasons: normalizedReasons, score: finalScore };
}

function serializeContributionPolicy(policy) {
  return {
    maxSubmissionsPerDay: clamp(Number(policy?.maxSubmissionsPerDay) || DEFAULT_CONTRIBUTION_POLICY.maxSubmissionsPerDay, 1, 100),
    maxFilesPerSubmission: clamp(Number(policy?.maxFilesPerSubmission) || DEFAULT_CONTRIBUTION_POLICY.maxFilesPerSubmission, 1, 10),
    maxFileSizeBytes: clamp(Number(policy?.maxFileSizeBytes) || DEFAULT_CONTRIBUTION_POLICY.maxFileSizeBytes, 64 * 1024, 10 * 1024 * 1024),
    allowedMimeTypes: Array.isArray(policy?.allowedMimeTypes) && policy.allowedMimeTypes.length
      ? policy.allowedMimeTypes
      : DEFAULT_CONTRIBUTION_POLICY.allowedMimeTypes,
    blockDurationMinutes: clamp(Number(policy?.blockDurationMinutes) || DEFAULT_CONTRIBUTION_POLICY.blockDurationMinutes, 5, 10080),
    updatedByEmail: String(policy?.updatedByEmail || '').trim(),
  };
}

function getAttachmentSignalSnippet(attachment) {
  const dataUrl = String(attachment?.dataUrl || '').trim();
  if (!dataUrl.startsWith('data:')) return '';

  const comma = dataUrl.indexOf(',');
  if (comma < 0) return '';

  const meta = dataUrl.slice(0, comma).toLowerCase();
  const payload = dataUrl.slice(comma + 1);
  try {
    if (meta.includes(';base64')) {
      return Buffer.from(payload, 'base64').toString('utf8').replace(/\s+/g, ' ').slice(0, 2500);
    }
    return decodeURIComponent(payload).replace(/\s+/g, ' ').slice(0, 2500);
  } catch {
    return '';
  }
}

function parseDataUrl(dataUrl) {
  const raw = String(dataUrl || '').trim();
  if (!raw.startsWith('data:')) return null;
  const comma = raw.indexOf(',');
  if (comma < 0) return null;

  const meta = raw.slice(5, comma);
  const payload = raw.slice(comma + 1);
  const [mimeTypeRaw = 'application/octet-stream'] = meta.split(';');
  const mimeType = String(mimeTypeRaw || 'application/octet-stream').trim().toLowerCase();
  const isBase64 = /;base64/i.test(meta);

  try {
    const buffer = isBase64
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload), 'utf8');
    return { mimeType, buffer };
  } catch {
    return null;
  }
}

function normalizePracticeBoardFile(input) {
  if (input == null) return null;
  if (typeof input !== 'object') return null;

  const name = String(input.name || '').trim();
  const dataUrl = String(input.dataUrl || '').trim();
  if (!name && !dataUrl) return null;
  if (!name || !dataUrl) {
    throw new Error('Practice file must include both name and dataUrl.');
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed?.buffer) {
    throw new Error(`Invalid file data for ${name}.`);
  }

  const mimeType = String(input.mimeType || parsed.mimeType || 'application/octet-stream').trim().toLowerCase();
  if (!PRACTICE_BOARD_ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(`Unsupported file type for ${name}. Allowed types: JPG, PNG, PDF, DOC, DOCX.`);
  }

  const size = Number(input.size || parsed.buffer.length || 0);
  if (!size || size > PRACTICE_BOARD_MAX_FILE_BYTES) {
    throw new Error(`File ${name} exceeds the ${Math.floor(PRACTICE_BOARD_MAX_FILE_BYTES / (1024 * 1024))}MB limit.`);
  }

  return {
    name,
    mimeType,
    size,
    dataUrl,
  };
}

function normalizeMcqImageFile(input, fieldLabel = 'Image') {
  if (input == null) return null;
  if (typeof input !== 'object') return null;

  const name = String(input.name || '').trim();
  const dataUrl = String(input.dataUrl || '').trim();
  if (!name && !dataUrl) return null;
  if (!name || !dataUrl) {
    throw new Error(`${fieldLabel} must include both name and dataUrl.`);
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed?.buffer) {
    throw new Error(`Invalid uploaded data for ${fieldLabel.toLowerCase()}.`);
  }

  const mimeType = String(input.mimeType || parsed.mimeType || 'application/octet-stream').trim().toLowerCase();
  if (!MCQ_ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error(`Unsupported ${fieldLabel.toLowerCase()} format. Use JPG, PNG, WEBP, GIF, SVG, BMP, AVIF, or TIFF.`);
  }

  const size = Number(input.size || parsed.buffer.length || 0);
  if (!size || size > MCQ_MAX_IMAGE_BYTES) {
    throw new Error(`${fieldLabel} exceeds the ${Math.floor(MCQ_MAX_IMAGE_BYTES / (1024 * 1024))}MB limit.`);
  }

  return {
    name,
    mimeType,
    size,
    dataUrl,
  };
}

function sanitizeMcqOptionsWithMedia(optionsRaw, optionMediaRaw) {
  const optionTexts = Array.isArray(optionsRaw)
    ? optionsRaw.map((item) => normalizeRichMcqText(item))
    : [];

  const mediaRows = Array.isArray(optionMediaRaw) ? optionMediaRaw : [];
  const maxLength = Math.max(optionTexts.length, mediaRows.length);
  const resolved = [];

  for (let i = 0; i < maxLength; i += 1) {
    const legacyText = optionTexts[i] || '';
    const row = mediaRows[i] && typeof mediaRows[i] === 'object' ? mediaRows[i] : {};
    const text = normalizeRichMcqText(row.text || legacyText);
    const image = normalizeMcqImageFile(row.image, `Option ${String.fromCharCode(65 + i)} image`);

    if (!text && !image) continue;

    resolved.push({
      key: String(row.key || String.fromCharCode(65 + i)).trim().toUpperCase(),
      text,
      image,
    });
  }

  if (resolved.length < 2) {
    throw new Error('At least two options are required. Each option can contain text, image, or both.');
  }

  const normalizedWithStableKeys = resolved.slice(0, 8).map((item, index) => ({
    key: String.fromCharCode(65 + index),
    text: String(item.text || '').trim(),
    image: item.image || null,
  }));

  const plainOptions = normalizedWithStableKeys.map((item) => item.text || `[${item.key}]`).filter(Boolean);

  return {
    optionMedia: normalizedWithStableKeys,
    options: plainOptions,
  };
}

function normalizeLegacyImageUrlAsFile(rawUrl, fallbackName) {
  const dataUrl = String(rawUrl || '').trim();
  if (!dataUrl) return null;
  if (!dataUrl.startsWith('data:')) {
    return {
      name: fallbackName,
      mimeType: 'image/*',
      size: 0,
      dataUrl,
    };
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed?.buffer) return null;
  return {
    name: fallbackName,
    mimeType: parsed.mimeType || 'image/*',
    size: parsed.buffer.length,
    dataUrl,
  };
}

function resolveAnswerToOptionKey(answerRaw, optionMedia, options) {
  const raw = String(answerRaw || '').trim();
  if (!raw) return '';

  const normalizedOptions = Array.isArray(optionMedia) && optionMedia.length
    ? optionMedia
    : (Array.isArray(options)
      ? options.map((text, index) => ({ key: String.fromCharCode(65 + index), text: String(text || '').trim() }))
      : []);

  const byText = normalizedOptions.find((item) => flattenRichMcqTextForMatch(item?.text || '') === flattenRichMcqTextForMatch(raw));
  if (byText?.key) {
    return String(byText.key).trim().toUpperCase();
  }

  const direct = raw.match(/^(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\b|\)|\.|:)?/i);
  if (direct) {
    const token = direct[1];
    const index = /^\d+$/.test(token)
      ? Number(token) - 1
      : token.toUpperCase().charCodeAt(0) - 65;
    if (index >= 0 && index < normalizedOptions.length) {
      return String(normalizedOptions[index].key || String.fromCharCode(65 + index)).trim().toUpperCase();
    }
  }

  return '';
}

function normalizeCommunityProfilePicture(dataUrlRaw) {
  const dataUrl = String(dataUrlRaw || '').trim();
  if (!dataUrl) return '';
  if (!dataUrl.startsWith('data:')) {
    throw new Error('Profile picture must be uploaded as a valid image file.');
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed?.buffer) {
    throw new Error('Invalid profile picture data.');
  }

  const mimeType = String(parsed.mimeType || '').trim().toLowerCase();
  if (!COMMUNITY_PROFILE_PICTURE_ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Unsupported profile picture format. Use JPG, PNG, WEBP, GIF, or SVG.');
  }

  if (parsed.buffer.length > COMMUNITY_PROFILE_PICTURE_MAX_BYTES) {
    throw new Error('Profile picture exceeds 3MB size limit.');
  }

  return dataUrl;
}

function isAllowedChatAttachmentMime(mimeTypeRaw) {
  const mimeType = String(mimeTypeRaw || '').trim().toLowerCase();
  if (!mimeType) return false;
  if (mimeType.startsWith('image/')) return true;
  return CHAT_ATTACHMENT_ALLOWED_MIME_TYPES.has(mimeType);
}

function normalizeChatAttachment(input, { allowAudio = false, allowedMimeTypes = null, maxBytes = CHAT_ATTACHMENT_MAX_FILE_BYTES, requireSafeCommunityFile = false } = {}) {
  if (input == null) return null;
  if (typeof input !== 'object') return null;

  const name = String(input.name || '').trim();
  const dataUrl = String(input.dataUrl || '').trim();
  if (!name && !dataUrl) return null;
  if (!name || !dataUrl) {
    throw new Error('Attachment must include both name and dataUrl.');
  }

  const parsed = parseDataUrl(dataUrl);
  if (!parsed?.buffer) {
    throw new Error(`Invalid file data for ${name}.`);
  }

  const mimeType = String(input.mimeType || parsed.mimeType || 'application/octet-stream').trim().toLowerCase();
  const allowed = allowedMimeTypes instanceof Set ? allowedMimeTypes : null;
  if (allowed) {
    if (!allowed.has(mimeType)) {
      throw new Error(`Unsupported file type for ${name}. Use PDF, JPG, JPEG, PNG, or WEBP.`);
    }
  } else if (!isAllowedChatAttachmentMime(mimeType)) {
    throw new Error(`Unsupported attachment type for ${name}.`);
  }
  if (!allowAudio && mimeType.startsWith('audio/')) {
    throw new Error('Audio attachments are only allowed for voice notes.');
  }

  if (requireSafeCommunityFile) {
    const kind = sniffCommunityFileKind(parsed.buffer);
    if (kind === 'unsafe' || !communityFileMimeMatchesKind(mimeType, kind)) {
      throw new Error(`Unsupported or unsafe file for ${name}. Use a real PDF or JPG/PNG/WEBP image.`);
    }
  }

  const size = Number(input.size || parsed.buffer.length || 0);
  const limitBytes = Number(maxBytes || CHAT_ATTACHMENT_MAX_FILE_BYTES);
  if (!size || size > limitBytes) {
    throw new Error(`File ${name} exceeds the ${Math.floor(limitBytes / (1024 * 1024))}MB limit.`);
  }

  return {
    name,
    mimeType,
    size,
    dataUrl,
  };
}

function serializeMessageReactions(reactions) {
  return Array.isArray(reactions)
    ? reactions.map((item) => ({
      userId: item?.userId ? String(item.userId) : '',
      senderRole: String(item?.senderRole || ''),
      senderUserId: item?.senderUserId ? String(item.senderUserId) : '',
      emoji: String(item?.emoji || ''),
      reactedAt: item?.reactedAt ? new Date(item.reactedAt).toISOString() : null,
    }))
    : [];
}

function serializeCommunityMessage(item) {
  return {
    id: String(item._id),
    connectionId: String(item.connectionId),
    senderUserId: String(item.senderUserId),
    messageType: String(item.messageType || 'text'),
    text: String(item.text || ''),
    attachment: item.attachment
      ? {
        name: String(item.attachment.name || ''),
        mimeType: String(item.attachment.mimeType || ''),
        size: Number(item.attachment.size || 0),
        dataUrl: String(item.attachment.dataUrl || ''),
      }
      : null,
    voiceMeta: item.voiceMeta
      ? {
        durationSeconds: Number(item.voiceMeta.durationSeconds || 0),
      }
      : null,
    callInvite: item.callInvite
      ? {
        mode: String(item.callInvite.mode || ''),
        roomUrl: String(item.callInvite.roomUrl || ''),
        roomCode: String(item.callInvite.roomCode || ''),
      }
      : null,
    reactions: serializeMessageReactions(item.reactions),
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
    readByUserIds: Array.isArray(item.readByUserIds) ? item.readByUserIds.map((id) => String(id)) : [],
  };
}

function serializeSupportMessage(item) {
  return {
    id: String(item._id),
    messageId: String(item._id),
    conversationId: String(item.userId),
    userId: String(item.userId),
    senderId: String(item.senderUserId || (item.senderRole === 'user' ? item.userId : '') || ''),
    senderRole: String(item.senderRole || 'user'),
    messageType: String(item.messageType || 'text'),
    text: String(item.text || ''),
    attachment: item.attachment
      ? {
        name: String(item.attachment.name || ''),
        mimeType: String(item.attachment.mimeType || ''),
        size: Number(item.attachment.size || 0),
        dataUrl: String(item.attachment.dataUrl || ''),
      }
      : null,
    reactions: serializeMessageReactions(item.reactions),
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
    // Additive read receipts (web "Seen" status); older clients ignore unknown fields.
    readByUser: Boolean(item.readByUser),
    readByAdmin: Boolean(item.readByAdmin),
  };
}

/**
 * Read receipt: the other side opened the thread and the server marked messages read.
 * `by: 'user'` -> admins update "Seen" on their replies; `by: 'admin'` -> the student does.
 */
function emitSupportReadReceipt(userId, by) {
  const uid = String(userId || '');
  if (!uid) return;
  const data = { type: 'support.read', userId: uid, by, readAt: new Date().toISOString() };
  try {
    if (by === 'user') emitSocketSyncToAdmins(data);
    else emitSocketSyncToStudentUser(uid, data);
  } catch {
    // non-fatal
  }
}

/**
 * Support-chat message as carried in realtime events. Identical to the REST shape except that
 * file payloads (`attachment.dataUrl`, up to 8 MB base64) are omitted; receivers of a `file`
 * message fetch the thread over REST to get the bytes.
 */
function serializeSupportMessageForEvent(item) {
  const message = serializeSupportMessage(item);
  if (message.attachment) {
    message.attachment = { ...message.attachment, dataUrl: '' };
  }
  return message;
}

function sanitizeSupportClientMessageId(value) {
  const raw = String(value || '').trim();
  if (!raw || raw.length > 64 || !/^[A-Za-z0-9_-]+$/.test(raw)) return '';
  return raw;
}

/**
 * Realtime fan-out for support chat (Socket.IO only, additive to the REST contract).
 * - the student's own sockets (`user:<id>` room) -> other tabs + sender reconciliation
 * - every connected admin (`community-admins` room) -> live conversation list / open thread
 * Deliberately NOT routed through the SSE `/api/stream` buckets: the admin SSE handler reloads
 * the whole admin dataset on every `sync` event and the student stream triggers a foreground
 * sync; neither is wanted per chat message.
 * @param {'support.message'|'support.message.updated'} type
 */
function supportConversationIdentity(user) {
  if (!user) return {};
  const userName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  const identity = {};
  if (userName) identity.userName = userName;
  const email = String(user.email || '').trim();
  const mobileNumber = String(user.phone || '').trim();
  if (email) identity.email = email;
  if (mobileNumber) identity.mobileNumber = mobileNumber;
  return identity;
}

function emitSupportChatEvent(type, message, { clientMessageId = '', identity = null } = {}) {
  const conversationId = String(message.userId || '');
  const data = {
    type,
    conversationId,
    userId: conversationId,
    messageId: String(message.id || ''),
    senderId: String(message.senderUserId || message.userId || ''),
    senderRole: String(message.senderRole || 'user'),
    message,
    ...(clientMessageId ? { clientMessageId } : {}),
    ...(identity?.userName ? { userName: String(identity.userName) } : {}),
    ...(identity?.email ? { email: String(identity.email) } : {}),
    ...(identity?.mobileNumber ? { mobileNumber: String(identity.mobileNumber) } : {}),
  };
  try {
    if (data.userId) emitSocketSyncToStudentUser(data.userId, data);
    emitSocketSyncToAdmins(data);
    console.log(`[support-chat] ${type} emitted id=${data.messageId} from=${data.senderRole} kind=${String(message.messageType || 'text')}`);
  } catch (error) {
    console.warn('[support-chat] realtime emit failed:', error?.message || error);
  }
}

function normalizePlainText(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \f\v]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/([^\n])\s+((?:q(?:uestion)?\s*)?\d{1,3}\s*[\).:-])/gi, '$1\n$2')
    .trim();
}

function sanitizeAllowedInlineFormattingTags(value) {
  return String(value || '').replace(/<[^>]*>/g, (tag) => {
    const trimmed = String(tag || '').trim();
    const openingStrong = trimmed.match(/^<\s*(strong|b)\b[^>]*>$/i);
    if (openingStrong) return `<${String(openingStrong[1] || '').toLowerCase()}>`;

    const closingStrong = trimmed.match(/^<\s*\/\s*(strong|b)\s*>$/i);
    if (closingStrong) return `</${String(closingStrong[1] || '').toLowerCase()}>`;

    const openingEmphasis = trimmed.match(/^<\s*(em|i)\b[^>]*>$/i);
    if (openingEmphasis) return `<${String(openingEmphasis[1] || '').toLowerCase()}>`;

    const closingEmphasis = trimmed.match(/^<\s*\/\s*(em|i)\s*>$/i);
    if (closingEmphasis) return `</${String(closingEmphasis[1] || '').toLowerCase()}>`;

    return '';
  });
}

function normalizeRichMcqText(value) {
  const raw = String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/\u00a0/g, ' ');

  const withMarkdownBold = raw.replace(/\*\*([^*\n][\s\S]*?)\*\*/g, '<strong>$1</strong>');
  return sanitizeAllowedInlineFormattingTags(withMarkdownBold).trim();
}

function flattenRichMcqTextForMatch(value) {
  return sanitizeAllowedInlineFormattingTags(value)
    .replace(/<\/?(?:strong|b|em|i)>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function splitInlineOptions(line) {
  const compact = String(line || '').replace(/\s+/g, ' ').trim();
  if (!compact) return [];

  const markerRegex = /(?:^|\s)(?:option\s*)?([A-H]|\d{1,2})(?:[\).:-])?\s+/gi;
  const markers = [];
  let match;

  while ((match = markerRegex.exec(compact))) {
    const label = String(match[1] || '').toUpperCase();
    const markerPos = compact.indexOf(label, match.index);
    markers.push({ label, markerPos, valueStart: markerRegex.lastIndex });
  }

  const startsWithMarker = /^(?:option\s*)?(?:[A-H]|\d{1,2})(?:[\).:-])?\s+\S/i.test(compact);
  if (!markers.length || (!startsWithMarker && markers.length < 2)) {
    return [];
  }

  const extracted = [];
  for (let i = 0; i < markers.length; i += 1) {
    const current = markers[i];
    const next = markers[i + 1];
    const end = next ? next.markerPos : compact.length;
    const segment = compact.slice(current.valueStart, end).trim();
    if (segment) extracted.push(segment);
  }

  return extracted;
}

function normalizeOptionText(value) {
  return normalizeRichMcqText(value)
    .replace(/^(?:option\s*)?(?:[A-H]|\d{1,2})(?:\s*[\).:-])?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveAnswerToOption(answerRaw, options) {
  const normalizedAnswer = String(answerRaw || '').trim();
  if (!normalizedAnswer) return '';

  const token = normalizedAnswer.match(/(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\b|\)|\.|:)?/i);
  if (token) {
    const marker = token[1];
    const idx = /^\d+$/.test(marker)
      ? Number(marker) - 1
      : marker.toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < options.length) {
      return options[idx];
    }
  }

  const answerComparable = flattenRichMcqTextForMatch(normalizedAnswer);
  const directIndex = options.findIndex((item) => flattenRichMcqTextForMatch(item) === answerComparable);
  if (directIndex >= 0) return options[directIndex];

  return normalizedAnswer;
}

function normalizeDifficulty(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'easy') return 'Easy';
  if (raw === 'hard') return 'Hard';
  return 'Medium';
}

function parseOptionsFromUnknown(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const optionObject = value;
    const keyAliases = [
      ['A', 'a', 'optionA', 'option_a', 'OptionA'],
      ['B', 'b', 'optionB', 'option_b', 'OptionB'],
      ['C', 'c', 'optionC', 'option_c', 'OptionC'],
      ['D', 'd', 'optionD', 'option_d', 'OptionD'],
      ['E', 'e', 'optionE', 'option_e', 'OptionE'],
      ['F', 'f', 'optionF', 'option_f', 'OptionF'],
      ['G', 'g', 'optionG', 'option_g', 'OptionG'],
      ['H', 'h', 'optionH', 'option_h', 'OptionH'],
    ];

    const normalizedByKey = keyAliases
      .map((aliases) => {
        for (const alias of aliases) {
          if (Object.prototype.hasOwnProperty.call(optionObject, alias)) {
            return normalizeOptionText(optionObject[alias]);
          }
        }
        return '';
      })
      .filter(Boolean);

    if (normalizedByKey.length) {
      return normalizedByKey;
    }

    const fallbackValues = Object.values(optionObject)
      .map((item) => normalizeOptionText(item))
      .filter(Boolean);

    if (fallbackValues.length) {
      return fallbackValues;
    }
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeOptionText(item))
      .filter(Boolean);
  }

  const raw = String(value || '').trim();
  if (!raw) return [];

  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const options = [];

  for (const line of lines) {
    const inline = splitInlineOptions(line);
    if (inline.length) {
      options.push(...inline.map((item) => normalizeOptionText(item)).filter(Boolean));
      continue;
    }

    const optionMatch = line.match(/^(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\s*[\).:-])?\s+(.+)$/i);
    if (optionMatch) {
      options.push(normalizeOptionText(optionMatch[2]));
      continue;
    }

    if (!options.length) {
      const parts = raw.split(/\s+(?=(?:option\s*)?(?:[A-H]|\d{1,2})(?:[\).:-])?\s+)/i);
      if (parts.length > 1) {
        return parts
          .map((part) => normalizeOptionText(part))
          .filter(Boolean);
      }
    }
  }

  if (!options.length) {
    return lines.map((line) => normalizeOptionText(line)).filter(Boolean);
  }

  return options;
}

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

const BULK_PARSE_LIMIT = 15;
const AI_PARSE_DEFAULT_MODEL = 'gpt-4o';
const AI_PARSE_MAX_INPUT_CHARS = 240_000;
const AI_PARSE_CHUNK_CHARS = 14_000;
const AI_PARSE_CHUNK_OVERLAP = 1_200;
const AI_PARSE_PARALLEL_CHUNKS = 3;
const AI_PARSE_MAX_RETRIES = 3;
const AI_PARSE_RETRY_BASE_DELAY_MS = 600;
const AI_MULTI_MCQ_GENERATION_COUNT = clamp(Number(process.env.AI_MULTI_MCQ_GENERATION_COUNT || 10), 1, 15);
const AI_SINGLE_MCQ_MAX_REGENERATIONS = clamp(Number(process.env.AI_SINGLE_MCQ_MAX_REGENERATIONS || 4), 1, 8);
const AI_MULTI_SINGLE_SLOT_RETRIES = clamp(Number(process.env.AI_MULTI_SINGLE_SLOT_RETRIES || 2), 1, 5);
const AI_SINGLE_MCQ_SIMILARITY_THRESHOLD = Math.max(0.6, Math.min(0.99, Number(process.env.AI_SINGLE_MCQ_SIMILARITY_THRESHOLD || 0.84)));
const AI_SINGLE_MCQ_REFERENCE_MAX_TEXT = clamp(Number(process.env.AI_SINGLE_MCQ_REFERENCE_MAX_TEXT || 180_000), 50_000, 300_000);
const AI_FINAL_GENERATION_COUNT = clamp(Number(process.env.AI_FINAL_GENERATION_COUNT || 5), 5, 5);
const AI_PROMPT_CONTEXT_MAX_TEXT = clamp(Number(process.env.AI_PROMPT_CONTEXT_MAX_TEXT || 45_000), 5_000, 120_000);
const AI_PROMPT_DUPLICATES_MAX_TEXT = clamp(Number(process.env.AI_PROMPT_DUPLICATES_MAX_TEXT || 35_000), 2_000, 90_000);
const AI_PROMPT_ADDITIONAL_MAX_TEXT = clamp(Number(process.env.AI_PROMPT_ADDITIONAL_MAX_TEXT || 15_000), 1_000, 50_000);
const AI_PROMPTS_FOLDER = path.join(__dirname, '..', 'Prompts for AI MCQS generation');
const MATHPIX_APP_ID = String(process.env.MATHPIX_APP_ID || '').trim();
const MATHPIX_APP_KEY = String(process.env.MATHPIX_APP_KEY || '').trim();

const SUBJECT_PROMPT_FILE_CANDIDATES = {
  mathematics: ['mathematics.txt', 'Mathematics part 1 and 2 prompt.docx'],
  physics: ['physics.txt', 'Physics part 1 and 2 prompt.docx'],
  chemistry: ['chemistry.txt', 'Chemistry part 1 and 2 prompt.docx'],
  biology: ['biology.txt', 'Biology part 1 and 2 prompt.docx'],
  english: ['english.txt', 'English part 1 and 2 prompt.docx'],
  'computer-science': ['computer_science.txt', 'computer science prompt.docx'],
  intelligence: ['intelligence.txt', 'Intelligence prompt.docx'],
  'quantitative-mathematics': ['quantitative_mathematics.txt', 'quantitative math prompt.docx'],
  'design-aptitude': ['design_aptitude.txt', 'design aptitude prompt.docx'],
};

function buildSubjectPromptCandidates(subject) {
  const normalized = normalizeSubjectKey(subject);
  const explicit = Array.isArray(SUBJECT_PROMPT_FILE_CANDIDATES[normalized])
    ? SUBJECT_PROMPT_FILE_CANDIDATES[normalized]
    : [];

  const canonical = String(normalized || '').trim();
  const hyphenated = canonical;
  const underscored = canonical.replace(/-/g, '_');
  const spaced = canonical.replace(/-/g, ' ');
  const titleSpaced = spaced
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const generated = [
    `${canonical}.txt`,
    `${underscored}.txt`,
    `${spaced}.txt`,
    `${canonical} prompt.docx`,
    `${spaced} prompt.docx`,
    `${titleSpaced} prompt.docx`,
    `${titleSpaced} part 1 and 2 prompt.docx`,
    `${spaced} part 1 and 2 prompt.docx`,
    `${hyphenated} part 1 and 2 prompt.docx`,
  ].filter(Boolean);

  return Array.from(new Set([...explicit, ...generated]));
}

function trimPromptBlock(value, maxChars) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.length <= maxChars) return raw;
  return `${raw.slice(0, maxChars)}\n\n[trimmed for token safety]`;
}

function buildPromptDuplicateReference(existingRows) {
  const lines = (Array.isArray(existingRows) ? existingRows : []).map((row, index) => {
    const question = normalizeRichMcqText(String(row?.question || '')).slice(0, 240);
    const options = (Array.isArray(row?.options) ? row.options : [])
      .slice(0, 4)
      .map((item) => normalizeRichMcqText(String(item || '')).slice(0, 140));
    const id = String(row?.externalId || row?._id || `ref-${index + 1}`);
    return `${index + 1}. [${id}] ${question}\nA) ${options[0] || ''}\nB) ${options[1] || ''}\nC) ${options[2] || ''}\nD) ${options[3] || ''}`;
  });

  return trimPromptBlock(lines.join('\n\n'), AI_PROMPT_DUPLICATES_MAX_TEXT);
}

async function loadBasePromptForSubject(subject) {
  const normalizedSubject = normalizeSubjectKey(subject);
  const candidates = buildSubjectPromptCandidates(normalizedSubject);
  if (!candidates.length) {
    throw new Error(`No configured prompt template for subject: ${normalizedSubject || 'unknown'}.`);
  }

  const folderEntries = await fs.readdir(AI_PROMPTS_FOLDER, { withFileTypes: true });
  const fileMap = new Map(
    folderEntries
      .filter((entry) => entry.isFile())
      .map((entry) => [String(entry.name || '').toLowerCase(), entry.name]),
  );

  for (const candidate of candidates) {
    const resolvedName = fileMap.get(String(candidate).toLowerCase());
    if (!resolvedName) continue;

    const filePath = path.join(AI_PROMPTS_FOLDER, resolvedName);
    const extension = path.extname(resolvedName).toLowerCase();

    if (extension === '.txt') {
      const content = await fs.readFile(filePath, 'utf8');
      const text = String(content || '').trim();
      if (text) {
        return { fileName: resolvedName, text };
      }
      continue;
    }

    if (extension === '.docx') {
      const buffer = await fs.readFile(filePath);
      const parsed = await mammoth.extractRawText({ buffer });
      const text = String(parsed?.value || '').replace(/\n{3,}/g, '\n\n').trim();
      if (text) {
        return { fileName: resolvedName, text };
      }
    }
  }

  throw new Error(`Prompt template file not found or empty for subject: ${normalizedSubject}.`);
}

function buildFinalPrompt({
  basePrompt,
  subject,
  chapter,
  section,
  topic,
  part,
  sourceText,
  uploadedDocumentText,
  instructions,
  duplicateMcqsText,
  difficulty,
}) {
  const normalizedSubject = String(subject || '').trim();
  const normalizedChapter = String(chapter || '').trim() || '[not provided]';
  const normalizedSection = String(section || '').trim() || '[not provided]';
  const normalizedTopic = String(topic || '').trim() || normalizedSection;
  const normalizedPart = String(part || '').trim() || '[not applicable]';
  const normalizedDifficulty = normalizeDifficulty(String(difficulty || 'Medium'));

  const finalPrompt = [
    'You are a senior NET-style MCQ writer.',
    'Follow the base prompt and constraints strictly.',
    '',
    '=== BASE PROMPT ===',
    trimPromptBlock(basePrompt, AI_PROMPT_CONTEXT_MAX_TEXT),
    '',
    '=== MCQ CONTEXT ===',
    `Subject: ${normalizedSubject}`,
    `Part: ${normalizedPart}`,
    `Chapter: ${normalizedChapter}`,
    `Section: ${normalizedSection}`,
    `Topic: ${normalizedTopic}`,
    `Difficulty: ${normalizedDifficulty}`,
    '',
    '=== ADMIN ADDITIONAL INSTRUCTIONS ===',
    trimPromptBlock(instructions, AI_PROMPT_ADDITIONAL_MAX_TEXT) || '[none]',
    '',
    '=== SOURCE TEXT ===',
    trimPromptBlock(sourceText, AI_PROMPT_CONTEXT_MAX_TEXT) || '[none]',
    '',
    '=== EXTRACTED DOCUMENT TEXT ===',
    trimPromptBlock(uploadedDocumentText, AI_PROMPT_CONTEXT_MAX_TEXT) || '[none]',
    '',
    '=== DUPLICATE PREVENTION (DO NOT REPEAT) ===',
    trimPromptBlock(duplicateMcqsText, AI_PROMPT_DUPLICATES_MAX_TEXT) || '[none]',
    '',
    'CRITICAL OUTPUT RULES:',
    '- Generate EXACTLY 5 MCQs.',
    '- Each MCQ must include: question, 4 options (A-D), one correct answer, explanation.',
    '- Questions must be conceptual and NET-style, not rote memorization.',
    '- Do not repeat or closely paraphrase listed duplicate MCQs.',
    '- Return JSON only (no markdown, no commentary).',
    '',
    'Return this exact JSON schema:',
    '{"mcqs":[{"question":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct_answer":"A|B|C|D","explanation":"...","difficulty":"Easy|Medium|Hard"}]}',
  ].join('\n');

  return trimPromptBlock(finalPrompt, Math.max(AI_PROMPT_CONTEXT_MAX_TEXT * 3, 70_000));
}

function parseGeneratedMcqsFromAi(rawContent, requestedDifficulty = 'Medium') {
  const raw = String(rawContent || '').trim();
  const parsedJson = extractJsonObject(raw);
  const candidateRows = Array.isArray(parsedJson?.mcqs)
    ? parsedJson.mcqs
    : (Array.isArray(parsedJson) ? parsedJson : []);

  if (!candidateRows.length) {
    return { mcqs: [], errors: ['AI response did not contain a valid mcqs array.'] };
  }

  const normalized = [];
  const errors = [];
  for (const row of candidateRows) {
    const optionsObj = row?.options && typeof row.options === 'object' && !Array.isArray(row.options)
      ? [row.options.A, row.options.B, row.options.C, row.options.D]
      : row?.options;

    const validation = validateGeneratedMcqStructure({
      question: row?.question,
      options: optionsObj,
      answer: row?.correct_answer || row?.correctAnswer || row?.answer,
      explanation: row?.explanation,
      difficulty: row?.difficulty,
    }, requestedDifficulty);

    if (validation.valid && validation.mcq) {
      normalized.push(validation.mcq);
    } else if (validation.reason) {
      errors.push(validation.reason);
    }
  }

  return {
    mcqs: normalized,
    errors,
  };
}

function normalizeParsedHierarchyContext(context) {
  const subjectRaw = String(context?.subject || '').trim().toLowerCase();
  const partRaw = String(context?.part || '').trim().toLowerCase();
  const chapterRaw = String(context?.chapter || '').trim();
  const sectionRaw = String(context?.section || '').trim();
  const topicRaw = String(context?.topic || '').trim();

  const normalizedPart = partRaw === 'part 1' || partRaw === 'part1'
    ? 'part1'
    : partRaw === 'part 2' || partRaw === 'part2'
      ? 'part2'
      : '';

  return {
    subject: subjectRaw,
    part: normalizedPart,
    chapter: chapterRaw,
    section: sectionRaw,
    topic: topicRaw,
  };
}

function parseHierarchyLine(line) {
  const raw = String(line || '').trim();
  if (!raw) return null;

  const entries = [
    { key: 'subject', re: /^(?:subject|course)\s*[:=-]\s*(.+)$/i },
    { key: 'part', re: /^part\s*[:=-]\s*(.+)$/i },
    { key: 'chapter', re: /^chapter\s*[:=-]\s*(.+)$/i },
    { key: 'section', re: /^section(?:\/topic)?\s*[:=-]\s*(.+)$/i },
    { key: 'topic', re: /^topic\s*[:=-]\s*(.+)$/i },
  ];

  for (const entry of entries) {
    const match = raw.match(entry.re);
    if (match?.[1]) {
      return {
        key: entry.key,
        value: String(match[1] || '').trim(),
      };
    }
  }

  return null;
}

function extractHierarchyContextFromText(text) {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const context = {
    subject: '',
    part: '',
    chapter: '',
    section: '',
    topic: '',
  };

  lines.slice(0, 120).forEach((line) => {
    const parsed = parseHierarchyLine(line);
    if (parsed?.key && parsed.value) {
      context[parsed.key] = parsed.value;
    }
  });

  return normalizeParsedHierarchyContext(context);
}

function extractImageReference(line) {
  const raw = String(line || '').trim();
  if (!raw) return '';

  const markdownMatch = raw.match(/!\[[^\]]*\]\(([^)\s]+)\)/i);
  if (markdownMatch?.[1]) return markdownMatch[1].trim();

  const labelledMatch = raw.match(/(?:question\s*image|option\s*[A-H\d]*\s*image|explanation\s*image|solution\s*image|tip\s*image|image|img)\s*[:=-]\s*(.+)$/i);
  if (labelledMatch?.[1]) {
    const candidate = labelledMatch[1].trim();
    if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(candidate) || /^https?:\/\//i.test(candidate)) {
      return candidate;
    }
  }

  const urlMatch = raw.match(/(data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+|https?:\/\/\S+)/i);
  return urlMatch?.[1]?.replace(/\s+/g, '') || '';
}

function splitQuestionBlocks(text) {
  const starts = [];
  const startRegex = /^\s*(?:q(?:uestion)?\s*)?(\d{1,3})(?:\s*[\).:-])?\s+/gim;
  let match;

  while ((match = startRegex.exec(text))) {
    starts.push({ index: match.index, number: match[1] });
  }

  if (!starts.length) {
    return [{ number: '1', content: text.trim() }];
  }

  return starts.map((entry, idx) => {
    const end = idx + 1 < starts.length ? starts[idx + 1].index : text.length;
    return {
      number: entry.number,
      content: text.slice(entry.index, end).trim(),
    };
  });
}

function splitTextIntoParseChunks(text, chunkSize = AI_PARSE_CHUNK_CHARS, overlap = AI_PARSE_CHUNK_OVERLAP) {
  const source = String(text || '').trim();
  if (!source) return [];

  const chunks = [];
  let cursor = 0;

  while (cursor < source.length) {
    const hardEnd = Math.min(source.length, cursor + chunkSize);
    let end = hardEnd;

    if (hardEnd < source.length) {
      const searchStart = Math.max(cursor, hardEnd - 900);
      const boundaryWindow = source.slice(searchStart, hardEnd);
      const candidates = [
        boundaryWindow.lastIndexOf('\n\nQ'),
        boundaryWindow.lastIndexOf('\n\nQuestion'),
        boundaryWindow.lastIndexOf('\n\n1.'),
        boundaryWindow.lastIndexOf('\n\n'),
      ].filter((idx) => idx >= 0);

      if (candidates.length) {
        end = searchStart + Math.max(...candidates);
      }

      if (end <= cursor + 1000) {
        end = hardEnd;
      }
    }

    chunks.push(source.slice(cursor, end).trim());
    if (end >= source.length) break;
    cursor = Math.max(end - overlap, cursor + 1);
  }

  return chunks.filter(Boolean);
}

function delayMs(ms = 0) {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, Number(ms) || 0));
  });
}

async function withRetries(task, attempts = AI_PARSE_MAX_RETRIES, baseDelayMs = AI_PARSE_RETRY_BASE_DELAY_MS) {
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await task(attempt);
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await delayMs(baseDelayMs * attempt);
      }
    }
  }
  throw (lastError instanceof Error ? lastError : new Error('AI parsing failed.'));
}

async function maybeEnrichWithOcrHints(rawText) {
  const text = String(rawText || '');
  const dataUrlMatches = Array.from(text.matchAll(/data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+/gi))
    .map((match) => String(match?.[0] || '').replace(/\s+/g, ''))
    .filter(Boolean)
    .slice(0, 3);

  if (!dataUrlMatches.length) return text;
  if (!MATHPIX_APP_ID || !MATHPIX_APP_KEY) {
    return `${text}\n\n[OCR-HINT] Embedded images detected. Configure Mathpix (MATHPIX_APP_ID/MATHPIX_APP_KEY) for OCR pre-processing of complex math/image-only content.`;
  }

  const ocrSnippets = [];
  for (const dataUrl of dataUrlMatches) {
    try {
      const controller = new AbortController();
      const timeout = globalThis.setTimeout(() => controller.abort(), 15_000);
      const response = await fetch('https://api.mathpix.com/v3/text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          app_id: MATHPIX_APP_ID,
          app_key: MATHPIX_APP_KEY,
        },
        body: JSON.stringify({
          src: dataUrl,
          formats: ['text'],
          data_options: { include_asciimath: true },
        }),
        signal: controller.signal,
      });
      globalThis.clearTimeout(timeout);
      if (!response.ok) continue;
      const payload = await response.json();
      const snippet = String(payload?.text || '').trim();
      if (snippet) ocrSnippets.push(snippet.slice(0, 5000));
    } catch {
      // OCR is optional; skip failures silently.
    }
  }

  if (!ocrSnippets.length) return text;
  return `${text}\n\n[OCR-EXTRACTED-TEXT]\n${ocrSnippets.join('\n\n---\n\n')}`;
}

function normalizeConclusions(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeRichMcqText(String(item || '').replace(/^[\-\u2022\d.()\s]+/, '')))
      .filter(Boolean);
  }

  const text = normalizeRichMcqText(String(value || ''));
  if (!text) return [];

  return text
    .split(/\n+|(?<=[.!?])\s+(?=(?:therefore|thus|hence|so|conclusion|inference|result|finally)\b)/i)
    .map((item) => normalizeRichMcqText(item.replace(/^[\-\u2022\d.()\s]+/, '')))
    .filter(Boolean);
}

function splitQuestionAndConclusions(questionText, explicitConclusions = []) {
  const normalizedQuestion = normalizeRichMcqText(String(questionText || ''));
  const conclusionList = normalizeConclusions(explicitConclusions);
  if (!normalizedQuestion) {
    return {
      question: '',
      conclusions: conclusionList,
    };
  }

  const markerMatch = normalizedQuestion.match(/^(.*?)(?:\s*(?:conclusion|inference|therefore|thus|hence|so)\s*[:\-]\s*)([\s\S]+)$/i);
  if (!markerMatch) {
    return {
      question: normalizedQuestion,
      conclusions: conclusionList,
    };
  }

  const questionBody = normalizeRichMcqText(String(markerMatch[1] || ''));
  const markerConclusions = normalizeConclusions(String(markerMatch[2] || ''));
  return {
    question: questionBody || normalizedQuestion,
    conclusions: [...conclusionList, ...markerConclusions],
  };
}

function normalizeAiParsedRows(rows, baseHierarchy, chunkLabel = 'chunk', config = {}) {
  const parsed = [];
  const errors = [];
  const minimumOptions = clamp(Number(config?.minimumOptions || 2), 1, 8);

  rows.forEach((row, idx) => {
    const splitContent = splitQuestionAndConclusions(String(row?.question || '').replace(/\s+/g, ' ').trim(), row?.conclusions);
    const question = splitContent.question;
    const conclusions = splitContent.conclusions;
    const options = parseOptionsFromUnknown(row?.options).slice(0, 4);
    const answer = resolveAnswerToOption(row?.correctAnswer ?? row?.correct_answer ?? row?.answer, options);
    const tip = normalizeRichMcqText(row?.explanation || '');
    const difficulty = normalizeDifficulty(row?.difficulty);
    const questionImageRef = String(row?.questionImage || '').trim();
    const explanationImageRef = String(row?.explanationImage || '').trim();
    const optionImageRefs = Array.isArray(row?.optionImages)
      ? row.optionImages.map((item) => String(item || '').trim())
      : [];
    const rowHierarchy = normalizeParsedHierarchyContext({
      subject: row?.subject || baseHierarchy.subject,
      part: row?.part || baseHierarchy.part,
      chapter: row?.chapter || baseHierarchy.chapter,
      section: row?.section || baseHierarchy.section,
      topic: row?.topic || baseHierarchy.topic,
    });

    if (!question) {
      errors.push(`${chunkLabel} Q${idx + 1}: question text is missing.`);
      return;
    }
    if (options.length < minimumOptions) {
      errors.push(minimumOptions >= 4
        ? `${chunkLabel} Q${idx + 1}: exactly 4 options (A-D) are required.`
        : `${chunkLabel} Q${idx + 1}: at least ${minimumOptions} options are required.`);
      return;
    }
    if (!answer) {
      errors.push(`${chunkLabel} Q${idx + 1}: correct answer is missing.`);
      return;
    }

    parsed.push({
      subject: rowHierarchy.subject,
      part: rowHierarchy.part,
      chapter: rowHierarchy.chapter,
      section: rowHierarchy.section,
      topic: rowHierarchy.topic,
      question,
      questionImageUrl: /^https?:\/\//i.test(questionImageRef) ? questionImageRef : '',
      questionImageDataUrl: /^data:image\//i.test(questionImageRef) ? questionImageRef : '',
      options,
      optionImageDataUrls: optionImageRefs.slice(0, 4).map((ref) => (/^data:image\//i.test(ref) ? ref : '')),
      answer,
      tip,
      conclusions,
      explanationImageDataUrl: /^data:image\//i.test(explanationImageRef) ? explanationImageRef : '',
      difficulty,
    });
  });

  return { parsed, errors };
}

async function parseBulkMcqsWithAi(rawText) {
  const openAiContext = await getOpenAiClientContext();
  const aiClient = openAiContext.client;
  const aiModel = String(openAiContext.model || AI_PARSE_DEFAULT_MODEL).trim() || AI_PARSE_DEFAULT_MODEL;

  if (!aiClient) {
    return { parsed: [], errors: ['OpenAI API is not configured for document parsing. Set OPENAI_API_KEY to continue.'] };
  }

  const inputText = String(rawText || '').trim();
  if (!inputText) {
    return { parsed: [], errors: ['No content found to parse.'] };
  }

  const baseHierarchy = extractHierarchyContextFromText(inputText);
  const clippedText = inputText.length > AI_PARSE_MAX_INPUT_CHARS ? inputText.slice(0, AI_PARSE_MAX_INPUT_CHARS) : inputText;
  const enrichedText = await maybeEnrichWithOcrHints(clippedText);
  const chunks = splitTextIntoParseChunks(enrichedText, AI_PARSE_CHUNK_CHARS, AI_PARSE_CHUNK_OVERLAP);
  if (!chunks.length) {
    return { parsed: [], errors: ['No readable text chunks were generated from this document.'] };
  }

  const chunkTasks = chunks.map((chunk, chunkIndex) => async () => withRetries(async () => {
    const completion = await aiClient.chat.completions.create({
      model: aiModel,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You are an MCQ extraction engine. Return valid JSON only.',
            'Extract ALL MCQs from the chunk using this schema:',
            '{"mcqs":[{"question":"...","conclusions":["..."],"options":["A option","B option","C option","D option"],"correctAnswer":"A|B|C|D|option text","explanation":"...","difficulty":"Easy|Medium|Hard","subject":"","part":"","chapter":"","section":"","topic":"","questionImage":"","optionImages":[""],"explanationImage":""}],"errors":["..."]}',
            'Rules:',
            '- Keep the stem in question and output each inference/conclusion as a separate item in conclusions[].',
            '- Do not merge multiple conclusions into one line; split them into separate array entries.',
            '- Keep exactly 4 options whenever available; map mixed formats to A-D order.',
            '- Preserve inline formatting tags like <strong>, <em>, <b>, <i> if present.',
            '- If answer is textual, map it to the closest option.',
            '- Use empty string when explanation is unavailable.',
            '- Never add markdown code fences.',
          ].join('\n'),
        },
        {
          role: 'user',
          content: [
            `Chunk ${chunkIndex + 1} of ${chunks.length}`,
            chunk,
          ].join('\n\n'),
        },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content || '';
    const parsedJson = extractJsonObject(raw);
    const rows = Array.isArray(parsedJson?.mcqs) ? parsedJson.mcqs : [];
    const normalized = normalizeAiParsedRows(rows, baseHierarchy, `chunk-${chunkIndex + 1}`);
    const chunkErrors = Array.isArray(parsedJson?.errors)
      ? parsedJson.errors.map((item) => String(item || '').trim()).filter(Boolean)
      : [];
    return {
      parsed: normalized.parsed,
      errors: [...normalized.errors, ...chunkErrors],
    };
  }, AI_PARSE_MAX_RETRIES, AI_PARSE_RETRY_BASE_DELAY_MS));

  const parsedMerged = [];
  const errorsMerged = [];

  for (let index = 0; index < chunkTasks.length; index += AI_PARSE_PARALLEL_CHUNKS) {
    const batch = chunkTasks.slice(index, index + AI_PARSE_PARALLEL_CHUNKS);
    const results = await Promise.all(batch.map((task) => task().catch((error) => ({
      parsed: [],
      errors: [error instanceof Error ? error.message : 'Chunk parsing failed.'],
    }))));

    results.forEach((result) => {
      parsedMerged.push(...(result.parsed || []));
      errorsMerged.push(...(result.errors || []));
    });
  }

  const deduped = [];
  const seen = new Set();
  for (const row of parsedMerged) {
    const signature = hashToken([
      row.question,
      ...(Array.isArray(row.options) ? row.options : []),
      row.answer,
    ].join('|').toLowerCase());
    if (seen.has(signature)) continue;
    seen.add(signature);
    deduped.push(row);
    if (deduped.length >= BULK_PARSE_LIMIT) break;
  }

  if (!deduped.length) {
    return { parsed: [], errors: errorsMerged.length ? errorsMerged : ['AI parser could not extract valid MCQs.'] };
  }

  return { parsed: deduped, errors: errorsMerged };
}

function parseBulkMcqsFromText(raw) {
  const text = normalizePlainText(raw);
  if (!text) return { parsed: [], errors: ['No content found to parse.'] };

  const baseHierarchy = extractHierarchyContextFromText(text);

  const blocks = splitQuestionBlocks(text);

  const errors = [];
  const parsed = [];
  let skipped = 0;

  const fallbackParseUsingQuestionAndADOptions = () => {
    const fallbackParsed = [];
    const fallbackErrors = [];
    const lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const state = {
      current: null,
      activeOptionKey: '',
      count: 0,
    };

    const commit = () => {
      if (!state.current || fallbackParsed.length >= BULK_PARSE_LIMIT) {
        state.current = null;
        state.activeOptionKey = '';
        return;
      }

      const splitContent = splitQuestionAndConclusions(state.current.questionLines.join(' '));
      const question = splitContent.question;
      const conclusions = splitContent.conclusions;
      const orderedOptions = ['A', 'B', 'C', 'D']
        .map((key) => normalizeRichMcqText(state.current.optionsByKey[key]))
        .filter(Boolean);

      if (!question || orderedOptions.length < 2) {
        state.current = null;
        state.activeOptionKey = '';
        return;
      }

      const resolvedAnswer = resolveAnswerToOption(state.current.answerRaw, orderedOptions) || orderedOptions[0];
      if (!state.current.answerRaw) {
        fallbackErrors.push(`Q${state.current.number}: answer not detected; defaulted to option A/text-first option.`);
      }

      fallbackParsed.push({
        subject: String(state.current.hierarchy.subject || '').trim().toLowerCase(),
        part: String(state.current.hierarchy.part || '').trim().toLowerCase(),
        chapter: String(state.current.hierarchy.chapter || '').trim(),
        section: String(state.current.hierarchy.section || '').trim(),
        topic: String(state.current.hierarchy.topic || '').trim(),
        question,
        questionImageUrl: '',
        questionImageDataUrl: '',
        options: orderedOptions,
        optionImageDataUrls: [],
        answer: resolvedAnswer,
        tip: normalizeRichMcqText(state.current.explanationLines.join('\n')),
        conclusions,
        explanationImageDataUrl: '',
        difficulty: state.current.difficulty,
      });

      state.current = null;
      state.activeOptionKey = '';
    };

    const inlineADRegex = /(?:^|\s)([A-Da-d])[\).:-]\s*([\s\S]*?)(?=(?:\s+[A-Da-d][\).:-]\s*)|$)/g;

    for (const line of lines) {
      const hierarchyLine = parseHierarchyLine(line);
      if (hierarchyLine?.key) {
        if (!state.current) {
          state.current = {
            number: state.count + 1,
            hierarchy: { ...baseHierarchy, [hierarchyLine.key]: hierarchyLine.value },
            questionLines: [],
            optionsByKey: { A: '', B: '', C: '', D: '' },
            answerRaw: '',
            explanationLines: [],
            difficulty: 'Medium',
          };
        } else {
          state.current.hierarchy[hierarchyLine.key] = hierarchyLine.value;
        }
        continue;
      }

      const questionMatch = line.match(/^(?:q(?:uestion)?\s*)?(\d{1,3})(?:\s*[\).:-])\s*(.+)$/i);
      if (questionMatch) {
        commit();
        state.count += 1;
        state.current = {
          number: state.count,
          hierarchy: { ...baseHierarchy },
          questionLines: [String(questionMatch[2] || '').trim()],
          optionsByKey: { A: '', B: '', C: '', D: '' },
          answerRaw: '',
          explanationLines: [],
          difficulty: 'Medium',
        };
        continue;
      }

      if (!state.current) {
        continue;
      }

      const answerMatch = line.match(/^(?:correct\s*answer|correct\s*option|correct|answer|ans(?:wer)?\.?)\s*[:=-]\s*(.+)$/i);
      if (answerMatch) {
        state.current.answerRaw = String(answerMatch[1] || '').trim();
        state.activeOptionKey = '';
        continue;
      }

      const difficultyMatch = line.match(/^(?:difficulty|level)\s*[:=-]\s*(easy|medium|hard)$/i);
      if (difficultyMatch) {
        state.current.difficulty = normalizeDifficulty(difficultyMatch[1]);
        continue;
      }

      const explanationMatch = line.match(/^(?:explanation|solution|reason|short\s*trick|tip)\s*[:=-]?\s*(.*)$/i);
      if (explanationMatch) {
        const detail = String(explanationMatch[1] || '').trim();
        if (detail) state.current.explanationLines.push(detail);
        state.activeOptionKey = '';
        continue;
      }

      const singleOptionMatch = line.match(/^(?:option\s*)?([A-Da-d])[\).:-]\s*(.+)$/i);
      if (singleOptionMatch) {
        const key = String(singleOptionMatch[1] || '').toUpperCase();
        state.current.optionsByKey[key] = String(singleOptionMatch[2] || '').trim();
        state.activeOptionKey = key;
        continue;
      }

      const inlineOptions = [];
      inlineADRegex.lastIndex = 0;
      let inlineMatch;
      while ((inlineMatch = inlineADRegex.exec(line)) !== null) {
        inlineOptions.push({ key: String(inlineMatch[1] || '').toUpperCase(), text: String(inlineMatch[2] || '').trim() });
      }
      if (inlineOptions.length >= 2) {
        inlineOptions.forEach((item) => {
          if (['A', 'B', 'C', 'D'].includes(item.key) && item.text) {
            state.current.optionsByKey[item.key] = item.text;
          }
        });
        state.activeOptionKey = '';
        continue;
      }

      if (state.activeOptionKey && state.current.optionsByKey[state.activeOptionKey]) {
        state.current.optionsByKey[state.activeOptionKey] = `${state.current.optionsByKey[state.activeOptionKey]} ${line}`.trim();
      } else {
        state.current.questionLines.push(line);
      }
    }

    commit();

    if (fallbackParsed.length === 0) {
      fallbackErrors.push('Fallback parser could not detect question/option patterns (A-D).');
    }

    return { fallbackParsed, fallbackErrors };
  };

  blocks.forEach((block) => {
    if (parsed.length >= BULK_PARSE_LIMIT) return;

    const lines = block.content
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (!lines.length) return;

    lines[0] = lines[0].replace(/^(?:q(?:uestion)?\s*)?\d{1,3}(?:\s*[\).:-])?\s*/i, '').trim();

    let questionImageUrl = '';
    let questionImageDataUrl = '';
    let answer = '';
    const explanationLines = [];
    let explanationImageDataUrl = '';
    let difficulty = 'Medium';
    const questionLines = [];
    const options = [];
    const blockHierarchy = {
      ...baseHierarchy,
    };
    let capturingExplanation = false;
    let activeOptionIndex = -1;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const hierarchyLine = parseHierarchyLine(line);
      if (hierarchyLine?.key) {
        blockHierarchy[hierarchyLine.key] = hierarchyLine.value;
        continue;
      }

      const imageRef = extractImageReference(line);
      if (imageRef) {
        const isDataUrl = /^data:image\//i.test(imageRef);
        const optionImageLabel = line.match(/option\s*([A-H]|\d{1,2})\s*image/i);

        if (optionImageLabel) {
          const token = optionImageLabel[1];
          const optionIndex = /^\d+$/.test(token)
            ? Number(token) - 1
            : token.toUpperCase().charCodeAt(0) - 65;
          if (optionIndex >= 0 && optionIndex < options.length) {
            options[optionIndex].imageDataUrl = isDataUrl ? imageRef : '';
          }
          continue;
        }

        if (/explanation\s*image|solution\s*image|tip\s*image/i.test(line) || capturingExplanation) {
          explanationImageDataUrl = isDataUrl ? imageRef : explanationImageDataUrl;
          continue;
        }

        if (activeOptionIndex >= 0 && activeOptionIndex < options.length) {
          options[activeOptionIndex].imageDataUrl = isDataUrl ? imageRef : '';
          continue;
        }

        if (isDataUrl) {
          questionImageDataUrl = imageRef;
        } else {
          questionImageUrl = imageRef;
        }
        continue;
      }

      const answerMatch = line.match(/^(?:correct\s*answer|correct\s*option|correct|answer|ans(?:wer)?\.?)\s*[:=-]\s*(.+)$/i);
      if (answerMatch) {
        answer = answerMatch[1].trim();
        capturingExplanation = false;
        activeOptionIndex = -1;
        continue;
      }

      const explanationMatch = line.match(/^(?:explanation|solution|reason|short\s*trick|tip)\s*[:=-]?\s*(.*)$/i);
      if (explanationMatch) {
        if (explanationMatch[1].trim()) explanationLines.push(explanationMatch[1].trim());
        capturingExplanation = true;
        activeOptionIndex = -1;
        continue;
      }

      const difficultyMatch = line.match(/^(?:difficulty|level)\s*[:=-]\s*(easy|medium|hard)$/i);
      if (difficultyMatch) {
        const normalized = difficultyMatch[1].toLowerCase();
        difficulty = normalized === 'easy' ? 'Easy' : normalized === 'hard' ? 'Hard' : 'Medium';
        continue;
      }

      const inlineOptions = splitInlineOptions(line);
      if (inlineOptions.length) {
        inlineOptions.forEach((optionText) => {
          options.push({ text: optionText, imageDataUrl: '' });
        });
        capturingExplanation = false;
        activeOptionIndex = options.length - 1;
        continue;
      }

      const optionMatch = line.match(/^(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\s*[\).:-])\s*(.+)$/i);
      if (optionMatch) {
        options.push({ text: optionMatch[2].trim(), imageDataUrl: '' });
        capturingExplanation = false;
        activeOptionIndex = options.length - 1;
        continue;
      }

      if (capturingExplanation) {
        explanationLines.push(line);
      } else if (activeOptionIndex >= 0 && options[activeOptionIndex]) {
        options[activeOptionIndex].text = `${options[activeOptionIndex].text} ${line}`.trim();
      } else {
        questionLines.push(line);
      }
    }

    const splitContent = splitQuestionAndConclusions(questionLines.join(' '));
    const question = splitContent.question;
    const conclusions = splitContent.conclusions;
    const normalizedOptions = options.map((option) => normalizeRichMcqText(option.text)).filter(Boolean);
    const resolvedAnswer = resolveAnswerToOption(answer, normalizedOptions);
    if ((!question && !questionImageUrl && !questionImageDataUrl) || normalizedOptions.length < 2 || !resolvedAnswer) {
      skipped += 1;
      return;
    }

    parsed.push({
      subject: String(blockHierarchy.subject || '').trim().toLowerCase(),
      part: String(blockHierarchy.part || '').trim().toLowerCase(),
      chapter: String(blockHierarchy.chapter || '').trim(),
      section: String(blockHierarchy.section || '').trim(),
      topic: String(blockHierarchy.topic || '').trim(),
      question: question || 'Refer to attached image.',
      questionImageUrl,
      questionImageDataUrl,
      options: normalizedOptions,
      optionImageDataUrls: options.map((option) => option.imageDataUrl || ''),
      answer: resolvedAnswer,
      tip: normalizeRichMcqText(explanationLines.join('\n')),
      conclusions,
      explanationImageDataUrl,
      difficulty,
    });
  });

  if (blocks.length > BULK_PARSE_LIMIT) {
    errors.push(`Only the first ${BULK_PARSE_LIMIT} MCQs were kept from this import.`);
  }
  if (skipped > 0) {
    errors.push(`Skipped ${skipped} unclear block(s) and continued parsing the rest.`);
  }

  if (!parsed.length) {
    const fallback = fallbackParseUsingQuestionAndADOptions();
    if (fallback.fallbackParsed.length) {
      return {
        parsed: fallback.fallbackParsed,
        errors: [...errors, ...fallback.fallbackErrors, 'Primary parser missed MCQs; fallback parser was used.'],
      };
    }
    return { parsed, errors: [...errors, ...fallback.fallbackErrors] };
  }

  return { parsed, errors };
}

function normalizeStructuredSourceHtml(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \f\v]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function inferPdfTextStyle(item, styles) {
  const styleInfo = styles && item?.fontName ? styles[item.fontName] : null;
  const fontName = String(item?.fontName || '');
  const fontFamily = String(styleInfo?.fontFamily || '');
  const hint = `${fontName} ${fontFamily}`.toLowerCase();

  const isBold = /(bold|black|heavy|demi|semibold|extrabold|medium)/i.test(hint);
  const isItalic = /(italic|oblique)/i.test(hint);

  return { isBold, isItalic };
}

function wrapWithFormattingTags(text, style) {
  const safeText = escapeHtml(String(text || ''));
  if (!safeText.trim()) return '';

  let result = safeText;
  if (style?.isItalic) {
    result = `<em>${result}</em>`;
  }
  if (style?.isBold) {
    result = `<strong>${result}</strong>`;
  }
  return result;
}

function buildPdfStructuredHtmlPage(textContent) {
  const items = Array.isArray(textContent?.items) ? textContent.items : [];
  const styles = textContent?.styles || {};
  if (!items.length) return '';

  const lines = [];
  let currentLineY = null;
  let currentLine = '';

  const flushLine = () => {
    const trimmed = currentLine.trim();
    if (trimmed) lines.push(trimmed);
    currentLine = '';
  };

  items.forEach((item) => {
    const rawText = String(item?.str || '');
    if (!rawText) return;

    const y = Number(Array.isArray(item?.transform) ? item.transform[5] : Number.NaN);
    const hasY = Number.isFinite(y);

    if (hasY && currentLineY != null && Math.abs(y - currentLineY) > 2.5) {
      flushLine();
    }

    if (hasY) currentLineY = y;

    const style = inferPdfTextStyle(item, styles);
    const token = wrapWithFormattingTags(rawText, style);
    if (!token) return;

    if (currentLine && !/^\s/.test(rawText)) {
      currentLine += ' ';
    }
    currentLine += token;
  });

  flushLine();
  return lines.join('\n');
}

async function extractTextFromUpload(filePayload) {
  const fileName = String(filePayload?.name || '').trim();
  const extension = path.extname(fileName).toLowerCase();
  const fileMeta = parseDataUrl(filePayload?.dataUrl);
  if (!fileMeta?.buffer?.length) {
    throw new Error('Uploaded file data is invalid.');
  }

  const mimeType = String(filePayload?.mimeType || fileMeta.mimeType || '').toLowerCase().trim();
  const sizeBytes = Number(filePayload?.size || fileMeta.buffer.length || 0);
  if (!sizeBytes || sizeBytes > AI_PARSE_MAX_FILE_BYTES) {
    throw new Error(`Uploaded file must be between 1 byte and ${AI_PARSE_MAX_FILE_MB} MB.`);
  }

  if (mimeType.includes('pdf') || extension === '.pdf') {
    const parsed = await pdfParse(fileMeta.buffer, {
      pagerender: (pageData) => pageData
        .getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false })
        .then((textContent) => buildPdfStructuredHtmlPage(textContent)),
    });

    const structured = String(parsed?.text || '');
    return normalizeStructuredSourceHtml(structured);
  }

  if (
    mimeType.includes('officedocument.wordprocessingml.document')
    || extension === '.docx'
  ) {
    const result = await mammoth.convertToHtml(
      { buffer: fileMeta.buffer },
      {
        convertImage: mammoth.images.inline(async (image) => {
          try {
            const base64 = await image.read('base64');
            const contentType = String(image.contentType || 'image/png').toLowerCase();
            return {
              src: `data:${contentType};base64,${base64}`,
            };
          } catch {
            return { src: '' };
          }
        }),
      },
    );

    const $ = cheerio.load(String(result?.value || ''));
    const chunks = [];
    const inlineTextTags = new Set(['span', 'strong', 'b', 'em', 'i', 'u', 'sup', 'sub', 'a']);
    const blockTags = new Set(['p', 'div', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'tr', 'td']);

    const pushChunk = (value) => {
      const normalized = String(value || '').replace(/\s+/g, ' ').trim();
      if (!normalized) return;
      chunks.push(normalized);
    };

    const traverse = (node) => {
      if (!node) return;

      if (node.type === 'text') {
        pushChunk(node.data);
        return;
      }

      if (node.type !== 'tag') return;

      const tag = String(node.name || '').toLowerCase();
      const styleAttr = String($(node).attr('style') || '').toLowerCase();
      const isBoldNode = tag === 'strong' || tag === 'b' || /font-weight\s*:\s*(bold|[6-9]00)/i.test(styleAttr);
      const isItalicNode = tag === 'em' || tag === 'i' || /font-style\s*:\s*(italic|oblique)/i.test(styleAttr);
      if (tag === 'img') {
        const src = String($(node).attr('src') || '').trim();
        if (/^data:image\//i.test(src)) {
          chunks.push(`image: ${src}`);
        }
        return;
      }

      if (tag === 'br') {
        chunks.push('\n');
        return;
      }

      if (blockTags.has(tag)) chunks.push('\n');
      if (isBoldNode) chunks.push('<strong>');
      if (isItalicNode) chunks.push('<em>');

      const children = node.children || [];
      for (const child of children) {
        traverse(child);
      }

      if (isItalicNode) chunks.push('</em>');
      if (isBoldNode) chunks.push('</strong>');

      if (blockTags.has(tag) || !inlineTextTags.has(tag)) chunks.push('\n');
    };

    const rootNodes = $('body').length ? $('body').contents().toArray() : $.root().contents().toArray();
    rootNodes.forEach((node) => traverse(node));

    const assembled = chunks
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');

    return normalizeStructuredSourceHtml(assembled);
  }

  if (mimeType.includes('msword') || extension === '.doc') {
    // Legacy DOC is often binary; this fallback extracts any readable text blocks.
    const text = normalizePlainText(fileMeta.buffer.toString('latin1'));
    if (!text || text.length < 25) {
      throw new Error('Could not reliably parse this DOC file. Please save it as DOCX and upload again.');
    }
    return text;
  }

  if (mimeType.includes('text/plain') || extension === '.txt') {
    return normalizePlainText(fileMeta.buffer.toString('utf8'));
  }

  throw new Error('Unsupported file type. Upload PDF, DOC, DOCX, or TXT.');
}

async function checkSubmissionRestriction(actorKey) {
  if (!actorKey) return { restricted: false, blockedUntil: null };
  const restriction = await SubmissionRestrictionModel.findOne({ actorKey }).lean();
  if (!restriction?.blockedUntil) {
    return { restricted: false, blockedUntil: null };
  }

  const blockedUntil = new Date(restriction.blockedUntil);
  if (Number.isNaN(blockedUntil.getTime()) || blockedUntil.getTime() <= Date.now()) {
    return { restricted: false, blockedUntil: null };
  }

  return {
    restricted: true,
    blockedUntil: blockedUntil.toISOString(),
    reason: String(restriction.reason || '').trim(),
  };
}

async function blockSubmissionActor(actorKey, reason, durationMinutes) {
  if (!actorKey) return null;
  const blockedUntil = new Date(Date.now() + durationMinutes * 60 * 1000);
  await SubmissionRestrictionModel.findOneAndUpdate(
    { actorKey },
    {
      $set: {
        blockedUntil,
        reason: String(reason || '').trim(),
        lastViolationAt: new Date(),
      },
      $setOnInsert: {
        actorKey,
      },
    },
    { upsert: true, new: true },
  );
  return blockedUntil.toISOString();
}

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
}

function isValidObjectId(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ''));
}

function makeAccessToken(user) {
  const payload = {
    userId: String(user._id),
    email: user.email,
    role: user.role || 'student',
  };

  if ((user.role || 'student') === 'student' && user.activeSession?.sessionId) {
    payload.sessionId = user.activeSession.sessionId;
  }

  return jwt.sign(
    payload,
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL },
  );
}

function makeRefreshToken(user) {
  const payload = {
    userId: String(user._id),
    type: 'refresh',
    role: user.role || 'student',
  };

  if ((user.role || 'student') === 'student' && user.activeSession?.sessionId) {
    payload.sessionId = user.activeSession.sessionId;
  }

  return jwt.sign(
    payload,
    JWT_REFRESH_SECRET,
    { expiresIn: `${REFRESH_TOKEN_TTL_DAYS}d` },
  );
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function isEnvAdminLoginConfigured() {
  return Boolean(normalizeEmail(ENV_ADMIN_LOGIN_EMAIL_RAW) && ENV_ADMIN_LOGIN_PASSWORD);
}

function credentialsEqualTimingSafe(actual, expected) {
  const a = Buffer.from(String(actual || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isEnvAdminLoginAttempt(email, password) {
  const configuredEmail = normalizeEmail(ENV_ADMIN_LOGIN_EMAIL_RAW);
  if (!configuredEmail || !ENV_ADMIN_LOGIN_PASSWORD) return false;
  return normalizeEmail(email) === configuredEmail && credentialsEqualTimingSafe(password, ENV_ADMIN_LOGIN_PASSWORD);
}

async function verifyFirebaseUserToken(idToken) {
  const token = String(idToken || '').trim();
  if (!token) {
    throw new Error('Firebase ID token is required.');
  }
  if (!firebaseAdminAuth) {
    const missing = getMissingFirebaseAdminEnvVars();
    const missingText = missing.length ? ` Missing: ${missing.join(', ')}.` : '';
    throw new Error(`Firebase Admin SDK is not configured on server.${missingText}`);
  }
  const decoded = await firebaseAdminAuth.verifyIdToken(token);
  const email = normalizeEmail(decoded.email || '');
  if (!decoded.uid || !email) {
    throw new Error('Invalid Firebase token payload.');
  }
  const authTimeSeconds = Number(decoded.auth_time || 0);
  const authTimeMs = Number.isFinite(authTimeSeconds) && authTimeSeconds > 0
    ? Math.floor(authTimeSeconds * 1000)
    : 0;
  return {
    uid: String(decoded.uid),
    email,
    authTimeMs,
    signInProvider: String(decoded.firebase?.sign_in_provider || decoded.sign_in_provider || '').trim(),
  };
}

async function ensureEnvAdminUserForLogin(email, password) {
  const adminEmail = normalizeEmail(email);
  if (!adminEmail || !password) return null;
  if (!isValidEmail(adminEmail)) return null;
  if (String(password).length < 8) return null;

  const escapedEmail = escapeRegexLiteral(adminEmail, 254);
  if (!escapedEmail) return null;

  let user = await UserModel.findOne({
    email: { $regex: `^${escapedEmail}$`, $options: 'i' },
  }).select('+password');

  const passwordHash = await hashPassword(password);

  if (!user) {
    user = await UserModel.create({
      email: adminEmail,
      passwordHash,
      password: passwordHash,
      firstName: 'Admin',
      lastName: '',
      role: 'admin',
    });
    console.log(`[auth/env-admin-login] Created env admin user for ${adminEmail}.`);
    return user;
  }

  let changed = false;
  if ((user.role || 'student') !== 'admin') {
    user.role = 'admin';
    changed = true;
  }

  user.passwordHash = passwordHash;
  user.password = passwordHash;
  changed = true;

  if (changed) {
    await user.save();
    console.log(`[auth/env-admin-login] Synced env admin user for ${adminEmail}.`);
  }

  return user;
}

async function ensureBootstrapAdminAccount() {
  const adminEmail = normalizeEmail(BOOTSTRAP_ADMIN_EMAIL_RAW);
  if (!adminEmail || !BOOTSTRAP_ADMIN_PASSWORD) {
    return;
  }

  if (!isValidEmail(adminEmail)) {
    console.error('[auth/bootstrap-admin] Skipping bootstrap: invalid BOOTSTRAP_ADMIN_EMAIL.');
    return;
  }

  if (BOOTSTRAP_ADMIN_PASSWORD.length < 8) {
    console.error('[auth/bootstrap-admin] Skipping bootstrap: BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters.');
    return;
  }

  const escapedEmail = escapeRegexLiteral(adminEmail, 254);
  if (!escapedEmail) {
    console.error('[auth/bootstrap-admin] Skipping bootstrap: invalid BOOTSTRAP_ADMIN_EMAIL.');
    return;
  }

  const existing = await UserModel.findOne({
    email: { $regex: `^${escapedEmail}$`, $options: 'i' },
  }).select('+password');

  const passwordHash = await hashPassword(BOOTSTRAP_ADMIN_PASSWORD);

  if (!existing) {
    await UserModel.create({
      email: adminEmail,
      passwordHash,
      password: passwordHash,
      firstName: 'Admin',
      lastName: '',
      role: 'admin',
    });
    console.log(`[auth/bootstrap-admin] Created bootstrap admin for ${adminEmail}.`);
    return;
  }

  let changed = false;
  if ((existing.role || 'student') !== 'admin') {
    existing.role = 'admin';
    changed = true;
  }

  const hasStoredHash = Boolean(String(existing.passwordHash || existing.password || '').trim());
  if (BOOTSTRAP_ADMIN_FORCE_PASSWORD_RESET || !hasStoredHash) {
    existing.passwordHash = passwordHash;
    existing.password = passwordHash;
    changed = true;
  }

  if (changed) {
    await existing.save();
    console.log(`[auth/bootstrap-admin] Updated bootstrap admin account for ${adminEmail}.`);
  } else {
    console.log(`[auth/bootstrap-admin] Bootstrap admin already configured for ${adminEmail}.`);
  }
}

function isValidEmail(value) {
  const normalized = normalizeEmail(value);
  if (!normalized || normalized.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
}

function sanitizeHumanName(value, maxLen = 80) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function splitDisplayNameParts(displayName) {
  const normalized = String(displayName || '').trim();
  if (!normalized) return { firstName: '', lastName: '' };
  const parts = normalized.split(/\s+/).filter(Boolean);
  const firstName = sanitizeHumanName(parts[0] || '');
  const lastName = sanitizeHumanName(parts.slice(1).join(' '));
  return { firstName, lastName };
}

function sanitizePlainText(value, maxLen = 240) {
  return String(value || '')
    .replace(/[\u0000<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function normalizeSecurityQuestion(value) {
  return sanitizePlainText(value, 180);
}

function normalizeSecurityAnswer(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .slice(0, 180);
}

function getClientIp(req) {
  return String(req.ip || req.socket?.remoteAddress || '').trim().slice(0, 120);
}

function getUserAgent(req) {
  return String(req.get('user-agent') || '').trim().slice(0, 240);
}

function normalizeMobileNumber(value) {
  return String(value || '').trim();
}

function normalizePaymentMethod(value) {
  const method = String(value || '').trim().toLowerCase();
  if (method === 'hbl') return 'bank_transfer';
  return method;
}

function payfastWalletBankCode(method) {
  if (method === 'easypaisa') return String(process.env.PAYFAST_BANK_CODE_EASYPAISA || '').trim();
  if (method === 'jazzcash') return String(process.env.PAYFAST_BANK_CODE_JAZZCASH || '').trim();
  return '';
}

function normalizeContactMethod(value) {
  const method = String(value || '').trim().toLowerCase();
  if (method === 'phone' || method === 'sms' || method === 'email' || method === 'whatsapp') return 'whatsapp';
  return '';
}

function isValidMobileNumber(value) {
  const cleaned = String(value || '').replace(/[\s()-]/g, '');
  return /^\+?[0-9]{8,18}$/.test(cleaned);
}

function isValidWhatsAppNumber(value) {
  const cleaned = String(value || '').replace(/[\s()-]/g, '');
  return /^\+[1-9][0-9]{7,14}$/.test(cleaned);
}

function compactMobile(value) {
  return String(value || '').replace(/\D/g, '');
}

function getDuplicateAccountFieldLabel(matchedBy) {
  if (matchedBy === 'email') return 'email address';
  if (matchedBy === 'mobile') return 'mobile number';
  return 'email address or mobile number';
}

function duplicateAccountErrorMessage(matchedBy, hasActiveSubscription) {
  const fieldLabel = getDuplicateAccountFieldLabel(matchedBy);
  if (hasActiveSubscription) {
    return `An active account already exists with this ${fieldLabel}. Please log in using your existing account, or use a different email address or mobile number to create a new account.`;
  }
  return `An account already exists with this ${fieldLabel}. Please log in using your existing account, or use a different email address or mobile number.`;
}

/** Token-based / bcrypt users without a Firebase UID â€” safe to link when they complete Firebase signup. */
function isLegacyStudentForFirebaseMigration(userLike) {
  if (!userLike) return false;
  if (String(userLike.role || 'student') === 'admin') return false;
  const hasUid = Boolean(String(userLike.firebaseUid || '').trim());
  const provider = String(userLike.authProvider || 'local');
  if (provider === 'firebase' && hasUid) return false;
  return true;
}

async function findUserByMobileNumber(mobileNumber) {
  const targetCompact = compactMobile(mobileNumber);
  if (!targetCompact) return null;

  const exact = await UserModel.findOne({ phone: mobileNumber })
    .select('email phone subscription')
    .lean();
  if (exact && compactMobile(exact.phone) === targetCompact) {
    return exact;
  }

  // Fallback scan allows matching different formatting (+92..., spaces, dashes).
  const candidates = await UserModel.find({ phone: { $exists: true, $ne: '' } })
    .select('email phone subscription')
    .lean();

  return candidates.find((item) => compactMobile(item.phone) === targetCompact) || null;
}

async function findUserDocumentByMobileNumber(mobileNumber) {
  const targetCompact = compactMobile(mobileNumber);
  if (!targetCompact) return null;

  const exact = await UserModel.findOne({ phone: mobileNumber });
  if (exact && compactMobile(exact.phone) === targetCompact) {
    return exact;
  }

  const candidates = await UserModel.find({ phone: { $exists: true, $ne: '' } });
  return candidates.find((item) => compactMobile(item.phone) === targetCompact) || null;
}

function hasActiveSubscription(userLike) {
  return isSubscriptionActive(normalizeSubscription(userLike));
}

function normalizePaymentProofMime(value) {
  const mime = String(value || '').trim().toLowerCase();
  if (mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'application/x-pdf') return 'application/pdf';
  return mime;
}

function inferPaymentProofMimeFromName(fileName) {
  const name = String(fileName || '').trim().toLowerCase();
  if (!name.includes('.')) return '';
  const ext = name.split('.').pop() || '';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'pdf') return 'application/pdf';
  return '';
}

function serializePasswordRecoveryRequest(item) {
  return {
    id: String(item._id),
    identifier: String(item.identifier || ''),
    matchedBy: String(item.matchedBy || 'none'),
    userId: item.userId ? String(item.userId) : '',
    userName: String(item.userName || ''),
    email: String(item.email || ''),
    mobileNumber: String(item.mobileNumber || ''),
    recoveryStatus: String(item.recoveryStatus || 'failed'),
    dispatches: Array.isArray(item.dispatches)
      ? item.dispatches.map((dispatch) => ({
        channel: String(dispatch.channel || ''),
        destination: String(dispatch.destination || ''),
        status: String(dispatch.status || ''),
        provider: String(dispatch.provider || ''),
        detail: String(dispatch.detail || ''),
      }))
      : [],
    tokenExpiresAt: item.tokenExpiresAt ? new Date(item.tokenExpiresAt).toISOString() : null,
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
  };
}

async function sendRecoveryEmail(destination, token, expiresInMinutes = 30) {
  if (!isValidEmail(destination)) {
    return {
      channel: 'email',
      destination,
      status: 'failed',
      provider: 'smtp-gmail',
      detail: 'No valid email available for delivery.',
    };
  }

  if (!smtpTransporter || !SMTP_FROM_EMAIL) {
    return {
      channel: 'email',
      destination,
      status: 'failed',
      provider: 'smtp-gmail',
      detail: 'SMTP provider not configured.',
    };
  }

  try {
    await smtpTransporter.sendMail({
      from: SMTP_FROM_EMAIL,
      to: destination,
      subject: 'NET360 Password Recovery Token',
      text: `Your NET360 reset token is: ${token}. It expires in ${expiresInMinutes} minutes.`,
      html: `<p>Your NET360 reset token is: <strong>${token}</strong></p><p>This token expires in ${expiresInMinutes} minutes.</p>`,
    });

    return {
      channel: 'email',
      destination,
      status: 'sent',
      provider: 'smtp-gmail',
      detail: 'Recovery token sent.',
    };
  } catch (error) {
    return {
      channel: 'email',
      destination,
      status: 'failed',
      provider: 'smtp-gmail',
      detail: error instanceof Error ? error.message : 'Email provider error.',
    };
  }
}

const ACCOUNT_DELETION_LINK_TTL_MS = 15 * 60 * 1000;
const NET360_SUPPORT_EMAIL = 'support@net360preparation.com';

function hashAccountDeletionRawToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || ''), 'utf8').digest('hex');
}

function generateAccountDeletionRawToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function resolveNet360PublicWebBaseUrl() {
  const raw = String(NET360_PUBLIC_APP_URL || '').trim().replace(/\/+$/, '');
  if (raw) {
    try {
      const u = new URL(raw.includes('://') ? raw : `https://${raw}`);
      if (IS_PRODUCTION && u.protocol !== 'https:') {
        return `https://${u.host}`;
      }
      return `${u.protocol}//${u.host}`.replace(/\/+$/, '');
    } catch {
      /* fall through */
    }
  }
  if (IS_PRODUCTION) {
    return 'https://www.net360preparation.com';
  }
  return 'http://localhost:5173';
}

async function ensureDeletionEmailDeliveryReady() {
  if (RESEND_API_KEY) {
    return { ok: true, detail: '' };
  }
  if (!smtpRuntime.enabled || !smtpTransporter || !SMTP_FROM_EMAIL) {
    return {
      ok: false,
      detail: 'Email delivery is temporarily unavailable.',
    };
  }
  if (!smtpRuntime.verified) {
    void verifySmtpTransport('delete-link');
  }
  return { ok: true, detail: '' };
}

async function postResendEmail({ from, to, subject, text, html }) {
  const payload = {
    from,
    to: [to],
    subject,
    text,
    html,
  };
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const body = await response.text().catch(() => '');
  resendRuntime.lastStatus = response.status;
  resendRuntime.lastFrom = /resend\.dev/i.test(from) ? 'resend.dev' : 'custom';
  resendRuntime.lastAt = new Date().toISOString();
  if (!response.ok) {
    let detail = String(body || '').slice(0, 180);
    try {
      const parsed = JSON.parse(body);
      detail = String(parsed?.message || parsed?.name || detail);
    } catch {
      /* keep raw snippet */
    }
    const error = new Error(sanitizeResendError(new Error(`Resend ${response.status}: ${detail}`)));
    error.status = response.status;
    resendRuntime.lastError = error.message;
    throw error;
  }
  resendRuntime.lastError = '';
}

async function sendDeletionEmailViaResend({ to, subject, text, html }) {
  const froms = await listResendFromCandidates();
  let lastError = new Error('Resend from-address is not configured.');
  for (let i = 0; i < froms.length; i += 1) {
    try {
      await postResendEmail({
        from: froms[i],
        to,
        subject,
        text,
        html,
      });
      return;
    } catch (error) {
      lastError = error;
      console.warn(`[resend] send failed from=${resendRuntime.lastFrom}: ${sanitizeResendError(error)}`);
      if (isPermanentRecipientError(error) || i >= froms.length - 1) {
        if (!isPermanentRecipientError(error)) {
          await sendTransactionalEmail({ to, subject, text, html }, { resendReady: false });
          return;
        }
        throw error;
      }
    }
  }
  throw lastError;
}

async function sendNotificationEmailViaResend({ to, subject, text, html }) {
  const froms = await listResendFromCandidates();
  let lastError = new Error('Resend from-address is not configured.');
  for (let i = 0; i < froms.length; i += 1) {
    try {
      await postResendEmail({
        from: froms[i],
        to,
        subject,
        text,
        html,
      });
      return;
    } catch (error) {
      lastError = error;
      console.warn(`[resend] notify failed from=${resendRuntime.lastFrom}: ${sanitizeResendError(error)}`);
      if (i >= froms.length - 1) throw error;
    }
  }
  throw lastError;
}

function studentNotifyName(user) {
  return [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || 'a NET360 student';
}

function communityAppUrl() {
  return `${resolveNet360PublicWebBaseUrl()}/community`;
}

function supportAdminAppUrl() {
  return `${resolveNet360PublicWebBaseUrl()}/admin/support-chat`;
}

function escapeNotifyHtml(value) {
  return escapeHtml(value);
}

async function dispatchNotificationEmail({ to, subject, text, html, preferences, emailType, mandatory }) {
  const dest = normalizeEmail(to);
  if (!isValidEmail(dest)) return;
  if (!mandatory && emailType && !notificationAllowed(preferences, emailType)) return;
  try {
    await sendTransactionalEmail({ to: dest, subject, text, html });
  } catch (error) {
    console.warn('[email] notification send failed:', sanitizeResendError(error));
  }
}

function emailNotVerifiedBody(user) {
  return {
    error: 'Verify your email before signing in. Check your inbox for the NET360 verification link.',
    code: 'EMAIL_NOT_VERIFIED',
    email: user?.email || '',
  };
}

async function sendStudentEmailVerification(user) {
  const limit = evaluateVerificationSendLimit(user);
  if (!limit.allowed) {
    return { sent: false, reason: limit.reason, retryAfterSeconds: limit.retryAfterSeconds };
  }
  const rawToken = generateEmailVerifyRawToken();
  applyVerificationTokenToUser(user, rawToken, hashToken);
  await user.save();
  const verifyUrl = `${resolveNet360PublicWebBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const greeting = String(user.firstName || '').trim() || 'there';
  const paragraphs = [
    'Confirm this email address to finish creating your NET360 account. You cannot sign in until your email is verified.',
    'This link expires in 24 hours and can be used only once.',
  ];
  const text = [
    `Hi ${greeting},`,
    '',
    ...paragraphs,
    '',
    verifyUrl,
    '',
    'If you did not create a NET360 account, you can ignore this email.',
    '',
    '— NET360 Preparation',
  ].join('\n');
  const html = notificationShell({
    title: 'Verify your email',
    greeting: escapeNotifyHtml(greeting),
    paragraphs: paragraphs.map((p) => escapeNotifyHtml(p)),
    ctaLabel: 'Verify email',
    ctaUrl: escapeNotifyHtml(verifyUrl),
    footer: 'If you did not create a NET360 account, you can ignore this email.',
  });
  await dispatchNotificationEmail({
    to: user.email,
    subject: 'Verify your NET360 email address',
    text,
    html,
  });
  return { sent: true, reason: '', retryAfterSeconds: 0 };
}

async function loadUserForNotify(userId) {
  if (!isValidObjectId(String(userId || ''))) return null;
  return UserModel.findById(userId).select('firstName lastName email role requiresEmailVerification emailVerifiedAt authProvider authProviderDetail preferences').lean();
}

async function queueCommunityNotice({ eventKey, preferenceKey, toUser, subject, title, paragraphs, openUrl }) {
  const dest = normalizeEmail(toUser?.email);
  if (!dest || (toUser?.role || 'student') === 'admin') return;
  if (accountNeedsEmailVerification(toUser)) return;
  if (preferenceKey && !notificationAllowed(toUser?.preferences, preferenceKey)) return;
  if ((preferenceKey === 'nustUpdates' || preferenceKey === 'nustNotices') && !notificationAllowed(toUser?.preferences, 'netUpdates')) return;
  const claimed = await claimCommunityNotificationDelivery(eventKey, toUser._id, dest);
  if (!claimed) return;
  const greeting = String(toUser.firstName || '').trim() || 'there';
  const destUrl = openUrl || communityAppUrl();
  const footer = 'This is a notification only. You cannot accept, reject, or reply from email. Open NET360 to respond.';
  const text = [
    `Hi ${greeting},`,
    '',
    ...paragraphs,
    '',
    `Open NET360 to respond: ${destUrl}`,
    '',
    footer,
    '',
    '— NET360 Preparation',
  ].join('\n');
  const html = notificationShell({
    title,
    greeting: escapeNotifyHtml(greeting),
    paragraphs: paragraphs.map((p) => escapeNotifyHtml(p)),
    ctaLabel: 'Open NET360',
    ctaUrl: escapeNotifyHtml(destUrl),
    footer,
  });
  void dispatchNotificationEmail({
    to: dest,
    subject,
    text,
    html,
    preferences: toUser.preferences,
    emailType: preferenceKey || '',
  });
}

async function notifyCommunityDirectMessage(fromUserId, toUserId, connectionId, messageId) {
  if (String(fromUserId || '') === String(toUserId || '')) return;
  if (!String(connectionId || '').trim()) return;
  await markChatNotificationSpeaker(communityChatWindowKey(connectionId, fromUserId));
  const windowClaim = await claimChatNotificationWindow(communityChatWindowKey(connectionId, toUserId));
  if (!windowClaim.allowed) return;
  const [fromUser, toUser] = await Promise.all([loadUserForNotify(fromUserId), loadUserForNotify(toUserId)]);
  if (!toUser) return;
  const who = studentNotifyName(fromUser);
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.communityChatWindow(connectionId, toUserId, windowClaim.notifiedAtMs),
    preferenceKey: 'communityMessages',
    toUser,
    subject: 'NET360: new Community message',
    title: 'New Community message',
    paragraphs: [
      `${who} sent you a new Community message.`,
      'Open NET360 to view and reply. Email replies are ignored.',
    ],
  });
}

async function notifyCommunityConnectionRequested(fromUserId, toUserId, requestId) {
  const [fromUser, toUser] = await Promise.all([loadUserForNotify(fromUserId), loadUserForNotify(toUserId)]);
  if (!toUser) return;
  const who = studentNotifyName(fromUser);
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.connectionRequest(requestId),
    preferenceKey: 'connectionRequests',
    toUser,
    subject: 'NET360: new Community connection request',
    title: 'Community connection request',
    paragraphs: [
      `${who} sent you a connection request on NET360 Community.`,
      'Open NET360 → Community to accept or reject this request. Email replies are ignored.',
    ],
  });
}

async function notifyCommunityConnectionResponded(fromUserId, toUserId, status, requestId) {
  const [fromUser, toUser] = await Promise.all([loadUserForNotify(fromUserId), loadUserForNotify(toUserId)]);
  if (!fromUser) return;
  const who = studentNotifyName(toUser);
  const accepted = String(status) === 'accepted';
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.connectionResponse(requestId, accepted ? 'accepted' : 'rejected'),
    preferenceKey: 'connectionResponses',
    toUser: fromUser,
    subject: accepted ? 'NET360: your Community request was accepted' : 'NET360: your Community request was declined',
    title: accepted ? 'Connection request accepted' : 'Connection request declined',
    paragraphs: [
      accepted
        ? `${who} accepted your Community connection request.`
        : `${who} declined your Community connection request.`,
      'Open NET360 → Community to continue. Email replies are ignored.',
    ],
  });
}

async function notifyQuizChallengeCreated(challengerUserId, opponentUserId, challengeId) {
  const [challenger, opponent] = await Promise.all([loadUserForNotify(challengerUserId), loadUserForNotify(opponentUserId)]);
  if (!opponent) return;
  const who = studentNotifyName(challenger);
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.quizInvite(challengeId),
    preferenceKey: 'quizChallenges',
    toUser: opponent,
    subject: 'NET360: new Quiz Battle request',
    title: 'Quiz Battle request',
    paragraphs: [
      `${who} challenged you to a Quiz Battle.`,
      'Open NET360 → Community → Quiz Battles to accept or decline. Email replies are ignored.',
    ],
  });
}

function notifyBadgeUnlocked(toUser, badge) {
  if (!toUser || !badge) return;
  void queueCommunityNotice({
    eventKey: communityNotifyEvent.badgeUnlock(badge.id),
    preferenceKey: 'achievementUnlocks',
    toUser,
    subject: `NET360: you unlocked ${badge.label}`,
    title: 'Achievement unlocked',
    paragraphs: [
      `Congratulations! You unlocked the ${badge.label} badge.`,
      badge.description || 'This achievement is now part of your NET360 Community profile.',
      'Open NET360 → Community → Leaderboard to view your badge and download your certificate. Email replies are ignored.',
    ],
  });
}

async function loadBrandLogoBuffer() {
  const logoUrl = String(process.env.PUBLIC_BRAND_LOGO_URL || '').trim();
  if (logoUrl && typeof fetch === 'function') {
    try {
      const logoResponse = await fetch(logoUrl);
      if (logoResponse.ok) {
        return Buffer.from(await logoResponse.arrayBuffer());
      }
    } catch {
      // fall through to local file
    }
  }
  try {
    return Buffer.from(await fs.readFile(path.join(process.cwd(), 'public', 'net360-logo.png')));
  } catch {
    return null;
  }
}

async function loadCommunityAchievementContext(userId) {
  const me = await UserModel.findById(userId).lean();
  if (!me) return null;

  const attempts = await AttemptModel.find({ userId }).sort({ attemptedAt: -1 }).limit(300).lean();
  const physicsAttempts = attempts.filter((item) => String(item.subject || '').toLowerCase() === 'physics');
  const physicsAverage = physicsAttempts.length
    ? physicsAttempts.reduce((sum, item) => sum + Number(item.score || 0), 0) / physicsAttempts.length
    : 0;

  const { start } = getPeriodBounds('weekly');
  const rows = await AttemptModel.find({ attemptedAt: { $gte: start } }).lean();
  const scoreMap = new Map();
  for (const row of rows) {
    const key = String(row.userId);
    const bucket = scoreMap.get(key) || { scoreSum: 0, tests: 0 };
    bucket.scoreSum += Number(row.score || 0);
    bucket.tests += 1;
    scoreMap.set(key, bucket);
  }
  const weeklyBoard = Array.from(scoreMap.entries())
    .map(([id, bucket]) => ({ userId: id, score: bucket.tests ? bucket.scoreSum / bucket.tests : 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  const top10Ids = new Set(weeklyBoard.map((item) => String(item.userId)));

  const streak = longestRecentStreak(attempts.map((item) => item.attemptedAt));
  const solved = Number(me.progress?.questionsSolved || 0);
  const avg = Number(me.progress?.averageScore || 0);

  const myAnswers = await CommunityRoomPostModel.aggregate([
    { $unwind: '$answers' },
    { $match: { 'answers.authorUserId': me._id } },
    { $group: { _id: null, totalUpvotes: { $sum: '$answers.upvotes' }, answersCount: { $sum: 1 } } },
  ]);
  const answerStats = myAnswers[0] || { totalUpvotes: 0, answersCount: 0 };

  const badges = buildCommunityAchievementBadges({
    userId: me._id,
    solved,
    avg,
    physicsAttemptsCount: physicsAttempts.length,
    physicsAverage,
    streak,
    top10Ids,
    contributorUpvotes: Number(answerStats.totalUpvotes || 0),
  });

  return {
    me,
    badges,
    stats: {
      solved,
      averageScore: Number(avg.toFixed(1)),
      streak,
      contributorUpvotes: Number(answerStats.totalUpvotes || 0),
      contributorAnswers: Number(answerStats.answersCount || 0),
    },
  };
}

async function syncAchievementNoticesAndNotify(user, badges) {
  const profile = await getOrCreateCommunityProfile(user);
  const earnedBadgeIds = badges.filter((badge) => badge.earned).map((badge) => badge.id);
  const synced = applyAchievementNotices({
    notices: profile.achievementNotices,
    trackingStartedAt: profile.achievementTrackingStartedAt,
    earnedBadgeIds,
    now: new Date(),
  });
  if (synced.changed) {
    profile.achievementNotices = synced.notices;
    profile.achievementTrackingStartedAt = synced.trackingStartedAt;
    await profile.save();
  }
  if (synced.newlyUnlocked.length) {
    const notifyUser = await loadUserForNotify(user._id);
    for (const badgeId of synced.newlyUnlocked) {
      const badge = badges.find((item) => item.id === badgeId) || catalogEntry(badgeId);
      notifyBadgeUnlocked(notifyUser, badge);
    }
  }
  return synced.notices;
}

async function notifyQuizChallengeResponded(challengerUserId, opponentUserId, action, challengeId) {
  const [challenger, opponent] = await Promise.all([loadUserForNotify(challengerUserId), loadUserForNotify(opponentUserId)]);
  if (!challenger) return;
  const who = studentNotifyName(opponent);
  const accepted = String(action) === 'accept';
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.quizResponse(challengeId, accepted ? 'accept' : 'decline'),
    preferenceKey: 'quizResponses',
    toUser: challenger,
    subject: accepted ? 'NET360: your Quiz Battle was accepted' : 'NET360: your Quiz Battle was declined',
    title: accepted ? 'Quiz Battle accepted' : 'Quiz Battle declined',
    paragraphs: [
      accepted
        ? `${who} accepted your Quiz Battle.`
        : `${who} declined your Quiz Battle.`,
      'Open NET360 → Community → Quiz Battles to continue. Email replies are ignored.',
    ],
  });
}

async function notifyQuizChallengeCompleted(challenge) {
  if (!challenge?._id) return;
  const [challenger, opponent] = await Promise.all([
    loadUserForNotify(challenge.challengerUserId),
    loadUserForNotify(challenge.opponentUserId),
  ]);
  const winnerId = challenge.winnerUserId ? String(challenge.winnerUserId) : '';
  const winner = winnerId && winnerId === String(challenge.challengerUserId)
    ? challenger
    : winnerId && winnerId === String(challenge.opponentUserId)
      ? opponent
      : null;
  const resultLine = winner
    ? `${studentNotifyName(winner)} won this Quiz Battle.`
    : 'This Quiz Battle ended in a draw.';
  const eventKey = communityNotifyEvent.quizResult(challenge._id);
  for (const toUser of [challenger, opponent]) {
    if (!toUser) continue;
    await queueCommunityNotice({
      eventKey,
      preferenceKey: 'quizResults',
      toUser,
      subject: 'NET360: Quiz Battle result',
      title: 'Quiz Battle result',
      paragraphs: [
        resultLine,
        'Open NET360 → Community → Quiz Battles to view the full result. Email replies are ignored.',
      ],
    });
  }
}

const communityNotifyBackfillAt = new Map();
const COMMUNITY_NOTIFY_USER_BACKFILL_COOLDOWN_MS = 10 * 60 * 1000;

async function backfillCommunityNotificationsForUser(userId) {
  const id = String(userId || '').trim();
  if (!isValidObjectId(id)) return;

  const incomingPending = await CommunityConnectionRequestModel.find({
    toUserId: id,
    status: 'pending',
  }).select('_id fromUserId toUserId status').lean();
  for (const request of incomingPending) {
    await notifyCommunityConnectionRequested(request.fromUserId, request.toUserId, request._id);
  }

  const handledRequests = await CommunityConnectionRequestModel.find({
    fromUserId: id,
    status: { $in: ['accepted', 'rejected'] },
  }).select('_id fromUserId toUserId status updatedAt createdAt').lean();
  for (const request of handledRequests) {
    if (!isRecentCommunityEvent(request.updatedAt || request.createdAt)) continue;
    await notifyCommunityConnectionResponded(request.fromUserId, request.toUserId, request.status, request._id);
  }

  const pendingQuizzes = await CommunityQuizChallengeModel.find({
    opponentUserId: id,
    status: 'pending',
  }).select('_id challengerUserId opponentUserId status').lean();
  for (const challenge of pendingQuizzes) {
    await notifyQuizChallengeCreated(challenge.challengerUserId, challenge.opponentUserId, challenge._id);
  }

  const declinedQuizzes = await CommunityQuizChallengeModel.find({
    challengerUserId: id,
    status: 'declined',
  }).select('_id challengerUserId opponentUserId status updatedAt endedAt createdAt').lean();
  for (const challenge of declinedQuizzes) {
    if (!isRecentCommunityEvent(challenge.endedAt || challenge.updatedAt || challenge.createdAt)) continue;
    await notifyQuizChallengeResponded(challenge.challengerUserId, challenge.opponentUserId, 'decline', challenge._id);
  }

  const acceptedQuizzes = await CommunityQuizChallengeModel.find({
    challengerUserId: id,
    status: { $in: ['accepted', 'in_progress', 'completed'] },
  }).select('_id challengerUserId opponentUserId status acceptedAt updatedAt createdAt').lean();
  for (const challenge of acceptedQuizzes) {
    if (!isRecentCommunityEvent(challenge.acceptedAt || challenge.updatedAt || challenge.createdAt)) continue;
    await notifyQuizChallengeResponded(challenge.challengerUserId, challenge.opponentUserId, 'accept', challenge._id);
  }

  const completedQuizzes = await CommunityQuizChallengeModel.find({
    $or: [{ challengerUserId: id }, { opponentUserId: id }],
    status: 'completed',
  }).select('_id challengerUserId opponentUserId winnerUserId status endedAt updatedAt createdAt').lean();
  for (const challenge of completedQuizzes) {
    if (!isRecentCommunityEvent(challenge.endedAt || challenge.updatedAt || challenge.createdAt)) continue;
    await notifyQuizChallengeCompleted(challenge);
  }
}

function scheduleCommunityNotificationBackfillForUser(userId) {
  const id = String(userId || '').trim();
  if (!id) return;
  const last = Number(communityNotifyBackfillAt.get(id) || 0);
  if (Date.now() - last < COMMUNITY_NOTIFY_USER_BACKFILL_COOLDOWN_MS) return;
  communityNotifyBackfillAt.set(id, Date.now());
  void backfillCommunityNotificationsForUser(id).catch((error) => {
    console.warn('[community-notify] user backfill failed:', error?.message || error);
  });
}

async function backfillCommunityNotificationsGlobal() {
  const userIds = new Set();
  const pendingRequests = await CommunityConnectionRequestModel.find({ status: 'pending' }).select('toUserId').lean();
  for (const item of pendingRequests) userIds.add(String(item.toUserId));

  const recentHandled = await CommunityConnectionRequestModel.find({
    status: { $in: ['accepted', 'rejected'] },
    updatedAt: { $gte: new Date(Date.now() - COMMUNITY_NOTIFY_LOOKBACK_MS) },
  }).select('fromUserId').lean();
  for (const item of recentHandled) userIds.add(String(item.fromUserId));

  const pendingQuizzes = await CommunityQuizChallengeModel.find({ status: 'pending' }).select('opponentUserId').lean();
  for (const item of pendingQuizzes) userIds.add(String(item.opponentUserId));

  const recentQuizzes = await CommunityQuizChallengeModel.find({
    status: { $in: ['accepted', 'declined', 'in_progress', 'completed'] },
    updatedAt: { $gte: new Date(Date.now() - COMMUNITY_NOTIFY_LOOKBACK_MS) },
  }).select('challengerUserId opponentUserId').lean();
  for (const item of recentQuizzes) {
    userIds.add(String(item.challengerUserId));
    userIds.add(String(item.opponentUserId));
  }

  const ids = Array.from(userIds).filter((value) => isValidObjectId(value));
  for (let i = 0; i < ids.length; i += 1) {
    await backfillCommunityNotificationsForUser(ids[i]);
    if (i > 0 && i % 20 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  console.log(`[community-notify] backfill scanned ${ids.length} user(s)`);
}

async function listAdminNotificationEmails() {
  const emails = new Set();
  const add = (value) => {
    const email = normalizeEmail(value);
    if (email && isValidEmail(email)) emails.add(email);
  };
  add(ENV_ADMIN_LOGIN_EMAIL_RAW);
  add(BOOTSTRAP_ADMIN_EMAIL_RAW);
  add(NET360_SUPPORT_EMAIL);
  add('shanu1998end@gmail.com');
  try {
    const admins = await UserModel.find({ role: 'admin' }).select('email').lean();
    for (const admin of admins) add(admin.email);
  } catch {
    // still notify env-configured addresses
  }
  return Array.from(emails);
}

async function notifyAdminsOfSupportMessage(user, message) {
  const messageId = String(message?.id || message?._id || '').trim();
  const studentId = String(user?._id || user?.id || '').trim();
  const preview = String(message?.text || (message?.messageType === 'file' ? message?.attachment?.name || 'Shared a file' : '')).trim().slice(0, 240);
  const who = studentNotifyName(user);
  const openUrl = supportAdminAppUrl();
  const emails = await listAdminNotificationEmails();
  if (!emails.length || !messageId || !studentId) return;
  await markChatNotificationSpeaker(supportChatWindowKey(studentId, 'user'));
  const windowClaim = await claimChatNotificationWindow(supportChatWindowKey(studentId, 'admin'));
  if (!windowClaim.allowed) return;
  const eventKey = communityNotifyEvent.supportUserWindow(studentId, windowClaim.notifiedAtMs);
  const subject = `[NET360 Support] ${who}: ${preview || 'New message'}`;
  const footer = 'This is a notification only. Reply from the NET360 Admin Support Chat panel. Do not reply to this email.';
  const text = [
    `${who} sent a Support Chat message.`,
    '',
    preview || '(file attachment)',
    '',
    `Open Admin Support Chat to reply: ${openUrl}`,
    '',
    footer,
    '',
    '— NET360 Preparation',
  ].join('\n');
  const html = notificationShell({
    title: 'New Support Chat message',
    greeting: 'Admin',
    paragraphs: [
      escapeNotifyHtml(`${who} sent a Support Chat message.`),
      escapeNotifyHtml(preview || '(file attachment)'),
    ],
    ctaLabel: 'Open Admin Support Chat',
    ctaUrl: escapeNotifyHtml(openUrl),
    footer,
  });
  for (const to of emails) {
    const claimed = await claimCommunityNotificationDelivery(eventKey, `admin:${to}`, to);
    if (!claimed) continue;
    void dispatchNotificationEmail({ to, subject, text, html });
  }
}

async function notifyUserOfSupportAdminReply(userId, messageId) {
  const studentId = String(userId || '').trim();
  if (!studentId) return;
  await markChatNotificationSpeaker(supportChatWindowKey(studentId, 'admin'));
  const windowClaim = await claimChatNotificationWindow(supportChatWindowKey(studentId, 'user'));
  if (!windowClaim.allowed) return;
  const toUser = await loadUserForNotify(userId);
  if (!toUser) return;
  await queueCommunityNotice({
    eventKey: communityNotifyEvent.supportAdminWindow(studentId, windowClaim.notifiedAtMs),
    preferenceKey: 'supportReplies',
    toUser,
    subject: 'NET360: Admin replied to your Support Chat',
    title: 'Admin replied to your Support Chat',
    paragraphs: [
      'Admin has replied to your Support Chat.',
      'Open NET360 to view and reply. You cannot reply or take action from this email.',
    ],
    openUrl: resolveNet360PublicWebBaseUrl(),
  });
}

function buildAccountDeletionSessionFingerprint(req, user) {
  const sid = String(user?.activeSession?.sessionId || '').trim();
  const did = String(req.body?.deviceId || req.get('x-net360-device-id') || '').trim().slice(0, 120);
  const ua = getUserAgent(req);
  const combined = `session:${sid}|device:${did}|ua:${ua}`;
  return crypto.createHash('sha256').update(combined, 'utf8').digest('hex').slice(0, 48);
}

function resolveTrialIdentitySignals(req, user) {
  const email = normalizeEmail(user?.email || '');
  const firebaseUid = String(user?.firebaseUid || '').trim();
  const headerDevice = String(req.get('x-net360-device-id') || req.get('x-device-id') || '').trim();
  const bodyDevice = String(req.body?.deviceId || '').trim();
  const sessionDevice = String(user?.activeSession?.deviceId || '').trim();
  const fallbackDevice = String(req.headers['user-agent'] || '').trim();
  const deviceId = sessionDevice || bodyDevice || headerDevice || fallbackDevice;
  const ipAddress = String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45);
  return { email, firebaseUid, deviceId, ipAddress };
}

async function sendAccountDeletionLinkEmail({ toEmail, firstName, deleteUrl, expiresAt }) {
  if (!isValidEmail(toEmail)) {
    return { status: 'failed', detail: 'Invalid destination email.' };
  }
  const readiness = await ensureDeletionEmailDeliveryReady();
  if (!readiness.ok) {
    return { status: 'failed', detail: readiness.detail || 'Email delivery is temporarily unavailable.' };
  }
  const greetingName = String(firstName || '').trim() || 'NET360 student';
  const expiryDate = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  const expiryLabel = Number.isFinite(expiryDate.getTime())
    ? expiryDate.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
    : '15 minutes from send';
  const subject = 'Confirm NET360 account deletion';
  const text = [
    `Hi ${greetingName},`,
    '',
    'We received a request to permanently delete your NET360 account.',
    '',
    `This confirmation link expires at ${expiryLabel} (about 15 minutes from when it was sent).`,
    '',
    `Open this link to review and confirm deletion: ${deleteUrl}`,
    '',
    'If you did not request account deletion, ignore this email. Your account will stay active.',
    '',
    `Questions? Contact ${NET360_SUPPORT_EMAIL}`,
    '',
    '— NET360 Preparation',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f8;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e1b4b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f4f8;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px rgba(30,27,75,0.12);">
        <tr><td style="padding:28px 28px 8px;font-size:20px;font-weight:700;color:#312e81;">NET360 Preparation</td></tr>
        <tr><td style="padding:8px 28px 20px;font-size:14px;color:#64748b;">Account deletion request</td></tr>
        <tr><td style="padding:0 28px 16px;font-size:15px;line-height:1.6;color:#334155;">
          Hi <strong>${escapeHtml(greetingName)}</strong>,
        </td></tr>
        <tr><td style="padding:0 28px 16px;font-size:15px;line-height:1.6;color:#334155;">
          We received a request to <strong>permanently delete</strong> your NET360 account. This action cannot be undone and will remove your access, subscriptions, and associated study data on the platform.
        </td></tr>
        <tr><td style="padding:0 28px 16px;font-size:14px;line-height:1.6;color:#b45309;background:#fffbeb;border-radius:12px;margin:0 20px;">
          <div style="padding:14px 16px;"><strong>Link expires:</strong> ${escapeHtml(expiryLabel)} (15 minutes from send). Each link is single-use.</div>
        </td></tr>
        <tr><td style="padding:24px 28px 8px;" align="center">
          <a href="${escapeHtml(deleteUrl)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:14px 28px;border-radius:12px;">Delete My NET360 Account</a>
        </td></tr>
        <tr><td style="padding:8px 28px 24px;font-size:13px;line-height:1.5;color:#64748b;" align="center">
          If the button does not work, copy and paste this URL into your browser (HTTPS only):<br/>
          <span style="word-break:break-all;color:#4338ca;">${escapeHtml(deleteUrl)}</span>
        </td></tr>
        <tr><td style="padding:0 28px 24px;font-size:14px;line-height:1.6;color:#334155;">
          If you did <strong>not</strong> request deletion, you can safely ignore this message — your account will remain active.
        </td></tr>
        <tr><td style="padding:16px 28px 28px;font-size:13px;color:#64748b;border-top:1px solid #e2e8f0;">
          Support: <a href="mailto:${escapeHtml(NET360_SUPPORT_EMAIL)}" style="color:#4f46e5;">${escapeHtml(NET360_SUPPORT_EMAIL)}</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  try {
    if (RESEND_API_KEY) {
      await sendDeletionEmailViaResend({
        to: toEmail,
        subject,
        text,
        html,
      });
      console.log('[email] deletion link sent via Resend');
      return { status: 'sent', detail: 'Deletion email sent.' };
    }
  } catch (resendError) {
    console.warn('[email] Resend deletion send failed:', sanitizeResendError(resendError));
  }

  try {
    await sendSmtpMail({
      from: SMTP_FROM_EMAIL,
      to: toEmail,
      subject,
      text,
      html,
    });
    console.log('[email] deletion link sent via SMTP');
    return { status: 'sent', detail: 'Deletion email sent.' };
  } catch (error) {
    return { status: 'failed', detail: sanitizeResendError(error) || sanitizeSmtpError(error) };
  }
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function executePermanentStudentAccountDeletion(req, res, user) {
  const userId = user._id;
  const userIdString = String(userId);
  const email = normalizeEmail(user.email || '');
  const compactPhone = compactMobile(user.phone || '');
  const firebaseUid = String(user.firebaseUid || '').trim();
  const activeSessionId = String(user.activeSession?.sessionId || '').trim();
  const trialDeviceHash = String(user.activeSession?.deviceId || '').trim()
    ? crypto.createHash('sha256').update(String(user.activeSession?.deviceId || '').trim(), 'utf8').digest('hex')
    : '';

  await logSecurityEvent(req, {
    eventType: 'auth.delete_account_started',
    severity: 'warning',
    actorUserId: userId,
    actorEmail: email,
  });

  if (activeSessionId) {
    notifyRevokedStudentSession(userIdString, activeSessionId);
  }
  if (isRedisConfigured()) {
    await cacheDel(cacheKey(`studentSession:${userIdString}`));
  }
  try {
    const trialLedgerOr = [];
    if (email) trialLedgerOr.push({ emailHistory: email });
    if (firebaseUid) trialLedgerOr.push({ firebaseUidHistory: firebaseUid });
    if (trialDeviceHash) trialLedgerOr.push({ deviceFingerprintHistory: trialDeviceHash });
    if (trialLedgerOr.length) {
      await FreeTrialLedgerModel.updateMany(
        { $or: trialLedgerOr },
        {
          $addToSet: { linkedDeletedAccountIds: userIdString },
          $set: { latestAccountId: null },
        },
      );
    }
  } catch (error) {
    console.warn('[trial-ledger] failed to link deleted account', {
      userId: userIdString,
      error: error instanceof Error ? error.message : String(error),
    });
  }
  await invalidateUserSubscriptionCache(userId);
  notifySubscriptionRefresh(userIdString, { reason: 'account_deleted' });

  await Promise.all([
    AttemptModel.deleteMany({ userId }),
    TestSessionModel.deleteMany({ userId }),
    AIUsageModel.deleteMany({ userId }),
    PasswordRecoveryRequestModel.deleteMany({
      $or: [
        { userId },
        ...(email ? [{ email }] : []),
        ...(compactPhone ? [{ mobileNumber: compactPhone }] : []),
      ],
    }),
    SignupRequestModel.deleteMany({ email }),
    SignupTokenModel.deleteMany({ email }),
    PremiumSubscriptionRequestModel.deleteMany({ userId }),
    PremiumActivationTokenModel.deleteMany({
      $or: [{ userId }, ...(email ? [{ email }] : [])],
    }),
    CommunityProfileModel.deleteMany({ userId }),
    CommunityConnectionRequestModel.deleteMany({
      $or: [{ fromUserId: userId }, { toUserId: userId }],
    }),
    CommunityConnectionModel.deleteMany({
      $or: [{ participantA: userId }, { participantB: userId }],
    }),
    CommunityMessageModel.deleteMany({ senderUserId: userId }),
    CommunityReportModel.deleteMany({
      $or: [{ reporterUserId: userId }, { reportedUserId: userId }],
    }),
    CommunityBlockModel.deleteMany({ userId }),
    CommunityRoomPostModel.deleteMany({ authorUserId: userId }),
    CommunityQuizChallengeModel.deleteMany({
      $or: [{ challengerUserId: userId }, { opponentUserId: userId }],
    }),
    SupportChatMessageModel.deleteMany({
      $or: [{ userId }, { senderUserId: userId }, { 'reactions.senderUserId': userId }],
    }),
    SecurityAuditEventModel.updateMany(
      { actorUserId: userId },
      {
        $set: {
          actorUserId: null,
          actorEmail: 'deleted-user',
        },
      },
    ),
    ...(email
      ? [
          SecurityAuditEventModel.updateMany(
            { actorEmail: email },
            {
              $set: {
                actorEmail: 'deleted-user',
              },
            },
          ),
        ]
      : []),
    PaymentTransactionModel.updateMany(
      { userId },
      {
        $set: {
          gatewayResponse: null,
        },
      },
    ),
  ]);

  await Promise.all([
    invalidateCommunityLeaderboardCache(),
    invalidateQuizLeaderboardCache(),
  ]);

  await AccountDeletionTokenModel.deleteMany({ userId });

  await UserModel.deleteOne({ _id: userId });

  if (firebaseUid && firebaseAdminAuth) {
    try {
      await firebaseAdminAuth.deleteUser(firebaseUid);
    } catch (firebaseDeleteError) {
      console.error('[auth/delete-account] firebase user deletion failed', {
        userId: userIdString,
        firebaseUid,
        message: firebaseDeleteError?.message || firebaseDeleteError,
      });
    }
  }

  clearAuthCookies(res, req);

  await logSecurityEvent(req, {
    eventType: 'auth.delete_account_success',
    severity: 'warning',
    actorUserId: userId,
    actorEmail: email,
  });

  return {
    message:
      'Your NET360 account has been permanently deleted. Any active subscription access has been revoked. You must create a new account to use NET360 again.',
  };
}

async function sendRecoverySms(destination, token, expiresInMinutes = 30) {
  if (!isValidMobileNumber(destination)) {
    return {
      channel: 'sms',
      destination,
      status: 'failed',
      provider: 'twilio-sms',
      detail: 'No valid mobile number available for delivery.',
    };
  }

  if (!twilioClient || !TWILIO_PHONE_NUMBER) {
    return {
      channel: 'sms',
      destination,
      status: 'failed',
      provider: 'twilio-sms',
      detail: 'Twilio SMS provider not configured.',
    };
  }

  try {
    await twilioClient.messages.create({
      to: destination,
      from: TWILIO_PHONE_NUMBER,
      body: `NET360 reset token: ${token}. Expires in ${expiresInMinutes} minutes.`,
    });

    return {
      channel: 'sms',
      destination,
      status: 'sent',
      provider: 'twilio-sms',
      detail: 'Recovery token sent.',
    };
  } catch (error) {
    return {
      channel: 'sms',
      destination,
      status: 'failed',
      provider: 'twilio-sms',
      detail: error instanceof Error ? error.message : 'SMS provider error.',
    };
  }
}

async function sendRecoveryWhatsApp(destination, token, expiresInMinutes = 30) {
  if (!isValidMobileNumber(destination)) {
    return {
      channel: 'whatsapp',
      destination,
      status: 'failed',
      provider: 'twilio-whatsapp',
      detail: 'No valid mobile number available for delivery.',
    };
  }

  if (!twilioClient || !TWILIO_WHATSAPP_FROM) {
    return {
      channel: 'whatsapp',
      destination,
      status: 'failed',
      provider: 'twilio-whatsapp',
      detail: 'Twilio WhatsApp provider not configured.',
    };
  }

  const to = destination.startsWith('whatsapp:') ? destination : `whatsapp:${destination}`;

  try {
    await twilioClient.messages.create({
      to,
      from: TWILIO_WHATSAPP_FROM,
      body: `NET360 reset token: ${token}. Expires in ${expiresInMinutes} minutes.`,
    });

    return {
      channel: 'whatsapp',
      destination,
      status: 'sent',
      provider: 'twilio-whatsapp',
      detail: 'Recovery token sent.',
    };
  } catch (error) {
    return {
      channel: 'whatsapp',
      destination,
      status: 'failed',
      provider: 'twilio-whatsapp',
      detail: error instanceof Error ? error.message : 'WhatsApp provider error.',
    };
  }
}

function normalizePaymentProof(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Payment proof file is required.');
  }

  const name = sanitizePlainText(input.name || '', 120);
  const dataUrl = String(input.dataUrl || '').trim();
  const parsed = parseDataUrl(dataUrl);
  if (!name || !parsed?.buffer?.length) {
    throw new Error('Payment proof must include a valid file name and file data.');
  }

  const providedMime = normalizePaymentProofMime(input.mimeType || '');
  const parsedMime = normalizePaymentProofMime(parsed.mimeType || '');
  const inferredMime = inferPaymentProofMimeFromName(name);
  const mimeType = [providedMime, parsedMime, inferredMime].find((candidate) => PAYMENT_PROOF_ALLOWED_MIME_TYPES.has(candidate));
  if (!PAYMENT_PROOF_ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Payment proof must be JPG, PNG, or PDF.');
  }

  const size = Number(input.size || parsed.buffer.length || 0);
  if (!size || size > PAYMENT_PROOF_MAX_BYTES) {
    throw new Error('Payment proof must be up to 5MB.');
  }

  return {
    name,
    mimeType,
    size,
    dataUrl,
  };
}

function normalizeConfigKey(value) {
  return String(value || '').trim().toUpperCase();
}

function isValidConfigKey(value) {
  return /^[A-Z][A-Z0-9_]{1,79}$/.test(String(value || ''));
}

function encryptConfigValue(plainText) {
  if (!CONFIG_CRYPTO_KEY) {
    throw new Error('CONFIG_ENCRYPTION_KEY is missing on server.');
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', CONFIG_CRYPTO_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText || ''), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptConfigValue(cipherText) {
  if (!CONFIG_CRYPTO_KEY) {
    throw new Error('CONFIG_ENCRYPTION_KEY is missing on server.');
  }

  const raw = String(cipherText || '');
  const parts = raw.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted config payload.');
  }

  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const data = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', CONFIG_CRYPTO_KEY, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}

function maskConfigValue(value) {
  const text = String(value || '');
  if (!text) return '';
  if (text.length <= 4) return '*'.repeat(text.length);
  return `${text.slice(0, 2)}${'*'.repeat(Math.max(4, text.length - 4))}${text.slice(-2)}`;
}

async function readRuntimeConfigMap(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && runtimeConfigCache.fetchedAt > 0 && (now - runtimeConfigCache.fetchedAt) < RUNTIME_CONFIG_CACHE_MS) {
    return runtimeConfigCache.valueByKey;
  }

  const rows = await RuntimeConfigModel.find({}).select('key encryptedValue').lean();
  const next = new Map();
  for (const row of rows) {
    const key = normalizeConfigKey(row?.key || '');
    if (!key || !row?.encryptedValue) continue;
    try {
      next.set(key, decryptConfigValue(row.encryptedValue));
    } catch {
      // Ignore broken encrypted entries to keep app running.
    }
  }

  runtimeConfigCache.valueByKey = next;
  runtimeConfigCache.fetchedAt = now;
  return next;
}

function clearRuntimeConfigCache() {
  runtimeConfigCache.valueByKey = new Map();
  runtimeConfigCache.fetchedAt = 0;
}

async function getRuntimeConfigValue(key, fallback = '') {
  const normalized = normalizeConfigKey(key);
  if (!normalized) return fallback;
  const map = await readRuntimeConfigMap(false);
  if (map.has(normalized)) return String(map.get(normalized) || '');
  return fallback;
}

async function getOpenAiRuntimeSettings() {
  const runtimeModel = await getRuntimeConfigValue('MODEL_PROVIDER_MODEL', '');
  const runtimeOpenAiModel = await getRuntimeConfigValue('OPENAI_MODEL', '');
  const runtimeProviderKey = await getRuntimeConfigValue('MODEL_PROVIDER_API_KEY', '');
  const runtimeOpenAiKey = await getRuntimeConfigValue('OPENAI_API_KEY', '');

  const model = runtimeModel || runtimeOpenAiModel || OPENAI_MODEL;
  const apiKey = runtimeProviderKey || runtimeOpenAiKey || MODEL_PROVIDER_KEY;
  const keySource = runtimeProviderKey
    ? 'MODEL_PROVIDER_API_KEY'
    : runtimeOpenAiKey
      ? 'OPENAI_API_KEY'
      : process.env.MODEL_PROVIDER_API_KEY
        ? 'MODEL_PROVIDER_API_KEY'
        : process.env.OPENAI_API_KEY
          ? 'OPENAI_API_KEY'
          : 'missing';

  return { model, apiKey, keySource };
}

async function getOpenAiClientContext() {
  const settings = await getOpenAiRuntimeSettings();
  return {
    model: settings.model,
    keySource: settings.keySource,
    client: settings.apiKey ? new OpenAI({ apiKey: settings.apiKey }) : null,
  };
}

function classifyOpenAiError(error) {
  const status = Number(error?.status || error?.statusCode || 0) || undefined;
  const code = String(error?.code || error?.error?.code || '').trim();
  const type = String(error?.type || error?.error?.type || '').trim();
  const message = String(error?.message || 'OpenAI request failed.').trim();
  const lowered = `${code} ${type} ${message}`.toLowerCase();

  if (status === 401 || lowered.includes('invalid_api_key') || lowered.includes('incorrect api key') || lowered.includes('authentication')) {
    return {
      category: 'auth',
      status: 401,
      code: code || 'invalid_api_key',
      message: 'OpenAI authentication failed. Verify OPENAI_API_KEY on the backend .env/runtime config.',
      detail: message,
    };
  }

  if (status === 429 || lowered.includes('insufficient_quota') || lowered.includes('quota') || lowered.includes('rate limit')) {
    return {
      category: 'quota',
      status: 429,
      code: code || 'insufficient_quota',
      message: 'OpenAI quota/rate limit reached. Check billing, quota limits, and retry policy.',
      detail: message,
    };
  }

  return {
    category: 'unknown',
    status: status || 502,
    code: code || undefined,
    message: 'OpenAI connection failed. Check API key, model, and network connectivity.',
    detail: message,
  };
}

async function runOpenAiConnectionProbe(reason = 'runtime-check') {
  const openAiContext = await getOpenAiClientContext();
  const configured = Boolean(openAiContext.client);
  const keySource = openAiContext.keySource;
  const model = String(openAiContext.model || OPENAI_MODEL || 'gpt-4o-mini').trim() || 'gpt-4o-mini';

  if (!configured) {
    return {
      ok: false,
      configured: false,
      keySource,
      model,
      category: 'missing-key',
      status: 503,
      message: 'OpenAI API key is missing. Set process.env.OPENAI_API_KEY (or MODEL_PROVIDER_API_KEY) on the backend.',
      detail: 'No OpenAI API key is currently loaded from runtime config or environment variables.',
      checkedAt: new Date().toISOString(),
      reason,
    };
  }

  try {
    await openAiContext.client.chat.completions.create({
      model,
      temperature: 0,
      max_tokens: 5,
      messages: [
        { role: 'system', content: 'Respond with one short token: ok' },
        { role: 'user', content: 'ping' },
      ],
    });

    return {
      ok: true,
      configured: true,
      keySource,
      model,
      category: 'ok',
      status: 200,
      message: 'OpenAI API key loaded and API connection successful.',
      detail: 'Probe request completed successfully.',
      checkedAt: new Date().toISOString(),
      reason,
    };
  } catch (error) {
    const classified = classifyOpenAiError(error);
    return {
      ok: false,
      configured: true,
      keySource,
      model,
      category: classified.category,
      status: classified.status,
      code: classified.code,
      message: classified.message,
      detail: classified.detail,
      checkedAt: new Date().toISOString(),
      reason,
    };
  }
}

function adminGetProcessEnvValue(key) {
  const k = normalizeConfigKey(key);
  if (k === 'MONGODB_URI') {
    return String(process.env.MONGODB_URI || process.env.DATABASE_URL || process.env.MONGO_URI || '').trim();
  }
  return String(process.env[k] || '').trim();
}

function adminResolveEffectiveValueSource(key, runtimeMap) {
  const k = normalizeConfigKey(key);
  const fromRuntime = runtimeMap.get(k);
  if (fromRuntime != null && String(fromRuntime).trim()) {
    return { source: 'runtime', value: String(fromRuntime).trim() };
  }
  const fromEnv = adminGetProcessEnvValue(k);
  if (fromEnv) return { source: 'environment', value: fromEnv };
  return { source: 'none', value: '' };
}

function buildAdminInfraHealthSnapshot() {
  const mongoUriConfigured = Boolean(MONGODB_URI);
  const mongoConnected = mongoose.connection.readyState === 1;
  let mongoStatus = 'ok';
  let mongoDetail = 'Driver connected';
  if (!mongoUriConfigured) {
    mongoStatus = 'error';
    mongoDetail = 'Set MONGODB_URI, DATABASE_URL, or MONGO_URI';
  } else if (!mongoConnected) {
    mongoStatus = 'warning';
    mongoDetail = 'URI configured; driver not connected yet';
  }

  const firebaseMissing = getMissingFirebaseAdminEnvVars();
  const firebaseStatus = firebaseAdminAuth ? 'ok' : 'error';
  const firebaseDetail = firebaseAdminAuth
    ? 'Admin SDK initialized (Application Default Credentials)'
    : firebaseMissing.length
      ? `Missing: ${firebaseMissing.join(', ')}`
      : 'Admin SDK not initialized';

  let jwtStatus = 'ok';
  let jwtDetail = 'Access and refresh secrets look usable';
  if (IS_PRODUCTION) {
    if (!JWT_SECRET_RAW) {
      jwtStatus = 'error';
      jwtDetail = 'JWT_SECRET is required in production';
    } else if (!JWT_REFRESH_SECRET_RAW) {
      jwtStatus = 'error';
      jwtDetail = 'JWT_REFRESH_SECRET is required in production';
    } else if (JWT_SECRET_RAW.length < 32) {
      jwtStatus = 'warning';
      jwtDetail = 'Prefer JWT_SECRET with at least 32 random characters';
    }
  } else {
    if (!JWT_SECRET_RAW) {
      jwtStatus = 'warning';
      jwtDetail = 'Using development access-token secret fallback';
    }
    if (!JWT_REFRESH_SECRET_RAW) {
      jwtStatus = 'warning';
      jwtDetail = !JWT_SECRET_RAW ? jwtDetail : 'Refresh tokens use development fallback';
    }
  }

  const cryptoStatus = CONFIG_CRYPTO_KEY ? 'ok' : 'error';
  const cryptoDetail = CONFIG_CRYPTO_KEY
    ? 'Runtime secrets can be encrypted (CONFIG_ENCRYPTION_KEY / JWT fallback)'
    : 'Set strong CONFIG_ENCRYPTION_KEY so admin secure config can persist';

  return {
    items: [
      { id: 'mongodb', label: 'MongoDB', status: mongoStatus, detail: mongoDetail, sourceLabel: mongoUriConfigured ? 'Environment' : 'None' },
      { id: 'firebase-admin', label: 'Firebase Admin', status: firebaseStatus, detail: firebaseDetail, sourceLabel: firebaseAdminAuth ? 'FIREBASE_SERVICE_ACCOUNT_*' : 'None' },
      { id: 'jwt', label: 'JWT (access + refresh)', status: jwtStatus, detail: jwtDetail, sourceLabel: JWT_SECRET_RAW && JWT_REFRESH_SECRET_RAW ? 'Environment' : 'Partial / fallback' },
      { id: 'runtime-config', label: 'Secure config crypto', status: cryptoStatus, detail: cryptoDetail, sourceLabel: CONFIG_CRYPTO_KEY ? 'Environment' : 'None' },
    ],
  };
}

async function buildAdminConfigurationListPayload(rows, liveVerify) {
  const runtimeMap = await readRuntimeConfigMap(false);
  const aiSettings = await getOpenAiRuntimeSettings();
  const openAiProbe = liveVerify ? await runOpenAiConnectionProbe('admin-config-list-verify') : null;
  const infraSnapshot = buildAdminInfraHealthSnapshot();

  const variables = rows.map((item) => {
    const key = normalizeConfigKey(item.key || '');
    let valuePreview = '';
    let decryptionFailed = false;
    try {
      const plain = decryptConfigValue(item.encryptedValue || '');
      valuePreview = item.isSecret ? maskConfigValue(plain) : String(plain || '').slice(0, 120);
    } catch {
      decryptionFailed = true;
      valuePreview = '[decryption-error]';
    }

    const eff = adminResolveEffectiveValueSource(key, runtimeMap);

    let status = 'neutral';
    let statusLabel = 'Stored';
    let statusDetail = eff.source === 'runtime'
      ? 'Value resolved from encrypted runtime store.'
      : eff.source === 'environment'
        ? 'Fallback: environment variable (no runtime override or empty row).'
        : 'No value found in runtime map or env for this key.';

    if (decryptionFailed) {
      status = 'error';
      statusLabel = 'Decrypt error';
      statusDetail = 'Stored ciphertext is unreadable. Re-save the value or align CONFIG_ENCRYPTION_KEY with the key that encrypted it.';
    } else if (key === 'OPENAI_API_KEY' || key === 'MODEL_PROVIDER_API_KEY') {
      const active = aiSettings.keySource === key;
      const missing = aiSettings.keySource === 'missing';

      if (missing) {
        status = 'error';
        statusLabel = 'No AI key';
        statusDetail = 'Set OPENAI_API_KEY or MODEL_PROVIDER_API_KEY in secure config or environment.';
      } else if (!active) {
        status = 'warning';
        statusLabel = 'Not active';
        statusDetail = `Application resolves ${aiSettings.keySource} first.`;
      } else if (liveVerify && openAiProbe) {
        if (openAiProbe.ok) {
          status = 'ok';
          statusLabel = 'API reachable';
          statusDetail = openAiProbe.detail || openAiProbe.message || 'Live probe succeeded.';
        } else {
          status = 'error';
          statusLabel = openAiProbe.category === 'missing-key' ? 'Missing' : openAiProbe.category === 'auth' ? 'Auth failed' : 'Probe failed';
          statusDetail = openAiProbe.detail || openAiProbe.message || 'OpenAI live check failed.';
        }
      } else {
        status = 'neutral';
        statusLabel = 'Active (unverified)';
        statusDetail = 'Click â€œRefresh Listâ€ to run a live OpenAI probe.';
      }
    } else if (key === 'OPENAI_MODEL' || key === 'MODEL_PROVIDER_MODEL') {
      if (eff.source === 'none') {
        status = 'warning';
        statusLabel = 'Empty';
        statusDetail = 'Model not set for this key.';
      } else {
        status = 'ok';
        statusLabel = 'Configured';
        statusDetail = `Effective model: ${String(aiSettings.model || '').trim() || 'gpt-4o-mini (default)'}.`;
      }
    } else if (eff.source === 'none') {
      status = 'warning';
      statusLabel = 'Empty';
      statusDetail = 'No runtime or environment value for this key.';
    } else {
      status = 'ok';
      statusLabel = 'Stored';
      statusDetail = eff.source === 'runtime'
        ? 'Loaded from encrypted admin configuration.'
        : 'Environment variable provides this value.';
    }

    return {
      key,
      isSecret: Boolean(item.isSecret),
      description: String(item.description || ''),
      updatedByEmail: String(item.updatedByEmail || ''),
      updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : null,
      valuePreview,
      effectiveSource: eff.source,
      status,
      statusLabel,
      statusDetail,
    };
  });

  return {
    variables,
    infraSnapshot,
    verification: {
      live: Boolean(liveVerify),
      checkedAt: liveVerify && openAiProbe ? openAiProbe.checkedAt : null,
      openaiOk: liveVerify && openAiProbe ? openAiProbe.ok : null,
      openaiKeySource: aiSettings.keySource,
    },
  };
}

function redactSecretsInLogMessage(message) {
  return String(message || '')
    .replace(/\bsk-[a-zA-Z0-9_*-]{14,}\b/g, 'sk-[redacted]')
    .replace(/sk-proj-[^\s.,;)]+/g, 'sk-proj-[redacted]');
}

function logOpenAiProbeStatus(probeResult) {
  if (probeResult.ok) {
    console.log(`[openai] API key loaded successfully (source: ${probeResult.keySource}).`);
    console.log(`[openai] API connection successful (model: ${probeResult.model}).`);
    return;
  }

  if (probeResult.category === 'missing-key') {
    console.error('[openai] API key missing or not loaded. Set OPENAI_API_KEY (or MODEL_PROVIDER_API_KEY) in backend env/runtime config.');
    return;
  }

  if (probeResult.category === 'auth') {
    console.error(`[openai] Authentication error: ${redactSecretsInLogMessage(probeResult.detail)}`);
    return;
  }

  if (probeResult.category === 'quota') {
    console.error(`[openai] Quota/rate-limit error: ${redactSecretsInLogMessage(probeResult.detail)}`);
    return;
  }

  console.error(`[openai] Connection error: ${redactSecretsInLogMessage(probeResult.detail)}`);
}

function buildSafeDownloadName(rawName, fallback = 'payment-proof') {
  const base = String(rawName || '').trim() || fallback;
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

function streamPaymentProofFromDataUrl(res, paymentProof = {}, fallbackName = 'payment-proof') {
  const parsed = parseDataUrl(paymentProof.dataUrl || '');
  if (!parsed?.buffer || !parsed.buffer.length) return false;

  const fileName = buildSafeDownloadName(paymentProof.name, fallbackName);
  const mimeType = String(paymentProof.mimeType || parsed.mimeType || 'application/octet-stream').trim().toLowerCase();
  const download = String(res.req?.query?.download || '') === '1';
  const disposition = download ? 'attachment' : 'inline';

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', String(parsed.buffer.length));
  res.setHeader('Content-Disposition', `${disposition}; filename="${fileName}"`);
  res.send(parsed.buffer);
  return true;
}

function serializeSignupRequest(item) {
  return {
    id: String(item._id),
    email: item.email,
    firstName: item.firstName || '',
    lastName: item.lastName || '',
    mobileNumber: item.mobileNumber || '',
    paymentMethod: normalizePaymentMethod(item.paymentMethod),
    paymentTransactionId: item.paymentTransactionId,
    paymentProof: {
      name: String(item.paymentProof?.name || ''),
      mimeType: String(item.paymentProof?.mimeType || ''),
      size: Number(item.paymentProof?.size || 0),
      dataUrl: String(item.paymentProof?.dataUrl || ''),
    },
    contactMethod: 'in_app',
    contactValue: String(item.mobileNumber || ''),
    status: item.status,
    notes: item.notes || '',
    reviewedAt: item.reviewedAt ? new Date(item.reviewedAt).toISOString() : null,
    reviewedByEmail: item.reviewedByEmail || '',
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
  };
}

function serializePremiumSubscriptionRequest(item, planName = '') {
  return {
    id: String(item._id),
    userId: String(item.userId || ''),
    email: item.email,
    mobileNumber: item.mobileNumber || '',
    planId: String(item.planId || ''),
    planName,
    paymentMethod: normalizePaymentMethod(item.paymentMethod),
    paymentTransactionId: item.paymentTransactionId,
    paymentProof: {
      name: String(item.paymentProof?.name || ''),
      mimeType: String(item.paymentProof?.mimeType || ''),
      size: Number(item.paymentProof?.size || 0),
      dataUrl: String(item.paymentProof?.dataUrl || ''),
    },
    contactMethod: 'in_app',
    contactValue: String(item.mobileNumber || ''),
    status: String(item.status || 'pending'),
    notes: String(item.notes || ''),
    reviewedAt: item.reviewedAt ? new Date(item.reviewedAt).toISOString() : null,
    reviewedByEmail: String(item.reviewedByEmail || ''),
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
  };
}

function sanitizeDeviceId(value) {
  const cleaned = String(value || '').trim();
  if (cleaned) return cleaned.slice(0, 200);
  return `ua:${hashToken(String(value || '')).slice(0, 16)}`;
}

/** Safe log line for emails (PII). */
function redactEmailForLog(email) {
  const e = String(email || '').trim().toLowerCase();
  const at = e.indexOf('@');
  if (at < 1) return '(redacted)';
  return `${e.slice(0, 1)}***${e.slice(at)}`;
}

/** Stable short fingerprint for deviceId / UA-derived ids in logs (not reversible). */
function authDeviceFingerprint(value) {
  const s = String(value || '').trim();
  if (!s) return 'empty';
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 16);
}

function inferSessionPlatform(deviceId, userAgent) {
  const src = `${String(deviceId || '')} ${String(userAgent || '')}`.toLowerCase();
  if (src.includes('android')) return 'android';
  if (src.includes('iphone') || src.includes('ipad') || src.includes('ios')) return 'ios';
  return 'web';
}

/** When true, keep 409 ACTIVE_SESSION_ELSEWHERE unless client sends forceLogin/forceLogoutOtherDevice. Default: true. */
function shouldRequireDeviceLoginConfirmation() {
  const raw = String(process.env.REQUIRE_CONFIRM_FOR_DEVICE_LOGIN || '').toLowerCase().trim();
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  return true;
}

function generateSignupTokenCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < 8; i += 1) {
    token += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return token;
}

function generatePremiumTokenCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const parts = [];
  for (let block = 0; block < 3; block += 1) {
    let token = '';
    for (let i = 0; i < 4; i += 1) {
      token += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    parts.push(token);
  }
  return `PREM-${parts.join('-')}`;
}

function defaultPreferences() {
  return {
    emailNotifications: true,
    dailyReminders: true,
    performanceReports: true,
    contentUpdates: true,
    notificationPreferences: {},
  };
}

function queueWelcomeEmail(user) {
  if (!user || user.welcomeEmailSent !== false || (user.role || 'student') === 'admin') return;
  void sendWelcomeEmailOnce(user).catch((error) => {
    console.warn('[email] welcome email failed:', error instanceof Error ? error.message : 'unknown');
  });
}

function defaultProgress() {
  return {
    questionsSolved: 0,
    testsCompleted: 0,
    averageScore: 0,
    completedTests: [],
    scores: [],
    studyHours: 0,
    weakTopics: [],
    practiceHistory: [],
    analytics: {
      weeklyProgress: [],
      accuracyTrend: [],
      subjectInsights: [],
      averageSecondsPerQuestion: 0,
      adaptiveProfile: {
        level: 'balanced',
        strengths: [],
        weaknesses: [],
      },
    },
    studyPlan: null,
  };
}

function defaultSubscription() {
  return {
    status: 'inactive',
    planId: '',
    billingCycle: '',
    startedAt: null,
    expiresAt: null,
    paymentReference: '',
    lastActivatedAt: null,
    hasUsedTrial: false,
    trialStartedAt: null,
    trialEndsAt: null,
    paymentGateway: '',
    lastPaymentAt: null,
  };
}

function toPlainRecord(value) {
  if (!value || typeof value !== 'object') return {};
  if (typeof value.toObject === 'function') {
    return value.toObject();
  }
  if (value._doc && typeof value._doc === 'object') {
    return value._doc;
  }
  return value;
}

function normalizeSubscription(user) {
  const plainUser = toPlainRecord(user);
  const userSubscription = plainUser.subscription
    || (typeof user?.get === 'function' ? user.get('subscription') : null)
    || user?.subscription
    || {};
  const plainSubscription = toPlainRecord(userSubscription);

  return {
    ...defaultSubscription(),
    ...plainSubscription,
  };
}

function resolveSubscriptionPlan(planId) {
  return SUBSCRIPTION_PLANS[String(planId || '').trim()] || null;
}

function isSubscriptionActive(subscription) {
  if (!subscription || subscription.status !== 'active') return false;
  if (!subscription.expiresAt) return false;
  return new Date(subscription.expiresAt).getTime() > Date.now();
}

const ADMIN_SUBSCRIPTION_MONGO_MAX_MS = 10_000;
const ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS = 12_000;
const ADMIN_SUBSCRIPTION_ROUTE_TIMEOUT_MS = 25_000;

function logAdminSubscriptionRoute(routeTag, event, details = {}) {
  const payload = {
    ts: new Date().toISOString(),
    route: routeTag,
    event,
    ...details,
  };
  if (event === 'failure' || event === 'timeout') {
    console.error(JSON.stringify(payload));
  } else {
    console.log(JSON.stringify(payload));
  }
}

async function withAdminSubscriptionTimeout(stepLabel, run, timeoutMs, fallback) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(run),
      new Promise((resolve) => {
        timer = setTimeout(() => {
          console.warn(`[admin-subscriptions] ${stepLabel} timed out after ${timeoutMs}ms`);
          resolve(typeof fallback === 'function' ? fallback() : fallback);
        }, timeoutMs);
      }),
    ]);
  } catch (error) {
    console.warn(`[admin-subscriptions] ${stepLabel} failed:`, error?.message || error);
    return typeof fallback === 'function' ? fallback(error) : fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function safeAdminSubscriptionCount(model, filter, stepLabel) {
  return withAdminSubscriptionTimeout(
    stepLabel,
    () => model.countDocuments(filter).maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS),
    ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
    0,
  );
}

function createAdminSubscriptionRouteGuard(res, routeTag, fallbackFactory) {
  const startedAt = Date.now();
  let responded = false;
  logAdminSubscriptionRoute(routeTag, 'entry');

  const routeTimer = setTimeout(() => {
    if (responded || res.headersSent) return;
    logAdminSubscriptionRoute(routeTag, 'timeout', {
      durationMs: Date.now() - startedAt,
      reason: 'route_deadline',
    });
    send(200, fallbackFactory('request timed out'));
  }, ADMIN_SUBSCRIPTION_ROUTE_TIMEOUT_MS);

  function send(status, body) {
    if (responded || res.headersSent) return;
    responded = true;
    clearTimeout(routeTimer);
    res.status(status).json(body);
    logAdminSubscriptionRoute(routeTag, 'exit', {
      durationMs: Date.now() - startedAt,
      status,
      warning: body?.warning || null,
    });
  }

  function fail(error, warning = 'temporary backend issue') {
    logAdminSubscriptionRoute(routeTag, 'failure', {
      durationMs: Date.now() - startedAt,
      error: String(error?.message || error || 'unknown'),
    });
    send(200, fallbackFactory(warning));
  }

  return { send, fail, finish: () => clearTimeout(routeTimer) };
}

async function getGlobalAccessGrantSnapshot() {
  try {
    const key = cacheKey('global-access-grants:all');
    const cached = await withAdminSubscriptionTimeout(
      'global-access-grants:cache-get',
      () => cacheGetJson(key),
      3_000,
      null,
    );
    if (cached && typeof cached === 'object') {
      return buildGlobalGrantMap([cached.mentor, cached.preparation]);
    }
    await withAdminSubscriptionTimeout(
      'global-access-grants:finalize-expired',
      () => finalizeExpiredGlobalAccess(GlobalAccessGrantModel),
      ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
      undefined,
    );
    const rows = await withAdminSubscriptionTimeout(
      'global-access-grants:find',
      () => GlobalAccessGrantModel.find({
        accessType: { $in: [ACCESS_TYPES.mentor, ACCESS_TYPES.preparation] },
      }).maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS).lean(),
      ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
      [],
    );
    const map = buildGlobalGrantMap(rows);
    cacheSetJson(key, map, 30).catch(() => {});
    return map;
  } catch (error) {
    console.error('[global-access-grants] snapshot failed:', error);
    return buildGlobalGrantMap([]);
  }
}

async function invalidateGlobalAccessGrantSnapshot() {
  await cacheDel(cacheKey('global-access-grants:all'));
}

function toIsoOrNull(value) {
  if (!value) return null;
  try {
    return new Date(value).toISOString();
  } catch {
    return null;
  }
}

function accessStatusPayload(detail) {
  const normalized = detail || { allowed: false, source: 'none', status: 'inactive' };
  const expiresAtIso = toIsoOrNull(normalized.expiresAt);
  const nowMs = Date.now();
  const expiresMs = expiresAtIso ? new Date(expiresAtIso).getTime() : NaN;
  const hasExpiry = Number.isFinite(expiresMs);
  const remainingMs = hasExpiry ? Math.max(0, expiresMs - nowMs) : 0;
  const remainingDays = hasExpiry ? Math.floor(remainingMs / (24 * 60 * 60 * 1000)) : 0;
  const remainingHours = hasExpiry ? Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)) : 0;
  const isExpired = hasExpiry ? expiresMs <= nowMs : false;
  return {
    allowed: Boolean(normalized.allowed),
    source: String(normalized.source || 'none'),
    status: String(normalized.status || (normalized.allowed ? 'active' : 'inactive')),
    startsAt: toIsoOrNull(normalized.startsAt),
    expiresAt: expiresAtIso,
    durationDays: Number(normalized.durationDays || 0),
    durationValue: Number(normalized.durationValue || 0),
    durationUnit: String(normalized.durationUnit || 'days'),
    remainingDays,
    remainingHours,
    isExpired,
    isGlobal: normalized.source === 'global',
    isManual: normalized.source === 'manual',
    isLegacy: normalized.source === 'legacy',
    legacyAllowed: Boolean(normalized.legacyAllowed),
  };
}

function buildTimelineStatus({
  allowed,
  startsAt,
  expiresAt,
  status,
}, nowMs = Date.now()) {
  const normalizedStatus = String(status || '').toLowerCase();
  const expiryMs = expiresAt ? new Date(expiresAt).getTime() : NaN;
  const hasExpiry = Number.isFinite(expiryMs);
  const remainingMs = hasExpiry ? Math.max(0, expiryMs - nowMs) : 0;
  const remainingDays = hasExpiry ? Math.floor(remainingMs / (24 * 60 * 60 * 1000)) : 0;
  const remainingHours = hasExpiry ? Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)) : 0;
  const isExpired = hasExpiry ? expiryMs <= nowMs : ['expired', 'cancelled', 'revoked'].includes(normalizedStatus);
  const finalStatus = allowed && !isExpired
    ? 'active'
    : isExpired
      ? 'expired'
      : (normalizedStatus || 'inactive');
  return {
    status: finalStatus,
    startsAt: toIsoOrNull(startsAt),
    expiresAt: toIsoOrNull(expiresAt),
    remainingDays,
    remainingHours,
    isExpired,
  };
}

async function resolveEntitlementsForUser(userLike) {
  const userId = String(userLike?._id || '').trim();
  if (userId) {
    await migrateSharedSubscriptionToIndependentPaidServices(UserModel, userId);
    await finalizeExpiredManualAccess(UserModel, userId);
    await finalizeExpiredPaidServices(UserModel, userId);
  }
  const globalMap = await getGlobalAccessGrantSnapshot();
  const now = Date.now();
  // Re-read paidServices after possible migration so entitlement snapshots stay accurate.
  let userForResolve = userLike;
  if (userId) {
    const freshPaid = await UserModel.findById(userId).select('subscription accessControls paidServices role').lean();
    if (freshPaid) userForResolve = freshPaid;
  }
  return {
    ...resolveUserEntitlements(userForResolve, globalMap, now),
    paidServices: resolvePaidServices(userForResolve, globalMap, now),
  };
}

async function ensurePremiumAccess(user, res) {
  const entitlements = await resolveEntitlementsForUser(user);
  const mentorAccess = entitlements?.mentor;
  const subscription = normalizeSubscription(user);
  if (!mentorAccess?.allowed) {
    res.status(402).json({
      error: 'Premium subscription required to access Smart Study Mentor features.',
      code: 'SUBSCRIPTION_REQUIRED',
      subscription,
      mentorAccess: accessStatusPayload(mentorAccess),
      plans: Object.values(SUBSCRIPTION_PLANS),
    });
    return null;
  }

  const plan = resolveSubscriptionPlan(subscription.planId);
  const fallbackPlan = SUBSCRIPTION_PLANS[PREMIUM_CHECKOUT_PLAN_ID];
  const activePlan = plan || fallbackPlan;
  if (!activePlan) {
    res.status(402).json({
      error: 'Your subscription plan is invalid. Please contact support.',
      code: 'PLAN_NOT_FOUND',
      subscription,
      mentorAccess: accessStatusPayload(mentorAccess),
    });
    return null;
  }

  return { subscription, plan: activePlan, mentorAccess: accessStatusPayload(mentorAccess) };
}

function estimateTokenUsage(text) {
  const chars = String(text || '').length;
  return Math.max(80, Math.ceil(chars / 4));
}

function inferSubject(questionText) {
  const text = String(questionText || '').toLowerCase();
  if (/(integration|derivative|matrix|algebra|trigon|vector|equation|limit|function)/.test(text)) return 'Mathematics';
  if (/(force|newton|velocity|acceleration|electric|magnetic|optics|thermo|wave|current)/.test(text)) return 'Physics';
  if (/(mole|reaction|bond|periodic|acid|base|organic|electrochem|hydrocarbon)/.test(text)) return 'Chemistry';
  if (/(grammar|sentence|synonym|antonym|vocabulary|comprehension)/.test(text)) return 'English';
  if (/(cell|genetics|enzyme|reproduction|ecology|respiration)/.test(text)) return 'Biology';
  return 'General';
}

function inferTopic(questionText, subject) {
  const text = String(questionText || '').toLowerCase();
  if (subject === 'Mathematics') {
    if (/integration|integral/.test(text)) return 'Integration';
    if (/derivative|differentiation/.test(text)) return 'Differentiation';
    if (/matrix|determinant/.test(text)) return 'Matrices';
    if (/trigon/.test(text)) return 'Trigonometry';
    return 'Mathematics Core';
  }
  if (subject === 'Physics') {
    if (/newton|force|motion/.test(text)) return 'Mechanics';
    if (/electric|current|voltage/.test(text)) return 'Electricity';
    if (/wave|optics/.test(text)) return 'Waves and Optics';
    return 'Physics Core';
  }
  if (subject === 'Chemistry') {
    if (/organic|hydrocarbon|alkane|alkene/.test(text)) return 'Organic Chemistry';
    if (/equilibrium|mole|stoichiometry/.test(text)) return 'Physical Chemistry';
    return 'Chemistry Core';
  }
  if (subject === 'English') return 'Language Skills';
  if (subject === 'Biology') return 'Biology Core';
  return 'General Problem Solving';
}

function fallbackStructuredSolver(questionText, subject, topic) {
  return {
    conceptExplanation: `This question belongs to ${subject} (${topic}). Start by identifying known values, target variable, and the governing rule/formula before solving.`,
    stepByStepSolution: [
      'Read the question carefully and list what is given and what is required.',
      'Select the correct concept/formula related to the target quantity.',
      'Substitute values with proper units/sign conventions.',
      'Simplify step-by-step and verify each transformation.',
      'Cross-check the result against constraints/options.',
    ],
    finalAnswer: 'Apply the final computed value/result after substitution and simplification.',
    shortestTrick: 'For NET speed, pre-identify the governing formula family and eliminate impossible options before full calculation.',
  };
}

function formatStructuredStudyResponse({ conceptExplanation, steps, finalAnswer, quickTrick }) {
  const stepLines = (steps || []).map((item, index) => `${index + 1}. ${item}`).join('\n');
  return [
    'Concept Explanation',
    conceptExplanation,
    '',
    'Step-by-Step Solution',
    stepLines,
    '',
    'Final Answer',
    finalAnswer,
    '',
    'Quick Trick or Shortcut Method',
    quickTrick,
  ].join('\n');
}

function normalizeStructuredTutorPayload(input, fallback = null) {
  if (!input || typeof input !== 'object') return fallback;

  const conceptExplanation = String(input.conceptExplanation || '').trim();
  const stepByStepSolution = Array.isArray(input.stepByStepSolution)
    ? input.stepByStepSolution.map((item) => String(item || '').trim()).filter(Boolean)
    : [];
  const finalAnswer = String(input.finalAnswer || '').trim();
  const shortestTrick = String(input.shortestTrick || '').trim();

  if (!conceptExplanation || !stepByStepSolution.length || !finalAnswer || !shortestTrick) {
    return fallback;
  }

  return {
    conceptExplanation,
    stepByStepSolution,
    finalAnswer,
    shortestTrick,
  };
}

function normalizeComparableText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeSentenceList(values, maxItems = 7) {
  const seen = new Set();
  const normalized = [];

  for (const value of values || []) {
    const text = String(value || '').trim();
    if (!text) continue;
    const comparable = normalizeComparableText(text);
    if (!comparable || seen.has(comparable)) continue;
    seen.add(comparable);
    normalized.push(text);
    if (normalized.length >= maxItems) break;
  }

  return normalized;
}

function tightenStructuredTutorAnswer(input, fallback = null) {
  const normalized = normalizeStructuredTutorPayload(input, fallback);
  if (!normalized) return fallback;

  const cleanConcept = normalized.conceptExplanation
    .replace(/\s+/g, ' ')
    .replace(/\b(step\s*by\s*step|step-by-step solution)\b[:\-]?/gi, '')
    .trim();

  const cleanSteps = dedupeSentenceList(
    normalized.stepByStepSolution
      .map((step) => step.replace(/^\d+[.)-]?\s*/, '').trim())
      .filter(Boolean),
    6,
  );

  const cleanFinalAnswer = normalized.finalAnswer.replace(/\s+/g, ' ').trim();
  const cleanShortestTrick = normalized.shortestTrick.replace(/\s+/g, ' ').trim();

  if (!cleanConcept || !cleanSteps.length || !cleanFinalAnswer || !cleanShortestTrick) {
    return fallback;
  }

  return {
    conceptExplanation: cleanConcept,
    stepByStepSolution: cleanSteps,
    finalAnswer: cleanFinalAnswer,
    shortestTrick: cleanShortestTrick,
  };
}

function splitLinesToBullets(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseStructuredAnswerSections(answerText) {
  const text = String(answerText || '').trim();
  if (!text) {
    return {
      conceptExplanation: '',
      stepByStepSolution: [],
      finalAnswer: '',
      shortestTrick: '',
    };
  }

  const headingIndexes = [
    { key: 'concept', label: 'Concept Explanation' },
    { key: 'steps', label: 'Step-by-Step Solution' },
    { key: 'final', label: 'Final Answer' },
    { key: 'trick', label: 'Quick Trick or Shortcut Method' },
  ].map((item) => ({
    ...item,
    index: text.toLowerCase().indexOf(item.label.toLowerCase()),
  }));

  const valid = headingIndexes.filter((item) => item.index >= 0).sort((a, b) => a.index - b.index);

  if (valid.length < 2) {
    return {
      conceptExplanation: text,
      stepByStepSolution: [],
      finalAnswer: '',
      shortestTrick: '',
    };
  }

  const values = {
    concept: '',
    steps: '',
    final: '',
    trick: '',
  };

  valid.forEach((entry, idx) => {
    const next = valid[idx + 1];
    const start = entry.index + entry.label.length;
    const end = next ? next.index : text.length;
    values[entry.key] = text.slice(start, end).trim();
  });

  const cleanedSteps = splitLinesToBullets(values.steps).map((line) => line.replace(/^\d+[.)-]?\s*/, '').trim()).filter(Boolean);

  return {
    conceptExplanation: values.concept || text,
    stepByStepSolution: cleanedSteps,
    finalAnswer: values.final,
    shortestTrick: values.trick,
  };
}

function normalizePdfText(value) {
  return String(value || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2022]/g, '-')
    .replace(/[\u00D7]/g, 'x')
    .replace(/[\u00F7]/g, '/')
    .replace(/[\u2264]/g, '<=')
    .replace(/[\u2265]/g, '>=')
    .replace(/[\u221A]/g, 'sqrt')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildStructuredDocumentPdfBuffer({ title, subtitle = '', sections = [] }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 54, right: 54 } });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(21).fillColor('#1e3a8a').text(normalizePdfText(title || 'NET360 Export'), {
      align: 'left',
    });

    if (subtitle) {
      doc.moveDown(0.2);
      doc.font('Helvetica').fontSize(10).fillColor('#475569').text(normalizePdfText(subtitle), { align: 'left' });
    }

    doc.moveDown(0.9);

    sections.forEach((section, sectionIndex) => {
      const heading = normalizePdfText(section?.heading || `Section ${sectionIndex + 1}`);
      const lines = Array.isArray(section?.lines) ? section.lines : [];

      doc.font('Helvetica-Bold').fontSize(14).fillColor('#0f172a').text(heading, { underline: false });
      doc.moveDown(0.25);

      if (!lines.length) {
        doc.font('Helvetica-Oblique').fontSize(11).fillColor('#64748b').text('No content available.');
      } else {
        lines.forEach((line) => {
          const cleanLine = normalizePdfText(line || '');
          doc.font('Helvetica').fontSize(11).fillColor('#1f2937').text(`- ${cleanLine}`, {
            paragraphGap: 6,
            indent: 12,
          });
        });
      }

      doc.moveDown(0.65);
    });

    doc.end();
  });
}

async function buildStructuredWordBuffer({ title, subtitle = '', sections = [] }) {
  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: String(title || 'NET360 Export'),
            heading: HeadingLevel.TITLE,
            spacing: { after: 160 },
          }),
          ...(subtitle
            ? [new Paragraph({
              children: [new TextRun({ text: String(subtitle), color: '475569', size: 20 })],
              spacing: { after: 260 },
              alignment: AlignmentType.LEFT,
            })]
            : []),
          ...sections.flatMap((section, sectionIndex) => {
            const heading = String(section?.heading || `Section ${sectionIndex + 1}`);
            const lines = Array.isArray(section?.lines) ? section.lines : [];

            const children = [
              new Paragraph({
                text: heading,
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 180, after: 120 },
              }),
            ];

            if (!lines.length) {
              children.push(new Paragraph({
                children: [new TextRun({ text: 'No content available.', italics: true, color: '64748b' })],
                spacing: { after: 120 },
              }));
            } else {
              lines.forEach((line) => {
                children.push(new Paragraph({
                  text: String(line || ''),
                  bullet: { level: 0 },
                  spacing: { after: 80 },
                }));
              });
            }

            children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
            return children;
          }),
        ],
      },
    ],
  });

  return Packer.toBuffer(document);
}

function normalizeMentorExportFormat(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (value === 'pdf') return 'pdf';
  if (value === 'word' || value === 'doc' || value === 'docx') return 'word';
  return '';
}

function normalizeMentorExportTool(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (value === 'question-solve' || value === 'doubt-support' || value === 'study-planner') return value;
  return '';
}

function toSentenceList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean);
  }
  return splitLinesToBullets(String(value || ''));
}

function buildMentorExportPayload({ tool, payload, user }) {
  const nowLabel = new Date().toLocaleString();
  const studentName = `${String(user?.firstName || '').trim()} ${String(user?.lastName || '').trim()}`.trim() || 'Student';

  if (tool === 'doubt-support') {
    const question = String(payload?.question || '').trim();
    const answer = String(payload?.answer || '').trim();
    const parsed = normalizeStructuredTutorPayload(payload?.structuredAnswer || {}, null)
      || parseStructuredAnswerSections(answer);

    return {
      title: 'NET360 Doubt Support Export',
      subtitle: `Student: ${studentName} | Generated: ${nowLabel}`,
      sections: [
        { heading: 'Asked Question', lines: [question || 'No question provided.'] },
        { heading: 'Concept Explanation', lines: toSentenceList(parsed.conceptExplanation) },
        { heading: 'Step-by-Step Solution', lines: toSentenceList(parsed.stepByStepSolution) },
        { heading: 'Final Answer', lines: toSentenceList(parsed.finalAnswer) },
        { heading: 'Quick Trick or Shortcut Method', lines: toSentenceList(parsed.shortestTrick) },
      ],
    };
  }

  if (tool === 'question-solve') {
    const questionText = String(payload?.questionText || '').trim();
    const subject = String(payload?.subject || '').trim();
    const topic = String(payload?.topic || '').trim();
    const result = payload?.result || {};
    const structured = normalizeStructuredTutorPayload(result, {
      conceptExplanation: String(result?.conceptExplanation || '').trim(),
      stepByStepSolution: toSentenceList(result?.stepByStepSolution),
      finalAnswer: String(result?.finalAnswer || '').trim(),
      shortestTrick: String(result?.shortestTrick || '').trim(),
    });

    return {
      title: 'NET360 Question Solver Export',
      subtitle: `Student: ${studentName} | Generated: ${nowLabel}`,
      sections: [
        { heading: 'Detected Context', lines: [
          `Subject: ${subject || 'General'}`,
          `Topic: ${topic || 'General'}`,
        ] },
        { heading: 'Question', lines: [questionText || 'No question text provided.'] },
        { heading: 'Concept Explanation', lines: toSentenceList(structured?.conceptExplanation || '') },
        { heading: 'Step-by-Step Solution', lines: toSentenceList(structured?.stepByStepSolution || []) },
        { heading: 'Final Answer', lines: toSentenceList(structured?.finalAnswer || '') },
        { heading: 'Shortest Trick', lines: toSentenceList(structured?.shortestTrick || '') },
      ],
    };
  }

  const plan = payload?.studyPlan || {};
  const weeklyTargets = Array.isArray(plan.weeklyTargets) ? plan.weeklyTargets : [];
  const dailySchedule = Array.isArray(plan.dailySchedule) ? plan.dailySchedule : [];
  const roadmap = Array.isArray(plan.roadmap) ? plan.roadmap : [];

  return {
    title: 'NET360 Study Planner Export',
    subtitle: `Student: ${studentName} | Generated: ${nowLabel}`,
    sections: [
      {
        heading: 'Plan Summary',
        lines: [
          `Target Date: ${String(plan.targetDate || 'Not set')}`,
          `Days Left: ${String(plan.daysLeft || 0)}`,
          `Preparation Level: ${String(plan.preparationLevel || 'Not set')}`,
          `Daily Study Hours: ${String(plan.dailyStudyHours || 0)}`,
          `Weak Subjects: ${Array.isArray(plan.weakSubjects) ? plan.weakSubjects.join(', ') : ''}`,
        ],
      },
      {
        heading: 'Weekly Targets',
        lines: weeklyTargets.map((item, idx) => `Week ${item?.week || idx + 1} (${String(item?.focus || 'Focus')}): ${String(item?.target || '')}`),
      },
      {
        heading: 'Daily Schedule',
        lines: dailySchedule.map((item) => `${String(item?.block || 'Block')}: ${String(item?.durationHours || 0)} hour(s) - ${String(item?.activity || '')}`),
      },
      {
        heading: 'Roadmap',
        lines: roadmap.map((item) => String(item || '').trim()).filter(Boolean),
      },
    ],
  };
}

function userPublic(user) {
  const progress = { ...defaultProgress(), ...(user.progress || {}) };
  const subscription = normalizeSubscription(user);
  const plan = resolveSubscriptionPlan(subscription.planId);
  return {
    id: String(user._id),
    email: user.email,
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    phone: user.phone || '',
    city: user.city || '',
    targetProgram: user.targetProgram || '',
    testSeries: user.testSeries || '',
    sscPercentage: user.sscPercentage || '',
    hsscPercentage: user.hsscPercentage || '',
    testDate: user.testDate || '',
    role: user.role || 'student',
    emailVerified: Boolean(user.emailVerifiedAt) || user.requiresEmailVerification !== true,
    requiresEmailVerification: user.requiresEmailVerification === true,
    authProvider: String(user.authProvider || 'local'),
    authProviderDetail: normalizeAuthProviderDetail(user.authProviderDetail),
    deletionChannel: classifyStudentDeletionChannelSync(user),
    preferences: resolveSharedNotificationPreferences(user.preferences),
    progress,
    subscription: {
      ...subscription,
      isActive: isSubscriptionActive(subscription),
      dailyAiLimit: plan?.dailyAiLimit || 0,
      planName: plan?.name || '',
    },
    test_history: progress.completedTests || [],
    scores: progress.scores || [],
    study_hours: progress.studyHours || 0,
    weak_topics: progress.weakTopics || [],
  };
}

function serializeSession(session) {
  return {
    id: String(session._id),
    userId: String(session.userId),
    subject: session.subject,
    difficulty: session.difficulty,
    topic: session.topic,
    mode: session.mode,
    questionCount: session.questionCount,
    durationMinutes: session.durationMinutes,
    startedAt: new Date(session.startedAt).toISOString(),
    finishedAt: session.finishedAt ? new Date(session.finishedAt).toISOString() : null,
    cancelledAt: session.cancelledAt ? new Date(session.cancelledAt).toISOString() : null,
    cancelReason: String(session.cancelReason || ''),
    cancelTrigger: String(session.cancelTrigger || ''),
    questions: session.questions || [],
  };
}

function serializeIsoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function serializeAttempt(attempt) {
  return {
    id: String(attempt._id),
    sessionId: String(attempt.sessionId || ''),
    userId: String(attempt.userId || ''),
    subject: attempt.subject,
    topic: attempt.topic,
    difficulty: attempt.difficulty,
    mode: attempt.mode,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    wrongAnswers: attempt.wrongAnswers,
    unanswered: attempt.unanswered,
    submittedAnswers: attempt.submittedAnswers,
    durationMinutes: attempt.durationMinutes,
    attemptedAt: serializeIsoDate(attempt.attemptedAt),
    submittedAt: serializeIsoDate(attempt.submittedAt),
    metadata: attempt.metadata || {},
  };
}

function isMongoObjectIdLike(value) {
  if (value == null) return false;
  if (value instanceof mongoose.Types.ObjectId) return true;
  if (typeof value !== 'object') {
    return /^[a-f0-9]{24}$/i.test(String(value).trim());
  }
  try {
    if (typeof value.toHexString === 'function') {
      const hex = String(value.toHexString()).trim();
      return /^[a-f0-9]{24}$/i.test(hex);
    }
  } catch {
    return false;
  }
  const ctor = String(value?.constructor?.name || '');
  if (ctor === 'ObjectId' || ctor === 'ObjectID') {
    const asString = mongoIdToString(value);
    return /^[a-f0-9]{24}$/i.test(asString);
  }
  return false;
}

/**
 * Stable string id for MCQ/session documents.
 * Corrupt Atlas imports can store non-ObjectId `_id` values; `String(plainObject)` becomes "[object Object]"
 * and collapses many questions onto one React/session key — blank/broken MCQ player.
 */
function mongoIdToString(value) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint') {
    const asString = String(value).trim();
    return asString === '[object Object]' ? '' : asString;
  }
  if (typeof value === 'object') {
    if (typeof value.toHexString === 'function') {
      try {
        return String(value.toHexString()).trim();
      } catch {
        /* fall through */
      }
    }
    if (value.$oid) return String(value.$oid).trim();
    if (typeof value.toString === 'function') {
      try {
        const asString = String(value.toString()).trim();
        if (asString && asString !== '[object Object]') return asString;
      } catch {
        /* fall through */
      }
    }
    try {
      const stable = JSON.stringify(value);
      if (stable && stable !== '{}' && stable !== 'null') {
        return `compound-${crypto.createHash('sha1').update(stable).digest('hex').slice(0, 24)}`;
      }
    } catch {
      /* fall through */
    }
  }
  return '';
}

function needsMcqIdRepair(rawId) {
  // Custom string/number _ids (e.g. qm_muscles_easy_002_…) are valid Mongo ids for this dataset.
  if (rawId == null) return false;
  if (typeof rawId === 'string' || typeof rawId === 'number' || typeof rawId === 'bigint') return false;
  if (rawId instanceof mongoose.Types.ObjectId) return false;
  try {
    if (typeof rawId.toHexString === 'function') {
      const hex = String(rawId.toHexString()).trim();
      if (/^[a-f0-9]{24}$/i.test(hex)) return false;
    }
  } catch {
    /* treat as corrupt */
  }
  // Plain objects / broken BSON that serialize to compound-* or empty must be reassigned.
  const asString = mongoIdToString(rawId);
  return !/^[a-f0-9]{24}$/i.test(asString);
}

let lastMcqIdRepair = {
  ranAt: null,
  scanned: 0,
  corruptCandidates: 0,
  repaired: 0,
  error: null,
};

async function repairCorruptMcqDocumentIds() {
  if (!MCQModel?.collection) {
    lastMcqIdRepair = {
      ranAt: new Date().toISOString(),
      scanned: 0,
      corruptCandidates: 0,
      repaired: 0,
      error: 'MCQ collection unavailable',
    };
    return lastMcqIdRepair;
  }
  const { ObjectId } = mongoose.Types;
  let scanned = 0;
  let repaired = 0;
  // Only load _id first so large embedded images do not stall startup repair.
  // Do not pass `timeout: false` — Atlas shared tiers reject noTimeout cursors.
  const cursor = MCQModel.collection.find({}, { projection: { _id: 1 } });
  const corruptIds = [];
  try {
    for await (const doc of cursor) {
      scanned += 1;
      if (!needsMcqIdRepair(doc?._id)) continue;
      corruptIds.push(doc._id);
    }
  } finally {
    if (typeof cursor.close === 'function') {
      await cursor.close().catch(() => undefined);
    }
  }

  console.info('[mcq-repair] candidates', { scanned, corruptCandidates: corruptIds.length });

  for (const rawId of corruptIds) {
    const asString = mongoIdToString(rawId);
    const nextId = new ObjectId();
    let existing = null;
    try {
      existing = await MCQModel.collection.findOne({ _id: rawId });
      if (!existing) continue;
      const { _id: _ignored, ...rest } = existing;
      // Delete first so sparse unique indexes (externalId) do not block the insert.
      const deleted = await MCQModel.collection.findOneAndDelete({ _id: rawId });
      if (!deleted) {
        console.warn('[mcq-repair] skip: could not delete corrupt document', {
          previousString: asString || String(rawId),
        });
        continue;
      }
      await MCQModel.collection.insertOne({ ...rest, _id: nextId });
      repaired += 1;
      console.warn('[mcq-repair] reassigned corrupt _id', {
        previousType: typeof rawId,
        previousCtor: rawId?.constructor?.name || null,
        previousString: asString || String(rawId),
        nextId: String(nextId),
        subject: String(rest.subject || ''),
        chapter: String(rest.chapter || ''),
      });
    } catch (error) {
      console.error('[mcq-repair] failed for document:', error?.message || error);
      try {
        const stillThere = await MCQModel.collection.findOne({ _id: rawId }, { projection: { _id: 1 } });
        if (!stillThere && existing) {
          await MCQModel.collection.insertOne(existing);
          console.warn('[mcq-repair] restored original document after failed reassignment');
        }
      } catch (restoreError) {
        console.error('[mcq-repair] restore also failed:', restoreError?.message || restoreError);
      }
    }
  }

  lastMcqIdRepair = {
    ranAt: new Date().toISOString(),
    scanned,
    corruptCandidates: corruptIds.length,
    repaired,
    error: null,
  };
  console.info('[mcq-repair] complete', { ...lastMcqIdRepair, db: mongoose.connection?.name || null });
  return lastMcqIdRepair;
}

function serializeMcq(item) {
  const chapter = String(item.chapter || item.chapter_id || '').trim();
  const section = String(item.section || item.section_id || '').trim() || String(item.topic || item.topic_id || '').trim();
  const topic = String(item.topic || item.topic_id || '').trim() || section || chapter || 'General';

  const normalizedQuestionImage = item.questionImage
    ? {
      name: String(item.questionImage.name || '').trim(),
      mimeType: String(item.questionImage.mimeType || '').trim().toLowerCase(),
      size: Number(item.questionImage.size || 0),
      dataUrl: String(item.questionImage.dataUrl || '').trim(),
    }
    : normalizeLegacyImageUrlAsFile(item.questionImageUrl || item.question_image_url, 'question-image');

  const mediaOptions = Array.isArray(item.optionMedia) ? item.optionMedia : [];
  const legacyOptions = [item.option_a, item.option_b, item.option_c, item.option_d]
    .map((option) => String(option || '').trim())
    .filter(Boolean);
  const textOptionsRaw = Array.isArray(item.options) ? item.options : (legacyOptions.length ? legacyOptions : []);
  const textOptions = textOptionsRaw.map((option) => {
    if (option == null) return '';
    if (typeof option === 'string' || typeof option === 'number') return String(option).trim();
    if (typeof option === 'object') return String(option.text || option.label || option.value || '').trim();
    return String(option || '').trim();
  });
  const optionCount = Math.max(mediaOptions.length, textOptions.length);
  const normalizedOptionMedia = Array.from({ length: optionCount }, (_unused, index) => {
    const media = mediaOptions[index] && typeof mediaOptions[index] === 'object' ? mediaOptions[index] : {};
    const text = String(media.text || textOptions[index] || '').trim();
    const image = media.image
      ? {
        name: String(media.image.name || '').trim(),
        mimeType: String(media.image.mimeType || '').trim().toLowerCase(),
        size: Number(media.image.size || 0),
        dataUrl: String(media.image.dataUrl || '').trim(),
      }
      : null;
    if (!text && !image) return null;
    return {
      key: String.fromCharCode(65 + index),
      text,
      image,
    };
  }).filter(Boolean);

  const resolvedOptionMedia = normalizedOptionMedia.length
    ? normalizedOptionMedia
    : textOptions.map((text, index) => ({
      key: String.fromCharCode(65 + index),
      text: String(text || '').trim(),
      image: null,
    }));

  const resolvedOptions = resolvedOptionMedia.map((option) => option.text || `[${option.key}]`);

  const explanationText = String(item.explanationText || item.tip || item.explanation || '').trim();
  const explanationImage = item.explanationImage
    ? {
      name: String(item.explanationImage.name || '').trim(),
      mimeType: String(item.explanationImage.mimeType || '').trim().toLowerCase(),
      size: Number(item.explanationImage.size || 0),
      dataUrl: String(item.explanationImage.dataUrl || '').trim(),
    }
    : null;

  const shortTrickText = String(item.shortTrickText || '').trim();
  const shortTrickImage = item.shortTrickImage
    ? {
      name: String(item.shortTrickImage.name || '').trim(),
      mimeType: String(item.shortTrickImage.mimeType || '').trim().toLowerCase(),
      size: Number(item.shortTrickImage.size || 0),
      dataUrl: String(item.shortTrickImage.dataUrl || '').trim(),
    }
    : null;

  const rawAnswer = String(item.answer || item.correct_answer || '').trim();
  const loweredAnswer = rawAnswer.toLowerCase();
  let answerKey = '';
  resolvedOptionMedia.forEach((option) => {
    if (!answerKey && option.text && option.text.trim().toLowerCase() === loweredAnswer) {
      answerKey = option.key;
    }
  });
  if (!answerKey) {
    const direct = rawAnswer.match(/^(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\b|\)|\.|:)?/i);
    if (direct) {
      const token = direct[1];
      const idx = /^\d+$/.test(token) ? Number(token) - 1 : token.toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < resolvedOptionMedia.length) {
        answerKey = resolvedOptionMedia[idx].key;
      }
    }
  }

  const resolvedId = mongoIdToString(item._id)
    || String(item.externalId || '').trim()
    || `mcq-${crypto.createHash('sha1').update(String(item.question || '') + '|' + resolvedOptions.join('|')).digest('hex').slice(0, 24)}`;

  return {
    id: resolvedId,
    externalId: String(item.externalId || '').trim(),
    contentFingerprint: String(item.contentFingerprint || '').trim(),
    subject: canonicalizeSubject(item.subject || item.subject_id),
    part: String(item.part || item.part_id || '').trim(),
    chapter,
    section,
    topic,
    question: String(item.question || item.question_text || '').trim(),
    questionImageUrl: String(item.questionImageUrl || item.question_image_url || '').trim(),
    imageUrl: String(item.imageUrl || item.questionImageUrl || item.question_image_url || '').trim(),
    videoUrl: String(item.videoUrl || '').trim(),
    questionImage: normalizedQuestionImage,
    options: resolvedOptions,
    optionMedia: resolvedOptionMedia,
    answer: String(item.answer || item.correct_answer || '').trim(),
    answerKey,
    tip: String(item.tip || item.explanation || '').trim(),
    explanationText,
    explanationImage,
    shortTrickText,
    shortTrickImage,
    difficulty: String(item.difficulty || item.level || 'Medium').trim(),
  };
}

function practiceBoardFilePayload(questionId, kind, file, legacyUrl, embedFiles) {
  const nested = file && typeof file === 'object' ? file : null;
  const nestedDataUrl = String(nested?.dataUrl || '').trim();
  const fallbackUrl = String(legacyUrl || '').trim();
  const hasStoredFile = Boolean(nested && (nested.name || nestedDataUrl || nested.mimeType));
  if (!hasStoredFile && !fallbackUrl) return null;

  const name = String(nested?.name || `${kind}-image`).trim() || `${kind}-image`;
  let mimeType = String(nested?.mimeType || '').trim().toLowerCase();
  if (!mimeType || mimeType === 'image/*') {
    mimeType = fallbackUrl.startsWith('data:') ? 'application/octet-stream' : 'image/jpeg';
  }
  const size = Number(nested?.size || 0);
  if (embedFiles) {
    return {
      name,
      mimeType,
      size,
      dataUrl: nestedDataUrl || fallbackUrl,
    };
  }

  if (fallbackUrl && !nestedDataUrl && (/^https?:\/\//i.test(fallbackUrl) || fallbackUrl.startsWith('data:'))) {
    return {
      name,
      mimeType: mimeType === 'application/octet-stream' ? 'image/jpeg' : mimeType,
      size,
      dataUrl: fallbackUrl,
    };
  }

  return {
    name,
    mimeType,
    size,
    dataUrl: `/api/practice-board/questions/${questionId}/files/${kind}`,
  };
}

function parsePracticeBoardExcludeIds(query = {}) {
  const raw = [];
  const add = (value) => {
    if (Array.isArray(value)) {
      value.forEach(add);
      return;
    }
    String(value || '')
      .split(',')
      .forEach((part) => {
        const id = String(part || '').trim();
        if (id) raw.push(id);
      });
  };
  add(query.excludeId);
  add(query.excludeIds);

  const unique = [];
  const seen = new Set();
  for (const id of raw) {
    if (!isValidObjectId(id) || seen.has(id)) continue;
    seen.add(id);
    unique.push(new mongoose.Types.ObjectId(id));
    if (unique.length >= 200) break;
  }
  return unique;
}

function practiceBoardUsableQuestionMatch() {
  return {
    $or: [
      { questionText: { $regex: /\S/ } },
      { 'questionFile.dataUrl': { $exists: true, $nin: [null, ''] } },
      { 'questionFile.name': { $exists: true, $nin: [null, ''] } },
      { questionImageUrl: { $exists: true, $nin: [null, ''] } },
    ],
  };
}

async function pickRandomPracticeBoardQuestion(filter) {
  const sampled = await PracticeBoardQuestionModel.aggregate([
    { $match: filter },
    { $sample: { size: 1 } },
    { $project: { _id: 1 } },
  ]);
  const pickedId = sampled[0]?._id;
  if (!pickedId) return null;
  return PracticeBoardQuestionModel.findById(pickedId).select(PRACTICE_BOARD_CLIENT_SELECT).lean();
}

function serializePracticeBoardQuestion(item, options = {}) {
  const embedFiles = options.embedFiles === true;
  const questionId = String(item?._id || item?.id || '').trim();
  return {
    id: questionId,
    subject: String(item.subject || '').toLowerCase(),
    difficulty: String(item.difficulty || 'Medium'),
    questionText: String(item.questionText || '').trim(),
    questionFile: practiceBoardFilePayload(
      questionId,
      'question',
      item.questionFile,
      item.questionImageUrl,
      embedFiles,
    ),
    solutionText: String(item.solutionText || '').trim(),
    solutionFile: practiceBoardFilePayload(
      questionId,
      'solution',
      item.solutionFile,
      item.solutionImageUrl,
      embedFiles,
    ),
  };
}

function sendPracticeBoardStoredFile(res, file, legacyUrl, downloadName) {
  const nestedDataUrl = String(file?.dataUrl || '').trim();
  const fallbackUrl = String(legacyUrl || '').trim();
  const raw = nestedDataUrl || fallbackUrl;
  if (!raw) {
    res.status(404).json({ error: 'Practice board file not found.' });
    return;
  }
  if (/^https?:\/\//i.test(raw)) {
    res.redirect(302, raw);
    return;
  }
  const parsed = parseDataUrl(raw);
  if (!parsed?.buffer) {
    res.status(404).json({ error: 'Practice board file not found.' });
    return;
  }
  const mimeType = String(file?.mimeType || parsed.mimeType || 'application/octet-stream').trim() || 'application/octet-stream';
  const safeName = String(file?.name || downloadName || 'practice-file').replace(/[\r\n"]/g, '');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
  res.send(parsed.buffer);
}

function makeCommunityUsername(user) {
  const first = String(user?.firstName || '').trim();
  const last = String(user?.lastName || '').trim();
  const full = [first, last].filter(Boolean).join(' ').trim();
  if (full) return full;
  const email = String(user?.email || '').trim().toLowerCase();
  if (email.includes('@')) return email.split('@')[0];
  return `student-${String(user?._id || '').slice(-6)}`;
}

const COMMUNITY_ROOM_DEFINITIONS = [
  { id: 'mathematics', title: 'Math Problem Solving', subject: 'mathematics' },
  { id: 'physics', title: 'Physics Concepts', subject: 'physics' },
  { id: 'chemistry', title: 'Chemistry Discussion', subject: 'chemistry' },
  { id: 'biology', title: 'Biology Revision Circle', subject: 'biology' },
  { id: 'english', title: 'English NET Boosters', subject: 'english' },
  { id: 'intelligence', title: 'Intelligence Practice Hub', subject: 'intelligence' },
  { id: 'quantitative-mathematics', title: 'Quantitative Mathematics', subject: 'quantitative mathematics' },
  { id: 'design-aptitude', title: 'Design Aptitude Lab', subject: 'design aptitude' },
  { id: 'past-mcqs', title: 'NET Past MCQs Discussion', subject: 'mixed' },
  { id: 'quick-doubt', title: 'Quick Doubt Help', subject: 'mixed' },
  { id: 'study-motivation', title: 'Study Motivation', subject: 'mixed' },
];

function normalizeSubjectList(values, limit = 8) {
  if (!Array.isArray(values)) return [];
  return values
    .map((item) => String(item || '').trim().toLowerCase())
    .filter(Boolean)
    .slice(0, limit);
}

function normalizeCommunityNetType(value) {
  const raw = String(value || '').trim().toLowerCase();
  const allowed = new Set([
    'net-engineering',
    'net-applied-sciences',
    'net-business-social-sciences',
    'net-architecture',
    'net-natural-sciences',
  ]);
  return allowed.has(raw) ? raw : 'net-engineering';
}

function normalizePreparationLevel(value) {
  const raw = String(value || '').trim().toLowerCase();
  return ['beginner', 'intermediate', 'advanced'].includes(raw) ? raw : 'intermediate';
}

function normalizeStudyTimePreference(value) {
  const raw = String(value || '').trim().toLowerCase();
  return ['morning', 'evening', 'night', 'flexible'].includes(raw) ? raw : 'flexible';
}

function levelRank(level) {
  if (level === 'advanced') return 3;
  if (level === 'intermediate') return 2;
  return 1;
}

function normalizeUsername(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

async function getOrCreateCommunityProfile(user) {
  const existing = await CommunityProfileModel.findOne({ userId: user._id });
  if (existing) return existing;

  const base = normalizeUsername(makeCommunityUsername(user)) || `student-${String(user._id).slice(-6)}`;
  let candidate = base;
  let suffix = 1;
  while (await CommunityProfileModel.findOne({ username: candidate })) {
    suffix += 1;
    candidate = `${base}-${suffix}`.slice(0, 40);
  }

  return CommunityProfileModel.create({
    userId: user._id,
    username: candidate,
    shareProfilePicture: false,
    profilePictureUrl: '',
    favoriteSubjects: [],
    targetNetType: 'net-engineering',
    subjectsNeedHelp: [],
    preparationLevel: 'intermediate',
    studyTimePreference: 'flexible',
    testScoreRange: { min: 0, max: 200 },
    bio: '',
  });
}

function connectionKey(userIdA, userIdB) {
  return [String(userIdA), String(userIdB)].sort().join(':');
}

function normalizeChallengeMode(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (['subject-wise', 'mock', 'adaptive', 'custom'].includes(raw)) return raw;
  return '';
}

function normalizeChallengeType(value) {
  const raw = String(value || '').trim().toLowerCase();
  return raw === 'live' ? 'live' : 'async';
}

function normalizeChallengeDifficulty(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'easy') return 'Easy';
  if (raw === 'hard') return 'Hard';
  return 'Medium';
}

function normalizeChallengeSubject(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (['mathematics', 'physics', 'english', 'biology', 'chemistry'].includes(raw)) return raw;
  return '';
}

function defaultQuizStats() {
  return {
    totalWins: 0,
    totalMatchesPlayed: 0,
    totalChallengesSent: 0,
    totalChallengesAccepted: 0,
    subjectPerformance: [],
  };
}

function ensureQuizStats(profile) {
  const current = profile?.quizStats || {};
  const normalizedRows = Array.isArray(current.subjectPerformance)
    ? current.subjectPerformance.map((row) => ({
      subject: String(row?.subject || '').trim().toLowerCase(),
      matchesPlayed: Number(row?.matchesPlayed || 0),
      wins: Number(row?.wins || 0),
      averageAccuracy: Number(row?.averageAccuracy || 0),
    })).filter((row) => row.subject)
    : [];

  return {
    ...defaultQuizStats(),
    ...current,
    totalWins: Number(current.totalWins || 0),
    totalMatchesPlayed: Number(current.totalMatchesPlayed || 0),
    totalChallengesSent: Number(current.totalChallengesSent || 0),
    totalChallengesAccepted: Number(current.totalChallengesAccepted || 0),
    subjectPerformance: normalizedRows,
  };
}

function formatQuizStatsForPublic(profile) {
  const stats = ensureQuizStats(profile);
  const totalMatchesPlayed = Number(stats.totalMatchesPlayed || 0);
  const totalWins = Number(stats.totalWins || 0);
  const winRate = totalMatchesPlayed > 0 ? Number(((totalWins / totalMatchesPlayed) * 100).toFixed(1)) : 0;
  return {
    totalWins,
    totalMatchesPlayed,
    winRate,
    totalChallengesSent: Number(stats.totalChallengesSent || 0),
    totalChallengesAccepted: Number(stats.totalChallengesAccepted || 0),
    subjectPerformance: stats.subjectPerformance,
  };
}

async function generateQuizChallengeQuestions({ mode, subject, topic, difficulty, questionCount, challengerUser, opponentUser }) {
  const safeCount = clamp(Number(questionCount) || 15, 5, 40);
  const normalizedSubject = normalizeChallengeSubject(subject);
  const normalizedDifficulty = normalizeChallengeDifficulty(difficulty);
  const normalizedTopic = String(topic || '').trim();

  const allowedSubjects = ['mathematics', 'physics', 'english', 'biology', 'chemistry'];
  let pool = [];

  if (mode === 'subject-wise') {
    if (!normalizedSubject) {
      throw new Error('Subject-wise challenge requires a valid subject.');
    }
    const subjectMatcher = buildSubjectMatcher(normalizedSubject);
    pool = await MCQModel.find(subjectMatcher ? { subject: subjectMatcher } : { subject: normalizedSubject }).select(MCQ_SELECT).limit(500).lean();
  } else if (mode === 'custom') {
    const filter = {};
    if (normalizedSubject) {
      const subjectMatcher = buildSubjectMatcher(normalizedSubject);
      if (subjectMatcher) filter.subject = subjectMatcher;
    }
    if (normalizedTopic) filter.topic = containsRegex(normalizedTopic, 80);
    if (normalizedDifficulty) filter.difficulty = normalizedDifficulty;
    pool = await MCQModel.find(filter).select(MCQ_SELECT).limit(500).lean();
  } else if (mode === 'adaptive') {
    const weakTopics = Array.from(new Set([
      ...(challengerUser?.progress?.weakTopics || []).map((item) => String(item || '').toLowerCase()),
      ...(opponentUser?.progress?.weakTopics || []).map((item) => String(item || '').toLowerCase()),
    ])).filter(Boolean);

    const allowedSubjectMatchers = buildSubjectInMatchers(allowedSubjects);
    const basePool = await MCQModel.find({ subject: { $in: allowedSubjectMatchers } }).select(MCQ_SELECT).limit(900).lean();
    const filtered = weakTopics.length
      ? basePool.filter((item) => {
        const itemTopic = String(item.topic || '').toLowerCase();
        const itemSubject = canonicalizeSubject(item.subject);
        return weakTopics.some((weak) => itemTopic.includes(weak) || itemSubject.includes(weak));
      })
      : [];
    pool = filtered.length >= safeCount ? filtered : basePool;
  } else {
    const allowedSubjectMatchers = buildSubjectInMatchers(allowedSubjects);
    pool = await MCQModel.find({ subject: { $in: allowedSubjectMatchers } }).select(MCQ_SELECT).limit(900).lean();
  }

  if (!pool.length) {
    throw new Error('No quiz questions available for this challenge configuration.');
  }

  const selected = shuffle(pool).slice(0, Math.min(safeCount, pool.length));
  if (!selected.length) {
    throw new Error('Could not generate challenge questions.');
  }

  return selected.map((item) => {
    const serialized = serializeMcq(item);
    return {
      questionId: serialized.id,
      subject: canonicalizeSubject(item.subject),
      topic: String(item.topic || '').trim(),
      question: String(item.question || '').trim(),
      options: Array.isArray(serialized.options) ? serialized.options : [],
      difficulty: String(item.difficulty || 'Medium'),
      correctAnswer: String(item.answer || '').trim(),
    };
  });
}

function serializeQuizChallenge(challenge, currentUserId) {
  const meId = String(currentUserId || '');
  const isChallenger = String(challenge.challengerUserId) === meId;
  const myResult = isChallenger ? challenge.challengerResult : challenge.opponentResult;
  const opponentResult = isChallenger ? challenge.opponentResult : challenge.challengerResult;
  const myLiveProgress = isChallenger ? challenge.challengerLiveProgress : challenge.opponentLiveProgress;
  const opponentLiveProgress = isChallenger ? challenge.opponentLiveProgress : challenge.challengerLiveProgress;
  const revealAnswers = String(challenge.status) === 'completed';
  const questionSetHash = hashToken((challenge.questions || []).map((item) => String(item.questionId || '')).join('|'));

  return {
    id: String(challenge._id),
    connectionId: challenge.connectionId ? String(challenge.connectionId) : '',
    challengerUserId: String(challenge.challengerUserId),
    opponentUserId: String(challenge.opponentUserId),
    mode: String(challenge.mode || ''),
    challengeType: String(challenge.challengeType || 'async'),
    subject: String(challenge.subject || ''),
    topic: String(challenge.topic || ''),
    difficulty: String(challenge.difficulty || 'Medium'),
    questionCount: Number(challenge.questionCount || 0),
    questionSetHash,
    durationSeconds: Number(challenge.durationSeconds || 0),
    status: String(challenge.status || 'pending'),
    invitedAt: challenge.invitedAt ? new Date(challenge.invitedAt).toISOString() : null,
    acceptedAt: challenge.acceptedAt ? new Date(challenge.acceptedAt).toISOString() : null,
    acceptedDeadlineAt: challenge.acceptedDeadlineAt ? new Date(challenge.acceptedDeadlineAt).toISOString() : null,
    startedAt: challenge.startedAt ? new Date(challenge.startedAt).toISOString() : null,
    endedAt: challenge.endedAt ? new Date(challenge.endedAt).toISOString() : null,
    winnerUserId: challenge.winnerUserId ? String(challenge.winnerUserId) : '',
    isChallenger,
    myResult: {
      submitted: Boolean(myResult?.submitted),
      completedAt: myResult?.completedAt ? new Date(myResult.completedAt).toISOString() : null,
      elapsedSeconds: Number(myResult?.elapsedSeconds || 0),
      answers: Array.isArray(myResult?.answers)
        ? myResult.answers.map((row) => ({
          questionId: String(row?.questionId || ''),
          selectedOption: String(row?.selectedOption || ''),
        }))
        : [],
      correctCount: Number(myResult?.correctCount || 0),
      wrongCount: Number(myResult?.wrongCount || 0),
      unansweredCount: Number(myResult?.unansweredCount || 0),
      accuracyScore: Number(myResult?.accuracyScore || 0),
      speedScore: Number(myResult?.speedScore || 0),
      totalScore: Number(myResult?.totalScore || 0),
    },
    opponentResult: {
      submitted: Boolean(opponentResult?.submitted),
      completedAt: opponentResult?.completedAt ? new Date(opponentResult.completedAt).toISOString() : null,
      elapsedSeconds: Number(opponentResult?.elapsedSeconds || 0),
      correctCount: Number(opponentResult?.correctCount || 0),
      wrongCount: Number(opponentResult?.wrongCount || 0),
      unansweredCount: Number(opponentResult?.unansweredCount || 0),
      accuracyScore: Number(opponentResult?.accuracyScore || 0),
      speedScore: Number(opponentResult?.speedScore || 0),
      totalScore: Number(opponentResult?.totalScore || 0),
    },
    myLiveProgress: {
      answeredCount: Number(myLiveProgress?.answeredCount || 0),
      correctCount: Number(myLiveProgress?.correctCount || 0),
      elapsedSeconds: Number(myLiveProgress?.elapsedSeconds || 0),
      updatedAt: myLiveProgress?.updatedAt ? new Date(myLiveProgress.updatedAt).toISOString() : null,
    },
    opponentLiveProgress: {
      answeredCount: Number(opponentLiveProgress?.answeredCount || 0),
      correctCount: Number(opponentLiveProgress?.correctCount || 0),
      elapsedSeconds: Number(opponentLiveProgress?.elapsedSeconds || 0),
      updatedAt: opponentLiveProgress?.updatedAt ? new Date(opponentLiveProgress.updatedAt).toISOString() : null,
    },
    questions: Array.isArray(challenge.questions)
      ? challenge.questions.map((item) => ({
        questionId: String(item.questionId || ''),
        subject: String(item.subject || ''),
        topic: String(item.topic || ''),
        question: String(item.question || ''),
        options: Array.isArray(item.options) ? item.options.map((option) => String(option || '')) : [],
        difficulty: String(item.difficulty || 'Medium'),
        correctAnswer: revealAnswers ? String(item.correctAnswer || '') : '',
      }))
      : [],
  };
}

function scoreQuizChallengeSubmission(challenge, answers, elapsedSeconds) {
  const questionMap = new Map(
    (challenge.questions || []).map((item) => [String(item.questionId || ''), String(item.correctAnswer || '').trim().toLowerCase()]),
  );

  const answerMap = new Map();
  (Array.isArray(answers) ? answers : []).forEach((row) => {
    const qid = String(row?.questionId || '').trim();
    if (!qid || !questionMap.has(qid)) return;
    answerMap.set(qid, String(row?.selectedOption || '').trim());
  });

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  Array.from(questionMap.entries()).forEach(([qid, correctAnswer]) => {
    const selected = String(answerMap.get(qid) || '').trim();
    if (!selected) {
      unansweredCount += 1;
      return;
    }

    if (selected.toLowerCase() === correctAnswer) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  });

  const totalQuestions = Math.max(1, Number(challenge.questionCount || questionMap.size || 1));
  const safeElapsed = clamp(Number(elapsedSeconds) || 0, 0, Number(challenge.durationSeconds || 3600));
  const accuracyScore = Number(((correctCount / totalQuestions) * 100).toFixed(2));
  const speedRatio = safeElapsed > 0 ? (safeElapsed / Math.max(1, Number(challenge.durationSeconds || 3600))) : 0;
  const speedScore = Number(Math.max(0, (100 - (speedRatio * 100))).toFixed(2));
  const totalScore = Number(((accuracyScore * 0.85) + (speedScore * 0.15)).toFixed(2));

  return {
    safeElapsed,
    correctCount,
    wrongCount,
    unansweredCount,
    accuracyScore,
    speedScore,
    totalScore,
    answerRows: Array.from(answerMap.entries()).map(([questionId, selectedOption]) => ({ questionId, selectedOption })),
  };
}

function computeLockedLiveProgress(challenge, answers, elapsedSeconds) {
  const questionMap = new Map(
    (challenge.questions || []).map((item) => [String(item.questionId || ''), String(item.correctAnswer || '').trim().toLowerCase()]),
  );

  const answerMap = new Map();
  (Array.isArray(answers) ? answers : []).forEach((row) => {
    const qid = String(row?.questionId || '').trim();
    if (!qid || !questionMap.has(qid)) return;
    answerMap.set(qid, String(row?.selectedOption || '').trim());
  });

  let correctCount = 0;
  answerMap.forEach((selected, qid) => {
    const correctAnswer = questionMap.get(qid) || '';
    if (String(selected || '').trim().toLowerCase() === correctAnswer) {
      correctCount += 1;
    }
  });

  return {
    answeredCount: answerMap.size,
    correctCount,
    elapsedSeconds: clamp(Number(elapsedSeconds) || 0, 0, Number(challenge.durationSeconds || 0)),
  };
}

async function applyQuizStatsToProfiles(challenge) {
  const subjectKey = normalizeChallengeSubject(challenge.subject) || 'mixed';
  const winnerId = challenge.winnerUserId ? String(challenge.winnerUserId) : '';
  const entries = [
    { userId: String(challenge.challengerUserId), result: challenge.challengerResult },
    { userId: String(challenge.opponentUserId), result: challenge.opponentResult },
  ];

  for (const entry of entries) {
    const user = await UserModel.findById(entry.userId).lean();
    if (!user) continue;
    const profile = await getOrCreateCommunityProfile(user);
    const stats = ensureQuizStats(profile);

    stats.totalMatchesPlayed += 1;
    if (winnerId && winnerId === entry.userId) {
      stats.totalWins += 1;
    }

    const rows = Array.isArray(stats.subjectPerformance) ? stats.subjectPerformance : [];
    const existing = rows.find((row) => String(row.subject || '').toLowerCase() === subjectKey);
    if (!existing) {
      rows.push({
        subject: subjectKey,
        matchesPlayed: 1,
        wins: winnerId && winnerId === entry.userId ? 1 : 0,
        averageAccuracy: Number(entry.result?.accuracyScore || 0),
      });
    } else {
      const nextMatches = Number(existing.matchesPlayed || 0) + 1;
      const currentAverage = Number(existing.averageAccuracy || 0);
      existing.averageAccuracy = Number((((currentAverage * Number(existing.matchesPlayed || 0)) + Number(entry.result?.accuracyScore || 0)) / nextMatches).toFixed(2));
      existing.matchesPlayed = nextMatches;
      if (winnerId && winnerId === entry.userId) {
        existing.wins = Number(existing.wins || 0) + 1;
      }
    }

    profile.quizStats = {
      ...stats,
      subjectPerformance: rows,
    };
    await profile.save();
  }
  void invalidateQuizLeaderboardCache();
}

async function getCommunityRestriction(userId) {
  const block = await CommunityBlockModel.findOne({ userId }).lean();
  if (!block) {
    return {
      blocked: false,
      muted: false,
      warningCount: 0,
      reason: '',
      action: 'none',
    };
  }

  const now = Date.now();
  const bannedUntil = block.bannedUntil ? new Date(block.bannedUntil).getTime() : 0;
  const mutedUntil = block.mutedUntil ? new Date(block.mutedUntil).getTime() : 0;
  const blocked = Boolean(block.blocked && (!bannedUntil || bannedUntil > now));
  const muted = Boolean(mutedUntil && mutedUntil > now);

  return {
    blocked,
    muted,
    warningCount: Number(block.warningCount || 0),
    reason: String(block.reason || 'Community access restricted due to moderation action.').trim(),
    action: String(block.lastAction || 'none'),
    mutedUntil: block.mutedUntil ? new Date(block.mutedUntil).toISOString() : null,
    bannedUntil: block.bannedUntil ? new Date(block.bannedUntil).toISOString() : null,
  };
}

async function ensureCommunityAccess(userId) {
  const restriction = await getCommunityRestriction(userId);
  if (!restriction.blocked) return null;
  return {
    blocked: true,
    reason: restriction.reason,
    code: 'COMMUNITY_BANNED',
  };
}

async function ensureCommunityWritable(userId) {
  const restriction = await getCommunityRestriction(userId);
  if (restriction.blocked) {
    return {
      blocked: true,
      reason: restriction.reason,
      code: 'COMMUNITY_BANNED',
      restriction,
    };
  }
  if (restriction.muted) {
    return {
      blocked: true,
      reason: `You are temporarily muted in community until ${restriction.mutedUntil}.`,
      code: 'COMMUNITY_MUTED',
      restriction,
    };
  }
  return null;
}

async function applyCommunityViolation(userId, reason, sourceReportId = '') {
  const current = await CommunityBlockModel.findOne({ userId });
  const warningCount = Number(current?.warningCount || 0) + 1;
  const next = {
    warningCount,
    reason: String(reason || 'Community policy violation detected.').trim(),
    sourceReportId: String(sourceReportId || current?.sourceReportId || ''),
  };

  if (warningCount >= 5) {
    next.blocked = true;
    next.lastAction = 'ban';
    next.bannedUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    next.blockedAt = new Date();
  } else if (warningCount >= 3) {
    next.blocked = false;
    next.lastAction = 'mute';
    next.mutedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
  } else {
    next.blocked = false;
    next.lastAction = 'warning';
  }

  await CommunityBlockModel.findOneAndUpdate(
    { userId },
    {
      $set: next,
      $setOnInsert: { blockedAt: new Date() },
    },
    { upsert: true, new: true },
  );

  return warningCount;
}

function serializeCommunityUser(params) {
  const profile = params?.profile || {};
  const user = params?.user || {};
  const includePrivatePicture = Boolean(params?.includePrivatePicture);
  const showPicture = Boolean(profile.profilePictureUrl && (includePrivatePicture || profile.shareProfilePicture));
  return {
    id: String(user._id || ''),
    userId: String(user._id || ''),
    firstName: String(user.firstName || ''),
    lastName: String(user.lastName || ''),
    city: String(user.city || ''),
    username: String(profile.username || makeCommunityUsername(user)),
    profilePictureUrl: showPicture ? String(profile.profilePictureUrl || '') : '',
    shareProfilePicture: Boolean(profile.shareProfilePicture),
    targetProgram: String(user.targetProgram || ''),
    score: Number(user.progress?.averageScore || 0),
    testsCompleted: Number(user.progress?.testsCompleted || 0),
    questionsSolved: Number(user.progress?.questionsSolved || 0),
    targetNetType: String(profile.targetNetType || 'net-engineering'),
    subjectsNeedHelp: normalizeSubjectList(profile.subjectsNeedHelp || []),
    preparationLevel: normalizePreparationLevel(profile.preparationLevel),
    studyTimePreference: normalizeStudyTimePreference(profile.studyTimePreference),
    testScoreRange: {
      min: Number(profile.testScoreRange?.min || 0),
      max: Number(profile.testScoreRange?.max || 200),
    },
    favoriteSubjects: normalizeSubjectList(profile.favoriteSubjects || []),
    bio: String(profile.bio || ''),
    hideOnlineStatus: Boolean(profile.hideOnlineStatus),
    doNotDisturb: Boolean(profile.doNotDisturb),
    lastSeenAt: profile.lastSeenAt ? new Date(profile.lastSeenAt).toISOString() : null,
    communityInterests: normalizeSubjectList(profile.communityInterests || [], 12),
  };
}

function moderateCommunityConversation(messages) {
  const harmfulPattern = /(abuse|idiot|stupid|hate|kill|threat|harass|scam|fraud|porn|adult|nude|hack|malware|terror|fuck|bitch|slur)/i;
  const spamPattern = /(buy now|click here|free money|join now|whatsapp group|crypto signal)/i;

  const offenderScore = new Map();
  const reasons = [];

  for (const message of messages || []) {
    const sender = String(message.senderUserId || '');
    const text = String(message.text || '').trim();
    if (!sender || !text) continue;

    let score = offenderScore.get(sender) || 0;
    if (harmfulPattern.test(text)) {
      score += 55;
      reasons.push('Detected abusive or harmful wording in chat.');
    }
    if (spamPattern.test(text)) {
      score += 45;
      reasons.push('Detected spam-like or malicious promotional patterns.');
    }
    if (text.length > 0 && text.length < 2) {
      score += 5;
    }
    offenderScore.set(sender, score);
  }

  let violatorUserId = '';
  let topScore = 0;
  offenderScore.forEach((score, sender) => {
    if (score > topScore) {
      topScore = score;
      violatorUserId = sender;
    }
  });

  return {
    result: topScore >= 50 ? 'harmful' : 'clean',
    score: Math.min(100, topScore),
    reasons: Array.from(new Set(reasons)),
    violatorUserId,
  };
}

function getPeriodBounds(period) {
  const now = new Date();
  const start = new Date(now);
  if (period === 'monthly') {
    start.setMonth(start.getMonth() - 1);
  } else {
    start.setDate(start.getDate() - 7);
  }
  return { start, end: now };
}

function dayKey(date) {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function longestRecentStreak(dates) {
  const unique = Array.from(new Set((dates || []).map((item) => dayKey(item)))).sort();
  if (!unique.length) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const prev = new Date(`${unique[i - 1]}T00:00:00Z`).getTime();
    const next = new Date(`${unique[i]}T00:00:00Z`).getTime();
    if ((next - prev) === 24 * 60 * 60 * 1000) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

function serializeQuestionSubmission(item) {
  const normalizedStatus = String(item.status || 'pending').toLowerCase();
  return {
    id: String(item._id),
    subject: String(item.subject || '').trim(),
    questionText: String(item.questionText || '').trim(),
    questionDescription: String(item.questionDescription || '').trim(),
    questionSource: String(item.questionSource || '').trim(),
    submissionReason: String(item.submissionReason || '').trim(),
    attachments: Array.isArray(item.attachments)
      ? item.attachments.map((file) => ({
        name: String(file.name || '').trim(),
        mimeType: String(file.mimeType || '').trim(),
        size: Number(file.size || 0),
        dataUrl: String(file.dataUrl || '').trim(),
      }))
      : [],
    status: normalizedStatus,
    queuedForBank: Boolean(item.queuedForBank),
    submittedByName: String(item.submittedByName || '').trim(),
    submittedByEmail: String(item.submittedByEmail || '').trim(),
    submittedByUserId: String(item.submittedByUserId || '').trim(),
    submittedByClientId: String(item.submittedByClientId || '').trim(),
    actorKey: String(item.actorKey || '').trim(),
    moderation: {
      result: String(item.moderation?.result || 'approved').trim(),
      reasons: Array.isArray(item.moderation?.reasons) ? item.moderation.reasons.map((reason) => String(reason || '').trim()).filter(Boolean) : [],
      score: Number(item.moderation?.score || 0),
      blockedActor: Boolean(item.moderation?.blockedActor),
      reviewedAt: item.moderation?.reviewedAt ? new Date(item.moderation.reviewedAt).toISOString() : null,
    },
    reviewNotes: String(item.reviewNotes || '').trim(),
    reviewedByEmail: String(item.reviewedByEmail || '').trim(),
    reviewedAt: item.reviewedAt ? new Date(item.reviewedAt).toISOString() : null,
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
  };
}

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => {
      const value = Number(code);
      if (!Number.isFinite(value)) return '';
      return String.fromCharCode(value);
    });
}

function stripHtml(text) {
  return decodeHtmlEntities(String(text || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function sanitizeUpdateText(text, maxLen = 220) {
  return String(text || '')
    .replace(/\bhttps?:\/\/\S+/gi, ' ')
    .replace(/\b\w+>/g, ' ')
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeNustStatus(raw, fallback = 'info') {
  const text = String(raw || '').toLowerCase();
  if (text.includes('open soon') || text.includes('open now') || text.includes('open')) return 'open';
  if (text.includes('closed')) return 'closed';
  if (text.includes('completed') || text.includes('result declared') || text.includes('result announced')) return 'completed';
  if (text.includes('upcoming') || text.includes('will start') || text.includes('starting')) return 'upcoming';
  return fallback;
}

function parseNustImportantDates(html) {
  const sourceText = stripHtml(html).replace(/\s+/g, ' ').trim();
  const items = [];

  for (let series = 1; series <= 4; series += 1) {
    const nextBoundary = series < 4
      ? `NET\\s*Series\\s*${series + 1}`
      : '(?:ACT\\s*\\/\\s*SAT|Important\\s*Notice|Result\\s*NET|$)';
    const blockRegex = new RegExp(`NET\\s*Series\\s*${series}([\\s\\S]{0,700}?)(?=${nextBoundary})`, 'i');
    const blockMatch = sourceText.match(blockRegex);
    if (!blockMatch) continue;

    const block = String(blockMatch[0] || '').trim();
    const registrationMatch = block.match(/(?:Registration|Online Registration|Applications?)\\s*(?:[:\\-]|for)?\\s*([^.|]{8,150})/i);
    const testDateMatch = block.match(/(?:Test\\s*Date|Test)\\s*(?:[:\\-])?\\s*([^.|]{5,110})/i);
    const lastDateMatch = block.match(/Last\\s*Date\\s*[:\\-]\\s*([^.|]{5,90})/i);

    let registration = registrationMatch
      ? `Online Registration: ${String(registrationMatch[1] || '').trim()}`
      : '';
    if (!registration && lastDateMatch) {
      registration = `Online Registration: Last Date ${String(lastDateMatch[1] || '').trim()}`;
    }

    const testDate = testDateMatch
      ? `Test Schedule: ${String(testDateMatch[1] || '').trim()}`
      : 'Test Schedule: To be announced';

    items.push({
      key: `series-${series}`,
      title: `NET Series ${series}`,
      registration: registration || 'Online Registration: To be announced',
      testDate,
      status: normalizeNustStatus(block, series === 1 ? 'completed' : 'upcoming'),
    });
  }

  return items;
}

function sliceNoticeBlock(html) {
  const source = String(html || '');
  const lower = source.toLowerCase();
  const start = lower.indexOf('important notice');
  if (start < 0) return source;

  const ends = ['salients of net', 'nust entry test', 'act/sat basis', 'related links', '</footer>']
    .map((needle) => lower.indexOf(needle, start + 5))
    .filter((index) => index > start);
  const end = ends.length ? Math.min(...ends) : Math.min(source.length, start + 14000);
  return source.slice(start, end);
}

const NUST_NOTICE_BLOCKLIST_PATTERNS = [
  /mathematics\s*course/i,
  /pre[\s-]*medical/i,
  /8\s*weeks?\s*(duration\s*)?course/i,
];

function shouldIgnoreNustNoticeContent(value) {
  const text = String(value || '').toLowerCase();
  return NUST_NOTICE_BLOCKLIST_PATTERNS.some((pattern) => pattern.test(text));
}

function filterNustNotices(items) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    const title = String(item?.title || '');
    const subtitle = String(item?.subtitle || '');
    return !shouldIgnoreNustNoticeContent(`${title} ${subtitle}`);
  });
}

function parseNustNotices(html) {
  const block = sliceNoticeBlock(html);
  const anchorRegex = /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const ignoredTitles = new Set([
    'home',
    'contact us',
    'nust home',
    'brochure',
    'sample test',
    'forgot password?',
    'new registration for net',
  ]);

  const items = [];
  const seen = new Set();

  for (const match of block.matchAll(anchorRegex)) {
    const title = sanitizeUpdateText(stripHtml(match[2] || ''), 180);
    if (!title || title.length < 6) continue;
    if (ignoredTitles.has(title.toLowerCase())) continue;

    const key = title.toLowerCase();
    if (seen.has(key)) continue;

    // Capture nearby sentence fragments for subtitle context.
    const index = Number(match.index || 0);
    const nearbyRaw = block.slice(Math.max(0, index - 180), Math.min(block.length, index + 360));
    const nearbyText = sanitizeUpdateText(stripHtml(nearbyRaw).replace(title, ''), 220);

    const subtitle = nearbyText.slice(0, 180)
      || 'Important admission notice extracted from latest NUST undergraduate updates.';

    if (shouldIgnoreNustNoticeContent(`${title} ${subtitle}`)) {
      continue;
    }

    const combined = `${title} ${subtitle}`.toLowerCase();
    let category = 'notice';
    if (combined.includes('result')) category = 'result';
    else if (combined.includes('act/sat') || combined.includes('act sat') || combined.includes('act') || combined.includes('sat')) category = 'act_sat';
    else if (combined.includes('net')) category = 'net';

    items.push({
      key: `notice-${items.length + 1}`,
      title,
      subtitle,
      category,
      status: normalizeNustStatus(combined, 'info'),
    });
    seen.add(key);
    if (items.length >= 8) break;
  }

  if (!items.length) {
    const plain = stripHtml(block).replace(/\s+/g, ' ').trim();
    const resultMatch = plain.match(/Result\s+NET[^.]{0,220}/i);
    const actSatMatch = plain.match(/ACT\s*\/\s*SAT[^.]{0,220}/i);

    if (resultMatch) {
      const title = sanitizeUpdateText(String(resultMatch[0] || ''), 180);
      const subtitle = 'Result-related update extracted from latest admissions notices.';
      if (!shouldIgnoreNustNoticeContent(`${title} ${subtitle}`)) {
        items.push({
          key: 'notice-result-fallback',
          title,
          subtitle,
          category: 'result',
          status: normalizeNustStatus(resultMatch[0], 'completed'),
        });
      }
    }

    if (actSatMatch) {
      const title = sanitizeUpdateText(String(actSatMatch[0] || ''), 180);
      const subtitle = 'ACT/SAT admission update extracted from latest admissions notices.';
      if (!shouldIgnoreNustNoticeContent(`${title} ${subtitle}`)) {
        items.push({
          key: 'notice-actsat-fallback',
          title,
          subtitle,
          category: 'act_sat',
          status: normalizeNustStatus(actSatMatch[0], 'upcoming'),
        });
      }
    }
  }

  return filterNustNotices(items);
}

function parseNustAdmissionsFeed(html) {
  const extracted = extractNustAdmissionsFromHtml(html);
  return {
    dates: extracted.dates,
    notices: filterNustNotices(extracted.notices),
    extras: extracted.extras || {},
  };
}

function applyNustSnapshotToCache(snapshot) {
  if (!snapshot) return;
  const dates = Array.isArray(snapshot.dates) ? snapshot.dates : [];
  const notices = filterNustNotices(snapshot.notices);
  if (dates.length) nustUpdatesCache.dates = dates;
  if (notices.length) {
    nustUpdatesCache.notices = notices;
    nustUpdatesCache.updates = notices.map((item) => ({ title: item.title, subtitle: item.subtitle }));
  }
  nustUpdatesCache.contentHash = String(snapshot.contentHash || '');
  nustUpdatesCache.sessionLabel = String(snapshot.sessionLabel || '');
  nustUpdatesCache.lastError = String(snapshot.lastError || '');
  if (snapshot.lastSuccessAt) {
    const successAt = new Date(snapshot.lastSuccessAt).getTime();
    if (Number.isFinite(successAt)) {
      nustUpdatesCache.lastSuccessAt = successAt;
      nustUpdatesCache.fetchedAt = successAt;
    }
  }
}

async function hydrateNustAdmissionsCacheFromMongo() {
  try {
    const snapshot = await NustAdmissionSnapshotModel.findOne({ key: 'latest' }).lean();
    if (snapshot?.contentHash && Array.isArray(snapshot.dates) && snapshot.dates.length) {
      applyNustSnapshotToCache(snapshot);
    }
  } catch (error) {
    console.warn('[nust-cache] hydrate failed:', error?.message || error);
  }
}

async function persistNustAdmissionSnapshot(fields) {
  return NustAdmissionSnapshotModel.findOneAndUpdate(
    { key: 'latest' },
    { $set: { key: 'latest', ...fields } },
    { upsert: true, new: true },
  );
}

async function fetchOfficialNustPortalHtml() {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(NUST_UG_PORTAL_URL, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NET360-AdmissionsMonitor/1.0; +https://net360preparation.com)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      clearTimeout(timeout);
      if (!response.ok) {
        throw new Error(`NUST source returned status ${response.status}.`);
      }
      const html = await response.text();
      if (!html || html.length < 400 || /just a moment|enable javascript and cookies/i.test(html)) {
        throw new Error('NUST source returned an incomplete public page.');
      }
      return html;
    } catch (error) {
      lastError = error;
      clearTimeout(timeout);
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  }
  throw lastError || new Error('NUST source fetch failed.');
}

async function notifyVerifiedStudentsOfNustAdmission({ contentHash, notices }) {
  const eventKey = communityNotifyEvent.nustAdmission(contentHash);
  const selection = (notices || []).some((item) => isSelectionListNotice(item));
  const title = selection ? 'New NUST Selection List Available' : 'NUST admission update';
  const subject = selection ? 'NET360: New NUST Selection List Available' : 'NET360: NUST admission information updated';
  const paragraphs = selection
    ? [
      'A new public NUST selection/merit-list announcement is available.',
      'Open NET360 or the official NUST Undergraduate Admission Portal to view the details.',
      'NET360 cannot determine any individual selection status.',
    ]
    : [
      'Official NUST undergraduate admission information has changed.',
      'Open NET360 to review the latest dates and notices from the NUST portal.',
    ];
  const openUrl = `${resolveNet360PublicWebBaseUrl().replace(/\/$/, '')}/guide`;

  const users = UserModel.find({
    role: { $ne: 'admin' },
    email: { $exists: true, $nin: [null, ''] },
  }).select('firstName lastName email role requiresEmailVerification emailVerifiedAt authProvider authProviderDetail preferences').lean().cursor();

  for await (const user of users) {
    await queueCommunityNotice({
      eventKey,
      preferenceKey: 'nustUpdates',
      toUser: user,
      subject,
      title,
      paragraphs,
      openUrl,
    });
  }
}

function broadcastNustAdmissionsUpdate() {
  const payload = {
    type: 'nust.admissions.updated',
    dates: nustUpdatesCache.dates,
    notices: filterNustNotices(nustUpdatesCache.notices),
    fetchedAt: nustUpdatesCache.lastSuccessAt
      ? new Date(nustUpdatesCache.lastSuccessAt).toISOString()
      : null,
    sessionLabel: nustUpdatesCache.sessionLabel,
    contentHash: nustUpdatesCache.contentHash,
  };
  emitSocketSyncToStudents(payload);
}

async function refreshNustAdmissionsCache({ force = false } = {}) {
  const now = Date.now();
  const cacheAge = now - Number(nustUpdatesCache.lastSuccessAt || nustUpdatesCache.fetchedAt || 0);
  if (!force && nustUpdatesCache.lastSuccessAt > 0 && cacheAge < NUST_ADMISSIONS_REFRESH_MS) {
    return;
  }
  if (nustUpdatesCache.refreshInFlight) {
    return;
  }

  nustUpdatesCache.refreshInFlight = true;
  nustUpdatesCache.lastAttemptAt = now;
  try {
    if (!nustUpdatesCache.contentHash) {
      await hydrateNustAdmissionsCacheFromMongo();
    }

    const html = await fetchOfficialNustPortalHtml();
    const parsed = parseNustAdmissionsFeed(html);
    const previousDates = Array.isArray(nustUpdatesCache.dates) ? nustUpdatesCache.dates : [];
    const previousNotices = filterNustNotices(nustUpdatesCache.notices);
    const dates = parsed.dates.length ? parsed.dates : previousDates.filter((item) => !String(item.key || '').includes('default'));
    const notices = parsed.notices.length ? parsed.notices : previousNotices;
    if (!dates.length) {
      throw new Error('NUST parser found no public series dates; keeping last valid data.');
    }

    const extras = parsed.extras || {};
    const contentHash = buildNustContentHash({ dates, notices, extras });
    const previousHash = String(nustUpdatesCache.contentHash || '');
    const changed = Boolean(contentHash && contentHash !== previousHash);
    const successAt = new Date();

    nustUpdatesCache.dates = dates;
    nustUpdatesCache.notices = notices;
    nustUpdatesCache.updates = notices.map((item) => ({ title: item.title, subtitle: item.subtitle }));
    nustUpdatesCache.contentHash = contentHash;
    nustUpdatesCache.sessionLabel = String(extras.sessionLabel || '');
    nustUpdatesCache.fetchedAt = successAt.getTime();
    nustUpdatesCache.lastSuccessAt = successAt.getTime();
    nustUpdatesCache.lastError = '';

    await persistNustAdmissionSnapshot({
      contentHash,
      sourceUrl: NUST_UG_PORTAL_URL,
      sessionLabel: nustUpdatesCache.sessionLabel,
      dates,
      notices,
      extras,
      lastSuccessAt: successAt,
      lastAttemptAt: successAt,
      lastError: '',
    });

    if (changed) {
      broadcastNustAdmissionsUpdate();
      if (previousHash) {
        void notifyVerifiedStudentsOfNustAdmission({ contentHash, notices }).catch((error) => {
          console.warn('[nust-cache] notify failed:', error?.message || error);
        });
      }
    }
  } catch (error) {
    nustUpdatesCache.lastError = error instanceof Error ? error.message : 'Unknown refresh error';
    console.warn('[nust-cache] refresh failed; keeping last valid data:', nustUpdatesCache.lastError);
    try {
      await persistNustAdmissionSnapshot({
        lastAttemptAt: new Date(),
        lastError: nustUpdatesCache.lastError,
      });
    } catch {
      // keep serving last valid in-memory/Mongo snapshot
    }
  } finally {
    nustUpdatesCache.refreshInFlight = false;
  }
}

function formatReportSubjectName(value) {
  return String(value || '')
    .trim()
    .replace(/[-_]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function sanitizeReportName(value) {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Student';
}

function drawReportSectionHeader(doc, title) {
  doc.moveDown(0.25);
  const startX = doc.page.margins.left;
  const sectionTop = doc.y;
  const sectionWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  doc.roundedRect(startX, sectionTop, sectionWidth, 24, 6).fill('#eef2ff');
  doc.fillColor('#1e3a8a').font('Helvetica-Bold').fontSize(12).text(String(title || ''), startX + 10, sectionTop + 7, {
    width: sectionWidth - 20,
  });
  doc.y = sectionTop + 30;
}

async function buildAnalyticsPdfBuffer({ attempts, user, questionBankTotal = 0 }) {
  const testsAttempted = attempts.length;
  const averageScore = testsAttempted
    ? Math.round(attempts.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / testsAttempted)
    : 0;
  const totalQuestions = attempts.reduce((sum, item) => sum + (Number(item.totalQuestions) || 0), 0);
  const totalMinutes = attempts.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
  const studyHours = Number((totalMinutes / 60).toFixed(1));
  const correctTotal = attempts.reduce((sum, item) => sum + (Number(item.correctAnswers) || Math.round((Number(item.score) || 0) * (Number(item.totalQuestions) || 0) / 100)), 0);
  const accuracy = totalQuestions ? Math.round((correctTotal / totalQuestions) * 100) : 0;
  const overallProgress = questionBankTotal > 0
    ? Math.min(100, Math.round((totalQuestions / questionBankTotal) * 100))
    : 0;

  const subjectMap = new Map();
  attempts.forEach((item) => {
    const key = String(item.subject || '').trim().toLowerCase();
    if (!key) return;
    const current = subjectMap.get(key) || { attempts: 0, questions: 0, correct: 0, scoreTotal: 0 };
    current.attempts += 1;
    current.questions += Number(item.totalQuestions) || 0;
    current.correct += Number(item.correctAnswers) || Math.round((Number(item.score) || 0) * (Number(item.totalQuestions) || 0) / 100);
    current.scoreTotal += Number(item.score) || 0;
    subjectMap.set(key, current);
  });

  const subjectRows = Array.from(subjectMap.entries())
    .map(([subject, stats]) => {
      const avgScore = stats.attempts ? Math.round(stats.scoreTotal / stats.attempts) : 0;
      const subjectAccuracy = stats.questions ? Math.round((stats.correct / stats.questions) * 100) : 0;
      return {
        subject: formatReportSubjectName(subject),
        attempts: stats.attempts,
        questions: stats.questions,
        accuracy: subjectAccuracy,
        avgScore,
      };
    })
    .sort((a, b) => a.subject.localeCompare(b.subject));

  const weeklyMap = new Map();
  attempts.forEach((item) => {
    const when = new Date(item.attemptedAt);
    const week = `${when.getFullYear()}-W${Math.ceil((when.getDate() + 6 - when.getDay()) / 7)}`;
    const existing = weeklyMap.get(week) || [];
    existing.push(Number(item.score) || 0);
    weeklyMap.set(week, existing);
  });

  const weeklyTrend = Array.from(weeklyMap.entries())
    .map(([week, scores]) => ({
      week,
      score: scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0,
    }))
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-8);

  let logoBuffer = null;
  const logoUrl = String(process.env.PUBLIC_BRAND_LOGO_URL || '').trim();
  if (logoUrl && typeof fetch === 'function') {
    try {
      const logoResponse = await fetch(logoUrl);
      if (logoResponse.ok) {
        logoBuffer = Buffer.from(await logoResponse.arrayBuffer());
      }
    } catch {
      // Proceed without logo if remote asset is unavailable.
    }
  }
  if (!logoBuffer) {
    try {
      const localLogoPath = path.join(process.cwd(), 'public', 'net360-logo.png');
      logoBuffer = Buffer.from(await fs.readFile(localLogoPath));
    } catch {
      // Committed app logo optional for PDF export.
    }
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 48, bottom: 48, left: 46, right: 46 } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    if (logoBuffer) {
      try {
        doc.image(logoBuffer, doc.page.margins.left, doc.page.margins.top - 4, { fit: [36, 36] });
      } catch {
        // Proceed without logo if decode fails.
      }
    }

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(20).text('NET360 Performance Report', doc.page.margins.left + 48, doc.page.margins.top, {
      align: 'left',
    });
    doc.fillColor('#475569').font('Helvetica').fontSize(10).text(`Exported on ${new Date().toLocaleString()}`, doc.page.margins.left + 48, doc.page.margins.top + 24);
    doc.moveDown(1.4);

    drawReportSectionHeader(doc, 'User Information');
    const fullName = `${String(user.firstName || '').trim()} ${String(user.lastName || '').trim()}`.trim() || String(user.email || 'Student');
    const userInfoRows = [
      ['Name', fullName],
      ['Email', String(user.email || '-')],
      ['Target Program', String(user.targetProgram || '-')],
      ['Test Series', String(user.testSeries || '-')],
    ];
    userInfoRows.forEach(([label, value]) => {
      doc.fillColor('#334155').font('Helvetica-Bold').fontSize(10).text(`${label}:`, { continued: true });
      doc.fillColor('#0f172a').font('Helvetica').text(` ${value}`);
    });

    drawReportSectionHeader(doc, 'Test Summary');
    const summaryRows = [
      ['Number of Attempts', String(testsAttempted)],
      ['Accuracy Percentage', `${accuracy}%`],
      ['Average Score', `${averageScore}%`],
      ['Questions Attempted', String(totalQuestions)],
      ['Time Spent', `${studyHours} hour(s)`],
      ['Overall Progress Summary', questionBankTotal > 0 ? `${overallProgress}% of question bank (${totalQuestions}/${questionBankTotal})` : `${overallProgress}%`],
    ];
    summaryRows.forEach(([label, value]) => {
      doc.fillColor('#334155').font('Helvetica-Bold').fontSize(10).text(`${label}:`, { continued: true });
      doc.fillColor('#0f172a').font('Helvetica').text(` ${value}`);
    });

    drawReportSectionHeader(doc, 'Subject-wise Performance');
    if (!subjectRows.length) {
      doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(10).text('No attempts available yet for subject-wise analysis.');
    } else {
      subjectRows.forEach((row) => {
        doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(10).text(row.subject);
        doc.fillColor('#475569').font('Helvetica').fontSize(9).text(`Attempts: ${row.attempts} | Questions: ${row.questions} | Accuracy: ${row.accuracy}% | Avg Score: ${row.avgScore}%`);
        doc.moveDown(0.2);
      });
    }

    drawReportSectionHeader(doc, 'Analytics Charts');
    if (!weeklyTrend.length) {
      doc.fillColor('#64748b').font('Helvetica-Oblique').fontSize(10).text('Not enough trend data yet to render chart snapshots.');
    } else {
      doc.fillColor('#334155').font('Helvetica').fontSize(9).text('Weekly score trend snapshot:');
      const chartX = doc.page.margins.left;
      const chartY = doc.y + 8;
      const chartHeight = 82;
      const chartWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      const barCount = weeklyTrend.length;
      const gap = 8;
      const barWidth = Math.max(14, Math.floor((chartWidth - gap * (barCount - 1)) / barCount));

      doc.save();
      doc.rect(chartX, chartY, chartWidth, chartHeight).stroke('#cbd5e1');
      weeklyTrend.forEach((point, index) => {
        const normalized = Math.max(0, Math.min(100, Number(point.score) || 0));
        const h = Math.max(3, Math.round((normalized / 100) * (chartHeight - 20)));
        const x = chartX + index * (barWidth + gap);
        const y = chartY + chartHeight - h - 14;
        doc.rect(x, y, barWidth, h).fill('#4f46e5');
        doc.fillColor('#334155').font('Helvetica').fontSize(7).text(point.week.slice(-3), x, chartY + chartHeight - 12, { width: barWidth, align: 'center' });
      });
      doc.restore();
      doc.y = chartY + chartHeight + 6;
    }

    drawReportSectionHeader(doc, 'Overall Progress Summary');
    doc.fillColor('#0f172a').font('Helvetica').fontSize(10).text(
      testsAttempted
        ? `You completed ${testsAttempted} attempt(s) with ${accuracy}% overall accuracy and ${studyHours} study hour(s). Keep improving weak subjects and maintain consistency in weekly practice.`
        : 'No attempts found yet. Start tests to generate meaningful analytics and subject-level insights.',
      { lineGap: 3 },
    );

    doc.end();
  });
}

async function issueAuthPayload(user, req) {
  const accessToken = makeAccessToken(user);
  const refreshToken = makeRefreshToken(user);
  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  user.refreshTokens = (user.refreshTokens || []).filter((item) => new Date(item.expiresAt).getTime() > Date.now());
  user.refreshTokens.unshift({
    tokenHash: refreshTokenHash,
    expiresAt,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 250),
    ipAddress: String(req.ip || ''),
  });
  user.refreshTokens = user.refreshTokens.slice(0, 5);
  await user.save();

  const publicUser = userPublic(user);
  publicUser.deletionChannel = await resolveStudentDeletionChannel(user, firebaseAdminAuth);
  return {
    token: accessToken,
    refreshToken,
    user: publicUser,
  };
}

function extractAccessToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length);
  }
  const cookieAccessToken = readCookie(req, ACCESS_TOKEN_COOKIE_NAME);
  if (cookieAccessToken) {
    return cookieAccessToken;
  }
  if (ALLOW_QUERY_TOKEN_AUTH) {
    const queryToken = String(req.query?.token || '').trim();
    if (queryToken) return queryToken;
  }
  return null;
}

async function resolveAuthenticatedUserFromToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  const user = await UserModel.findById(payload.userId);
  if (!user) {
    return { user: null, payload };
  }
  return { user, payload };
}

async function authMiddleware(req, res, next) {
  const route = normalizeAuthDebugRoute(req);
  const token = extractAccessToken(req);
  const requestDeviceId = sanitizeDeviceId(req.get('x-net360-device-id') || req.headers['user-agent'] || '');

  if (!token) {
    logAuthDebug(req, {
      userId: null,
      tokenPresent: false,
      tokenValid: false,
      sessionFound: false,
      sessionActive: false,
      deviceMatch: null,
      failureReason: 'missing_token',
    });
    await logSecurityEvent(req, {
      eventType: 'auth.missing_token',
      severity: 'warning',
    });
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const { user, payload } = await resolveAuthenticatedUserFromToken(token);
    if (!user) {
      logAuthDebug(req, {
        userId: String(payload?.userId || ''),
        tokenPresent: true,
        tokenValid: true,
        sessionFound: false,
        sessionActive: false,
        deviceMatch: null,
        failureReason: 'user_not_found',
      });
      await logSecurityEvent(req, {
        eventType: 'auth.user_not_found',
        severity: 'warning',
      });
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    if (accountNeedsEmailVerification(user)) {
      clearAuthCookies(res, req);
      res.status(403).json(emailNotVerifiedBody(user));
      return;
    }

    const role = user.role || 'student';
    const userId = String(user._id || '');

    if (role === 'student') {
      let tokenSessionId = String(payload.sessionId || '');
      let activeSessionId = String(user.activeSession?.sessionId || '');
      const sessionDeviceId = String(user.activeSession?.deviceId || '').trim();
      const deviceMatch = !sessionDeviceId || !requestDeviceId || sessionDeviceId === requestDeviceId;

      if (!activeSessionId) {
        user.activeSession = {
          sessionId: crypto.randomUUID(),
          deviceId: requestDeviceId,
          startedAt: new Date(),
          lastSeenAt: new Date(),
          userAgent: String(req.headers['user-agent'] || '').slice(0, 250),
          lastIp: String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45),
        };
        await UserModel.updateOne({ _id: user._id }, { $set: { activeSession: user.activeSession } });
        activeSessionId = String(user.activeSession.sessionId || '');
        if (!tokenSessionId) {
          tokenSessionId = activeSessionId;
        }
        logAuthDebug(req, {
          userId,
          tokenPresent: true,
          tokenValid: true,
          sessionFound: true,
          sessionActive: true,
          deviceMatch,
          failureReason: null,
          note: 'legacy_session_bootstrapped',
        });
      }

      if (!tokenSessionId && activeSessionId) {
        res.setHeader('X-Net360-Session-Refresh', 'required');
        tokenSessionId = activeSessionId;
      }

      if (!tokenSessionId || !activeSessionId || tokenSessionId !== activeSessionId) {
        logAuthDebug(req, {
          userId,
          tokenPresent: true,
          tokenValid: true,
          sessionFound: Boolean(activeSessionId),
          sessionActive: Boolean(activeSessionId),
          deviceMatch,
          failureReason: 'session_mismatch',
          tokenSessionFp: authDeviceFingerprint(tokenSessionId),
          activeSessionFp: authDeviceFingerprint(activeSessionId),
        });
        await logSecurityEvent(req, {
          eventType: 'auth.session_mismatch',
          severity: 'warning',
          actorUserId: user._id,
          actorEmail: user.email,
        });
        res.status(401).json({
          error: 'Session is no longer active. Please log in again.',
          code: 'SESSION_NO_LONGER_ACTIVE',
        });
        return;
      }

      const nowMs = Date.now();
      const lastSeenMs = user.activeSession?.lastSeenAt
        ? new Date(user.activeSession.lastSeenAt).getTime()
        : 0;
      if (nowMs - lastSeenMs > 75_000) {
        await UserModel.updateOne(
          { _id: user._id },
          { $set: { 'activeSession.lastSeenAt': new Date() } },
        );
        user.activeSession.lastSeenAt = new Date();
      }

      if (shouldAuthDebugRoute(req)) {
        logAuthDebug(req, {
          userId,
          tokenPresent: true,
          tokenValid: true,
          sessionFound: true,
          sessionActive: true,
          deviceMatch,
          failureReason: null,
        });
      }
    }

    req.user = user;
    next();
  } catch (error) {
    logAuthDebug(req, {
      userId: null,
      tokenPresent: true,
      tokenValid: false,
      sessionFound: false,
      sessionActive: false,
      deviceMatch: null,
      failureReason: 'invalid_token',
      error: String(error?.message || error || 'unknown'),
    });
    await logSecurityEvent(req, {
      eventType: 'auth.invalid_token',
      severity: 'warning',
    });
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

async function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    await logSecurityEvent(req, {
      eventType: 'auth.admin_required',
      severity: 'critical',
      actorUserId: req.user?._id || null,
      actorEmail: req.user?.email || '',
    });
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

/** Student routes that require active trial or paid plan (tests, community, study plans). */
const studentPremiumSurface = [
  authMiddleware,
  subscriptionExpiryRefresh(UserModel),
  requireTrialOrPremiumContent(UserModel, resolveEntitlementsForUser),
];

app.use('/api', createVideosRouter({ authMiddleware, requireAdmin, studentPremiumSurface }));

const siteContentConfigAccess = {
  readConfigValue: (key) => (CONFIG_CRYPTO_KEY ? getRuntimeConfigValue(key, '') : Promise.resolve('')),
  writeConfigValue: async (key, value, { description = '', updatedByEmail = '' } = {}) => {
    if (!CONFIG_CRYPTO_KEY) {
      const error = new Error('Secure config service is unavailable because CONFIG_ENCRYPTION_KEY is missing.');
      error.statusCode = 503;
      throw error;
    }
    await RuntimeConfigModel.findOneAndUpdate(
      { key },
      {
        $set: {
          key,
          encryptedValue: encryptConfigValue(value),
          isSecret: false,
          description,
          updatedByEmail,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
    clearRuntimeConfigCache();
  },
  deleteConfigValue: async (key) => {
    await RuntimeConfigModel.deleteOne({ key });
    clearRuntimeConfigCache();
  },
};

app.use('/api', createSitePromoImagesRouter({ authMiddleware, requireAdmin, ...siteContentConfigAccess }));
app.use('/api', createSubscriptionPlansRouter({ authMiddleware, requireAdmin, ...siteContentConfigAccess }));
app.use('/api', createOnlineClassesRouter({
  authMiddleware,
  requireAdmin,
  ...siteContentConfigAccess,
  listAdminNotificationEmails,
  resolveWebBaseUrl: resolveNet360PublicWebBaseUrl,
}));

/** Legacy token-based signup, admin premium proof queues, and recovery lists â€” fully retired (410). */
function respondLegacyAdminWorkflowGone(_req, res) {
  res.status(410).json({
    error:
      'This admin API is retired. Accounts use Firebase; use subscription tools in the admin panel for Firebase users.',
  });
}

const NET_TEST_PROFILES = {
  'net-engineering': {
    label: 'NET Engineering',
    durationMinutes: 180,
    totalQuestions: 200,
    distribution: [
      { label: 'Mathematics', percentage: 50, sourceSubjects: ['mathematics'] },
      { label: 'Physics', percentage: 30, sourceSubjects: ['physics'] },
      { label: 'English', percentage: 20, sourceSubjects: ['english'] },
    ],
    subjectWiseQuestions: {
      mathematics: 100,
      physics: 60,
      english: 40,
    },
  },
  'net-applied-sciences': {
    label: 'NET Applied Sciences',
    durationMinutes: 180,
    totalQuestions: 200,
    distribution: [
      { label: 'Biology', percentage: 50, sourceSubjects: ['biology'] },
      { label: 'Chemistry', percentage: 30, sourceSubjects: ['chemistry'] },
      { label: 'English', percentage: 20, sourceSubjects: ['english'] },
    ],
    subjectWiseQuestions: {
      biology: 100,
      chemistry: 60,
      english: 40,
    },
  },
  'net-business-social-sciences': {
    label: 'NET Business & Social Sciences',
    durationMinutes: 180,
    totalQuestions: 200,
    distribution: [
      { label: 'Quantitative Mathematics & Intelligence', percentage: 50, sourceSubjects: ['quantitative-mathematics', 'intelligence'] },
      { label: 'English', percentage: 50, sourceSubjects: ['english'] },
    ],
    subjectWiseQuestions: {
      'quantitative-mathematics': 100,
      intelligence: 100,
      english: 100,
    },
  },
  'net-architecture': {
    label: 'NET Architecture',
    durationMinutes: 180,
    totalQuestions: 200,
    distribution: [
      { label: 'Design Aptitude', percentage: 50, sourceSubjects: ['design-aptitude'] },
      { label: 'Mathematics', percentage: 30, sourceSubjects: ['mathematics'] },
      { label: 'English', percentage: 20, sourceSubjects: ['english'] },
    ],
    subjectWiseQuestions: {
      'design-aptitude': 100,
      mathematics: 60,
      english: 40,
    },
  },
  'net-natural-sciences': {
    label: 'NET Natural Sciences',
    durationMinutes: 180,
    totalQuestions: 200,
    distribution: [
      { label: 'Mathematics', percentage: 50, sourceSubjects: ['mathematics'] },
      { label: 'English', percentage: 50, sourceSubjects: ['english'] },
    ],
    subjectWiseQuestions: {
      mathematics: 100,
      english: 100,
    },
  },
};

function normalizeNetType(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (!value) return 'net-engineering';

  const aliases = {
    engineering: 'net-engineering',
    'net engineering': 'net-engineering',
    'net-engineering': 'net-engineering',
    applied: 'net-applied-sciences',
    'applied sciences': 'net-applied-sciences',
    'net applied sciences': 'net-applied-sciences',
    'net-applied-sciences': 'net-applied-sciences',
    business: 'net-business-social-sciences',
    'business & social sciences': 'net-business-social-sciences',
    'business and social sciences': 'net-business-social-sciences',
    'net-business-social-sciences': 'net-business-social-sciences',
    architecture: 'net-architecture',
    'net-architecture': 'net-architecture',
    'natural sciences': 'net-natural-sciences',
    'net-natural-sciences': 'net-natural-sciences',
  };

  return aliases[value] || value;
}

function allocateDistributionCounts(distribution, totalQuestions) {
  const base = distribution.map((item) => ({
    ...item,
    count: Math.floor((item.percentage / 100) * totalQuestions),
  }));

  let assigned = base.reduce((sum, item) => sum + item.count, 0);
  let cursor = 0;
  while (assigned < totalQuestions && base.length) {
    base[cursor % base.length].count += 1;
    assigned += 1;
    cursor += 1;
  }

  return base;
}

function pickFromPoolsByDistribution({ distribution, pool, totalQuestions, usedIds = new Set() }) {
  const counts = allocateDistributionCounts(distribution, totalQuestions);
  const selected = [];

  counts.forEach((entry) => {
    const allowedCanonicalSubjects = Array.from(new Set((entry.sourceSubjects || []).map((subject) => canonicalizeSubject(subject))));
    const candidates = shuffle(
      pool.filter((item) => {
        const id = mongoIdToString(item._id);
        if (!id || usedIds.has(id)) return false;
        return allowedCanonicalSubjects.includes(canonicalizeSubject(item.subject));
      }),
    );

    for (const question of candidates) {
      selected.push(question);
      usedIds.add(mongoIdToString(question._id));
      if (selected.filter((item) => allowedCanonicalSubjects.includes(canonicalizeSubject(item.subject))).length >= entry.count) {
        break;
      }
      if (selected.length >= totalQuestions) {
        break;
      }
    }
  });

  if (selected.length < totalQuestions) {
    const fallback = shuffle(pool.filter((item) => {
      const id = mongoIdToString(item._id);
      return id && !usedIds.has(id);
    }));
    for (const question of fallback) {
      selected.push(question);
      usedIds.add(mongoIdToString(question._id));
      if (selected.length >= totalQuestions) break;
    }
  }

  return selected.slice(0, totalQuestions);
}

function generateAdaptiveSet({ profile, allQuestions, weakTopics, questionCount, userProgress }) {
  const profileSubjects = Array.from(
    new Set(profile.distribution.flatMap((item) => item.sourceSubjects).map((subject) => canonicalizeSubject(subject))),
  );
  const inScope = allQuestions.filter((item) => profileSubjects.includes(canonicalizeSubject(item.subject)));

  const weakSet = new Set((weakTopics || []).map((item) => String(item).toLowerCase()));
  const averageScore = Number(userProgress?.averageScore || 0);
  const averageSecondsPerQuestion = Number(userProgress?.analytics?.averageSecondsPerQuestion || 0);

  const weakPool = inScope.filter((item) => weakSet.has(canonicalizeSubject(item.subject)) || weakSet.has(String(item.topic).toLowerCase()));
  const mediumPool = inScope.filter((item) => item.difficulty === 'Medium');
  const hardPool = inScope.filter((item) => item.difficulty === 'Hard');
  const easyPool = inScope.filter((item) => item.difficulty === 'Easy');

  let easyRatio = 0.4;
  let mediumRatio = 0.4;
  let hardRatio = 0.2;

  if (averageScore >= 80 && (averageSecondsPerQuestion === 0 || averageSecondsPerQuestion <= 75)) {
    easyRatio = 0.2;
    mediumRatio = 0.4;
    hardRatio = 0.4;
  } else if (averageScore < 55 || averageSecondsPerQuestion >= 120) {
    easyRatio = 0.55;
    mediumRatio = 0.3;
    hardRatio = 0.15;
  }

  const easyCount = Math.max(1, Math.round(questionCount * easyRatio));
  const mediumCount = Math.max(1, Math.round(questionCount * mediumRatio));
  const hardCount = Math.max(1, questionCount - easyCount - mediumCount);

  const selected = [];
  const usedIds = new Set();

  const fromWeak = shuffle(weakPool.length ? weakPool : easyPool);
  for (const question of fromWeak) {
    const id = mongoIdToString(question._id);
    if (!id || usedIds.has(id)) continue;
    selected.push(question);
    usedIds.add(id);
    if (selected.length >= easyCount) break;
  }

  const fromMedium = shuffle(mediumPool);
  for (const question of fromMedium) {
    const id = mongoIdToString(question._id);
    if (!id || usedIds.has(id)) continue;
    selected.push(question);
    usedIds.add(id);
    if (selected.length >= easyCount + mediumCount) break;
  }

  const fromHard = shuffle(hardPool);
  for (const question of fromHard) {
    const id = mongoIdToString(question._id);
    if (!id || usedIds.has(id)) continue;
    selected.push(question);
    usedIds.add(id);
    if (selected.length >= easyCount + mediumCount + hardCount) break;
  }

  if (selected.length < questionCount) {
    const fill = shuffle(inScope.filter((item) => {
      const id = mongoIdToString(item._id);
      return id && !usedIds.has(id);
    }));
    for (const question of fill) {
      selected.push(question);
      usedIds.add(mongoIdToString(question._id));
      if (selected.length >= questionCount) break;
    }
  }

  const difficultyRank = { Easy: 1, Medium: 2, Hard: 3 };
  selected.sort((a, b) => difficultyRank[a.difficulty] - difficultyRank[b.difficulty]);

  return selected.slice(0, questionCount);
}

function generateStudyPlan({ targetDate, preparationLevel, weakSubjects, dailyStudyHours }) {
  const now = new Date();
  const examDate = targetDate ? new Date(targetDate) : new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const daysLeft = Math.max(1, Math.ceil((examDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
  const weeks = Math.max(1, Math.ceil(daysLeft / 7));
  const focusSubjects = weakSubjects.length ? weakSubjects : ['mathematics', 'physics', 'chemistry', 'english'];

  const weeklyTargets = Array.from({ length: weeks }, (_, index) => {
    const subject = focusSubjects[index % focusSubjects.length];
    return {
      week: index + 1,
      focus: subject,
      target: `Complete ${subject} modules and one timed test`,
    };
  });

  const dailySchedule = [
    { block: 'Session 1', durationHours: Math.max(1, Math.round(dailyStudyHours * 0.4)), activity: 'Concept learning + notes' },
    { block: 'Session 2', durationHours: Math.max(1, Math.round(dailyStudyHours * 0.35)), activity: 'Topic MCQs + review' },
    { block: 'Session 3', durationHours: Math.max(1, Math.round(dailyStudyHours * 0.25)), activity: 'Revision + weak topic drilling' },
  ];

  return {
    generatedAt: new Date().toISOString(),
    targetDate: examDate.toISOString().slice(0, 10),
    daysLeft,
    preparationLevel,
    weakSubjects,
    dailyStudyHours,
    weeklyTargets,
    dailySchedule,
    roadmap: [
      'Foundation and formula consolidation',
      'Topic-wise practice and adaptive drills',
      'Full mock tests and revision',
    ],
  };
}

async function refreshUserProgress(userId) {
  const attempts = await AttemptModel.find({ userId }).sort({ attemptedAt: -1 }).lean();

  const totalQuestions = attempts.reduce((sum, item) => sum + (Number(item.totalQuestions) || 0), 0);
  const totalMinutes = attempts.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
  const scores = attempts.map((item) => Number(item.score) || 0);
  const averageScore = scores.length ? Math.round(scores.reduce((sum, v) => sum + v, 0) / scores.length) : 0;

  const bySubject = new Map();
  let totalElapsedSeconds = 0;
  attempts.forEach((item) => {
    const current = bySubject.get(item.subject) || { total: 0, count: 0 };
    current.total += Number(item.score) || 0;
    current.count += 1;
    bySubject.set(item.subject, current);
    const elapsed = Number(item.metadata?.elapsedSeconds || 0);
    if (elapsed > 0) {
      totalElapsedSeconds += elapsed;
      return;
    }
    totalElapsedSeconds += Math.max(0, Number(item.durationMinutes || 0) * 60);
  });

  const weakTopics = [];
  const subjectInsights = [];
  for (const [subject, aggregate] of bySubject.entries()) {
    const avg = aggregate.count ? aggregate.total / aggregate.count : 0;
    subjectInsights.push({ subject, averageScore: Number(avg.toFixed(1)), attempts: aggregate.count });
    if (avg < 60) weakTopics.push(subject);
  }

  subjectInsights.sort((a, b) => b.averageScore - a.averageScore);
  const strengths = subjectInsights.filter((item) => item.averageScore >= 75).map((item) => item.subject);
  const weaknesses = subjectInsights.filter((item) => item.averageScore < 60).map((item) => item.subject);
  const averageSecondsPerQuestion = totalQuestions > 0
    ? Number((totalElapsedSeconds / totalQuestions).toFixed(1))
    : 0;

  let level = 'balanced';
  if (averageScore >= 80 && (averageSecondsPerQuestion === 0 || averageSecondsPerQuestion <= 75)) {
    level = 'advanced';
  } else if (averageScore < 55 || averageSecondsPerQuestion >= 120) {
    level = 'foundation';
  }

  await UserModel.findByIdAndUpdate(userId, {
    $set: {
      'progress.questionsSolved': totalQuestions,
      'progress.testsCompleted': attempts.length,
      'progress.averageScore': averageScore,
      'progress.completedTests': attempts.map((item) => String(item._id)),
      'progress.scores': scores,
      'progress.studyHours': Number((totalMinutes / 60).toFixed(1)),
      'progress.weakTopics': weakTopics,
      'progress.practiceHistory': attempts.slice(0, 200),
      'progress.analytics.weeklyProgress': attempts.slice(0, 12).map((item) => ({ date: item.attemptedAt, score: item.score })),
      'progress.analytics.accuracyTrend': attempts.slice(0, 12).map((item) => ({ date: item.attemptedAt, accuracy: item.score })),
      'progress.analytics.subjectInsights': subjectInsights,
      'progress.analytics.averageSecondsPerQuestion': averageSecondsPerQuestion,
      'progress.analytics.adaptiveProfile': {
        level,
        strengths,
        weaknesses,
      },
    },
  });
}

app.get('/api/health', async (_req, res) => {
  if (RESEND_API_KEY) {
    await fetchResendDomains().catch(() => []);
  }
  const build = getBuildInfo();
  const mongo = getMongoHealth();
  const memory = process.memoryUsage();
  // Never block health on Redis connect — report in-process state only.
  // Presence flags only — never log or return secret values.
  const payload = {
    status: 'ok',
    message: 'Backend is live',
    uptimeSec: Math.floor(process.uptime()),
    build,
    mongo,
    mcqIdRepair: lastMcqIdRepair,
    firebaseAdminConfigured: Boolean(firebaseAdminAuth),
    firebaseAdminMissingEnv: getMissingFirebaseAdminEnvVars(),
    envPresence: {
      NODE_ENV: Boolean(String(process.env.NODE_ENV || '').trim()),
      NODE_ENV_VALUE: String(process.env.NODE_ENV || '').trim() || '(unset → app defaults to development)',
      MONGODB_URI: Boolean(String(process.env.MONGODB_URI || '').trim()),
      DATABASE_URL: Boolean(String(process.env.DATABASE_URL || '').trim()),
      MONGO_URI: Boolean(String(process.env.MONGO_URI || '').trim()),
      JWT_SECRET: Boolean(String(process.env.JWT_SECRET || '').trim()),
      JWT_REFRESH_SECRET: Boolean(String(process.env.JWT_REFRESH_SECRET || '').trim()),
      FIREBASE_SERVICE_ACCOUNT_JSON: Boolean(String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_ADMIN_CREDENTIALS_JSON || '').trim()),
      FIREBASE_SERVICE_ACCOUNT_BASE64: Boolean(String(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || '').trim()),
      FIREBASE_PROJECT_ID: Boolean(String(process.env.FIREBASE_PROJECT_ID || process.env.FIREBASE_ADMIN_PROJECT_ID || '').trim()),
      FIREBASE_CLIENT_EMAIL: Boolean(String(process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '').trim()),
      FIREBASE_PRIVATE_KEY: Boolean(String(process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').trim()),
      ADMIN_LOGIN_EMAIL: Boolean(String(process.env.ADMIN_LOGIN_EMAIL || process.env.ADMIN_EMAIL || '').trim()),
      ADMIN_LOGIN_PASSWORD: Boolean(String(process.env.ADMIN_LOGIN_PASSWORD || process.env.ADMIN_PASSWORD || '').trim()),
      CORS_ALLOWED_ORIGINS: Boolean(String(process.env.CORS_ALLOWED_ORIGINS || process.env.NET360_CORS_ORIGINS || '').trim()),
      ISSUE_AUTH_BODY_TOKENS: String(process.env.ISSUE_AUTH_BODY_TOKENS ?? '(unset → default true)'),
      AUTH_COOKIE_DOMAIN: Boolean(String(process.env.AUTH_COOKIE_DOMAIN || '').trim()),
      SMTP_HOST: Boolean(SMTP_HOST),
      SMTP_USER: Boolean(SMTP_USER),
      SMTP_PASS: Boolean(SMTP_PASS),
      SMTP_FROM_EMAIL: Boolean(SMTP_FROM_EMAIL),
      RESEND_API_KEY: Boolean(RESEND_API_KEY),
      RESEND_FROM_EMAIL: Boolean(RESEND_FROM_EMAIL),
      BREVO_API_KEY: Boolean(String(process.env.BREVO_API_KEY || '').trim()),
      BREVO_FROM_EMAIL: Boolean(String(process.env.BREVO_FROM_EMAIL || '').trim()),
      NET360_PUBLIC_APP_URL: Boolean(NET360_PUBLIC_APP_URL),
      REDIS_URL: Boolean(String(process.env.REDIS_URL || '').trim()),
      REDIS_HOST: Boolean(String(process.env.REDIS_HOST || '').trim()),
      RAILWAY_ENVIRONMENT_NAME: String(process.env.RAILWAY_ENVIRONMENT_NAME || '').trim() || '(unset)',
      RAILWAY_SERVICE_NAME: String(process.env.RAILWAY_SERVICE_NAME || '').trim() || '(unset)',
    },
    smtp: {
      configured: smtpRuntime.enabled,
      verified: smtpRuntime.verified,
      missingEnv: smtpMissingEnv,
      publicAppUrlConfigured: Boolean(NET360_PUBLIC_APP_URL),
      lastError: smtpRuntime.verifyError || '',
      activePort: smtpRuntime.activePort || 0,
      resendConfigured: Boolean(RESEND_API_KEY),
      resendLastStatus: resendRuntime.lastStatus || 0,
      resendLastError: resendRuntime.lastError || '',
      resendLastFrom: resendRuntime.lastFrom || '',
      resendDomains: Array.isArray(resendRuntime.domains) ? resendRuntime.domains : [],
    },
    redis: {
      configured: isRedisConfigured(),
      ready: isRedisReady(),
      socketIoAdapter: isSocketIoRedisAdapterReady(),
    },
    socketIo: {
      enabled: Boolean(getIo()),
    },
    process: {
      pid: process.pid,
      memoryMb: {
        rss: Math.round(memory.rss / 1024 / 1024),
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
      },
    },
    checkedAt: new Date().toISOString(),
  };

  res.status(200).json(payload);
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/health/ready', async (_req, res) => {
  const mongo = getMongoHealth();
  const build = getBuildInfo();
  // Accept connecting during Railway startup so health checks do not flap to 503
  // while mongoose is establishing the first Atlas connection.
  const mongoOk = !mongo.configured
    || mongo.connected
    || mongo.readyState === 2
    || mongo.reconnectInFlight
    || mongo.reconnectScheduled;
  const ready = mongoOk;

  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    mongo,
    build: {
      commit: build.commit,
      commitShort: build.commitShort,
      deployedAt: build.deployedAt,
    },
    checkedAt: new Date().toISOString(),
  });
});

app.get('/api/version', (_req, res) => {
  const build = getBuildInfo();
  res.json({
    service: build.service,
    commit: build.commit,
    commitShort: build.commitShort,
    branch: build.branch,
    deployedAt: build.deployedAt,
    buildHost: build.buildHost,
    nodeVersion: build.nodeVersion,
    env: build.env,
    pid: build.pid,
    pm2Instance: build.pm2Instance,
  });
});

app.get('/api/test', (_req, res) => {
  res.json({ message: 'API working fine' });
});

app.get('/api/admin/system-status', authMiddleware, requireAdmin, async (_req, res) => {
  const openAiContext = await getOpenAiClientContext();
  const configured = Boolean(openAiContext.client);
  const keySource = openAiContext.keySource;

  res.json({
    openai: {
      configured,
      model: openAiContext.model,
      keySource,
    },
    serverTime: new Date().toISOString(),
  });
});

app.get('/api/admin/openai-health', authMiddleware, requireAdmin, async (_req, res) => {
  try {
    const probe = await runOpenAiConnectionProbe('admin-health-endpoint');
    res.status(Number(probe.status || (probe.ok ? 200 : 500))).json({
      openai: {
        configured: probe.configured,
        keySource: probe.keySource,
        model: probe.model,
        ok: probe.ok,
        category: probe.category,
        code: probe.code || null,
        message: probe.message,
        detail: probe.detail,
      },
      checkedAt: probe.checkedAt,
    });
  } catch (error) {
    res.status(500).json({
      openai: {
        configured: false,
        ok: false,
        category: 'endpoint-failure',
        code: null,
        message: 'OpenAI health check endpoint failed unexpectedly.',
        detail: error instanceof Error ? error.message : 'Unknown error.',
      },
      checkedAt: new Date().toISOString(),
    });
  }
});

app.get('/api/recommendations/adaptive', authMiddleware, async (req, res) => {
  const questionCount = clamp(Number(req.query.questionCount) || 15, 5, 40);
  const preferredSubject = canonicalizeSubject(req.query.subject || '');
  const weakTopics = Array.isArray(req.user.progress?.weakTopics)
    ? req.user.progress.weakTopics.map((item) => String(item || '').toLowerCase()).filter(Boolean)
    : [];

  const preferredSubjectMatcher = buildSubjectMatcher(preferredSubject);
  const subjectFilter = preferredSubjectMatcher ? { subject: preferredSubjectMatcher } : {};
  const pool = await MCQModel.find(subjectFilter).select(MCQ_SELECT).limit(1200).lean();
  if (!pool.length) {
    res.status(404).json({ error: 'No questions available for adaptive recommendation.' });
    return;
  }

  const selected = generateAdaptiveSet({
    profile: {
      distribution: [{ sourceSubjects: Array.from(new Set(pool.map((item) => String(item.subject || '').toLowerCase()))) }],
    },
    allQuestions: pool,
    weakTopics,
    questionCount,
    userProgress: req.user.progress || defaultProgress(),
  });

  res.json({
    recommendation: {
      level: String(req.user.progress?.analytics?.adaptiveProfile?.level || 'balanced'),
      strengths: req.user.progress?.analytics?.adaptiveProfile?.strengths || [],
      weaknesses: req.user.progress?.analytics?.adaptiveProfile?.weaknesses || weakTopics,
      averageScore: Number(req.user.progress?.averageScore || 0),
      averageSecondsPerQuestion: Number(req.user.progress?.analytics?.averageSecondsPerQuestion || 0),
    },
    mcqs: selected.map((item) => serializeMcq(item)),
  });
});

app.get('/api/public/nust-admissions-feed', async (_req, res) => {
  const now = Date.now();
  const hasCache = Number(nustUpdatesCache.fetchedAt || 0) > 0;

  if (!hasCache) {
    await refreshNustAdmissionsCache({ force: true });
  } else if ((now - Number(nustUpdatesCache.fetchedAt || 0)) >= NUST_ADMISSIONS_REFRESH_MS) {
    void refreshNustAdmissionsCache({ force: true });
  }

  const source = nustUpdatesCache.lastError
    ? (hasCache ? 'stale-cache' : 'seed')
    : (hasCache ? 'cache' : 'seed');
  const safeNotices = filterNustNotices(nustUpdatesCache.notices);

  res.json({
    source,
    fetchedAt: nustUpdatesCache.lastSuccessAt || nustUpdatesCache.fetchedAt
      ? new Date(nustUpdatesCache.lastSuccessAt || nustUpdatesCache.fetchedAt).toISOString()
      : null,
    lastUpdatedFromNust: nustUpdatesCache.lastSuccessAt
      ? new Date(nustUpdatesCache.lastSuccessAt).toISOString()
      : null,
    sessionLabel: nustUpdatesCache.sessionLabel || '',
    refreshIntervalMs: NUST_ADMISSIONS_REFRESH_MS,
    dates: source === 'seed' ? [] : (Array.isArray(nustUpdatesCache.dates) ? nustUpdatesCache.dates : []),
    notices: source === 'seed' ? [] : safeNotices,
  });
});

app.get('/api/public/nust-updates', async (_req, res) => {
  const now = Date.now();
  if (nustUpdatesCache.fetchedAt <= 0 || (now - nustUpdatesCache.fetchedAt) >= NUST_UPDATES_CACHE_MS) {
    await refreshNustAdmissionsCache({ force: true });
  }
  const safeUpdates = filterNustNotices(nustUpdatesCache.updates);
  const hasLiveUpdates = Number(nustUpdatesCache.lastSuccessAt || nustUpdatesCache.fetchedAt || 0) > 0;

  res.json({
    source: hasLiveUpdates ? (nustUpdatesCache.lastError ? 'stale-cache' : 'cache') : 'seed',
    fetchedAt: nustUpdatesCache.fetchedAt ? new Date(nustUpdatesCache.fetchedAt).toISOString() : null,
    updates: hasLiveUpdates ? safeUpdates : [],
  });
});

app.post('/api/auth/signup-request', async (_req, res) => {
  res.status(410).json({
    error: 'Signup requests are disabled. Use direct account creation via /api/auth/register.',
  });
});

app.post('/api/auth/signup-token-inbox', (_req, res) => {
  res.status(410).json({
    error: 'Signup tokens are disabled. Use direct account creation via /api/auth/register.',
  });
});

async function createDirectStudentAccount(req, res) {
  const firebaseIdToken = String(req.body?.firebaseIdToken || '').trim();
  let firebaseIdentity;
  try {
    firebaseIdentity = await verifyFirebaseUserToken(firebaseIdToken);
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : 'Invalid Firebase token.' });
    return;
  }

  const email = normalizeEmail(req.body?.email || firebaseIdentity.email);
  if (normalizeEmail(req.body?.email || '') && normalizeEmail(req.body?.email || '') !== firebaseIdentity.email) {
    res.status(400).json({ error: 'Firebase token email does not match registration email.' });
    return;
  }
  const firstName = sanitizeHumanName(req.body?.firstName || '');
  const lastName = sanitizeHumanName(req.body?.lastName || '');
  const deviceId = sanitizeDeviceId(req.body?.deviceId || req.headers['user-agent'] || '');
  const ua = String(req.headers['user-agent'] || '').slice(0, 250);
  const lastIp = String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45);

  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }

  const escaped = escapeRegexLiteral(email, 254);
  const emailFilter = escaped
    ? { email: { $regex: `^${escaped}$`, $options: 'i' } }
    : { email };

  const [existingByEmail, existingByFirebaseUid] = await Promise.all([
    UserModel.findOne(emailFilter)
      .select('email phone subscription authProvider firebaseUid role _id')
      .lean(),
    UserModel.findOne({ firebaseUid: firebaseIdentity.uid }).lean(),
  ]);

  if (existingByFirebaseUid) {
    res.status(409).json({
      error: 'This email is already registered. Please sign in.',
      code: 'EMAIL_ALREADY_REGISTERED',
    });
    return;
  }

  if (existingByEmail) {
    if (!isLegacyStudentForFirebaseMigration(existingByEmail)) {
      res.status(409).json({
        error: 'This email is already registered. Please sign in.',
        code: 'EMAIL_ALREADY_REGISTERED',
      });
      return;
    }

    const user = await UserModel.findById(existingByEmail._id);
    if (!user) {
      res.status(500).json({ error: 'Registration failed.' });
      return;
    }

    const passwordHash = await bcrypt.hash(`firebase:${firebaseIdentity.uid}:${crypto.randomUUID()}`, 12);
    user.email = normalizeEmail(user.email || email);
    user.passwordHash = passwordHash;
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    user.authProvider = 'firebase';
    if (firebaseIdentity.signInProvider) {
      user.authProviderDetail = normalizeAuthProviderDetail(firebaseIdentity.signInProvider);
    }
    user.firebaseUid = firebaseIdentity.uid;
    user.securityQuestion = '';
    user.securityAnswerHash = '';
    user.securityAnswerEncrypted = '';
    user.activeSession = {
      sessionId: crypto.randomUUID(),
      deviceId,
      startedAt: new Date(),
      lastSeenAt: new Date(),
      userAgent: ua,
      lastIp,
    };
    await user.save();
    const syncedTrial = await syncTrialStateFromLedger(UserModel, user._id, {
      trialLedgerModel: FreeTrialLedgerModel,
      identity: resolveTrialIdentitySignals(req, user),
    });
    if (syncedTrial?.subscription) {
      user.subscription = syncedTrial.subscription;
    }

    const payload = await issueAuthPayload(user, req);
    setAuthCookies(res, payload.token, payload.refreshToken, req);
    setAuthTransportDiagnosticsHeaders(req, res, payload);
    mirrorStudentSessionRedis(user._id, user.activeSession.sessionId, deviceId);
    res.status(201).json(buildAuthJsonBody(req, payload));
    return;
  }

  const passwordHash = await bcrypt.hash(`firebase:${firebaseIdentity.uid}:${crypto.randomUUID()}`, 12);
  const isGoogleSignup = isGoogleSignInProvider(firebaseIdentity.signInProvider);
  const authProviderDetail = normalizeAuthProviderDetail(
    firebaseIdentity.signInProvider || (isGoogleSignup ? 'google' : 'password'),
  );
  const activeSession = {
    sessionId: crypto.randomUUID(),
    deviceId,
    startedAt: new Date(),
    lastSeenAt: new Date(),
    userAgent: ua,
    lastIp,
  };

  const user = await UserModel.create({
    email,
    passwordHash,
    firstName,
    lastName,
    phone: '',
    role: 'student',
    authProvider: 'firebase',
    authProviderDetail,
    firebaseUid: firebaseIdentity.uid,
    securityQuestion: '',
    securityAnswerHash: '',
    securityAnswerEncrypted: '',
    requiresEmailVerification: !isGoogleSignup,
    emailVerifiedAt: isGoogleSignup ? new Date() : null,
    activeSession: isGoogleSignup ? activeSession : null,
    preferences: defaultPreferences(),
    progress: defaultProgress(),
    welcomeEmailSent: false,
  });
  const syncedTrial = await syncTrialStateFromLedger(UserModel, user._id, {
    trialLedgerModel: FreeTrialLedgerModel,
    identity: resolveTrialIdentitySignals(req, user),
  });
  if (syncedTrial?.subscription) {
    user.subscription = syncedTrial.subscription;
  }

  queueWelcomeEmail(user);

  if (!isGoogleSignup) {
    await sendStudentEmailVerification(user);
    res.status(201).json({
      ok: true,
      verificationRequired: true,
      email: user.email,
      message: 'Check your email to verify your account before signing in.',
    });
    return;
  }

  const payload = await issueAuthPayload(user, req);
  setAuthCookies(res, payload.token, payload.refreshToken, req);
  setAuthTransportDiagnosticsHeaders(req, res, payload);
  mirrorStudentSessionRedis(user._id, user.activeSession.sessionId, deviceId);
  res.status(201).json(buildAuthJsonBody(req, payload));
}

app.post('/api/auth/register-with-token', async (req, res) => {
  try {
    await createDirectStudentAccount(req, res);
  } catch {
    res.status(500).json({ error: 'Registration failed.' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    await createDirectStudentAccount(req, res);
  } catch {
    res.status(500).json({ error: 'Registration failed.' });
  }
});

app.get('/api/auth/verify-email', async (req, res) => {
  const rawToken = String(req.query?.token || '').trim();
  if (!rawToken || rawToken.length > 256) {
    res.status(400).json({
      error: 'This verification link is missing or invalid.',
      code: 'INVALID_VERIFICATION_TOKEN',
    });
    return;
  }
  try {
    const tokenHash = hashToken(rawToken);
    const user = await UserModel.findOne({ emailVerifyTokenHash: tokenHash });
    if (!user) {
      res.status(400).json({
        error: 'This verification link is invalid or has already been used.',
        code: 'INVALID_VERIFICATION_TOKEN',
      });
      return;
    }
    if (user.emailVerifiedAt || user.requiresEmailVerification !== true) {
      clearEmailVerificationToken(user);
      await user.save();
      res.json({ ok: true, alreadyVerified: true, email: user.email });
      return;
    }
    if (!user.emailVerifyExpiresAt || new Date(user.emailVerifyExpiresAt).getTime() <= Date.now()) {
      res.status(400).json({
        error: 'This verification link has expired. Request a new verification email.',
        code: 'VERIFICATION_TOKEN_EXPIRED',
      });
      return;
    }
    markEmailVerified(user);
    await user.save();
    res.json({ ok: true, email: user.email });
  } catch (error) {
    console.error('[auth/verify-email]', error?.message || error);
    res.status(500).json({ error: 'Could not verify this email. Please try again.' });
  }
});

app.post('/api/auth/resend-verification', async (req, res) => {
  const generic = {
    ok: true,
    message: 'If this account needs verification, we sent a new email.',
  };
  const email = normalizeEmail(req.body?.email || '');
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  try {
    const escaped = escapeRegexLiteral(email, 254);
    const user = escaped
      ? await UserModel.findOne({ email: { $regex: `^${escaped}$`, $options: 'i' } })
      : null;
    if (!user || !accountNeedsEmailVerification(user)) {
      res.status(200).json(generic);
      return;
    }
    const result = await sendStudentEmailVerification(user);
    if (!result.sent) {
      const retryAfterSeconds = Number(result.retryAfterSeconds || 60);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: result.reason === 'cooldown'
          ? 'Please wait a moment before requesting another verification email.'
          : 'Too many verification emails. Please try again later.',
        code: 'VERIFICATION_EMAIL_RATE_LIMITED',
        retryAfterSeconds,
      });
      return;
    }
    res.status(200).json(generic);
  } catch (error) {
    console.error('[auth/resend-verification]', error?.message || error);
    res.status(200).json(generic);
  }
});

/** Emergency / dev-only open registration. Set ALLOW_OPEN_REGISTER=true to enable. */
app.post('/api/auth/register-fallback', async (req, res) => {
  if (String(process.env.ALLOW_OPEN_REGISTER || '').toLowerCase() !== 'true') {
    res.status(404).json({ error: 'Not found.' });
    return;
  }
  try {
    const email = normalizeEmail(req.body?.email || '');
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    const escaped = escapeRegexLiteral(email, 254);
    const existing = escaped
      ? await UserModel.findOne({ email: { $regex: `^${escaped}$`, $options: 'i' } })
      : null;
    if (existing) {
      res.status(409).json({
        error: 'This email is already registered. Please sign in.',
        code: 'EMAIL_ALREADY_REGISTERED',
      });
      return;
    }
    const passwordHash = await hashPassword(password);
    const user = await UserModel.create({
      email,
      passwordHash,
      firstName: sanitizeHumanName(req.body?.firstName || ''),
      lastName: sanitizeHumanName(req.body?.lastName || ''),
      role: 'student',
      authProvider: 'local',
      authProviderDetail: 'password',
      requiresEmailVerification: true,
      emailVerifiedAt: null,
      preferences: defaultPreferences(),
      progress: defaultProgress(),
    });
    await sendStudentEmailVerification(user);
    res.status(201).json({
      ok: true,
      verificationRequired: true,
      email: user.email,
      user: {
        id: String(user._id),
        email: user.email,
        role: user.role || 'student',
      },
    });
  } catch (error) {
    if (error && error.code === 11000) {
      res.status(409).json({
        error: 'This email is already registered. Please sign in.',
        code: 'EMAIL_ALREADY_REGISTERED',
      });
      return;
    }
    console.error('[auth/register-fallback]', error?.message || error);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    if (!IS_PRODUCTION || String(process.env.NET360_AUTH_DEBUG || '').trim() === '1') {
      console.log('[auth/login] attempt', { email: req.body?.email });
    }
    const mongoLoginHealth = getMongoHealth();
    if (!mongoLoginHealth.configured || !mongoLoginHealth.connected) {
      res.status(503).json({
        error: 'Authentication service temporarily unavailable. Database is not connected.',
        code: 'MONGO_UNAVAILABLE',
      });
      return;
    }
    const parsed = loginBodySchema.safeParse(req.body || {});
    if (!parsed.success) {
      await logSecurityEvent(req, {
        eventType: 'auth.login_invalid_payload',
        severity: 'warning',
      });
      res.status(400).json({ error: 'Invalid login request.' });
      return;
    }

    const email = normalizeEmail(parsed.data.email);
    const password = String(parsed.data.password || '');
    const firebaseIdToken = String(parsed.data.firebaseIdToken || '').trim();
    const forceLogin = Boolean(parsed.data.forceLogin || parsed.data.forceLogoutOtherDevice);
    const deviceId = sanitizeDeviceId(parsed.data.deviceId || req.headers['user-agent'] || '');
    if (!email || (!password && !firebaseIdToken)) {
      await logSecurityEvent(req, {
        eventType: 'auth.login_missing_credentials',
        severity: 'warning',
        actorEmail: email,
      });
      res.status(400).json({ error: 'Email and authentication credentials are required.' });
      return;
    }

    if (!isValidEmail(email)) {
      await logSecurityEvent(req, {
        eventType: 'auth.login_invalid_email',
        severity: 'warning',
        actorEmail: email,
      });
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }

    const envAdminAttempt = isEnvAdminLoginAttempt(email, password);
    let verifiedFirebase = null;
    if (!envAdminAttempt) {
      try {
        verifiedFirebase = await verifyFirebaseUserToken(firebaseIdToken);
      } catch (error) {
        res.status(401).json({ error: error instanceof Error ? error.message : 'Invalid Firebase token.' });
        return;
      }
      if (verifiedFirebase.email !== email) {
        res.status(400).json({ error: 'Firebase token email does not match login email.' });
        return;
      }
    }
    let user = null;

    if (envAdminAttempt) {
      user = await ensureEnvAdminUserForLogin(email, password);
    } else {
      user = await UserModel.findOne({
        $or: [
          { firebaseUid: verifiedFirebase.uid },
          { email: { $regex: `^${escapeRegexLiteral(email, 254)}$`, $options: 'i' } },
        ],
      }).select('+password');
    }

    if (!user) {
      await logSecurityEvent(req, {
        eventType: 'auth.login_user_not_found',
        severity: 'warning',
        actorEmail: email,
      });
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (!IS_PRODUCTION || String(process.env.NET360_AUTH_DEBUG || '').trim() === '1') {
      console.log('[auth/login] user:', { id: String(user._id), email: user.email });
    }

    if (!envAdminAttempt && accountNeedsEmailVerification(user)) {
      await logSecurityEvent(req, {
        eventType: 'auth.email_not_verified',
        severity: 'info',
        actorUserId: user._id,
        actorEmail: user.email,
      });
      res.status(403).json(emailNotVerifiedBody(user));
      return;
    }

    if (!envAdminAttempt) {
      if (String(user.authProvider || 'local') !== 'firebase') {
        user.authProvider = 'firebase';
      }
      if (String(user.firebaseUid || '') !== String(verifiedFirebase.uid)) {
        user.firebaseUid = String(verifiedFirebase.uid);
      }
      if (verifiedFirebase.signInProvider) {
        user.authProviderDetail = normalizeAuthProviderDetail(verifiedFirebase.signInProvider);
      }

      const storedHash = String(user.passwordHash || user.password || '').trim();
      if (!storedHash) {
        user.passwordHash = await hashPassword(`firebase:${verifiedFirebase.uid}:${crypto.randomUUID()}`);
      }
    } else {
      if (!IS_PRODUCTION || String(process.env.NET360_AUTH_DEBUG || '').trim() === '1') {
        console.log('[auth/login] env admin credentials accepted');
      }
    }

    let role = user.role || 'student';

    if (role === 'student') {
      const activeSession = user.activeSession || null;
      const ua = String(req.headers['user-agent'] || '').slice(0, 250);
      const lastIp = String(req.ip || req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45);
      const conflictingDevice = Boolean(
        activeSession?.deviceId && activeSession.deviceId !== deviceId,
      );

      const loginAudit = !IS_PRODUCTION
        || String(process.env.NET360_AUTH_DEBUG || '').trim() === '1'
        || String(process.env.NET360_AUTH_LOGIN_AUDIT || '').trim() === '1';
      if (loginAudit) {
        console.log('[auth/login] request', {
          email: redactEmailForLog(email),
          userId: String(user._id),
          hasPassword: Boolean(password),
          hasFirebaseToken: Boolean(firebaseIdToken),
          deviceFp: authDeviceFingerprint(deviceId),
          hadActiveSession: Boolean(activeSession?.sessionId),
          conflictingDevice,
          forceLogin,
          strictDeviceConfirm: shouldRequireDeviceLoginConfirmation(),
        });
      }

      /*
       * Single-session policy: when another device is active, require explicit client confirmation.
       * Client retries with forceLogin (or legacy forceLogoutOtherDevice) to replace the previous session.
       */
      if (conflictingDevice && shouldRequireDeviceLoginConfirmation() && !forceLogin) {
        await logSecurityEvent(req, {
          eventType: 'auth.active_session_conflict',
          severity: 'info',
          actorUserId: user._id,
          actorEmail: user.email,
          metadata: {
            existingDeviceFp: authDeviceFingerprint(activeSession.deviceId),
            attemptedDeviceFp: authDeviceFingerprint(deviceId),
          },
        });
        console.warn('[auth/login] blocked: active session on another device', {
          userId: String(user._id),
          email: redactEmailForLog(email),
          code: 'ACTIVE_SESSION_ELSEWHERE',
        });
        res.status(409).json({
          error: 'Your account is already active on another device.',
          message: 'Account already active on another device.',
          code: 'ACTIVE_SESSION_ELSEWHERE',
          canForceLogin: true,
          existingDevice: authDeviceFingerprint(activeSession?.deviceId),
          existingPlatform: inferSessionPlatform(activeSession?.deviceId, activeSession?.userAgent),
        });
        return;
      }

      if (conflictingDevice) {
        console.log('[auth/login] session_takeover', {
          userId: String(user._id),
          email: redactEmailForLog(email),
          previousSessionId: String(activeSession.sessionId || ''),
          previousDeviceFp: authDeviceFingerprint(activeSession.deviceId),
          newDeviceFp: authDeviceFingerprint(deviceId),
          clientAcknowledgedReplace: Boolean(forceLogin),
        });
        await logSecurityEvent(req, {
          eventType: 'auth.session_takeover',
          severity: 'info',
          actorUserId: user._id,
          actorEmail: user.email,
          metadata: {
            previousSessionId: String(activeSession.sessionId || ''),
            previousDeviceFp: authDeviceFingerprint(activeSession.deviceId),
            newDeviceFp: authDeviceFingerprint(deviceId),
          },
        });
      }

      const previousSessionId = activeSession?.sessionId ? String(activeSession.sessionId) : null;

      user.activeSession = {
        sessionId: crypto.randomUUID(),
        deviceId,
        startedAt: new Date(),
        lastSeenAt: new Date(),
        userAgent: ua,
        lastIp,
      };
      const newSessionId = user.activeSession.sessionId;

      if (conflictingDevice) {
        user.refreshTokens = [];
      }

      const syncedTrial = await syncTrialStateFromLedger(UserModel, user._id, {
        trialLedgerModel: FreeTrialLedgerModel,
        identity: resolveTrialIdentitySignals(req, user),
      });
      if (syncedTrial?.subscription) {
        user.subscription = syncedTrial.subscription;
      }

      const payload = await issueAuthPayload(user, req);
      setAuthCookies(res, payload.token, payload.refreshToken, req);
      setAuthTransportDiagnosticsHeaders(req, res, payload);
      await logSecurityEvent(req, {
        eventType: 'auth.login_success',
        severity: 'info',
        actorUserId: user._id,
        actorEmail: user.email,
        ...(conflictingDevice
          ? { metadata: { sessionTakeover: true } }
          : {}),
      });
      mirrorStudentSessionRedis(user._id, newSessionId, deviceId);
      queueWelcomeEmail(user);
      if (previousSessionId && previousSessionId !== newSessionId) {
        notifyRevokedStudentSession(String(user._id), previousSessionId);
        console.log('[auth/login] revoked_previous_session', {
          userId: String(user._id),
          previousSessionId,
          newSessionId,
        });
      }
      if (loginAudit) {
        console.log('[auth/login] session_created', {
          userId: String(user._id),
          newSessionId,
          deviceFp: authDeviceFingerprint(deviceId),
        });
      }
      res.status(200).json(buildAuthJsonBody(req, payload));
      return;
    }

    const payload = await issueAuthPayload(user, req);
    setAuthCookies(res, payload.token, payload.refreshToken, req);
    setAuthTransportDiagnosticsHeaders(req, res, payload);
    await logSecurityEvent(req, {
      eventType: 'auth.login_success',
      severity: 'info',
      actorUserId: user._id,
      actorEmail: user.email,
    });
    if (!IS_PRODUCTION || String(process.env.NET360_AUTH_DEBUG || '').trim() === '1') {
      console.log('[auth/login] success', { email: user.email, role });
    }
    res.status(200).json(buildAuthJsonBody(req, payload));
  } catch (error) {
    console.error('LOGIN ERROR:', error?.message || error);
    console.error('[auth/login] server error:', error?.message || error);
    await logSecurityEvent(req, {
      eventType: 'auth.login_error',
      severity: 'critical',
    });
    res.status(500).json({ error: 'Login failed.', detail: IS_PRODUCTION ? undefined : String(error?.message || error) });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  const refreshToken = String(req.body?.refreshToken || readCookie(req, REFRESH_TOKEN_COOKIE_NAME) || '').trim();
  if (!refreshToken) {
    await logSecurityEvent(req, {
      eventType: 'auth.refresh_missing_token',
      severity: 'warning',
    });
    res.status(400).json({ error: 'Refresh token is required.' });
    return;
  }

  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    if (payload?.type !== 'refresh') {
      await logSecurityEvent(req, {
        eventType: 'auth.refresh_invalid_type',
        severity: 'warning',
      });
      clearAuthCookies(res, req);
      res.status(401).json({ error: 'Invalid refresh token.' });
      return;
    }

    const user = await UserModel.findById(payload.userId);
    if (!user) {
      await logSecurityEvent(req, {
        eventType: 'auth.refresh_user_not_found',
        severity: 'warning',
      });
      clearAuthCookies(res, req);
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    if (accountNeedsEmailVerification(user)) {
      clearAuthCookies(res, req);
      res.status(403).json(emailNotVerifiedBody(user));
      return;
    }

    const tokenHash = hashToken(refreshToken);
    const found = (user.refreshTokens || []).find((item) => item.tokenHash === tokenHash && new Date(item.expiresAt).getTime() > Date.now());

    if (!found) {
      await logSecurityEvent(req, {
        eventType: 'auth.refresh_revoked',
        severity: 'warning',
        actorUserId: user._id,
        actorEmail: user.email,
      });
      clearAuthCookies(res, req);
      res.status(401).json({ error: 'Refresh token revoked or expired.' });
      return;
    }

    if ((user.role || 'student') === 'student') {
      const tokenSessionId = String(payload.sessionId || '');
      const activeSessionId = String(user.activeSession?.sessionId || '');
      if (!tokenSessionId || !activeSessionId || tokenSessionId !== activeSessionId) {
        user.refreshTokens = (user.refreshTokens || []).filter((item) => item.tokenHash !== tokenHash);
        await user.save();
        await logSecurityEvent(req, {
          eventType: 'auth.refresh_session_mismatch',
          severity: 'warning',
          actorUserId: user._id,
          actorEmail: user.email,
        });
        clearAuthCookies(res, req);
        res.status(401).json({ error: 'Session ended. Please log in again.', code: 'SESSION_NO_LONGER_ACTIVE' });
        return;
      }
    }

    user.refreshTokens = (user.refreshTokens || []).filter((item) => item.tokenHash !== tokenHash);
    await user.save();

    const newPayload = await issueAuthPayload(user, req);
    setAuthCookies(res, newPayload.token, newPayload.refreshToken, req);
    setAuthTransportDiagnosticsHeaders(req, res, newPayload);
    if ((user.role || 'student') === 'student' && user.activeSession?.sessionId) {
      mirrorStudentSessionRedis(user._id, user.activeSession.sessionId, user.activeSession.deviceId || '');
    }
    await logSecurityEvent(req, {
      eventType: 'auth.refresh_success',
      severity: 'info',
      actorUserId: user._id,
      actorEmail: user.email,
    });
    res.json(buildAuthJsonBody(req, newPayload));
  } catch {
    await logSecurityEvent(req, {
      eventType: 'auth.refresh_invalid_token',
      severity: 'warning',
    });
    clearAuthCookies(res, req);
    res.status(401).json({ error: 'Invalid or expired refresh token.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const refreshToken = String(req.body?.refreshToken || readCookie(req, REFRESH_TOKEN_COOKIE_NAME) || '').trim();
  clearAuthCookies(res, req);

  let logoutUserId = '';
  const accessToken = extractAccessToken(req);
  if (accessToken) {
    try {
      const accessPayload = jwt.verify(accessToken, JWT_SECRET);
      logoutUserId = String(accessPayload?.userId || '');
    } catch {
      // continue with refresh token
    }
  }

  if (!refreshToken && !logoutUserId) {
    res.json({ message: 'Logged out.' });
    return;
  }

  try {
    let user = null;
    let payload = null;
    if (refreshToken) {
      payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
      user = await UserModel.findById(payload.userId);
    } else if (logoutUserId) {
      user = await UserModel.findById(logoutUserId);
    }
      if (user) {
      logoutUserId = String(user._id);
      if (refreshToken) {
        const tokenHash = hashToken(refreshToken);
        user.refreshTokens = (user.refreshTokens || []).filter((item) => item.tokenHash !== tokenHash);
      }

      let clearedActiveSession = false;
      if ((user.role || 'student') === 'student') {
        const tokenSessionId = String(payload?.sessionId || '');
        const activeId = String(user.activeSession?.sessionId || '');
        if (!refreshToken || (tokenSessionId && activeId === tokenSessionId)) {
          user.activeSession = null;
          clearedActiveSession = true;
          console.log('[auth/logout] cleared_active_session', {
            userId: String(user._id),
            sessionId: tokenSessionId || '(access-token)',
            email: redactEmailForLog(user.email || ''),
          });
        } else if (tokenSessionId) {
          console.log('[auth/logout] refresh_session_mismatch_skip_clear', {
            userId: String(user._id),
            tokenSessionId,
            activeId: activeId || '(none)',
            email: redactEmailForLog(user.email || ''),
          });
        }
      }

      await user.save();
      if (isRedisConfigured() && (user.role || 'student') === 'student') {
        void cacheDel(cacheKey(`studentSession:${user._id}`));
      }
      if (clearedActiveSession) {
        await endStudentPresence(String(user._id));
        void disconnectAllStudentSockets(String(user._id));
      }
      await logSecurityEvent(req, {
        eventType: 'auth.logout_success',
        severity: 'info',
        actorUserId: user._id,
        actorEmail: user.email,
      });
    }
  } catch {
    if (logoutUserId) {
      await endStudentPresence(logoutUserId);
      void disconnectAllStudentSockets(logoutUserId);
    }
    await logSecurityEvent(req, {
      eventType: 'auth.logout_invalid_token',
      severity: 'warning',
    });
    // Ignore invalid token on logout.
  }

  res.json({ message: 'Logged out.' });
});

app.post('/api/auth/delete-account', authMiddleware, async (req, res) => {
  try {
    const password = String(req.body?.password || '');
    const confirmationText = String(req.body?.confirmationText || '').trim();

    if (confirmationText !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm permanent account deletion.' });
      return;
    }

    const user = await UserModel.findById(req.user._id).select('_id passwordHash role email phone firebaseUid authProvider authProviderDetail activeSession firstName');
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    if ((user.role || 'student') !== 'student') {
      res.status(403).json({ error: 'Only student accounts can use self-service deletion.' });
      return;
    }

    const deletionChannel = await resolveStudentDeletionChannel(user, firebaseAdminAuth);
    if (deletionChannel === 'email-link') {
      res.status(400).json({
        error: 'Use email verification link for Google accounts.',
      });
      return;
    }

    if (!password) {
      res.status(400).json({ error: 'Password is required to delete account.' });
      return;
    }

    const firebaseIdToken = String(req.body?.firebaseIdToken || '').trim();
    let passwordMatches = false;
    if (firebaseIdToken) {
      try {
        const verified = await verifyFirebaseUserToken(firebaseIdToken);
        const sameUid = Boolean(user.firebaseUid) && verified.uid === String(user.firebaseUid);
        const sameEmail = verified.email && verified.email === normalizeEmail(user.email || '');
        const recentAuth = verified.authTimeMs > 0 && (Date.now() - verified.authTimeMs) <= ACCOUNT_DELETION_LINK_TTL_MS;
        passwordMatches = (sameUid || sameEmail) && recentAuth;
      } catch {
        passwordMatches = false;
      }
    }
    if (!passwordMatches) {
      passwordMatches = await bcrypt.compare(password, String(user.passwordHash || ''));
    }
    if (!passwordMatches) {
      await logSecurityEvent(req, {
        eventType: 'auth.delete_account_wrong_password',
        severity: 'warning',
        actorUserId: user._id,
        actorEmail: user.email,
      });
      res.status(401).json({ error: 'Incorrect password. Account deletion cancelled.' });
      return;
    }

    const payload = await executePermanentStudentAccountDeletion(req, res, user);
    res.json(payload);
  } catch (error) {
    console.error('[auth/delete-account] failed', error?.message || error);
    res.status(500).json({ error: 'Could not delete account. Please try again.' });
  }
});

app.post('/api/auth/request-delete-link', authMiddleware, async (req, res) => {
  try {
    const confirmationText = String(req.body?.confirmationText || '').trim();
    if (confirmationText !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm permanent account deletion.' });
      return;
    }

    const user = await UserModel.findById(req.user._id).select('_id role email firebaseUid authProvider authProviderDetail activeSession firstName');
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if ((user.role || 'student') !== 'student') {
      res.status(403).json({ error: 'Only student accounts can request account deletion.' });
      return;
    }

    const authProvider = String(user.authProvider || 'local').trim().toLowerCase();
    const deletionChannel = await resolveStudentDeletionChannel(user, firebaseAdminAuth);
    if (deletionChannel !== 'email-link') {
      res.status(400).json({ error: 'Email deletion links are only for Google Sign-In accounts.' });
      return;
    }

    const email = normalizeEmail(user.email || '');
    if (!email) {
      res.status(400).json({ error: 'No email is associated with this account.' });
      return;
    }

    const emailReady = await ensureDeletionEmailDeliveryReady();
    if (!emailReady.ok) {
      res.status(503).json({ error: 'Email delivery is temporarily unavailable.' });
      return;
    }

    await AccountDeletionTokenModel.deleteMany({
      userId: user._id,
      usedAt: null,
    });

    const rawToken = generateAccountDeletionRawToken();
    const tokenHash = hashAccountDeletionRawToken(rawToken);
    const expiresAt = new Date(Date.now() + ACCOUNT_DELETION_LINK_TTL_MS);
    const fingerprint = buildAccountDeletionSessionFingerprint(req, user);

    await AccountDeletionTokenModel.create({
      userId: user._id,
      tokenHash,
      email,
      authProviderSnapshot: authProvider,
      sessionFingerprint: fingerprint,
      expiresAt,
    });

    const base = resolveNet360PublicWebBaseUrl();
    const deleteUrl = `${base}/confirm-account-deletion?token=${encodeURIComponent(rawToken)}`;

    const sendResult = await sendAccountDeletionLinkEmail({
      toEmail: email,
      firstName: user.firstName,
      deleteUrl,
      expiresAt,
    });

    await logSecurityEvent(req, {
      eventType: 'auth.delete_link_requested',
      severity: 'warning',
      actorUserId: user._id,
      actorEmail: email,
      metadata: { emailDispatchStatus: sendResult.status },
    });

    if (sendResult.status !== 'sent') {
      await AccountDeletionTokenModel.deleteOne({ tokenHash });
      console.error('[auth/request-delete-link] email dispatch failed', sendResult.detail);
      res.status(503).json({ error: 'Email delivery is temporarily unavailable.' });
      return;
    }

    res.json({
      message: `Deletion confirmation link sent to ${email}. The link expires in 15 minutes.`,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    console.error('[auth/request-delete-link] failed', error?.message || error);
    res.status(500).json({ error: 'Could not send deletion link. Please try again.' });
  }
});

app.get('/api/auth/verify-delete-token', async (req, res) => {
  try {
    const raw = String(req.query?.token || '').trim();
    if (!raw || raw.length > 512) {
      res.status(400).json({ valid: false, error: 'Invalid deletion link.' });
      return;
    }
    const tokenHash = hashAccountDeletionRawToken(raw);
    const doc = await AccountDeletionTokenModel.findOne({ tokenHash }).lean();
    const now = Date.now();
    if (!doc || doc.usedAt) {
      res.json({ valid: false, error: 'This deletion link is invalid or has already been used.' });
      return;
    }
    if (new Date(doc.expiresAt).getTime() <= now) {
      res.json({ valid: false, error: 'This deletion link has expired. Request a new link from your NET360 profile.' });
      return;
    }

    const u = await UserModel.findById(doc.userId).select('email firstName authProvider authProviderDetail firebaseUid role').lean();
    if (!u || (u.role || 'student') !== 'student') {
      res.json({ valid: false, error: 'This deletion link is no longer valid.' });
      return;
    }
    if (normalizeEmail(u.email || '') !== doc.email) {
      res.json({ valid: false, error: 'This deletion link is no longer valid.' });
      return;
    }
    if ((await resolveStudentDeletionChannel(u, firebaseAdminAuth)) !== 'email-link') {
      res.json({ valid: false, error: 'This deletion link is no longer valid.' });
      return;
    }

    res.json({
      valid: true,
      email: normalizeEmail(u.email || ''),
      firstName: String(u.firstName || '').trim(),
      expiresAt: new Date(doc.expiresAt).toISOString(),
    });
  } catch (error) {
    console.error('[auth/verify-delete-token] failed', error?.message || error);
    res.status(500).json({ valid: false, error: 'Could not verify deletion link.' });
  }
});

app.post('/api/auth/confirm-delete', async (req, res) => {
  try {
    const confirmationText = String(req.body?.confirmationText || '').trim();
    if (confirmationText !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm permanent account deletion.' });
      return;
    }

    const raw = String(req.body?.token || '').trim();
    if (!raw || raw.length > 512) {
      res.status(400).json({ error: 'Invalid deletion link.' });
      return;
    }
    const tokenHash = hashAccountDeletionRawToken(raw);
    const now = new Date();
    const claimed = await AccountDeletionTokenModel.findOneAndUpdate(
      { tokenHash, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } },
      { new: true },
    );
    if (!claimed) {
      res.status(400).json({ error: 'This deletion link is invalid, expired, or has already been used.' });
      return;
    }

    const user = await UserModel.findById(claimed.userId).select('_id passwordHash role email phone firebaseUid authProvider authProviderDetail activeSession firstName');
    if (!user) {
      res.status(400).json({ error: 'This account no longer exists.' });
      return;
    }
    if ((user.role || 'student') !== 'student') {
      res.status(403).json({ error: 'This deletion link cannot be used for this account.' });
      return;
    }
    const email = normalizeEmail(user.email || '');
    if (email !== claimed.email) {
      res.status(400).json({ error: 'This deletion link does not match this account.' });
      return;
    }
    const ap = String(user.authProvider || 'local').toLowerCase();
    if ((await resolveStudentDeletionChannel(user, firebaseAdminAuth)) !== 'email-link') {
      res.status(400).json({ error: 'This deletion link is no longer valid for this account.' });
      return;
    }
    if (String(claimed.authProviderSnapshot || '').toLowerCase() !== ap) {
      await logSecurityEvent(req, {
        eventType: 'auth.delete_token_provider_mismatch',
        severity: 'warning',
        actorUserId: user._id,
        actorEmail: email,
        metadata: { snapshot: claimed.authProviderSnapshot, current: ap },
      });
    }

    const payload = await executePermanentStudentAccountDeletion(req, res, user);
    res.json(payload);
  } catch (error) {
    console.error('[auth/confirm-delete] failed', error?.message || error);
    res.status(500).json({ error: 'Could not delete account. Please try again.' });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const email = normalizeEmail(req.body?.email || '');
  const mobileNumber = normalizeMobileNumber(req.body?.mobileNumber || '');

  if (!email && !mobileNumber) {
    res.status(400).json({ error: 'Registered email or mobile number is required.' });
    return;
  }

  if (email && !isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }

  if (mobileNumber && !isValidMobileNumber(mobileNumber)) {
    res.status(400).json({ error: 'Enter a valid mobile number.' });
    return;
  }

  let user = null;
  let matchedBy = 'none';

  if (email) {
    user = await UserModel.findOne({ email });
    if (user) matchedBy = 'email';
  }

  if (!user && mobileNumber) {
    user = await findUserDocumentByMobileNumber(mobileNumber);
    if (user) matchedBy = 'mobile';
  }

  if (user && email && mobileNumber) {
    const matchesMobile = compactMobile(user.phone) === compactMobile(mobileNumber);
    if (!matchesMobile) {
      user = null;
      matchedBy = 'none';
    }
  }

  const identifier = email || mobileNumber;
  const normalizedIdentifier = email || compactMobile(mobileNumber);

  if (!user || !String(user.securityQuestion || '').trim() || !String(user.securityAnswerHash || '').trim()) {
    await PasswordRecoveryRequestModel.create({
      identifier,
      normalizedIdentifier,
      matchedBy: 'none',
      recoveryStatus: 'not_found',
      dispatches: [],
      requestedIp: getClientIp(req),
      requestedUserAgent: getUserAgent(req),
    });

    res.json({ message: 'No active account matched this identifier.' });
    return;
  }

  const challengeToken = crypto.randomBytes(24).toString('hex');
  const challengeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  user.securityChallengeTokenHash = hashToken(challengeToken);
  user.securityChallengeExpiresAt = challengeExpiresAt;
  await user.save();

  await PasswordRecoveryRequestModel.create({
    identifier,
    normalizedIdentifier,
    matchedBy,
    userId: user._id,
    userName: `${String(user.firstName || '').trim()} ${String(user.lastName || '').trim()}`.trim(),
    email: normalizeEmail(user.email || ''),
    mobileNumber: normalizeMobileNumber(user.phone || ''),
    recoveryStatus: 'partial',
    dispatches: [],
    tokenExpiresAt: challengeExpiresAt,
    requestedIp: getClientIp(req),
    requestedUserAgent: getUserAgent(req),
  });

  res.json({
    message: 'Security question loaded. Answer it to continue.',
    securityQuestion: String(user.securityQuestion || ''),
    challengeToken,
    challengeExpiresAt: challengeExpiresAt.toISOString(),
  });
});

app.post('/api/auth/forgot-password/verify-security-answer', async (req, res) => {
  const challengeToken = String(req.body?.challengeToken || '').trim();
  const securityAnswer = normalizeSecurityAnswer(req.body?.securityAnswer || '');

  if (!challengeToken || !securityAnswer) {
    res.status(400).json({ error: 'Challenge token and security answer are required.' });
    return;
  }

  const user = await UserModel.findOne({
    securityChallengeTokenHash: hashToken(challengeToken),
    securityChallengeExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    res.status(400).json({ error: 'Invalid or expired recovery verification session.' });
    return;
  }

  const answerMatches = await bcrypt.compare(securityAnswer, String(user.securityAnswerHash || ''));
  if (!answerMatches) {
    await PasswordRecoveryRequestModel.create({
      identifier: normalizeEmail(user.email || ''),
      normalizedIdentifier: normalizeEmail(user.email || ''),
      matchedBy: 'email',
      userId: user._id,
      userName: `${String(user.firstName || '').trim()} ${String(user.lastName || '').trim()}`.trim(),
      email: normalizeEmail(user.email || ''),
      mobileNumber: normalizeMobileNumber(user.phone || ''),
      recoveryStatus: 'failed',
      dispatches: [],
      requestedIp: getClientIp(req),
      requestedUserAgent: getUserAgent(req),
    });
    res.status(401).json({ error: 'Security answer is incorrect.' });
    return;
  }

  const resetToken = crypto.randomBytes(24).toString('hex');
  const tokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  user.resetPasswordTokenHash = hashToken(resetToken);
  user.resetPasswordExpiresAt = tokenExpiresAt;
  user.securityChallengeTokenHash = null;
  user.securityChallengeExpiresAt = null;
  await user.save();

  const request = await PasswordRecoveryRequestModel.create({
    identifier: normalizeEmail(user.email || ''),
    normalizedIdentifier: normalizeEmail(user.email || ''),
    matchedBy: 'email',
    userId: user._id,
    userName: `${String(user.firstName || '').trim()} ${String(user.lastName || '').trim()}`.trim(),
    email: normalizeEmail(user.email || ''),
    mobileNumber: normalizeMobileNumber(user.phone || ''),
    recoveryStatus: 'sent',
    dispatches: [],
    tokenExpiresAt,
    requestedIp: getClientIp(req),
    requestedUserAgent: getUserAgent(req),
  });

  res.json({
    message: 'Security verification successful. Use the generated reset token to set a new password.',
    resetToken,
    request: serializePasswordRecoveryRequest(request),
  });
});

app.post('/api/auth/reset-password', async (req, res) => {
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.newPassword || '');

  if (!token || !newPassword) {
    res.status(400).json({ error: 'Token and new password are required.' });
    return;
  }

  if (newPassword.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const tokenHash = hashToken(token);
  const user = await UserModel.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    res.status(400).json({ error: 'Invalid or expired reset token.' });
    return;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  user.securityChallengeTokenHash = null;
  user.securityChallengeExpiresAt = null;
  user.refreshTokens = [];
  await user.save();

  res.json({ message: 'Password reset successful.' });
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const u = userPublic(req.user);
  u.deletionChannel = await resolveStudentDeletionChannel(req.user, firebaseAdminAuth);
  if ((req.user.role || 'student') === 'student' && req.user.activeSession?.sessionId) {
    u.activeSessionId = String(req.user.activeSession.sessionId);
  }
  res.json({ user: u });
});

app.get('/api/stream', async (req, res) => {
  let token = extractAccessToken(req);
  // EventSource cannot set Authorization. Production web/native clients pass the same
  // short-lived access JWT as ?token= when third-party cookies are blocked. This route
  // only — other APIs still require the Authorization header or auth cookie.
  if (!token) {
    const queryToken = String(req.query?.token || '').trim();
    if (queryToken.split('.').length === 3) token = queryToken;
  }
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const { user } = await resolveAuthenticatedUserFromToken(token);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    // Do not set Connection: it is illegal on HTTP/2 and the edge proxy reports
    // ERR_HTTP2_PROTOCOL_ERROR even though the status is 200.
    if (res.socket) {
      res.socket.setTimeout(0);
      res.socket.setNoDelay(true);
    }
    res.flushHeaders?.();
    // Comment padding encourages proxies to flush the first chunk instead of buffering it.
    res.write(`: ${' '.repeat(2048)}\n\n`);

    addSseClient(user.role === 'admin' ? 'admin' : 'student', user._id, res);
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  if (Object.prototype.hasOwnProperty.call(req.body, 'firstName')) {
    req.user.firstName = sanitizeHumanName(req.body.firstName || '');
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'lastName')) {
    req.user.lastName = sanitizeHumanName(req.body.lastName || '');
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'phone')) {
    req.user.phone = sanitizePlainText(req.body.phone || '', 30);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'city')) {
    req.user.city = sanitizePlainText(req.body.city || '', 80);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'targetProgram')) {
    req.user.targetProgram = sanitizePlainText(req.body.targetProgram || '', 120);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'testSeries')) {
    req.user.testSeries = sanitizePlainText(req.body.testSeries || '', 50);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'sscPercentage')) {
    req.user.sscPercentage = sanitizePlainText(req.body.sscPercentage || '', 12);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'hsscPercentage')) {
    req.user.hsscPercentage = sanitizePlainText(req.body.hsscPercentage || '', 12);
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'testDate')) {
    req.user.testDate = sanitizePlainText(req.body.testDate || '', 40);
  }

  await req.user.save();
  broadcastCommunityEventsToUserIds([String(req.user._id)], {
    type: 'profile.updated',
    userId: String(req.user._id),
  });
  if ((req.user.role || 'student') === 'admin') {
    broadcastSyncEvent({ role: 'admin', event: 'sync', data: { type: 'admin.profile.updated' } });
  }
  res.json({ user: userPublic(req.user) });
});

app.put('/api/auth/preferences', authMiddleware, async (req, res) => {
  const current = req.user.preferences || defaultPreferences();
  req.user.preferences = applySharedNotificationPreferences(current, req.body);
  req.user.markModified('preferences');

  await req.user.save();
  broadcastCommunityEventsToUserIds([String(req.user._id)], {
    type: 'preferences.updated',
    userId: String(req.user._id),
  });
  res.json({ user: userPublic(req.user) });
});

async function communityGuard(req, res) {
  const blocked = await ensureCommunityAccess(req.user._id);
  if (blocked) {
    res.status(403).json({ error: blocked.reason, code: blocked.code || 'COMMUNITY_BLOCKED' });
    return true;
  }
  scheduleCommunityNotificationBackfillForUser(req.user._id);
  return false;
}

async function communityWriteGuard(req, res) {
  const blocked = await ensureCommunityWritable(req.user._id);
  if (!blocked) return false;
  res.status(403).json({ error: blocked.reason, code: blocked.code || 'COMMUNITY_BLOCKED', restriction: blocked.restriction || null });
  return true;
}

app.get('/api/community/profile', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const profile = await getOrCreateCommunityProfile(req.user);
  res.json({ profile: serializeCommunityUser({ user: req.user, profile, includePrivatePicture: true }) });
});

app.put('/api/community/profile', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const profile = await getOrCreateCommunityProfile(req.user);

  const nextUsername = normalizeUsername(req.body?.username || profile.username);
  if (!nextUsername) {
    res.status(400).json({ error: 'username is required.' });
    return;
  }

  const taken = await CommunityProfileModel.findOne({
    username: nextUsername,
    userId: { $ne: req.user._id },
  }).lean();
  if (taken) {
    res.status(400).json({ error: 'Username is already taken.' });
    return;
  }

  profile.username = nextUsername;
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'shareProfilePicture')) {
    profile.shareProfilePicture = Boolean(req.body?.shareProfilePicture);
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'profilePictureDataUrl')) {
    try {
      profile.profilePictureUrl = normalizeCommunityProfilePicture(req.body?.profilePictureDataUrl);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid profile picture upload.' });
      return;
    }
  } else if (Object.prototype.hasOwnProperty.call(req.body || {}, 'profilePictureUrl')) {
    // Backward compatibility for older clients still sending URL field.
    profile.profilePictureUrl = String(req.body?.profilePictureUrl || '').trim();
  }
  if (Array.isArray(req.body?.favoriteSubjects)) {
    profile.favoriteSubjects = normalizeSubjectList(req.body.favoriteSubjects, 8);
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'targetNetType')) {
    profile.targetNetType = normalizeCommunityNetType(req.body?.targetNetType);
  }
  if (Array.isArray(req.body?.subjectsNeedHelp)) {
    profile.subjectsNeedHelp = normalizeSubjectList(req.body.subjectsNeedHelp, 10);
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'preparationLevel')) {
    profile.preparationLevel = normalizePreparationLevel(req.body?.preparationLevel);
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'studyTimePreference')) {
    profile.studyTimePreference = normalizeStudyTimePreference(req.body?.studyTimePreference);
  }
  if (req.body?.testScoreRange && typeof req.body.testScoreRange === 'object') {
    const min = Math.max(0, Math.min(200, Number(req.body.testScoreRange?.min ?? profile.testScoreRange?.min ?? 0)));
    const max = Math.max(min, Math.min(200, Number(req.body.testScoreRange?.max ?? profile.testScoreRange?.max ?? 200)));
    profile.testScoreRange = { min, max };
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'bio')) {
    profile.bio = String(req.body?.bio || '').trim().slice(0, 280);
  }
  const wasHiddenFromRoster = Boolean(profile.hideOnlineStatus);
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'hideOnlineStatus')) {
    profile.hideOnlineStatus = Boolean(req.body?.hideOnlineStatus);
  }
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'doNotDisturb')) {
    profile.doNotDisturb = Boolean(req.body?.doNotDisturb);
  }
  if (Array.isArray(req.body?.communityInterests)) {
    profile.communityInterests = normalizeSubjectList(req.body.communityInterests, 12);
  }

  await profile.save();
  broadcastCommunityEventsToUserIds([String(req.user._id)], {
    type: 'community.profile.updated',
    userId: String(req.user._id),
  });
  const rosterUserId = String(req.user._id);
  studentPresenceIdentityByUser.delete(rosterUserId);
  if (Boolean(profile.hideOnlineStatus) !== wasHiddenFromRoster) {
    if (profile.hideOnlineStatus) {
      emitStudentPresenceEvent('offline', rosterUserId);
    } else {
      const live = (await listPresence()).find((row) => String(row.userId) === rosterUserId);
      if (live) emitStudentPresenceEvent('online', rosterUserId, live);
    }
  }
  res.json({ profile: serializeCommunityUser({ user: req.user, profile, includePrivatePicture: true }) });
});

app.get('/api/community/presence', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const viewerId = String(req.user._id);

  // Live heartbeat records only (Redis, all instances). "Online students" lists OTHER
  // students: the viewer is never part of their own roster.
  const records = (await listPresence()).filter((record) => String(record.userId) !== viewerId);
  const recordById = new Map(records.map((record) => [String(record.userId), record]));
  const onlineUserIds = records.map((record) => String(record.userId)).filter((id) => isValidObjectId(id));
  if (!onlineUserIds.length) {
    res.json({ online: [], serverTime: new Date().toISOString() });
    return;
  }

  const privacyRows = await CommunityProfileModel.find({ userId: { $in: onlineUserIds } })
    .select('userId hideOnlineStatus doNotDisturb lastSeenAt')
    .lean();
  const privacyById = new Map(privacyRows.map((row) => [String(row.userId), row]));

  const visibleIds = onlineUserIds.filter((id) => {
    const row = privacyById.get(id);
    return !row?.hideOnlineStatus;
  });

  const participantKeys = visibleIds.map((id) => connectionKey(viewerId, id));
  const [users, profiles, connectionRows, pendingSentRows, pendingReceivedRows] = await Promise.all([
    UserModel.find({ _id: { $in: visibleIds }, role: 'student' }).select(COMMUNITY_USER_SELECT).lean(),
    CommunityProfileModel.find({ userId: { $in: visibleIds } }).select(COMMUNITY_PROFILE_SELECT).lean(),
    CommunityConnectionModel.find({ participantKey: { $in: participantKeys } }).select('participantKey blockedByUserIds').lean(),
    CommunityConnectionRequestModel.find({ fromUserId: req.user._id, toUserId: { $in: visibleIds }, status: 'pending' }).select('toUserId').lean(),
    CommunityConnectionRequestModel.find({ fromUserId: { $in: visibleIds }, toUserId: req.user._id, status: 'pending' }).select('fromUserId').lean(),
  ]);

  const profileByUser = new Map(profiles.map((item) => [String(item.userId), item]));
  const userById = new Map(users.map((item) => [String(item._id), item]));
  const connectionByKey = new Map(connectionRows.map((item) => [String(item.participantKey), item]));
  const pendingSent = new Set(pendingSentRows.map((item) => String(item.toUserId)));
  const pendingReceived = new Set(pendingReceivedRows.map((item) => String(item.fromUserId)));

  // Server-authoritative relationship state for each tile (drives Connect / Chat buttons).
  const connectionStatusFor = (id) => {
    const connection = connectionByKey.get(connectionKey(viewerId, id));
    if (connection) {
      return Array.isArray(connection.blockedByUserIds) && connection.blockedByUserIds.length ? 'blocked' : 'connected';
    }
    if (pendingSent.has(id)) return 'pending-sent';
    if (pendingReceived.has(id)) return 'pending-received';
    return 'none';
  };

  const online = visibleIds
    .filter((id) => userById.has(id))
    .map((id) => {
      const u = userById.get(id);
      const p = profileByUser.get(id) || {};
      const record = recordById.get(id);
      const base = serializeCommunityUser({ user: u, profile: p });
      return {
        ...base,
        presenceStatus: record?.status === 'away' ? 'away' : 'online',
        activity: String(record?.activity || ''),
        studyingSubject: String(record?.studyingSubject || ''),
        lastSeenAt: record?.lastSeen ? new Date(record.lastSeen).toISOString() : null,
        doNotDisturb: Boolean(p.doNotDisturb),
        hideOnlineStatus: Boolean(p.hideOnlineStatus),
        connectionStatus: connectionStatusFor(id),
      };
    });

  res.json({ online, serverTime: new Date().toISOString() });
});

app.post('/api/community/presence/ping', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const patch = {};
  if (req.body?.away !== undefined) patch.away = Boolean(req.body.away);
  if (typeof req.body?.studyingSubject === 'string') patch.studyingSubject = req.body.studyingSubject;
  if (typeof req.body?.activity === 'string') patch.activity = req.body.activity;
  await touchStudentPresence(String(req.user._id), patch);
  res.json({ ok: true });
});

app.get('/api/community/users/search', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const q = String(req.query.q || '').trim().toLowerCase();
  const roster = String(req.query.roster || '') === '1';
  // Discover Students must pass a query. An empty lookup is only the quiz-opponent roster.
  if (!q && !roster) {
    res.json({ users: [] });
    return;
  }
  const me = String(req.user._id);

  const queryRegex = q ? containsRegex(q, 50) : null;
  const profileMatches = queryRegex
    ? await CommunityProfileModel.find({ username: queryRegex })
      .select(COMMUNITY_PROFILE_SELECT)
      .limit(80)
      .lean()
    : await CommunityProfileModel.find({})
      .select(COMMUNITY_PROFILE_SELECT)
      .limit(80)
      .lean();

  const nameMatches = queryRegex
    ? await UserModel.find({
      role: 'student',
      $or: [
        { firstName: queryRegex },
        { lastName: queryRegex },
        { city: queryRegex },
        { targetProgram: queryRegex },
        { email: queryRegex },
      ],
    })
      .select(`${COMMUNITY_USER_SELECT} email`)
      .limit(80)
      .lean()
    : [];

  const profileUserIds = profileMatches.map((item) => String(item.userId));
  const nameUserIds = nameMatches.map((item) => String(item._id));
  const candidateSeedIds = Array.from(new Set([...profileUserIds, ...nameUserIds]))
    .filter((id) => id !== me)
    .slice(0, 120);

  const [profiles, users] = await Promise.all([
    CommunityProfileModel.find({ userId: { $in: candidateSeedIds } })
      .select(COMMUNITY_PROFILE_SELECT)
      .lean(),
    UserModel.find({ _id: { $in: candidateSeedIds }, role: 'student' })
      .select(`${COMMUNITY_USER_SELECT} email`)
      .lean(),
  ]);

  const usersById = new Map(users.map((item) => [String(item._id), item]));
  const profileByUserId = new Map(profiles.map((item) => [String(item.userId), item]));
  /** Every candidate user id (not only those with a CommunityProfile row). Name matches without a profile were previously dropped. */
  const candidateIds = candidateSeedIds.filter((id) => usersById.has(id));

  const participantKeys = candidateIds.map((userId) => connectionKey(req.user._id, userId));
  const [connections, pendingToRows, pendingFromRows] = await Promise.all([
    CommunityConnectionModel.find({ participantKey: { $in: participantKeys } }).select('participantKey').lean(),
    CommunityConnectionRequestModel.find({
      fromUserId: req.user._id,
      toUserId: { $in: candidateIds },
      status: 'pending',
    }).select('toUserId').lean(),
    CommunityConnectionRequestModel.find({
      fromUserId: { $in: candidateIds },
      toUserId: req.user._id,
      status: 'pending',
    }).select('fromUserId').lean(),
  ]);

  const connectedKeys = new Set(connections.map((item) => String(item.participantKey)));
  const pendingTo = new Set(pendingToRows.map((item) => String(item.toUserId)));
  const pendingFrom = new Set(pendingFromRows.map((item) => String(item.fromUserId)));

  const rows = [];
  for (const userId of candidateIds) {
    if (userId === me) continue;
    const user = usersById.get(userId);
    if (!user) continue;
    const profile = profileByUserId.get(userId) || {};

    const status = connectedKeys.has(connectionKey(req.user._id, userId))
      ? 'connected'
      : pendingTo.has(userId)
        ? 'pending-sent'
        : pendingFrom.has(userId)
          ? 'pending-received'
          : 'none';

    rows.push({
      ...serializeCommunityUser({ user, profile }),
      connectionStatus: status,
    });
  }

  const normalizedQuery = q.toLowerCase();
  const ranked = rows
    .map((item) => {
      const username = String(item.username || '').toLowerCase();
      const fullName = `${String(item.firstName || '')} ${String(item.lastName || '')}`.trim().toLowerCase();
      const city = String(item.city || '').toLowerCase();
      const program = String(item.targetProgram || '').toLowerCase();
      let score = 0;
      if (!normalizedQuery) score += 1;
      if (username === normalizedQuery) score += 100;
      else if (username.startsWith(normalizedQuery)) score += 70;
      else if (username.includes(normalizedQuery)) score += 45;
      if (fullName === normalizedQuery) score += 95;
      else if (fullName.startsWith(normalizedQuery)) score += 60;
      else if (fullName.includes(normalizedQuery)) score += 35;
      else if (city.includes(normalizedQuery)) score += 28;
      else if (program.includes(normalizedQuery)) score += 28;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
    .slice(0, 30);

  res.json({ users: ranked });
});

app.post('/api/community/connections/request', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  const toUserId = String(req.body?.toUserId || '').trim();
  if (!isValidObjectId(toUserId)) {
    res.status(400).json({ error: 'Valid target user id is required.' });
    return;
  }
  if (String(req.user._id) === toUserId) {
    res.status(400).json({ error: 'You cannot connect to yourself.' });
    return;
  }

  const target = await UserModel.findById(toUserId).lean();
  if (!target || target.role !== 'student') {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const targetBlocked = await ensureCommunityAccess(toUserId);
  if (targetBlocked) {
    res.status(403).json({ error: 'This user is not available in community right now.' });
    return;
  }

  const key = connectionKey(req.user._id, toUserId);
  const existingConnection = await CommunityConnectionModel.findOne({ participantKey: key }).lean();
  if (existingConnection) {
    res.status(400).json({ error: 'You are already connected.' });
    return;
  }

  const existingPending = await CommunityConnectionRequestModel.findOne({
    $or: [
      { fromUserId: req.user._id, toUserId, status: 'pending' },
      { fromUserId: toUserId, toUserId: req.user._id, status: 'pending' },
    ],
  }).lean();
  if (existingPending) {
    res.status(400).json({ error: 'A pending connection request already exists.' });
    return;
  }

  const created = await CommunityConnectionRequestModel.create({
    fromUserId: req.user._id,
    toUserId,
    status: 'pending',
  });

  broadcastCommunityEventsToUserIds([String(req.user._id), toUserId], {
    type: 'community.connection.requested',
    fromUserId: String(req.user._id),
    toUserId,
    requestId: String(created._id),
  });
  void notifyCommunityConnectionRequested(req.user._id, toUserId, created._id);

  res.status(201).json({ requestId: String(created._id) });
});

app.get('/api/community/connections/requests', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 50, maxLimit: 100 });

  const [incoming, outgoing] = await Promise.all([
    CommunityConnectionRequestModel.find({ toUserId: req.user._id, status: 'pending' })
      .select(COMMUNITY_REQUEST_SELECT)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CommunityConnectionRequestModel.find({ fromUserId: req.user._id, status: 'pending' })
      .select(COMMUNITY_REQUEST_SELECT)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const relatedUserIds = Array.from(new Set([
    ...incoming.map((item) => String(item.fromUserId)),
    ...outgoing.map((item) => String(item.toUserId)),
  ]));

  const [users, profiles] = await Promise.all([
    UserModel.find({ _id: { $in: relatedUserIds } }).select(COMMUNITY_USER_SELECT).lean(),
    CommunityProfileModel.find({ userId: { $in: relatedUserIds } }).select(COMMUNITY_PROFILE_SELECT).lean(),
  ]);
  const usersById = new Map(users.map((item) => [String(item._id), item]));
  const profilesByUserId = new Map(profiles.map((item) => [String(item.userId), item]));

  const mapRequest = (item, direction) => {
    const otherUserId = direction === 'incoming' ? String(item.fromUserId) : String(item.toUserId);
    const user = usersById.get(otherUserId);
    const profile = profilesByUserId.get(otherUserId);
    if (!user) return null;
    return {
      id: String(item._id),
      direction,
      status: String(item.status || 'pending'),
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
      user: serializeCommunityUser({ user, profile }),
    };
  };

  res.json({
    page,
    limit,
    incoming: incoming.map((item) => mapRequest(item, 'incoming')).filter(Boolean),
    outgoing: outgoing.map((item) => mapRequest(item, 'outgoing')).filter(Boolean),
  });
});

app.post('/api/community/connections/requests/:requestId/respond', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  const requestId = String(req.params.requestId || '').trim();
  const action = String(req.body?.action || '').trim().toLowerCase();
  if (!isValidObjectId(requestId)) {
    res.status(400).json({ error: 'Valid request id is required.' });
    return;
  }
  if (!['accept', 'reject'].includes(action)) {
    res.status(400).json({ error: 'action must be accept or reject.' });
    return;
  }

  const request = await CommunityConnectionRequestModel.findById(requestId);
  if (!request || String(request.toUserId) !== String(req.user._id)) {
    res.status(404).json({ error: 'Connection request not found.' });
    return;
  }
  if (request.status !== 'pending') {
    res.status(400).json({ error: 'Request is already handled.' });
    return;
  }

  if (action === 'accept') {
    const key = connectionKey(request.fromUserId, request.toUserId);
    await CommunityConnectionModel.findOneAndUpdate(
      { participantKey: key },
      {
        $setOnInsert: {
          participantA: String(request.fromUserId) < String(request.toUserId) ? request.fromUserId : request.toUserId,
          participantB: String(request.fromUserId) < String(request.toUserId) ? request.toUserId : request.fromUserId,
          participantKey: key,
        },
      },
      { upsert: true, new: true },
    );
    request.status = 'accepted';
  } else {
    request.status = 'rejected';
  }

  await request.save();
  broadcastCommunityEventsToUserIds([String(request.fromUserId), String(request.toUserId)], {
    type: 'community.connection.responded',
    requestId: String(request._id),
    status: String(request.status || ''),
    fromUserId: String(request.fromUserId),
    toUserId: String(request.toUserId),
  });
  void notifyCommunityConnectionResponded(request.fromUserId, request.toUserId, request.status, request._id);
  res.json({ ok: true, status: request.status });
});

app.get('/api/community/connections', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const myId = String(req.user._id);
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 50, maxLimit: 120 });
  const connections = await CommunityConnectionModel.find({
    $or: [{ participantA: myId }, { participantB: myId }],
  })
    .select(COMMUNITY_CONNECTION_SELECT)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const otherUserIds = connections.map((item) => (String(item.participantA) === myId ? String(item.participantB) : String(item.participantA)));
  const connectionIds = connections.map((item) => item._id);

  const [users, profiles, unreadRows] = await Promise.all([
    UserModel.find({ _id: { $in: otherUserIds } }).select(COMMUNITY_USER_SELECT).lean(),
    CommunityProfileModel.find({ userId: { $in: otherUserIds } }).select(COMMUNITY_PROFILE_SELECT).lean(),
    CommunityMessageModel.aggregate([
      {
        $match: {
          connectionId: { $in: connectionIds },
          senderUserId: { $ne: req.user._id },
          readByUserIds: { $ne: req.user._id },
        },
      },
      { $group: { _id: '$connectionId', count: { $sum: 1 } } },
    ]),
  ]);
  const usersById = new Map(users.map((item) => [String(item._id), item]));
  const profilesById = new Map(profiles.map((item) => [String(item.userId), item]));
  const unreadByConnection = new Map(unreadRows.map((item) => [String(item._id), Number(item.count || 0)]));

  const rows = [];
  for (const connection of connections) {
    const otherUserId = String(connection.participantA) === myId ? String(connection.participantB) : String(connection.participantA);
    const user = usersById.get(otherUserId);
    if (!user) continue;
    const profile = profilesById.get(otherUserId);
    const blockedByUserIds = Array.isArray(connection.blockedByUserIds)
      ? connection.blockedByUserIds.map((entry) => String(entry))
      : [];
    const blockedByMe = blockedByUserIds.includes(myId);
    const blockedByOther = blockedByUserIds.includes(otherUserId);

    rows.push({
      connectionId: String(connection._id),
      connectedAt: connection.createdAt ? new Date(connection.createdAt).toISOString() : null,
      user: serializeCommunityUser({ user, profile }),
      unreadCount: unreadByConnection.get(String(connection._id)) || 0,
      blockedByMe,
      blockedByOther,
      canMessage: !(blockedByMe || blockedByOther),
    });
  }

  res.json({ page, limit, connections: rows });
});

app.post('/api/community/connections/:connectionId/unfriend', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const connectionId = String(req.params.connectionId || '').trim();
  if (!isValidObjectId(connectionId)) {
    res.status(400).json({ error: 'Valid connection id is required.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId);
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }

  const myId = String(req.user._id);
  const participants = [String(connection.participantA), String(connection.participantB)];
  if (!participants.includes(myId)) {
    res.status(403).json({ error: 'Access denied for this connection.' });
    return;
  }

  await CommunityMessageModel.deleteMany({ connectionId: connection._id });
  await CommunityConnectionModel.deleteOne({ _id: connection._id });

  broadcastCommunityEventsToUserIds(participants, {
    type: 'community.connection.unfriended',
    connectionId,
    actorUserId: myId,
    participantA: participants[0],
    participantB: participants[1],
  });

  res.json({ ok: true });
});

app.post('/api/community/connections/:connectionId/block', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const connectionId = String(req.params.connectionId || '').trim();
  const blocked = Boolean(req.body?.blocked);
  if (!isValidObjectId(connectionId)) {
    res.status(400).json({ error: 'Valid connection id is required.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId);
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }

  const myId = String(req.user._id);
  const participants = [String(connection.participantA), String(connection.participantB)];
  if (!participants.includes(myId)) {
    res.status(403).json({ error: 'Access denied for this connection.' });
    return;
  }

  const update = blocked
    ? { $addToSet: { blockedByUserIds: req.user._id } }
    : { $pull: { blockedByUserIds: req.user._id } };
  await CommunityConnectionModel.updateOne({ _id: connection._id }, update);

  broadcastCommunityEventsToUserIds(participants, {
    type: blocked ? 'community.connection.blocked' : 'community.connection.unblocked',
    connectionId,
    actorUserId: myId,
    participantA: participants[0],
    participantB: participants[1],
  });

  res.json({ ok: true, blocked });
});

app.get('/api/community/messages/:connectionId', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 120, maxLimit: 300 });
  const connectionId = String(req.params.connectionId || '').trim();
  if (!isValidObjectId(connectionId)) {
    res.status(400).json({ error: 'Valid connection id is required.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }
  const myId = String(req.user._id);
  if (![String(connection.participantA), String(connection.participantB)].includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const messages = await CommunityMessageModel.find({ connectionId })
    .select(COMMUNITY_MESSAGE_SELECT)
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const readAck = await CommunityMessageModel.updateMany(
    {
      connectionId,
      senderUserId: { $ne: req.user._id },
      readByUserIds: { $ne: req.user._id },
    },
    { $addToSet: { readByUserIds: req.user._id } },
  );

  const otherUserId = String(connection.participantA) === myId ? String(connection.participantB) : String(connection.participantA);
  if (readAck?.modifiedCount > 0) {
    broadcastCommunityEventsToUserIds([otherUserId], {
      type: 'community.message.read',
      connectionId,
      readerUserId: myId,
    });
  }

  res.json({
    page,
    limit,
    messages: messages.map((item) => serializeCommunityMessage(item)),
  });
});

app.get('/api/community/messages/:messageId/attachment', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const messageId = String(req.params.messageId || '').trim();
  if (!isValidObjectId(messageId)) {
    res.status(400).json({ error: 'Valid message id is required.' });
    return;
  }

  const message = await CommunityMessageModel.findById(messageId).lean();
  if (!message?.connectionId) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(message.connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }
  const myId = String(req.user._id);
  if (![String(connection.participantA), String(connection.participantB)].includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const parsed = parseDataUrl(message.attachment?.dataUrl || '');
  if (!parsed?.buffer?.length) {
    res.status(404).json({ error: 'This file is no longer available.' });
    return;
  }

  const kind = sniffCommunityFileKind(parsed.buffer);
  if (kind === 'unsafe') {
    res.status(400).json({ error: 'This file cannot be opened safely.' });
    return;
  }

  const forceDownload = String(req.query?.download || '') === '1';
  const contentType = safeCommunityAttachmentContentType(message.attachment?.mimeType || parsed.mimeType, kind);
  const fileName = buildSafeDownloadName(message.attachment?.name, 'community-file');
  const canInline = (kind === 'pdf' || kind === 'jpeg' || kind === 'png' || kind === 'webp') && !forceDownload;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(parsed.buffer.length));
  res.setHeader('Content-Disposition', `${canInline ? 'inline' : 'attachment'}; filename="${fileName}"`);
  res.send(parsed.buffer);
});

app.post('/api/community/messages/:connectionId', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  const connectionId = String(req.params.connectionId || '').trim();
  const text = String(req.body?.text || '').trim();
  if (!isValidObjectId(connectionId)) {
    res.status(400).json({ error: 'Valid connection id is required.' });
    return;
  }
  const messageType = String(req.body?.messageType || 'text').trim().toLowerCase();
  const supportedTypes = new Set(['text', 'file', 'voice', 'call-invite']);
  if (!supportedTypes.has(messageType)) {
    res.status(400).json({ error: 'Unsupported message type.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }
  const myId = String(req.user._id);
  if (![String(connection.participantA), String(connection.participantB)].includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const otherUserId = String(connection.participantA) === myId ? String(connection.participantB) : String(connection.participantA);
  const blockedByUserIds = Array.isArray(connection.blockedByUserIds)
    ? connection.blockedByUserIds.map((entry) => String(entry))
    : [];
  if (blockedByUserIds.includes(myId) || blockedByUserIds.includes(otherUserId)) {
    res.status(403).json({ error: 'Messaging is blocked for this connection until unblocked.' });
    return;
  }

  if (text.length > 2000) {
    res.status(400).json({ error: 'Message is too long.' });
    return;
  }

  let attachment = null;
  let voiceMeta = null;
  let callInvite = null;

  try {
    if (messageType === 'file') {
      attachment = normalizeChatAttachment(req.body?.attachment, {
        allowAudio: false,
        allowedMimeTypes: COMMUNITY_FILE_ALLOWED_MIME_TYPES,
        maxBytes: COMMUNITY_FILE_MAX_BYTES,
        requireSafeCommunityFile: true,
      });
      if (!attachment) {
        res.status(400).json({ error: 'Attachment is required for file message.' });
        return;
      }
    }

    if (messageType === 'voice') {
      attachment = normalizeChatAttachment(req.body?.attachment, { allowAudio: true });
      if (!attachment || !String(attachment.mimeType || '').startsWith('audio/')) {
        res.status(400).json({ error: 'Voice note must be an audio file.' });
        return;
      }
      voiceMeta = {
        durationSeconds: clamp(Number(req.body?.voiceMeta?.durationSeconds || 0), 0, 7200),
      };
    }

    if (messageType === 'call-invite') {
      const mode = String(req.body?.callInvite?.mode || '').trim().toLowerCase();
      const roomUrl = String(req.body?.callInvite?.roomUrl || '').trim();
      const roomCode = String(req.body?.callInvite?.roomCode || '').trim();
      if (!['audio', 'video'].includes(mode) || !roomUrl) {
        res.status(400).json({ error: 'Valid call invite payload is required.' });
        return;
      }
      callInvite = { mode, roomUrl, roomCode };
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid message payload.' });
    return;
  }

  if (messageType === 'text' && !text) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const created = await CommunityMessageModel.create({
    connectionId,
    senderUserId: req.user._id,
    messageType,
    text,
    attachment,
    voiceMeta,
    callInvite,
    readByUserIds: [req.user._id],
  });

  const serializedMessage = serializeCommunityMessage(created);
  if (serializedMessage.attachment) {
    serializedMessage.attachment = { ...serializedMessage.attachment, dataUrl: '' };
  }
  broadcastCommunityEventsToUserIds([String(req.user._id), otherUserId], {
    type: 'community.message.sent',
    connectionId,
    senderUserId: String(req.user._id),
    recipientUserId: otherUserId,
    messageId: serializedMessage.id,
    createdAt: serializedMessage.createdAt,
    status: 'sent',
    message: serializedMessage,
  });
  void notifyCommunityDirectMessage(req.user._id, otherUserId, connectionId, serializedMessage.id);

  res.status(201).json({
    message: serializeCommunityMessage(created),
  });
});

app.post('/api/community/messages/:connectionId/typing', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const connectionId = String(req.params.connectionId || '').trim();
  if (!isValidObjectId(connectionId)) {
    res.status(400).json({ error: 'Valid connection id is required.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }
  const myId = String(req.user._id);
  if (![String(connection.participantA), String(connection.participantB)].includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const otherUserId = String(connection.participantA) === myId ? String(connection.participantB) : String(connection.participantA);
  const typing = Boolean(req.body?.typing);

  const targetProfile = await CommunityProfileModel.findOne({ userId: otherUserId }).select('doNotDisturb').lean();
  if (!targetProfile?.doNotDisturb) {
    broadcastCommunityEventsToUserIds([otherUserId], {
      type: 'community.typing',
      connectionId,
      fromUserId: myId,
      typing,
    });
  }

  res.json({ ok: true });
});

app.post('/api/community/messages/:messageId/reactions', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const messageId = String(req.params.messageId || '').trim();
  const emoji = String(req.body?.emoji || '').trim();
  if (!isValidObjectId(messageId)) {
    res.status(400).json({ error: 'Valid message id is required.' });
    return;
  }
  if (!emoji) {
    res.status(400).json({ error: 'Emoji is required.' });
    return;
  }

  const message = await CommunityMessageModel.findById(messageId);
  if (!message) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(message.connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }

  const myId = String(req.user._id);
  const participants = [String(connection.participantA), String(connection.participantB)];
  if (!participants.includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const existingReactions = Array.isArray(message.reactions) ? message.reactions : [];
  const existingIndex = existingReactions.findIndex((item) => String(item?.userId || '') === myId);

  if (existingIndex >= 0 && String(existingReactions[existingIndex]?.emoji || '') === emoji) {
    existingReactions.splice(existingIndex, 1);
  } else if (existingIndex >= 0) {
    existingReactions[existingIndex].emoji = emoji;
    existingReactions[existingIndex].reactedAt = new Date();
  } else {
    existingReactions.push({
      userId: req.user._id,
      emoji,
      reactedAt: new Date(),
    });
  }

  message.reactions = existingReactions;
  await message.save();

  broadcastSyncEvent({
    role: 'all',
    event: 'sync',
    data: {
      type: 'community.message.reacted',
      connectionId: String(message.connectionId),
      messageId,
    },
  });

  res.json({ message: serializeCommunityMessage(message) });
});

app.post('/api/community/report', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  const connectionId = String(req.body?.connectionId || '').trim();
  const reportedUserId = String(req.body?.reportedUserId || '').trim();
  const reason = String(req.body?.reason || '').trim();

  if (!isValidObjectId(connectionId) || !isValidObjectId(reportedUserId)) {
    res.status(400).json({ error: 'Valid connection id and reported user id are required.' });
    return;
  }

  const connection = await CommunityConnectionModel.findById(connectionId).lean();
  if (!connection) {
    res.status(404).json({ error: 'Connection not found.' });
    return;
  }
  const myId = String(req.user._id);
  if (![String(connection.participantA), String(connection.participantB)].includes(myId)) {
    res.status(403).json({ error: 'Access denied for this chat.' });
    return;
  }

  const messages = await CommunityMessageModel.find({ connectionId })
    .select('senderUserId text createdAt')
    .sort({ createdAt: 1 })
    .limit(300)
    .lean();
  const moderation = moderateCommunityConversation(messages);
  const snapshot = messages.map((item) => ({
    senderUserId: String(item.senderUserId),
    text: String(item.text || ''),
    createdAt: item.createdAt || null,
  }));

  const report = await CommunityReportModel.create({
    connectionId,
    reporterUserId: req.user._id,
    reportedUserId,
    reason,
    status: moderation.result === 'harmful' ? 'actioned' : 'open',
    moderation: {
      result: moderation.result,
      reasons: moderation.reasons,
      score: moderation.score,
      violatorUserId: moderation.violatorUserId,
      autoBlocked: moderation.result === 'harmful',
      reviewedAt: moderation.result === 'harmful' ? new Date() : null,
    },
    chatSnapshot: snapshot,
  });

  let enforcement = null;
  if (moderation.result === 'harmful' && moderation.violatorUserId) {
    const warnings = await applyCommunityViolation(
      moderation.violatorUserId,
      moderation.reasons.join(' ') || 'Harmful community behavior detected.',
      String(report._id),
    );
    const state = await getCommunityRestriction(moderation.violatorUserId);
    enforcement = {
      warningCount: warnings,
      action: state.action,
      mutedUntil: state.mutedUntil || null,
      bannedUntil: state.bannedUntil || null,
    };
  }

  res.status(201).json({
    ok: true,
    reportId: String(report._id),
    moderation: {
      result: moderation.result,
      reasons: moderation.reasons,
      score: moderation.score,
    },
    enforcement,
  });
});

app.get('/api/community/leaderboard', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const period = String(req.query.period || 'weekly').toLowerCase() === 'monthly' ? 'monthly' : 'weekly';
  const lbCacheKey = cacheKey(`community:leaderboard:${period}`);
  const cachedLb = await cacheGetJson(lbCacheKey);
  if (cachedLb) {
    res.json(cachedLb);
    return;
  }
  const { start } = getPeriodBounds(period);
  const attempts = await AttemptModel.find({ attemptedAt: { $gte: start } }).lean();
  const previousWindowStart = new Date(start);
  previousWindowStart.setTime(start.getTime() - (period === 'monthly' ? 30 : 7) * 24 * 60 * 60 * 1000);
  const previousAttempts = await AttemptModel.find({ attemptedAt: { $gte: previousWindowStart, $lt: start } }).lean();

  const periodStats = new Map();
  for (const attempt of attempts) {
    const key = String(attempt.userId);
    const row = periodStats.get(key) || {
      userId: key,
      tests: 0,
      scoreSum: 0,
      correctSum: 0,
      totalQuestions: 0,
    };
    row.tests += 1;
    row.scoreSum += Number(attempt.score || 0);
    row.correctSum += Number(attempt.correctAnswers || 0);
    row.totalQuestions += Number(attempt.totalQuestions || 0);
    periodStats.set(key, row);
  }

  const previousStats = new Map();
  for (const attempt of previousAttempts) {
    const key = String(attempt.userId);
    const row = previousStats.get(key) || { tests: 0, scoreSum: 0 };
    row.tests += 1;
    row.scoreSum += Number(attempt.score || 0);
    previousStats.set(key, row);
  }

  const userIds = Array.from(periodStats.keys());
  const users = await UserModel.find({ _id: { $in: userIds } }).lean();
  const profiles = await CommunityProfileModel.find({ userId: { $in: userIds } }).lean();
  const userById = new Map(users.map((item) => [String(item._id), item]));
  const profileById = new Map(profiles.map((item) => [String(item.userId), item]));

  const leaderboard = Array.from(periodStats.values())
    .map((stats) => {
      const user = userById.get(stats.userId);
      if (!user) return null;
      const profile = profileById.get(stats.userId);
      const averageScore = stats.tests ? (stats.scoreSum / stats.tests) : 0;
      const accuracy = stats.totalQuestions ? (stats.correctSum / stats.totalQuestions) * 100 : 0;
      const prev = previousStats.get(stats.userId);
      const previousAverage = prev?.tests ? (prev.scoreSum / prev.tests) : averageScore;
      const improvement = averageScore - previousAverage;
      const competitionScore = (averageScore * 0.55) + (accuracy * 0.25) + (Math.max(0, improvement) * 0.2);

      return {
        ...serializeCommunityUser({ user, profile }),
        averageScore: Number(averageScore.toFixed(1)),
        tests: stats.tests,
        accuracy: Number(accuracy.toFixed(1)),
        improvement: Number(improvement.toFixed(1)),
        competitionScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.competitionScore - a.competitionScore)
    .slice(0, 20)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  const payloadOut = { leaderboard, period };
  await cacheSetJson(lbCacheKey, payloadOut, COMMUNITY_LEADERBOARD_CACHE_TTL_SEC);
  res.json(payloadOut);
});

app.post('/api/community/quiz-challenges', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  try {
    const currentUser = await UserModel.findById(req.user._id).lean();
    if (!currentUser) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const {
      opponentUserId,
      mode,
      challengeType,
      subject = '',
      topic = '',
      difficulty = 'Medium',
      questionCount = 15,
      durationSeconds = 900,
    } = req.body || {};

    const normalizedMode = normalizeChallengeMode(mode);
    if (!normalizedMode) {
      res.status(400).json({ error: 'Invalid challenge mode.' });
      return;
    }
    const normalizedChallengeType = normalizeChallengeType(challengeType);

    const opponentId = String(opponentUserId || '').trim();
    if (!isValidObjectId(opponentId)) {
      res.status(400).json({ error: 'Valid opponent user id is required.' });
      return;
    }

    if (opponentId === String(currentUser._id)) {
      res.status(400).json({ error: 'You cannot challenge yourself.' });
      return;
    }

    const opponentUser = await UserModel.findById(opponentId).lean();
    if (!opponentUser || opponentUser.role !== 'student') {
      res.status(404).json({ error: 'Opponent not found.' });
      return;
    }

    const connected = await CommunityConnectionModel.findOne({
      participantKey: connectionKey(currentUser._id, opponentUser._id),
    }).lean();

    const inFlight = await CommunityQuizChallengeModel.findOne({
      status: { $in: ['pending', 'accepted', 'in_progress'] },
      $or: [
        { challengerUserId: currentUser._id, opponentUserId: opponentUser._id },
        { challengerUserId: opponentUser._id, opponentUserId: currentUser._id },
      ],
    }).lean();
    if (inFlight) {
      res.status(409).json({ error: 'An in-flight challenge already exists for this connection.' });
      return;
    }

    const normalizedSubject = normalizeChallengeSubject(subject);
    if (normalizedMode === 'subject-wise' && !normalizedSubject) {
      res.status(400).json({ error: 'Please select a valid subject for subject-wise challenge.' });
      return;
    }

    const finalQuestionCount = clamp(Number(questionCount) || 15, 5, 40);
    const finalDuration = clamp(Number(durationSeconds) || 900, 120, 3600);

    const questions = await generateQuizChallengeQuestions({
      mode: normalizedMode,
      subject: normalizedSubject,
      topic,
      difficulty,
      questionCount: finalQuestionCount,
      challengerUser: currentUser,
      opponentUser,
    });

    const challenge = await CommunityQuizChallengeModel.create({
      connectionId: connected?._id || null,
      challengerUserId: currentUser._id,
      opponentUserId: opponentUser._id,
      mode: normalizedMode,
      challengeType: normalizedChallengeType,
      subject: normalizedSubject,
      topic: String(topic || '').trim(),
      difficulty: normalizeChallengeDifficulty(difficulty),
      questionCount: questions.length,
      durationSeconds: finalDuration,
      status: 'pending',
      invitedAt: new Date(),
      acceptedDeadlineAt: new Date(Date.now() + (48 * 60 * 60 * 1000)),
      questions,
      challengerLiveProgress: {},
      opponentLiveProgress: {},
      challengerResult: {
        userId: currentUser._id,
        submitted: false,
      },
      opponentResult: {
        userId: opponentUser._id,
        submitted: false,
      },
    });

    const challengerProfile = await getOrCreateCommunityProfile(currentUser);
    const challengerStats = ensureQuizStats(challengerProfile);
    challengerStats.totalChallengesSent += 1;
    challengerProfile.quizStats = challengerStats;
    await challengerProfile.save();

    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: {
        type: 'community.quiz.challenge.created',
        challengeId: String(challenge._id),
        challengerUserId: String(currentUser._id),
        opponentUserId: String(opponentUser._id),
        challengeType: normalizedChallengeType,
      },
    });
    void notifyQuizChallengeCreated(currentUser._id, opponentUser._id, challenge._id);

    const loaded = await CommunityQuizChallengeModel.findById(challenge._id).lean();
    res.status(201).json({ challenge: serializeQuizChallenge(loaded, req.user._id) });
  } catch (error) {
    console.error('community quiz challenge create error', error);
    res.status(500).json({ error: 'Failed to create quiz challenge.' });
  }
});

app.post('/api/community/quiz-challenges/:id/respond', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  try {
    const challengeId = String(req.params.id || '').trim();
    if (!isValidObjectId(challengeId)) {
      res.status(400).json({ error: 'Valid challenge id is required.' });
      return;
    }

    const challenge = await CommunityQuizChallengeModel.findById(challengeId);
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    if (String(challenge.opponentUserId) !== String(req.user._id)) {
      res.status(403).json({ error: 'Only the challenged user can respond.' });
      return;
    }

    if (String(challenge.status) !== 'pending') {
      res.status(409).json({ error: 'Challenge is already responded.' });
      return;
    }

    const action = String(req.body?.action || '').trim().toLowerCase();
    if (!['accept', 'decline'].includes(action)) {
      res.status(400).json({ error: 'Action must be accept or decline.' });
      return;
    }

    if (action === 'decline') {
      challenge.status = 'declined';
      challenge.endedAt = new Date();
      await challenge.save();
      broadcastSyncEvent({
        role: 'all',
        event: 'sync',
        data: {
          type: 'community.quiz.challenge.responded',
          challengeId: String(challenge._id),
          action,
          status: String(challenge.status || ''),
        },
      });
      void notifyQuizChallengeResponded(challenge.challengerUserId, challenge.opponentUserId, action, challenge._id);
      res.json({ challenge: serializeQuizChallenge(challenge.toObject(), req.user._id) });
      return;
    }

    challenge.status = normalizeChallengeType(challenge.challengeType) === 'live' ? 'in_progress' : 'accepted';
    challenge.acceptedAt = new Date();
    if (normalizeChallengeType(challenge.challengeType) === 'live') {
      challenge.startedAt = new Date();
    }
    await challenge.save();

    const user = await UserModel.findById(req.user._id).lean();
    if (user) {
      const profile = await getOrCreateCommunityProfile(user);
      const stats = ensureQuizStats(profile);
      stats.totalChallengesAccepted += 1;
      profile.quizStats = stats;
      await profile.save();
    }

    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: {
        type: 'community.quiz.challenge.responded',
        challengeId: String(challenge._id),
        action,
        status: String(challenge.status || ''),
      },
    });
    void notifyQuizChallengeResponded(challenge.challengerUserId, challenge.opponentUserId, action, challenge._id);

    res.json({ challenge: serializeQuizChallenge(challenge.toObject(), req.user._id) });
  } catch (error) {
    console.error('community quiz challenge respond error', error);
    res.status(500).json({ error: 'Failed to respond to challenge.' });
  }
});

app.get('/api/community/quiz-challenges', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  try {
    const status = String(req.query.status || '').trim().toLowerCase();
    const filter = {
      $or: [{ challengerUserId: req.user._id }, { opponentUserId: req.user._id }],
    };
    if (['pending', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled', 'expired'].includes(status)) {
      filter.status = status;
    }

    const challenges = await CommunityQuizChallengeModel.find(filter)
      .sort({ updatedAt: -1 })
      .limit(120)
      .lean();

    res.json({
      challenges: challenges.map((item) => serializeQuizChallenge(item, req.user._id)),
    });
  } catch (error) {
    console.error('community quiz challenge list error', error);
    res.status(500).json({ error: 'Failed to load challenges.' });
  }
});

app.get('/api/community/quiz-challenges/:id', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  try {
    const challengeId = String(req.params.id || '').trim();
    if (!isValidObjectId(challengeId)) {
      res.status(400).json({ error: 'Valid challenge id is required.' });
      return;
    }

    const challenge = await CommunityQuizChallengeModel.findById(challengeId).lean();
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    const viewerId = String(req.user._id);
    if (![String(challenge.challengerUserId), String(challenge.opponentUserId)].includes(viewerId)) {
      res.status(403).json({ error: 'You cannot view this challenge.' });
      return;
    }

    res.json({ challenge: serializeQuizChallenge(challenge, req.user._id) });
  } catch (error) {
    console.error('community quiz challenge detail error', error);
    res.status(500).json({ error: 'Failed to load challenge.' });
  }
});

app.post('/api/community/quiz-challenges/:id/submit', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;
  try {
    const challengeId = String(req.params.id || '').trim();
    if (!isValidObjectId(challengeId)) {
      res.status(400).json({ error: 'Valid challenge id is required.' });
      return;
    }

    const challenge = await CommunityQuizChallengeModel.findById(challengeId);
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    const me = String(req.user._id);
    const isChallenger = String(challenge.challengerUserId) === me;
    const isOpponent = String(challenge.opponentUserId) === me;
    if (!isChallenger && !isOpponent) {
      res.status(403).json({ error: 'You cannot submit this challenge.' });
      return;
    }

    if (!['in_progress', 'accepted'].includes(String(challenge.status))) {
      res.status(409).json({ error: 'Challenge is not active.' });
      return;
    }

    const challengeType = normalizeChallengeType(challenge.challengeType);
    if (challengeType === 'live') {
      const startedAtMs = challenge.startedAt ? new Date(challenge.startedAt).getTime() : Date.now();
      const expiryMs = startedAtMs + (Number(challenge.durationSeconds || 0) * 1000);
      if (Date.now() > expiryMs) {
        challenge.status = 'expired';
        challenge.endedAt = new Date();
        await challenge.save();
        res.status(410).json({ error: 'Challenge time has expired.' });
        return;
      }
    }

    if (challengeType === 'async' && challenge.acceptedDeadlineAt && Date.now() > new Date(challenge.acceptedDeadlineAt).getTime()) {
      challenge.status = 'expired';
      challenge.endedAt = new Date();
      await challenge.save();
      res.status(410).json({ error: 'Async challenge expired before completion.' });
      return;
    }

    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const elapsedSeconds = Number(req.body?.elapsedSeconds || 0);
    const currentResult = isChallenger ? challenge.challengerResult : challenge.opponentResult;
    const effectiveAnswers = challengeType === 'live'
      ? (Array.isArray(currentResult?.answers) ? currentResult.answers : [])
      : answers;
    const scored = scoreQuizChallengeSubmission(challenge, effectiveAnswers, elapsedSeconds);

    if (challengeType === 'async' && !challenge.startedAt) {
      challenge.startedAt = new Date();
    }

    const baseResult = {
      submitted: true,
      completedAt: new Date(),
      elapsedSeconds: scored.safeElapsed,
      answers: scored.answerRows,
      correctCount: scored.correctCount,
      wrongCount: scored.wrongCount,
      unansweredCount: scored.unansweredCount,
      accuracyScore: scored.accuracyScore,
      speedScore: scored.speedScore,
      totalScore: scored.totalScore,
    };

    if (isChallenger) {
      challenge.challengerResult = {
        ...(challenge.challengerResult?.toObject ? challenge.challengerResult.toObject() : challenge.challengerResult),
        ...baseResult,
      };
    } else {
      challenge.opponentResult = {
        ...(challenge.opponentResult?.toObject ? challenge.opponentResult.toObject() : challenge.opponentResult),
        ...baseResult,
      };
    }

    const challengerSubmitted = Boolean(challenge.challengerResult?.submitted);
    const opponentSubmitted = Boolean(challenge.opponentResult?.submitted);
    if (challengerSubmitted && opponentSubmitted) {
      const challengerScore = Number(challenge.challengerResult?.totalScore || 0);
      const opponentScore = Number(challenge.opponentResult?.totalScore || 0);
      if (challengerScore > opponentScore) {
        challenge.winnerUserId = challenge.challengerUserId;
      } else if (opponentScore > challengerScore) {
        challenge.winnerUserId = challenge.opponentUserId;
      } else {
        const challengerElapsed = Number(challenge.challengerResult?.elapsedSeconds || 0);
        const opponentElapsed = Number(challenge.opponentResult?.elapsedSeconds || 0);
        if (challengerElapsed < opponentElapsed) {
          challenge.winnerUserId = challenge.challengerUserId;
        } else if (opponentElapsed < challengerElapsed) {
          challenge.winnerUserId = challenge.opponentUserId;
        } else {
          challenge.winnerUserId = null;
        }
      }
      challenge.status = 'completed';
      challenge.endedAt = new Date();
    } else {
      challenge.status = 'in_progress';
    }

    await challenge.save();
    if (String(challenge.status) === 'completed') {
      await applyQuizStatsToProfiles(challenge);
      void notifyQuizChallengeCompleted(challenge);
    }

    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: {
        type: 'community.quiz.challenge.submitted',
        challengeId: String(challenge._id),
        status: String(challenge.status || ''),
      },
    });

    const loaded = await CommunityQuizChallengeModel.findById(challenge._id).lean();
    res.json({ challenge: serializeQuizChallenge(loaded, req.user._id) });
  } catch (error) {
    console.error('community quiz challenge submit error', error);
    res.status(500).json({ error: 'Failed to submit challenge.' });
  }
});

app.post('/api/community/quiz-challenges/:id/progress', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  try {
    const challengeId = String(req.params.id || '').trim();
    if (!isValidObjectId(challengeId)) {
      res.status(400).json({ error: 'Valid challenge id is required.' });
      return;
    }

    const challenge = await CommunityQuizChallengeModel.findById(challengeId);
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    if (normalizeChallengeType(challenge.challengeType) !== 'live') {
      res.status(409).json({ error: 'Progress updates are only supported for live challenges.' });
      return;
    }

    const me = String(req.user._id);
    const isChallenger = String(challenge.challengerUserId) === me;
    const isOpponent = String(challenge.opponentUserId) === me;
    if (!isChallenger && !isOpponent) {
      res.status(403).json({ error: 'You cannot update this challenge.' });
      return;
    }

    if (String(challenge.status) !== 'in_progress') {
      res.status(409).json({ error: 'Live challenge is not currently in progress.' });
      return;
    }

    const startedAtMs = challenge.startedAt ? new Date(challenge.startedAt).getTime() : Date.now();
    const expiryMs = startedAtMs + (Number(challenge.durationSeconds || 0) * 1000);
    if (Date.now() > expiryMs) {
      challenge.status = 'expired';
      challenge.endedAt = new Date();
      await challenge.save();
      res.status(410).json({ error: 'Challenge time has expired.' });
      return;
    }

    const resultKey = isChallenger ? 'challengerResult' : 'opponentResult';
    const progressKey = isChallenger ? 'challengerLiveProgress' : 'opponentLiveProgress';
    const currentResult = challenge[resultKey]?.toObject ? challenge[resultKey].toObject() : (challenge[resultKey] || {});
    if (Boolean(currentResult.submitted)) {
      res.status(409).json({ error: 'You already submitted this challenge.' });
      return;
    }

    const answers = Array.isArray(currentResult.answers)
      ? currentResult.answers.map((row) => ({
        questionId: String(row.questionId || ''),
        selectedOption: String(row.selectedOption || ''),
      }))
      : [];

    const questionId = String(req.body?.questionId || '').trim();
    const selectedOption = String(req.body?.selectedOption || '').trim();
    const elapsedSeconds = clamp(Number(req.body?.elapsedSeconds || 0), 0, Number(challenge.durationSeconds || 0));

    if (questionId) {
      const question = (challenge.questions || []).find((item) => String(item.questionId || '') === questionId);
      if (!question) {
        res.status(400).json({ error: 'Invalid question id for this challenge.' });
        return;
      }
      if (!selectedOption) {
        res.status(400).json({ error: 'selectedOption is required when questionId is provided.' });
        return;
      }
      const validOptions = Array.isArray(question.options) ? question.options.map((option) => String(option || '').trim()) : [];
      if (!validOptions.includes(selectedOption)) {
        res.status(400).json({ error: 'Selected option does not belong to this question.' });
        return;
      }
      const alreadyLocked = answers.some((row) => String(row.questionId || '') === questionId);
      if (!alreadyLocked) {
        answers.push({ questionId, selectedOption });
      }
    }

    const lockedProgress = computeLockedLiveProgress(challenge, answers, elapsedSeconds);
    challenge[resultKey] = {
      ...currentResult,
      answers,
      elapsedSeconds: lockedProgress.elapsedSeconds,
    };
    challenge[progressKey] = {
      ...(challenge[progressKey]?.toObject ? challenge[progressKey].toObject() : challenge[progressKey]),
      answeredCount: lockedProgress.answeredCount,
      correctCount: lockedProgress.correctCount,
      elapsedSeconds: lockedProgress.elapsedSeconds,
      updatedAt: new Date(),
    };

    await challenge.save();

    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: {
        type: 'community.quiz.challenge.progress',
        challengeId,
        userId: me,
        answeredCount: lockedProgress.answeredCount,
        correctCount: lockedProgress.correctCount,
      },
    });

    const loaded = await CommunityQuizChallengeModel.findById(challenge._id).lean();
    res.json({ challenge: serializeQuizChallenge(loaded, req.user._id) });
  } catch (error) {
    console.error('community quiz challenge progress error', error);
    res.status(500).json({ error: 'Failed to update challenge progress.' });
  }
});

app.post('/api/community/quiz-challenges/:id/forfeit', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  try {
    const challengeId = String(req.params.id || '').trim();
    if (!isValidObjectId(challengeId)) {
      res.status(400).json({ error: 'Valid challenge id is required.' });
      return;
    }

    const challenge = await CommunityQuizChallengeModel.findById(challengeId);
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }

    const me = String(req.user._id);
    const challengerId = String(challenge.challengerUserId);
    const opponentId = String(challenge.opponentUserId);
    if (me !== challengerId && me !== opponentId) {
      res.status(403).json({ error: 'You cannot forfeit this challenge.' });
      return;
    }

    if (['completed', 'cancelled', 'declined', 'expired'].includes(String(challenge.status || ''))) {
      const loadedFinal = await CommunityQuizChallengeModel.findById(challenge._id).lean();
      res.json({ challenge: serializeQuizChallenge(loadedFinal, req.user._id) });
      return;
    }

    const winnerId = me === challengerId ? challenge.opponentUserId : challenge.challengerUserId;
    const loserResultKey = me === challengerId ? 'challengerResult' : 'opponentResult';
    const winnerResultKey = me === challengerId ? 'opponentResult' : 'challengerResult';

    const loserResult = challenge[loserResultKey]?.toObject ? challenge[loserResultKey].toObject() : (challenge[loserResultKey] || {});
    const winnerResult = challenge[winnerResultKey]?.toObject ? challenge[winnerResultKey].toObject() : (challenge[winnerResultKey] || {});

    challenge[loserResultKey] = {
      ...loserResult,
      submitted: true,
      completedAt: new Date(),
      totalScore: Number(loserResult.totalScore || 0),
    };

    challenge[winnerResultKey] = {
      ...winnerResult,
      submitted: true,
      completedAt: winnerResult.completedAt || new Date(),
      totalScore: Number(winnerResult.totalScore || 0),
    };

    challenge.winnerUserId = winnerId;
    challenge.status = 'cancelled';
    if (!challenge.startedAt) {
      challenge.startedAt = new Date();
    }
    challenge.endedAt = new Date();
    await challenge.save();
    await applyQuizStatsToProfiles(challenge);

    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: {
        type: 'community.quiz.challenge.cancelled',
        challengeId: String(challenge._id),
        loserUserId: me,
        winnerUserId: String(winnerId),
      },
    });

    const loaded = await CommunityQuizChallengeModel.findById(challenge._id).lean();
    res.json({ challenge: serializeQuizChallenge(loaded, req.user._id) });
  } catch (error) {
    console.error('community quiz challenge forfeit error', error);
    res.status(500).json({ error: 'Failed to forfeit challenge.' });
  }
});

app.get('/api/community/quiz-leaderboard', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  try {
    const qLbKey = cacheKey('community:quiz-leaderboard');
    const cached = await cacheGetJson(qLbKey);
    if (cached) {
      res.json(cached);
      return;
    }
    const profiles = await CommunityProfileModel.find({})
      .select('userId username name avatar quizStats')
      .sort({ 'quizStats.totalWins': -1, 'quizStats.totalMatchesPlayed': -1 })
      .limit(100)
      .lean();

    const leaderboard = profiles
      .map((profile) => {
        const stats = formatQuizStatsForPublic(profile);
        return {
          userId: String(profile.userId || ''),
          username: String(profile.username || ''),
          name: String(profile.name || ''),
          avatar: profile.avatar || null,
          ...stats,
        };
      })
      .filter((row) => row.totalMatchesPlayed > 0)
      .sort((a, b) => {
        if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return b.totalMatchesPlayed - a.totalMatchesPlayed;
      })
      .slice(0, 30)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    const out = { leaderboard };
    await cacheSetJson(qLbKey, out, QUIZ_LEADERBOARD_CACHE_TTL_SEC);
    res.json(out);
  } catch (error) {
    console.error('community quiz leaderboard error', error);
    res.status(500).json({ error: 'Failed to load quiz leaderboard.' });
  }
});

app.get('/api/community/groups', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const roomIds = COMMUNITY_ROOM_DEFINITIONS.map((room) => room.id);
  const counts = await CommunityRoomPostModel.aggregate([
    { $match: { roomId: { $in: roomIds } } },
    { $group: { _id: '$roomId', posts: { $sum: 1 } } },
  ]);
  const countByRoom = new Map(counts.map((row) => [String(row._id), Number(row.posts || 0)]));

  res.json({
    groups: COMMUNITY_ROOM_DEFINITIONS.map((room) => ({
      ...room,
      members: Math.max(8, Math.round(15 + (countByRoom.get(room.id) || 0) * 1.4)),
      posts: countByRoom.get(room.id) || 0,
      description: 'Subject-focused discussion and study support for NET aspirants in Pakistan.',
    })),
  });
});

app.get('/api/community/discussion-rooms', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const roomIds = COMMUNITY_ROOM_DEFINITIONS.map((room) => room.id);
  const counts = await CommunityRoomPostModel.aggregate([
    { $match: { roomId: { $in: roomIds } } },
    { $group: { _id: '$roomId', posts: { $sum: 1 } } },
  ]);
  const countByRoom = new Map(counts.map((row) => [String(row._id), Number(row.posts || 0)]));

  res.json({
    rooms: COMMUNITY_ROOM_DEFINITIONS.map((room) => ({
      ...room,
      posts: countByRoom.get(room.id) || 0,
    })),
  });
});

app.get('/api/community/discussion-rooms/:roomId/posts', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 80, maxLimit: 180 });
  const roomId = String(req.params.roomId || '').trim();
  const room = COMMUNITY_ROOM_DEFINITIONS.find((item) => item.id === roomId);
  if (!room) {
    res.status(404).json({ error: 'Discussion room not found.' });
    return;
  }

  const posts = await CommunityRoomPostModel.find({ roomId })
    .select(COMMUNITY_ROOM_POST_SELECT)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  const userIds = Array.from(new Set([
    ...posts.map((item) => String(item.authorUserId)),
    ...posts.flatMap((item) => (item.answers || []).map((answer) => String(answer.authorUserId))),
  ]));
  const [users, profiles] = await Promise.all([
    UserModel.find({ _id: { $in: userIds } }).select(COMMUNITY_USER_SELECT).lean(),
    CommunityProfileModel.find({ userId: { $in: userIds } }).select(COMMUNITY_PROFILE_SELECT).lean(),
  ]);
  const usersById = new Map(users.map((item) => [String(item._id), item]));
  const profilesById = new Map(profiles.map((item) => [String(item.userId), item]));

  const payload = posts.map((post) => {
    const author = usersById.get(String(post.authorUserId));
    const authorProfile = profilesById.get(String(post.authorUserId));
    return {
      id: String(post._id),
      roomId: post.roomId,
      type: String(post.type || 'discussion'),
      title: String(post.title || ''),
      text: String(post.text || ''),
      subject: String(post.subject || room.subject || ''),
      upvotes: Number(post.upvotes || 0),
      createdAt: post.createdAt ? new Date(post.createdAt).toISOString() : null,
      author: author ? serializeCommunityUser({ user: author, profile: authorProfile }) : null,
      answers: Array.isArray(post.answers) ? post.answers.map((answer) => {
        const answerAuthor = usersById.get(String(answer.authorUserId));
        const answerProfile = profilesById.get(String(answer.authorUserId));
        return {
          id: String(answer._id),
          text: String(answer.text || ''),
          upvotes: Number(answer.upvotes || 0),
          createdAt: answer.createdAt ? new Date(answer.createdAt).toISOString() : null,
          author: answerAuthor ? serializeCommunityUser({ user: answerAuthor, profile: answerProfile }) : null,
        };
      }) : [],
    };
  });

  res.json({ room, page, limit, posts: payload });
});

app.post('/api/community/discussion-rooms/:roomId/posts', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const roomId = String(req.params.roomId || '').trim();
  const room = COMMUNITY_ROOM_DEFINITIONS.find((item) => item.id === roomId);
  if (!room) {
    res.status(404).json({ error: 'Discussion room not found.' });
    return;
  }

  const type = String(req.body?.type || 'discussion').trim().toLowerCase() === 'doubt' ? 'doubt' : 'discussion';
  const title = String(req.body?.title || '').trim().slice(0, 120);
  const text = String(req.body?.text || '').trim().slice(0, 2500);
  const subject = String(req.body?.subject || room.subject || '').trim().toLowerCase();
  if (!text) {
    res.status(400).json({ error: 'Post text is required.' });
    return;
  }

  const moderation = moderateCommunityConversation([{ senderUserId: req.user._id, text }]);
  if (moderation.result === 'harmful') {
    const warnings = await applyCommunityViolation(req.user._id, moderation.reasons.join(' ') || 'Policy violation in discussion post.');
    const state = await getCommunityRestriction(req.user._id);
    res.status(403).json({
      error: 'Your message violates community rules and could not be posted.',
      code: 'COMMUNITY_POLICY_BLOCK',
      moderation,
      enforcement: {
        warningCount: warnings,
        action: state.action,
        mutedUntil: state.mutedUntil || null,
        bannedUntil: state.bannedUntil || null,
      },
    });
    return;
  }

  const created = await CommunityRoomPostModel.create({
    roomId,
    authorUserId: req.user._id,
    type,
    title,
    text,
    subject,
  });

  broadcastSyncEvent({
    role: 'all',
    event: 'sync',
    data: { type: 'community.discussion.updated', roomId, postId: String(created._id), action: 'post' },
  });

  res.status(201).json({ postId: String(created._id) });
});

app.post('/api/community/discussion-posts/:postId/answers', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const postId = String(req.params.postId || '').trim();
  if (!isValidObjectId(postId)) {
    res.status(400).json({ error: 'Valid post id is required.' });
    return;
  }
  const text = String(req.body?.text || '').trim().slice(0, 1800);
  if (!text) {
    res.status(400).json({ error: 'Answer text is required.' });
    return;
  }

  const moderation = moderateCommunityConversation([{ senderUserId: req.user._id, text }]);
  if (moderation.result === 'harmful') {
    const warnings = await applyCommunityViolation(req.user._id, moderation.reasons.join(' ') || 'Policy violation in doubt answer.');
    const state = await getCommunityRestriction(req.user._id);
    res.status(403).json({
      error: 'Your answer violates community rules and could not be posted.',
      code: 'COMMUNITY_POLICY_BLOCK',
      moderation,
      enforcement: {
        warningCount: warnings,
        action: state.action,
        mutedUntil: state.mutedUntil || null,
        bannedUntil: state.bannedUntil || null,
      },
    });
    return;
  }

  const post = await CommunityRoomPostModel.findById(postId);
  if (!post) {
    res.status(404).json({ error: 'Discussion post not found.' });
    return;
  }

  post.answers.push({
    authorUserId: req.user._id,
    text,
    upvotes: 0,
    upvotedByUserIds: [],
  });
  await post.save();

  const answer = post.answers[post.answers.length - 1];
  broadcastSyncEvent({
    role: 'all',
    event: 'sync',
    data: { type: 'community.discussion.updated', roomId: String(post.roomId || ''), postId, answerId: String(answer._id), action: 'answer' },
  });
  res.status(201).json({ answerId: String(answer._id) });
});

app.post('/api/community/discussion-posts/:postId/upvote', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  if (await communityWriteGuard(req, res)) return;

  const postId = String(req.params.postId || '').trim();
  if (!isValidObjectId(postId)) {
    res.status(400).json({ error: 'Valid post id is required.' });
    return;
  }

  const targetType = String(req.body?.targetType || 'post').trim().toLowerCase();
  const answerId = String(req.body?.answerId || '').trim();
  const post = await CommunityRoomPostModel.findById(postId);
  if (!post) {
    res.status(404).json({ error: 'Discussion post not found.' });
    return;
  }

  if (targetType === 'answer') {
    const answer = post.answers.id(answerId);
    if (!answer) {
      res.status(404).json({ error: 'Answer not found.' });
      return;
    }
    const voted = answer.upvotedByUserIds.some((item) => String(item) === String(req.user._id));
    if (voted) {
      answer.upvotedByUserIds = answer.upvotedByUserIds.filter((item) => String(item) !== String(req.user._id));
      answer.upvotes = Math.max(0, Number(answer.upvotes || 0) - 1);
    } else {
      answer.upvotedByUserIds.push(req.user._id);
      answer.upvotes = Number(answer.upvotes || 0) + 1;
    }
    await post.save();
    broadcastSyncEvent({
      role: 'all',
      event: 'sync',
      data: { type: 'community.discussion.updated', roomId: String(post.roomId || ''), postId, answerId, action: 'upvote-answer' },
    });
    res.json({ ok: true, targetType: 'answer', upvotes: Number(answer.upvotes || 0) });
    return;
  }

  const voted = post.upvotedByUserIds.some((item) => String(item) === String(req.user._id));
  if (voted) {
    post.upvotedByUserIds = post.upvotedByUserIds.filter((item) => String(item) !== String(req.user._id));
    post.upvotes = Math.max(0, Number(post.upvotes || 0) - 1);
  } else {
    post.upvotedByUserIds.push(req.user._id);
    post.upvotes = Number(post.upvotes || 0) + 1;
  }
  await post.save();
  broadcastSyncEvent({
    role: 'all',
    event: 'sync',
    data: { type: 'community.discussion.updated', roomId: String(post.roomId || ''), postId, action: 'upvote-post' },
  });
  res.json({ ok: true, targetType: 'post', upvotes: Number(post.upvotes || 0) });
});

app.get('/api/community/achievements', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;

  const snapshot = await loadCommunityAchievementContext(req.user._id);
  if (!snapshot) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const notices = await syncAchievementNoticesAndNotify(req.user, snapshot.badges);
  res.json({
    badges: serializeAchievementBadges(snapshot.badges, notices),
    stats: snapshot.stats,
  });
});

app.get('/api/community/achievements/:badgeId/certificate', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;

  const badgeId = String(req.params.badgeId || '').trim();
  if (!catalogEntry(badgeId)) {
    res.status(404).json({ error: 'Achievement not found.' });
    return;
  }

  const snapshot = await loadCommunityAchievementContext(req.user._id);
  if (!snapshot) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const badge = snapshot.badges.find((item) => item.id === badgeId);
  if (!badge?.earned) {
    res.status(403).json({ error: 'Unlock this badge on NET360 before downloading a certificate.' });
    return;
  }

  const profile = await getOrCreateCommunityProfile(req.user);
  const notices = await syncAchievementNoticesAndNotify(req.user, snapshot.badges);
  const unlockedAt = unlockedAtForBadge(notices, badgeId) || profile.updatedAt || new Date();
  const studentName = [snapshot.me.firstName, snapshot.me.lastName].filter(Boolean).join(' ').trim()
    || snapshot.me.email
    || 'NET360 Student';
  const logoBuffer = await loadBrandLogoBuffer();
  const pdf = await buildAchievementCertificatePdf({
    studentName,
    badgeLabel: badge.label,
    description: badge.description,
    unlockedAt,
    logoBuffer,
  });
  const slug = badge.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || badge.id;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="NET360-${slug}-certificate.pdf"`);
  res.send(pdf);
});

app.get('/api/community/study-partners', ...studentPremiumSurface, async (req, res) => {
  if (await communityGuard(req, res)) return;
  const subject = String(req.query.subject || '').trim().toLowerCase();
  const me = await UserModel.findById(req.user._id).select(COMMUNITY_USER_SELECT).lean();
  if (!me) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const profiles = await CommunityProfileModel.find().select(COMMUNITY_PROFILE_SELECT).limit(200).lean();
  const profileMap = new Map(profiles.map((item) => [String(item.userId), item]));
  const meProfile = profileMap.get(String(req.user._id)) || await getOrCreateCommunityProfile(req.user);
  const candidates = await UserModel.find({ _id: { $ne: req.user._id }, role: 'student' })
    .select(COMMUNITY_USER_SELECT)
    .limit(80)
    .lean();

  const candidateIds = candidates.map((item) => String(item._id));
  const participantKeys = candidateIds.map((id) => connectionKey(req.user._id, id));
  const [connections, pendingSentRows, pendingReceivedRows] = await Promise.all([
    CommunityConnectionModel.find({ participantKey: { $in: participantKeys } }).select('participantKey').lean(),
    CommunityConnectionRequestModel.find({
      fromUserId: req.user._id,
      toUserId: { $in: candidateIds },
      status: 'pending',
    }).select('toUserId').lean(),
    CommunityConnectionRequestModel.find({
      fromUserId: { $in: candidateIds },
      toUserId: req.user._id,
      status: 'pending',
    }).select('fromUserId').lean(),
  ]);

  const connectedKeys = new Set(connections.map((row) => String(row.participantKey)));
  const pendingSentTo = new Set(pendingSentRows.map((row) => String(row.toUserId)));
  const pendingReceivedFrom = new Set(pendingReceivedRows.map((row) => String(row.fromUserId)));

  const matches = candidates
    .map((item) => {
      const profile = profileMap.get(String(item._id));
      if (!profile) return null;
      const weakTopics = Array.isArray(item.progress?.weakTopics) ? item.progress.weakTopics.map((x) => String(x).toLowerCase()) : [];
      const meWeak = Array.isArray(me.progress?.weakTopics) ? me.progress.weakTopics.map((x) => String(x).toLowerCase()) : [];
      const overlap = meWeak.filter((topic) => weakTopics.includes(topic)).length;

      const meNeeds = normalizeSubjectList(meProfile.subjectsNeedHelp || []);
      const candidateNeeds = normalizeSubjectList(profile.subjectsNeedHelp || []);
      const subjectNeedOverlap = meNeeds.filter((topic) => candidateNeeds.includes(topic)).length;

      const netTypeMatch = String(meProfile.targetNetType || '') === String(profile.targetNetType || '') ? 18 : 0;
      const levelDistance = Math.abs(levelRank(normalizePreparationLevel(meProfile.preparationLevel)) - levelRank(normalizePreparationLevel(profile.preparationLevel)));
      const levelScore = levelDistance === 0 ? 12 : levelDistance === 1 ? 6 : 0;
      const timeMatch = normalizeStudyTimePreference(meProfile.studyTimePreference) === normalizeStudyTimePreference(profile.studyTimePreference) ? 12 : 4;

      const score = Number(item.progress?.averageScore || 0);
      const myScore = Number(me.progress?.averageScore || 0);
      const scoreGap = Math.abs(score - myScore);
      const scoreGapScore = Math.max(0, 22 - Math.round(scoreGap / 4));

      const requestedSubjectBonus = subject && (
        meNeeds.some((x) => x.includes(subject)) ||
        candidateNeeds.some((x) => x.includes(subject)) ||
        weakTopics.some((t) => t.includes(subject))
      ) ? 10 : 0;

      const rangeMin = Number(meProfile.testScoreRange?.min ?? 0);
      const rangeMax = Number(meProfile.testScoreRange?.max ?? 200);
      const rangeMatch = score >= rangeMin && score <= rangeMax ? 10 : 0;

      const compatibility = Math.max(0, Math.min(100,
        netTypeMatch
        + levelScore
        + timeMatch
        + scoreGapScore
        + overlap * 4
        + subjectNeedOverlap * 6
        + requestedSubjectBonus
        + rangeMatch
      ));

      return {
        compatibility,
        user: {
          ...serializeCommunityUser({ user: item, profile }),
          connectionStatus: connectedKeys.has(connectionKey(req.user._id, item._id))
            ? 'connected'
            : pendingSentTo.has(String(item._id))
              ? 'pending-sent'
              : pendingReceivedFrom.has(String(item._id))
                ? 'pending-received'
                : 'none',
        },
        reasons: [
          netTypeMatch ? 'Same NET type' : null,
          levelScore >= 6 ? 'Similar preparation level' : null,
          timeMatch >= 12 ? 'Same study time preference' : null,
          rangeMatch ? 'Within preferred score range' : null,
        ].filter(Boolean),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.compatibility - a.compatibility)
    .slice(0, 12);

  res.json({ studyPartners: matches });
});

app.get('/api/support-chat/messages', authMiddleware, async (req, res) => {
  const userId = String(req.user._id);
  const messages = await SupportChatMessageModel.find({ userId })
    .sort({ createdAt: 1 })
    .limit(400)
    .lean();

  const unreadFromAdmin = messages.reduce((count, item) => {
    if (item.senderRole === 'admin' && !item.readByUser) return count + 1;
    return count;
  }, 0);

  if (unreadFromAdmin > 0) {
    await SupportChatMessageModel.updateMany(
      {
        userId,
        senderRole: 'admin',
        readByUser: false,
      },
      { $set: { readByUser: true } },
    );
    for (const item of messages) {
      if (item.senderRole === 'admin') item.readByUser = true;
    }
    emitSupportReadReceipt(userId, 'user');
  }

  res.json({
    unreadFromAdmin,
    messages: messages.map((item) => serializeSupportMessage(item)),
  });
});

app.post('/api/support-chat/messages', authMiddleware, async (req, res) => {
  const text = String(req.body?.text || '').trim();
  const messageType = String(req.body?.messageType || 'text').trim().toLowerCase();
  if (!['text', 'file'].includes(messageType)) {
    res.status(400).json({ error: 'Support chat only allows text and file messages.' });
    return;
  }
  if (text.length > 1500) {
    res.status(400).json({ error: 'Message is too long.' });
    return;
  }

  let attachment = null;
  try {
    if (messageType === 'file') {
      attachment = normalizeChatAttachment(req.body?.attachment, { allowAudio: false });
      if (!attachment) {
        res.status(400).json({ error: 'Attachment is required for file message.' });
        return;
      }
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid attachment payload.' });
    return;
  }

  if (messageType === 'text' && !text) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  // Optional, web-client supplied: echoed back (never persisted) so the sender can reconcile its
  // optimistic "pending" bubble with the persisted message whichever path arrives first.
  const clientMessageId = sanitizeSupportClientMessageId(req.body?.clientMessageId);

  const created = await SupportChatMessageModel.create({
    userId: req.user._id,
    senderRole: 'user',
    senderUserId: req.user._id,
    messageType,
    text,
    attachment,
    readByUser: true,
    readByAdmin: false,
  });

  const serialized = serializeSupportMessage(created);
  emitSupportChatEvent('support.message', serializeSupportMessageForEvent(created), {
    clientMessageId,
    identity: supportConversationIdentity(req.user),
  });
  void notifyAdminsOfSupportMessage(req.user, serialized);

  res.status(201).json({
    message: serialized,
    ...(clientMessageId ? { clientMessageId } : {}),
  });
});

app.post('/api/support-chat/messages/:messageId/reactions', authMiddleware, async (req, res) => {
  const messageId = String(req.params.messageId || '').trim();
  const emoji = String(req.body?.emoji || '').trim();
  if (!isValidObjectId(messageId)) {
    res.status(400).json({ error: 'Valid message id is required.' });
    return;
  }
  if (!emoji) {
    res.status(400).json({ error: 'Emoji is required.' });
    return;
  }

  const message = await SupportChatMessageModel.findById(messageId);
  if (!message || String(message.userId) !== String(req.user._id)) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }

  const senderRole = req.user.role === 'admin' ? 'admin' : 'user';
  const existingReactions = Array.isArray(message.reactions) ? message.reactions : [];
  const existingIndex = existingReactions.findIndex((item) => (
    String(item?.senderRole || '') === senderRole
    && String(item?.senderUserId || '') === String(req.user._id)
  ));

  if (existingIndex >= 0 && String(existingReactions[existingIndex]?.emoji || '') === emoji) {
    existingReactions.splice(existingIndex, 1);
  } else if (existingIndex >= 0) {
    existingReactions[existingIndex].emoji = emoji;
    existingReactions[existingIndex].reactedAt = new Date();
  } else {
    existingReactions.push({
      senderRole,
      senderUserId: req.user._id,
      emoji,
      reactedAt: new Date(),
    });
  }

  message.reactions = existingReactions;
  await message.save();

  emitSupportChatEvent('support.message.updated', serializeSupportMessageForEvent(message));

  res.json({ message: serializeSupportMessage(message) });
});

app.get('/api/admin/community/reports', authMiddleware, requireAdmin, async (_req, res) => {
  const { page, limit, skip } = readPagination(_req.query, { defaultLimit: 100, maxLimit: 300 });
  const reports = await CommunityReportModel.find()
    .select('connectionId reporterUserId reportedUserId reason status moderation chatSnapshot createdAt')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.json({
    page,
    limit,
    reports: reports.map((item) => ({
      id: String(item._id),
      connectionId: String(item.connectionId),
      reporterUserId: String(item.reporterUserId),
      reportedUserId: String(item.reportedUserId),
      reason: String(item.reason || ''),
      status: String(item.status || 'open'),
      moderation: item.moderation || {},
      chatSnapshot: Array.isArray(item.chatSnapshot) ? item.chatSnapshot : [],
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
    })),
  });
});

app.get('/api/admin/support-chat/conversations', authMiddleware, requireAdmin, async (_req, res) => {
  const grouped = await SupportChatMessageModel.aggregate([
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$userId',
        lastMessageText: { $first: '$text' },
        lastMessageType: { $first: '$messageType' },
        lastAttachmentName: { $first: '$attachment.name' },
        lastMessageAt: { $first: '$createdAt' },
        unreadForAdmin: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$senderRole', 'user'] }, { $eq: ['$readByAdmin', false] }] },
              1,
              0,
            ],
          },
        },
      },
    },
    { $sort: { lastMessageAt: -1 } },
    { $limit: 500 },
  ]);

  const userIds = grouped.map((row) => row._id).filter(Boolean);
  const [users, profiles, livePresence] = await Promise.all([
    userIds.length
      ? UserModel.find({ _id: { $in: userIds } }).select('firstName lastName email phone').lean()
      : [],
    userIds.length
      ? CommunityProfileModel.find({ userId: { $in: userIds } }).select('userId username').lean()
      : [],
    listPresence().catch(() => []),
  ]);
  const userMap = new Map(users.map((item) => [String(item._id), item]));
  const usernameById = new Map(profiles.map((item) => [String(item.userId), String(item.username || '')]));
  const presenceById = new Map((livePresence || []).map((record) => [String(record.userId), record.status === 'away' ? 'away' : 'online']));

  const conversations = grouped.map((entry) => {
    const userId = String(entry._id);
    const user = userMap.get(userId);
    const lastText = String(entry.lastMessageText || '').trim();
    const lastPreview = lastText
      || (entry.lastMessageType === 'file' ? String(entry.lastAttachmentName || 'Shared a file') : '');
    return {
      userId,
      conversationId: userId,
      userName: user ? `${String(user.firstName || '').trim()} ${String(user.lastName || '').trim()}`.trim() : 'Unknown User',
      username: usernameById.get(userId) || '',
      email: user?.email || '',
      mobileNumber: user?.phone || '',
      lastMessageText: lastPreview,
      lastMessageAt: entry.lastMessageAt ? new Date(entry.lastMessageAt).toISOString() : null,
      unreadForAdmin: Number(entry.unreadForAdmin || 0),
      presenceStatus: presenceById.get(userId) || 'offline',
    };
  });

  res.json({ conversations });
});

app.get('/api/admin/support-chat/messages/:userId', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  if (!isValidObjectId(userId)) {
    res.status(400).json({ error: 'Valid user id is required.' });
    return;
  }

  const targetUser = await UserModel.findById(userId).select('firstName lastName email phone').lean();
  const messages = await SupportChatMessageModel.find({ userId })
    .sort({ createdAt: 1 })
    .limit(500)
    .lean();

  if (!targetUser && !messages.length) {
    res.status(404).json({ error: 'Support thread not found.' });
    return;
  }

  const markedRead = await SupportChatMessageModel.updateMany(
    {
      userId,
      senderRole: 'user',
      readByAdmin: false,
    },
    { $set: { readByAdmin: true } },
  );
  if (Number(markedRead?.modifiedCount || 0) > 0) {
    for (const item of messages) {
      if (item.senderRole === 'user') item.readByAdmin = true;
    }
    emitSupportReadReceipt(userId, 'admin');
  }

  res.json({
    user: {
      id: targetUser ? String(targetUser._id) : userId,
      name: targetUser
        ? `${String(targetUser.firstName || '').trim()} ${String(targetUser.lastName || '').trim()}`.trim()
        : 'Deleted User',
      email: targetUser?.email || '',
      mobileNumber: targetUser?.phone || '',
      isDeleted: !targetUser,
    },
    messages: messages.map((item) => serializeSupportMessage(item)),
  });
});

app.post('/api/admin/support-chat/messages/:userId', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const text = String(req.body?.text || '').trim();
  const messageType = String(req.body?.messageType || 'text').trim().toLowerCase();

  if (!isValidObjectId(userId)) {
    res.status(400).json({ error: 'Valid user id is required.' });
    return;
  }
  if (!['text', 'file'].includes(messageType)) {
    res.status(400).json({ error: 'Support chat only allows text and file messages.' });
    return;
  }
  if (text.length > 1500) {
    res.status(400).json({ error: 'Message is too long.' });
    return;
  }

  const targetUser = await UserModel.findById(userId).lean();
  if (!targetUser) {
    res.status(410).json({ error: 'User account was deleted. This support thread is now read-only.' });
    return;
  }

  let attachment = null;
  try {
    if (messageType === 'file') {
      attachment = normalizeChatAttachment(req.body?.attachment, { allowAudio: false });
      if (!attachment) {
        res.status(400).json({ error: 'Attachment is required for file message.' });
        return;
      }
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid attachment payload.' });
    return;
  }

  if (messageType === 'text' && !text) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const clientMessageId = sanitizeSupportClientMessageId(req.body?.clientMessageId);

  const created = await SupportChatMessageModel.create({
    userId,
    senderRole: 'admin',
    senderUserId: req.user._id,
    messageType,
    text,
    attachment,
    readByUser: false,
    readByAdmin: true,
  });

  const serialized = serializeSupportMessage(created);
  emitSupportChatEvent('support.message', serializeSupportMessageForEvent(created), { clientMessageId });
  void notifyUserOfSupportAdminReply(userId, serialized.id);

  res.status(201).json({
    message: serialized,
    ...(clientMessageId ? { clientMessageId } : {}),
  });
});

app.post('/api/admin/support-chat/messages/:userId/:messageId/reactions', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const messageId = String(req.params.messageId || '').trim();
  const emoji = String(req.body?.emoji || '').trim();

  if (!isValidObjectId(userId) || !isValidObjectId(messageId)) {
    res.status(400).json({ error: 'Valid user id and message id are required.' });
    return;
  }
  if (!emoji) {
    res.status(400).json({ error: 'Emoji is required.' });
    return;
  }

  const message = await SupportChatMessageModel.findById(messageId);
  if (!message || String(message.userId) !== userId) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }

  const existingReactions = Array.isArray(message.reactions) ? message.reactions : [];
  const existingIndex = existingReactions.findIndex((item) => (
    String(item?.senderRole || '') === 'admin'
    && String(item?.senderUserId || '') === String(req.user._id)
  ));

  if (existingIndex >= 0 && String(existingReactions[existingIndex]?.emoji || '') === emoji) {
    existingReactions.splice(existingIndex, 1);
  } else if (existingIndex >= 0) {
    existingReactions[existingIndex].emoji = emoji;
    existingReactions[existingIndex].reactedAt = new Date();
  } else {
    existingReactions.push({
      senderRole: 'admin',
      senderUserId: req.user._id,
      emoji,
      reactedAt: new Date(),
    });
  }

  message.reactions = existingReactions;
  await message.save();

  emitSupportChatEvent('support.message.updated', serializeSupportMessageForEvent(message));

  res.json({ message: serializeSupportMessage(message) });
});

app.post('/api/admin/community/reports/:reportId/review', authMiddleware, requireAdmin, async (req, res) => {
  const reportId = String(req.params.reportId || '').trim();
  const action = String(req.body?.action || '').trim().toLowerCase();
  const violatorUserId = String(req.body?.violatorUserId || '').trim();
  const notes = String(req.body?.notes || '').trim();

  if (!isValidObjectId(reportId)) {
    res.status(400).json({ error: 'Valid report id is required.' });
    return;
  }
  if (!['block', 'dismiss'].includes(action)) {
    res.status(400).json({ error: 'action must be block or dismiss.' });
    return;
  }

  const report = await CommunityReportModel.findById(reportId);
  if (!report) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }

  if (action === 'dismiss') {
    report.status = 'dismissed';
    report.moderation.reviewedByEmail = req.user.email;
    report.moderation.reviewedAt = new Date();
    if (notes) {
      const reasons = Array.isArray(report.moderation.reasons) ? report.moderation.reasons : [];
      report.moderation.reasons = [...reasons, `Admin note: ${notes}`];
    }
    await report.save();
    res.json({ ok: true, status: report.status });
    return;
  }

  const targetUserId = violatorUserId || String(report.moderation?.violatorUserId || report.reportedUserId || '');
  if (!isValidObjectId(targetUserId)) {
    res.status(400).json({ error: 'A valid violator user id is required to block.' });
    return;
  }

  await CommunityBlockModel.findOneAndUpdate(
    { userId: targetUserId },
    {
      $set: {
        blocked: true,
        reason: notes || 'Blocked by admin after community report review.',
        sourceReportId: reportId,
        blockedAt: new Date(),
      },
    },
    { upsert: true, new: true },
  );

  report.status = 'actioned';
  report.moderation.result = 'harmful';
  report.moderation.violatorUserId = targetUserId;
  report.moderation.autoBlocked = true;
  report.moderation.reviewedByEmail = req.user.email;
  report.moderation.reviewedAt = new Date();
  if (notes) {
    const reasons = Array.isArray(report.moderation.reasons) ? report.moderation.reasons : [];
    report.moderation.reasons = [...reasons, `Admin note: ${notes}`];
  }
  await report.save();

  res.json({ ok: true, status: report.status });
});

app.get('/api/mcqs', mcqsReadLimiter, async (req, res) => {
  try {
    const { subject, part, chapter, section, difficulty, topic } = req.query;
    console.log('[MCQ FETCH] Incoming filters:', {
      subject,
      part,
      chapter,
      section,
      topic,
      difficulty,
      page: req.query?.page,
      limit: req.query?.limit,
    });
    const hasExplicitLimit = req.query?.limit != null && String(req.query.limit).trim() !== '';
    const { page, limit, skip } = readPagination(req.query, { defaultLimit: 50000, maxLimit: 100000 });
    const filter = {};
    const buildExactTextMatcher = (value) => {
      const normalized = String(value || '').trim();
      if (!normalized) return null;
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return { $regex: `^${escaped}$`, $options: 'i' };
    };
    const andClauses = [];

    if (subject) {
      const normalizedSubject = canonicalizeSubject(subject);
      const subjectExpr = buildExactTextMatcher(normalizedSubject || subject);
      if (subjectExpr) andClauses.push({ subject: subjectExpr });
    }
    if (difficulty) {
      const normalizedDifficulty = String(difficulty || '').trim();
      const difficultyExpr = buildExactTextMatcher(normalizedDifficulty);
      if (difficultyExpr) andClauses.push({ difficulty: difficultyExpr });
    }
    if (part) {
      const partExpr = buildExactTextMatcher(String(part || '').toLowerCase().trim());
      if (partExpr) andClauses.push({ part: partExpr });
    }
    if (chapter) {
      const expr = buildExactTextMatcher(chapter);
      if (expr) {
        andClauses.push({
          $or: [
            { chapter: expr },
            { chapter_id: expr },
          ],
        });
      }
    }
    if (section) {
      const expr = buildExactTextMatcher(section);
      if (expr) {
        andClauses.push({
          $or: [
            { section: expr },
            { section_id: expr },
          ],
        });
      }
    }
    if (topic) {
      const expr = buildExactTextMatcher(topic);
      if (expr) {
        andClauses.push({
          $or: [
            { topic: expr },
            { topic_id: expr },
            // Defensive fallback for inconsistent document shape.
            { topics: expr },
          ],
        });
      }
    }
    if (andClauses.length) {
      filter.$and = andClauses;
    }

    const query = MCQModel.find(filter)
      .select(MCQ_SELECT)
      .sort({ createdAt: -1 });

    if (hasExplicitLimit) {
      query.skip(skip).limit(limit);
    }

    const mcqs = await query.lean();
    console.log('[MCQ FETCH] MCQs found:', mcqs.length);

    res.json({
      page,
      limit: hasExplicitLimit ? limit : mcqs.length,
      mcqs: mcqs.map((item) => serializeMcq(item)),
      total: mcqs.length,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load MCQs.' });
  }
});

app.get('/api/mcqs/counts', mcqsReadLimiter, async (_req, res) => {
  try {
    const ck = cacheKey('mcqs:counts:v1');
    const cached = await cacheGetJson(ck);
    if (cached && typeof cached === 'object' && cached.counts) {
      res.set('Cache-Control', 'private, max-age=30');
      res.json(cached);
      return;
    }

    const rows = await MCQModel.aggregate([
      {
        $group: {
          _id: '$subject',
          total: { $sum: 1 },
        },
      },
    ]);

    const counts = {};
    rows.forEach((row) => {
      const key = canonicalizeSubject(row?._id || '');
      if (!key) return;
      counts[key] = Number(counts[key] || 0) + Number(row?.total || 0);
    });

    const out = { counts };
    cacheSetJson(ck, out, 90).catch(() => {});
    res.set('Cache-Control', 'private, max-age=30');
    res.json(out);
  } catch {
    res.status(500).json({ error: 'Failed to load MCQ counts.' });
  }
});

app.post('/api/practice/analyze', authMiddleware, async (req, res) => {
  const questionText = String(req.body?.question || '').trim();
  const stepsRaw = String(req.body?.steps || '').trim();
  const subject = String(req.body?.subject || '').toLowerCase();

  if (!stepsRaw) {
    res.status(400).json({ error: 'Solution steps are required.' });
    return;
  }

  const steps = stepsRaw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const analysis = steps.map((step, index) => {
    const normalized = step.toLowerCase();
    const hasEquationToken = /[a-z0-9]/i.test(step) && /[=+\-*/]/.test(step);
    const maybeFinal = /(^|\s)x\s*=/.test(normalized) || normalized.includes('answer');

    const correct = hasEquationToken || maybeFinal;
    return {
      step: index + 1,
      correct,
      message: correct
        ? 'Step is structurally valid. Keep equations explicit for maximum accuracy.'
        : 'Step seems incomplete. Add the transformed equation and operation used.',
    };
  });

  const similarFilter = {};
  if (subject) similarFilter.subject = subject;
  if (questionText) similarFilter.question = { $regex: questionText.slice(0, 40), $options: 'i' };

  let similar = await MCQModel.find(similarFilter).limit(5).lean();
  if (!similar.length) {
    similar = await MCQModel.find(subject ? { subject } : {}).limit(5).lean();
  }

  res.json({
    analysis,
    correctSteps: analysis.filter((item) => item.correct).length,
    totalSteps: analysis.length,
    suggestedSolution: [
      'Isolate variable terms on one side of the equation.',
      'Simplify constants step-by-step.',
      'Apply inverse operation to solve for the unknown.',
      'Substitute result into original equation to verify.',
    ],
    similarQuestions: similar.map((item) => ({
      id: String(item._id),
      subject: item.subject,
      topic: item.topic,
      question: item.question,
      difficulty: item.difficulty,
    })),
  });
});

app.get('/api/practice-board/questions', async (req, res) => {
  try {
    const subject = String(req.query.subject || '').trim().toLowerCase();
    const difficulty = String(req.query.difficulty || '').trim();
    const search = String(req.query.search || '').trim();
    const { page, limit, skip } = readPagination(req.query, { defaultLimit: 100, maxLimit: 500 });

    const filter = {};
    if (subject) filter.subject = subject;
    if (difficulty) filter.difficulty = difficulty;
    if (search) {
      const expr = containsRegex(search, 120);
      filter.$or = [{ questionText: expr }, { solutionText: expr }];
    }

    const questions = await PracticeBoardQuestionModel.find(filter)
      .select(PRACTICE_BOARD_CLIENT_SELECT)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    res.json({ page, limit, questions: questions.map((item) => serializePracticeBoardQuestion(item)), total: questions.length });
  } catch {
    res.status(500).json({ error: 'Failed to load practice board questions.' });
  }
});

app.get('/api/practice-board/questions/random', async (req, res) => {
  try {
    const subject = String(req.query.subject || '').trim().toLowerCase();
    const difficulty = String(req.query.difficulty || '').trim();
    const excludeIds = parsePracticeBoardExcludeIds(req.query);

    const filter = { ...practiceBoardUsableQuestionMatch() };
    if (subject) filter.subject = subject;
    if (difficulty) filter.difficulty = difficulty;
    if (excludeIds.length) filter._id = { $nin: excludeIds };

    let item = await pickRandomPracticeBoardQuestion(filter);
    if (!item && excludeIds.length) {
      const retryFilter = { ...practiceBoardUsableQuestionMatch() };
      if (subject) retryFilter.subject = subject;
      if (difficulty) retryFilter.difficulty = difficulty;
      item = await pickRandomPracticeBoardQuestion(retryFilter);
    }
    if (!item) {
      res.status(404).json({ error: 'No practice board questions found for this selection.' });
      return;
    }

    res.json({ question: serializePracticeBoardQuestion(item) });
  } catch {
    res.status(500).json({ error: 'Failed to load random practice board question.' });
  }
});

app.get('/api/practice-board/questions/:questionId/files/:kind', async (req, res) => {
  try {
    const questionId = String(req.params.questionId || '').trim();
    const kind = String(req.params.kind || '').trim().toLowerCase() === 'solution' ? 'solution' : 'question';
    if (!questionId || !isValidObjectId(questionId)) {
      res.status(400).json({ error: 'Invalid practice board question id.' });
      return;
    }

    const select = kind === 'solution'
      ? 'solutionFile solutionImageUrl'
      : 'questionFile questionImageUrl';
    const item = await PracticeBoardQuestionModel.findById(questionId).select(select).lean();
    if (!item) {
      res.status(404).json({ error: 'Practice board question not found.' });
      return;
    }

    if (kind === 'solution') {
      sendPracticeBoardStoredFile(res, item.solutionFile, item.solutionImageUrl, 'solution');
      return;
    }
    sendPracticeBoardStoredFile(res, item.questionFile, item.questionImageUrl, 'question');
  } catch {
    res.status(500).json({ error: 'Failed to load practice board file.' });
  }
});

app.post('/api/question-submissions', async (req, res) => {
  try {
    const {
      subject,
      questionText = '',
      questionDescription = '',
      questionSource = '',
      submissionReason = '',
      attachments = [],
      submittedByName = '',
      submittedByEmail = '',
      submittedByUserId = '',
      submittedByClientId = '',
    } = req.body || {};

    const policy = await getContributionPolicy();
    const normalizedSubject = String(subject || '').trim();
    const actorKey = normalizeContributionActorKey({
      submittedByUserId,
      submittedByClientId,
      submittedByEmail,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    if (!normalizedSubject) {
      res.status(400).json({ error: 'Subject is required.' });
      return;
    }

    const restrictionState = await checkSubmissionRestriction(actorKey);
    if (restrictionState.restricted) {
      res.status(403).json({
        error: CONTENT_RESTRICTION_MESSAGE,
        code: 'UPLOAD_RESTRICTED',
        blockedUntil: restrictionState.blockedUntil,
      });
      return;
    }

    const rawAttachments = Array.isArray(attachments) ? attachments : [];
    if (rawAttachments.length > policy.maxFilesPerSubmission) {
      res.status(400).json({ error: `You can upload up to ${policy.maxFilesPerSubmission} files per submission.` });
      return;
    }

    const safeAttachments = rawAttachments.map((file) => ({
      name: String(file?.name || '').trim(),
      mimeType: String(file?.mimeType || '').trim(),
      size: Number(file?.size || 0),
      dataUrl: String(file?.dataUrl || '').trim(),
    }));

    const allowedMimeTypes = new Set(policy.allowedMimeTypes);

    for (const file of safeAttachments) {
      if (!file.name || !file.mimeType || !file.dataUrl || !Number.isFinite(file.size)) {
        res.status(400).json({ error: 'Each attachment must include name, mimeType, size, and file data.' });
        return;
      }
      if (!allowedMimeTypes.has(file.mimeType)) {
        res.status(400).json({ error: `Unsupported attachment type: ${file.mimeType}` });
        return;
      }
      if (file.size > policy.maxFileSizeBytes) {
        res.status(400).json({ error: 'Upload failed: File size exceeds the allowed limit.' });
        return;
      }
      if (!file.dataUrl.startsWith('data:')) {
        res.status(400).json({ error: `Attachment ${file.name} is not a valid uploaded file payload.` });
        return;
      }
    }

    const text = String(questionText || '').trim();
    const description = String(questionDescription || '').trim();
    const source = String(questionSource || '').trim();
    const reason = String(submissionReason || '').trim();

    if (!text && !safeAttachments.length) {
      res.status(400).json({ error: 'Please provide a typed/pasted question or at least one attachment.' });
      return;
    }

    if (!reason) {
      res.status(400).json({ error: 'Please explain why this question should be added.' });
      return;
    }

    const todayStart = startOfTodayUtc();
    const todayCount = await QuestionSubmissionModel.countDocuments({
      actorKey,
      createdAt: { $gte: todayStart },
    });

    if (todayCount >= policy.maxSubmissionsPerDay) {
      res.status(429).json({ error: `Daily limit reached. You can submit up to ${policy.maxSubmissionsPerDay} times per day.` });
      return;
    }

    const moderation = moderateQuestionSubmission({
      subject: normalizedSubject,
      questionText: text,
      questionDescription: description,
      questionSource: source,
      submissionReason: reason,
      attachments: safeAttachments.map((file) => ({
        ...file,
        extractedSnippet: getAttachmentSignalSnippet(file),
      })),
    });

    const isRejectedByModeration = moderation.result === 'rejected';
    const autoReviewNote = isRejectedByModeration
      ? `Auto moderation: ${moderation.reasons.join(' ')}`
      : '';

    const created = await QuestionSubmissionModel.create({
      subject: normalizedSubject,
      questionText: text,
      questionDescription: description,
      questionSource: source,
      submissionReason: reason,
      attachments: safeAttachments,
      status: isRejectedByModeration ? 'rejected' : 'pending',
      queuedForBank: false,
      submittedByName: String(submittedByName || '').trim(),
      submittedByEmail: String(submittedByEmail || '').trim(),
      submittedByUserId: String(submittedByUserId || '').trim(),
      submittedByClientId: String(submittedByClientId || '').trim(),
      actorKey,
      moderation: {
        result: moderation.result,
        reasons: moderation.reasons,
        score: moderation.score,
        blockedActor: isRejectedByModeration,
        reviewedAt: isRejectedByModeration ? new Date() : null,
      },
      reviewNotes: autoReviewNote,
      reviewedAt: isRejectedByModeration ? new Date() : null,
      reviewedByEmail: isRejectedByModeration ? 'AI moderation' : '',
    });

    if (isRejectedByModeration) {
      const blockedUntil = await blockSubmissionActor(actorKey, moderation.reasons.join(' '), policy.blockDurationMinutes);
      res.status(403).json({
        error: CONTENT_RESTRICTION_MESSAGE,
        code: 'CONTENT_RESTRICTED',
        blockedUntil,
        submission: serializeQuestionSubmission(created),
      });
      return;
    }

    res.status(201).json({ submission: serializeQuestionSubmission(created) });
  } catch {
    res.status(500).json({ error: 'Failed to submit question.' });
  }
});

app.get('/api/question-submissions/access', async (req, res) => {
  try {
    const submittedByEmail = String(req.query.submittedByEmail || '').trim();
    const submittedByUserId = String(req.query.submittedByUserId || '').trim();
    const submittedByClientId = String(req.query.submittedByClientId || '').trim();
    const actorKey = normalizeContributionActorKey({
      submittedByEmail,
      submittedByUserId,
      submittedByClientId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const policy = await getContributionPolicy();
    const restrictionState = await checkSubmissionRestriction(actorKey);
    const todayCount = await QuestionSubmissionModel.countDocuments({
      actorKey,
      createdAt: { $gte: startOfTodayUtc() },
    });

    res.json({
      blocked: restrictionState.restricted,
      blockedUntil: restrictionState.blockedUntil || null,
      message: restrictionState.restricted ? CONTENT_RESTRICTION_MESSAGE : '',
      limits: {
        maxSubmissionsPerDay: policy.maxSubmissionsPerDay,
        maxFilesPerSubmission: policy.maxFilesPerSubmission,
        maxFileSizeBytes: policy.maxFileSizeBytes,
        remainingSubmissionsToday: Math.max(0, policy.maxSubmissionsPerDay - todayCount),
        allowedMimeTypes: policy.allowedMimeTypes,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to load contribution access policy.' });
  }
});

app.get('/api/question-submissions/history', async (req, res) => {
  const rawIds = String(req.query.ids || '').trim();
  if (!rawIds) {
    res.json({ submissions: [] });
    return;
  }

  const ids = rawIds
    .split(',')
    .map((value) => String(value || '').trim())
    .filter((value) => isValidObjectId(value))
    .slice(0, 100);

  if (!ids.length) {
    res.json({ submissions: [] });
    return;
  }

  const submissions = await QuestionSubmissionModel.find({ _id: { $in: ids } })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ submissions: submissions.map((item) => serializeQuestionSubmission(item)) });
});

app.post('/api/ai/mentor/chat', authMiddleware, async (req, res) => {
  const message = String(req.body?.message || '').trim();
  const context = String(req.body?.context || '').trim();

  if (!message) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const premium = await ensurePremiumAccess(req.user, res);
  if (!premium) return;

  const day = new Date().toISOString().slice(0, 10);
  const usage = await AIUsageModel.findOneAndUpdate(
    { userId: req.user._id, day },
    { $inc: { chatCount: 1 } },
    { upsert: true, new: true },
  );

  if ((usage.chatCount || 0) > premium.plan.dailyAiLimit) {
    res.status(429).json({ error: `Daily guidance limit reached (${premium.plan.dailyAiLimit}). Please continue tomorrow.` });
    return;
  }

  const openAiContext = await getOpenAiClientContext();
  const aiClient = openAiContext.client;
  const aiModel = openAiContext.model;

  if (!aiClient) {
    res.status(503).json({ error: 'OpenAI API is not configured. Set OPENAI_API_KEY on the server to use Ask Doubt.' });
    return;
  }

  let answer = '';
  let structuredAnswer = null;

  try {
    const completion = await aiClient.chat.completions.create({
      model: aiModel,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You are NET360 Smart Study Mentor powered by OpenAI.',
            'Solve as a top tutor: clear concept teaching + exam strategy.',
            'Return strict JSON only with EXACT keys:',
            'conceptExplanation: string',
            'stepByStepSolution: string[]',
            'finalAnswer: string',
            'shortestTrick: string',
            'Rules:',
            '- conceptExplanation: 3 to 6 concise lines, beginner-friendly.',
            '- stepByStepSolution: 4 to 8 numbered-ready steps, each one actionable and specific.',
            '- finalAnswer: one crisp final result/conclusion.',
            '- shortestTrick: fast MCQ method, elimination trick, or shortcut formula where applicable.',
            '- For math/physics/chemistry, include formula usage and unit sanity checks when relevant.',
            '- No markdown, no code fences, no extra keys.',
          ].join('\n'),
        },
        {
          role: 'user',
          content: context ? `Context: ${context}\n\nStudent question: ${message}` : `Student question: ${message}`,
        },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content?.trim() || '';
    structuredAnswer = tightenStructuredTutorAnswer(extractJsonObject(raw), null);
  } catch {
    structuredAnswer = null;
  }

  if (!structuredAnswer) {
    res.status(502).json({ error: 'Could not generate a structured response from OpenAI right now. Please try again.' });
    return;
  }

  answer = formatStructuredStudyResponse({
    conceptExplanation: structuredAnswer.conceptExplanation,
    steps: structuredAnswer.stepByStepSolution,
    finalAnswer: structuredAnswer.finalAnswer,
    quickTrick: structuredAnswer.shortestTrick,
  });

  const parsedAnswer = parseStructuredAnswerSections(answer);

  res.json({
    answer,
    structuredAnswer: {
      conceptExplanation: parsedAnswer.conceptExplanation,
      stepByStepSolution: parsedAnswer.stepByStepSolution,
      finalAnswer: parsedAnswer.finalAnswer,
      shortestTrick: parsedAnswer.shortestTrick,
    },
    usage: {
      usedToday: usage.chatCount,
      remainingToday: Math.max(0, premium.plan.dailyAiLimit - usage.chatCount),
    },
  });
});

app.post('/api/ai/mentor/export', authMiddleware, async (req, res) => {
  const premium = await ensurePremiumAccess(req.user, res);
  if (!premium) return;

  const format = normalizeMentorExportFormat(req.body?.format);
  const tool = normalizeMentorExportTool(req.body?.tool);

  if (!format) {
    res.status(400).json({ error: 'Export format must be pdf or word.' });
    return;
  }

  if (!tool) {
    res.status(400).json({ error: 'Export tool must be one of: question-solve, doubt-support, study-planner.' });
    return;
  }

  const payload = buildMentorExportPayload({
    tool,
    payload: req.body?.payload || {},
    user: req.user,
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const baseName = `net360-${tool}-${dateTag}`;

  if (format === 'pdf') {
    const bytes = await buildStructuredDocumentPdfBuffer(payload);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}.pdf"`);
    res.send(bytes);
    return;
  }

  const bytes = await buildStructuredWordBuffer(payload);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.setHeader('Content-Disposition', `attachment; filename="${baseName}.docx"`);
  res.send(bytes);
});

app.get('/api/subscriptions/plans', (_req, res) => {
  res.json({ plans: Object.values(SUBSCRIPTION_PLANS) });
});

async function handlePremiumStartTrial(req, res) {
  if (req.user.role === 'admin') {
    res.status(400).json({ error: 'Not available for admin accounts.' });
    return;
  }
  await finalizeStaleSubscription(UserModel, req.user._id);
  const r = await grantTrialIfFirstTime(UserModel, req.user._id, {
    trialLedgerModel: FreeTrialLedgerModel,
    identity: resolveTrialIdentitySignals(req, req.user),
  });
  if (!r.ok) {
    if (r.code === 'TRIAL_DISABLED') {
      res.status(403).json({
        code: 'TRIAL_DISABLED',
        error: 'A free trial is not available. Demo access stays as it is, and full access is granted by an admin.',
      });
      return;
    }
    if (r.code === 'TRIAL_ALREADY_USED') {
      res.status(409).json({ code: 'TRIAL_ALREADY_USED', error: 'Your free trial has already been used.' });
      return;
    }
    if (r.code === 'USER_NOT_FOUND') {
      res.status(503).json({
        code: 'USER_NOT_FOUND',
        error: 'Your profile is still loading. Please wait a moment and try again.',
      });
      return;
    }
    res.status(400).json({ error: 'Could not start trial.' });
    return;
  }
  await invalidateUserSubscriptionCache(req.user._id);
  notifySubscriptionRefresh(String(req.user._id), { reason: 'trial_started' });
  res.status(201).json({ ok: true, subscription: r.subscription });
}

app.post('/api/subscriptions/start-trial', authMiddleware, subscriptionExpiryRefresh(UserModel), handlePremiumStartTrial);

app.post('/api/demo/start', authMiddleware, async (req, res) => {
  if (req.user?.role === 'admin') {
    res.status(400).json({ error: 'Demo Mode is for student accounts.' });
    return;
  }
  try {
    const service = String(req.body?.service || '').trim().toLowerCase();
    const updated = await startDemoMode(UserModel, req.user._id, { service });
    await invalidateUserSubscriptionCache(req.user._id);
    notifySubscriptionRefresh(String(req.user._id), { reason: 'demo_started' });
    res.json({ ok: true, demoMode: demoStatusPayload(updated) });
  } catch (error) {
    console.error('[demo/start] failed', error?.message || error);
    res.status(500).json({ error: 'Could not start Demo Mode. Please try again.' });
  }
});
/** Shorter alias â€” identical behavior (some proxies cache or map paths inconsistently). */
app.post('/api/trial/start', authMiddleware, subscriptionExpiryRefresh(UserModel), handlePremiumStartTrial);

app.post('/api/payments/order', authMiddleware, subscriptionExpiryRefresh(UserModel), async (req, res) => {
  if (payfastCheckoutDisabled()) {
    res.status(403).json({
      code: 'PAYMENT_CHECKOUT_DISABLED',
      error:
        'Automated JazzCash and Easypaisa checkout is not available yet. Please use WhatsApp for manual activation.',
    });
    return;
  }
  const planId = String(req.body?.planId || PREMIUM_CHECKOUT_PLAN_ID).trim();
  const plan = resolveSubscriptionPlan(planId);
  if (!plan || plan.id !== PREMIUM_CHECKOUT_PLAN_ID) {
    res.status(400).json({ error: 'Invalid plan.' });
    return;
  }
  const paymentMethod = normalizePaymentMethod(req.body?.paymentMethod);
  if (!['easypaisa', 'jazzcash'].includes(paymentMethod)) {
    res.status(400).json({ error: 'Choose Easypaisa or JazzCash.' });
    return;
  }

  const basketId = `nf-${crypto.randomBytes(10).toString('hex')}`;
  const tx = await PaymentTransactionModel.create({
    userId: req.user._id,
    amount: plan.pricePkr,
    currency: 'PKR',
    paymentMethod,
    planId: plan.id,
    basketId,
    status: 'pending',
    gateway: 'payfast',
  });

  res.status(201).json({
    ok: true,
    orderId: String(tx._id),
    basketId,
    amount: plan.pricePkr,
    currency: 'PKR',
    paymentMethod,
    payfastConfigured: payfastConfigured(),
  });
});

/** Optional dev-only: completes last pending order without PayFast (local QA). */
app.post('/api/payments/mock/complete', authMiddleware, subscriptionExpiryRefresh(UserModel), async (req, res) => {
  if (IS_PRODUCTION || String(process.env.PAYMENT_MOCK_ENABLE || '').toLowerCase() !== 'true') {
    res.status(404).json({ error: 'Not found.' });
    return;
  }
  const orderId = String(req.body?.orderId || '').trim();
  if (!orderId) {
    res.status(400).json({ error: 'orderId required.' });
    return;
  }
  const tx = await PaymentTransactionModel.findOne({ _id: orderId, userId: req.user._id }).lean();
  if (!tx || tx.status !== 'pending') {
    res.status(404).json({ error: 'Pending order not found.' });
    return;
  }
  const plan = resolveSubscriptionPlan(tx.planId);
  if (!plan) {
    res.status(400).json({ error: 'Invalid order plan.' });
    return;
  }
  await PaymentTransactionModel.updateOne(
    { _id: tx._id },
    {
      $set: {
        status: 'completed',
        transactionId: `mock-${tx.basketId}`,
        gatewayResponse: { mock: true },
      },
    },
  );
  await grantPaidPlanAfterPayment(UserModel, {
    userId: req.user._id,
    planId: plan.id,
    billingCycle: plan.billingCycle,
    gatewayPaymentRef: `mock-${tx.basketId}`,
    paymentGateway: 'mock',
  });
  await invalidateUserSubscriptionCache(req.user._id);
  notifySubscriptionRefresh(String(req.user._id), { reason: 'mock_payment' });
  const updated = await UserModel.findById(req.user._id).lean();
  res.json({ ok: true, subscription: normalizeSubscription(updated) });
});

app.post('/api/payments/payfast/pay', authMiddleware, subscriptionExpiryRefresh(UserModel), async (req, res) => {
  if (payfastCheckoutDisabled()) {
    res.status(403).json({
      code: 'PAYMENT_CHECKOUT_DISABLED',
      error:
        'Automated JazzCash and Easypaisa checkout is not available yet. Please use WhatsApp for manual activation.',
    });
    return;
  }
  if (!payfastConfigured()) {
    res.status(503).json({ error: 'Payments are not configured yet. Please try again later.' });
    return;
  }

  const orderId = String(req.body?.orderId || '').trim();
  const mobile = String(req.body?.mobile || req.user.phone || '').replace(/\s/g, '');
  const cnic = String(req.body?.cnic || '').replace(/\D/g, '');
  const walletAccountNumber = String(req.body?.walletAccountNumber || '').replace(/\s/g, '');
  const otp = String(req.body?.otp || '').trim();

  if (!orderId) {
    res.status(400).json({ error: 'Missing order.' });
    return;
  }
  if (!mobile || !/^\+?[0-9]{10,15}$/.test(mobile)) {
    res.status(400).json({ error: 'Enter a valid mobile number.' });
    return;
  }
  if (!cnic || cnic.length < 11) {
    res.status(400).json({ error: 'Enter a valid CNIC (digits only).' });
    return;
  }
  if (!walletAccountNumber || walletAccountNumber.length < 8) {
    res.status(400).json({ error: 'Enter your wallet account number.' });
    return;
  }

  const tx = await PaymentTransactionModel.findOne({
    _id: orderId,
    userId: req.user._id,
    status: { $in: ['pending', 'processing'] },
  });
  if (!tx) {
    res.status(404).json({ error: 'Order not found or already processed.' });
    return;
  }

  const plan = resolveSubscriptionPlan(tx.planId);
  if (!plan) {
    res.status(400).json({ error: 'Invalid order.' });
    return;
  }

  const bankCode = payfastWalletBankCode(tx.paymentMethod);
  if (!bankCode) {
    res.status(503).json({ error: 'Wallet routing is not configured. Please contact support.' });
    return;
  }

  const customerIp = String(req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').split(',')[0].trim() || '127.0.0.1';

  try {
    const bearer = await payfastGetBearer(customerIp);
    const orderDate = new Date().toISOString().slice(0, 10);
    const fields = {
      basket_id: tx.basketId,
      txnamt: String(tx.amount),
      customer_email_address: req.user.email,
      account_type_id: PAYFAST_WALLET_ACCOUNT_TYPE_ID,
      customer_mobile_no: mobile,
      account_number: walletAccountNumber,
      cnic_number: cnic,
      bank_code: bankCode,
      order_date: orderDate,
      otp_required: otp ? 'no' : 'yes',
      recurring_txn: 'no',
      transaction_id: '',
    };
    if (otp) fields.otp = otp;

    const { ok, json } = await payfastPostTransaction(bearer, fields);
    tx.gatewayResponse = json;
    tx.status = 'processing';
    await tx.save();

    const txnId = String(json?.transaction_id || json?.transactionId || json?.txn_id || '').trim();
    const otpHints = [/otp/i, /801/i, /802/i, /807/i];
    const message = String(json?.status_msg || json?.message || '');
    const needsOtp = !otp && (otpHints.some((r) => r.test(message)) || String(json?.code || '') === '801');

    if (!ok || !isPayfastSuccessPayload(json)) {
      if (needsOtp) {
        res.json({ ok: true, needsOtp: true, message: 'otp_sent' });
        return;
      }
      tx.status = 'failed';
      await tx.save();
      res.status(402).json({
        ok: false,
        code: 'PAYMENT_DECLINED',
        error: 'Payment could not be completed. Check your details or try again.',
      });
      return;
    }

    if (txnId) {
      const dup = await PaymentTransactionModel.findOne({
        transactionId: txnId,
        _id: { $ne: tx._id },
        status: 'completed',
      }).lean();
      if (dup) {
        res.status(409).json({ error: 'This payment was already recorded.' });
        return;
      }
    }

    tx.status = 'completed';
    tx.transactionId = txnId || tx.basketId;
    await tx.save();

    await grantPaidPlanAfterPayment(UserModel, {
      userId: req.user._id,
      planId: plan.id,
      billingCycle: plan.billingCycle,
      gatewayPaymentRef: txnId || tx.basketId,
      paymentGateway: 'payfast',
    });
    await invalidateUserSubscriptionCache(req.user._id);
    notifySubscriptionRefresh(String(req.user._id), { reason: 'payment_completed' });

    const updated = await UserModel.findById(req.user._id).lean();
    res.json({
      ok: true,
      subscription: normalizeSubscription(updated),
    });
  } catch (e) {
    console.error('[payfast]', e?.message || e);
    res.status(503).json({ error: 'Payment service is temporarily unavailable. Try again shortly.' });
  }
});

app.get('/api/payments/payfast/status', authMiddleware, async (req, res) => {
  if (payfastCheckoutDisabled()) {
    res.status(403).json({
      code: 'PAYMENT_CHECKOUT_DISABLED',
      error: 'Payment status checks are disabled while automated checkout is turned off.',
    });
    return;
  }
  if (!payfastConfigured()) {
    res.status(503).json({ error: 'Payments are not configured.' });
    return;
  }
  const basketId = String(req.query?.basketId || '').trim();
  const orderDate = String(req.query?.orderDate || new Date().toISOString().slice(0, 10)).trim();
  if (!basketId) {
    res.status(400).json({ error: 'basketId required.' });
    return;
  }
  const customerIp = String(req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').split(',')[0].trim() || '127.0.0.1';
  try {
    const bearer = await payfastGetBearer(customerIp);
    const { ok, json } = await payfastGetTransactionByBasket(bearer, basketId, orderDate);
    res.json({ ok, payfast: json });
  } catch (e) {
    res.status(503).json({ error: 'Unable to verify payment status.' });
  }
});

app.get('/api/payments/history', authMiddleware, async (req, res) => {
  const rows = await PaymentTransactionModel.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(25)
    .select('amount currency paymentMethod planId status basketId transactionId createdAt')
    .lean();
  res.json({
    items: rows.map((r) => ({
      id: String(r._id),
      amount: r.amount,
      currency: r.currency,
      paymentMethod: r.paymentMethod,
      planId: r.planId,
      status: r.status,
      basketId: r.basketId,
      transactionId: r.transactionId,
      createdAt: r.createdAt,
    })),
  });
});

app.get('/api/subscriptions/me', authMiddleware, async (req, res) => {
  try {
  if (req.user.role !== 'admin') {
    await finalizeStaleSubscription(UserModel, req.user._id);
    await finalizeExpiredManualAccess(UserModel, req.user._id);
    await finalizeExpiredPaidServices(UserModel, req.user._id);
  }

  const fresh = await UserModel.findById(req.user._id).lean();
  const subPlain = mergedSubscription(fresh || req.user);
  const subscription = normalizeSubscription(fresh || req.user);
  const plan = resolveSubscriptionPlan(subscription.planId);
  const serverNow = Date.now();
  const entitlements = await resolveEntitlementsForUser(fresh || req.user);
  const mentorPlan = plan || (entitlements?.mentor?.allowed ? SUBSCRIPTION_PLANS[PREMIUM_CHECKOUT_PLAN_ID] : null);
  const cachedKey = cacheKey(`substate:${req.user._id}`);
  let premiumSurface = await cacheGetJson(cachedKey);
  if (!premiumSurface) {
    premiumSurface = buildPreparationSurfaceForClient(entitlements, subPlain, serverNow);
    cacheSetJson(cachedKey, premiumSurface, 8).catch(() => {});
  }

  const day = new Date().toISOString().slice(0, 10);
  const [usage, latestActivationRequest] = await Promise.all([
    AIUsageModel.findOne({ userId: req.user._id, day }).lean(),
    PremiumSubscriptionRequestModel.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean(),
  ]);
  const requestPlan = resolveSubscriptionPlan(latestActivationRequest?.planId || '');
  const mentorAccessPayload = accessStatusPayload(entitlements?.mentor);
  const testsAccessPayload = accessStatusPayload(entitlements?.paidServices?.tests);
  const preparationAccessPayload = accessStatusPayload(entitlements?.paidServices?.preparation);
  const communityAccessPayload = accessStatusPayload(entitlements?.paidServices?.community);
  const videosAccessPayload = accessStatusPayload(entitlements?.paidServices?.videos);
  const trialActive = trialIsActive(subPlain);
  const nowMs = Date.now();

  const freeServices = {
    tests: buildTimelineStatus({ allowed: false, startsAt: null, expiresAt: null, status: 'inactive' }, nowMs),
    preparation: buildTimelineStatus({ allowed: false, startsAt: null, expiresAt: null, status: 'inactive' }, nowMs),
    community: buildTimelineStatus({ allowed: false, startsAt: null, expiresAt: null, status: 'inactive' }, nowMs),
  };

  const paidServicesTimeline = {
    tests: buildTimelineStatus({
      allowed: testsAccessPayload.allowed && !(testsAccessPayload.source === 'legacy' && trialActive),
      startsAt: testsAccessPayload.startsAt,
      expiresAt: testsAccessPayload.expiresAt,
      status: testsAccessPayload.status,
    }, nowMs),
    preparation: buildTimelineStatus({
      allowed: preparationAccessPayload.allowed && !(preparationAccessPayload.source === 'legacy' && trialActive),
      startsAt: preparationAccessPayload.startsAt,
      expiresAt: preparationAccessPayload.expiresAt,
      status: preparationAccessPayload.status,
    }, nowMs),
    community: buildTimelineStatus({
      allowed: communityAccessPayload.allowed && !(communityAccessPayload.source === 'legacy' && trialActive),
      startsAt: communityAccessPayload.startsAt,
      expiresAt: communityAccessPayload.expiresAt,
      status: communityAccessPayload.status,
    }, nowMs),
    videos: buildTimelineStatus({
      allowed: videosAccessPayload.allowed && !(videosAccessPayload.source === 'legacy' && trialActive),
      startsAt: videosAccessPayload.startsAt,
      expiresAt: videosAccessPayload.expiresAt,
      status: videosAccessPayload.status,
    }, nowMs),
    mentor: buildTimelineStatus({
      allowed: Boolean(mentorAccessPayload.allowed),
      startsAt: mentorAccessPayload.startsAt || subscription.startedAt,
      expiresAt: mentorAccessPayload.expiresAt || subscription.expiresAt,
      status: mentorAccessPayload.status,
    }, nowMs),
  };

  res.json({
    serverTime: new Date(serverNow).toISOString(),
    payfastCheckoutDisabled: payfastCheckoutDisabled(),
    premiumSurfaceBypass: premiumSurfaceBypassEnabled(),
    manualSubscriptionWhatsapp: String(
      process.env.MANUAL_SUBSCRIPTION_WHATSAPP || DEFAULT_MANUAL_SUBSCRIPTION_WHATSAPP_DIGITS,
    ).trim(),
    subscription: {
      ...subscription,
      isActive: isSubscriptionActive(subscription) || Boolean(entitlements?.mentor?.allowed),
      trialActive,
      planName: mentorPlan?.name || '',
      dailyAiLimit: mentorPlan?.dailyAiLimit || 0,
    },
    mentorAccess: mentorAccessPayload,
    preparationAccess: accessStatusPayload(entitlements?.preparation),
    freeServices,
    paidServices: {
      tests: {
        ...testsAccessPayload,
        ...paidServicesTimeline.tests,
      },
      preparation: {
        ...preparationAccessPayload,
        ...paidServicesTimeline.preparation,
      },
      community: {
        ...communityAccessPayload,
        ...paidServicesTimeline.community,
      },
      videos: {
        ...videosAccessPayload,
        ...paidServicesTimeline.videos,
      },
      mentor: {
        ...mentorAccessPayload,
        ...paidServicesTimeline.mentor,
      },
    },
    premiumSurface,
    subscriptionBadge: premiumSurface?.badge || buildPremiumBadgeState(subPlain, serverNow),
    globalFreeAccess: (() => {
      const prep = entitlements?.preparation;
      const active = Boolean(prep?.allowed && prep.source === 'global');
      const grantMeta = entitlements?.global?.preparation || {};
      return {
        active,
        startsAt: active ? (prep?.startsAt || null) : null,
        expiresAt: active ? (prep?.expiresAt || null) : null,
        announcement: active
          ? String(grantMeta.announcement || '').trim()
            || 'NET360 Premium is free for a limited time. Enjoy unlimited practice, mock tests, and premium resources.'
          : '',
        reason: active ? String(grantMeta.notes || '').trim() : '',
      };
    })(),
    activationRequest: latestActivationRequest
      ? serializePremiumSubscriptionRequest(latestActivationRequest, requestPlan?.name || '')
      : null,
    usage: {
      day,
      chatCount: usage?.chatCount || 0,
      solverCount: usage?.solverCount || 0,
      tokenConsumed: usage?.tokenConsumed || 0,
      remainingToday: Math.max(0, (mentorPlan?.dailyAiLimit || 0) - ((usage?.chatCount || 0) + (usage?.solverCount || 0))),
    },
    demoMode: demoStatusPayload(fresh || req.user, nowMs),
  });
  } catch (error) {
    logAuthDebug(req, {
      userId: String(req.user?._id || ''),
      tokenPresent: true,
      tokenValid: true,
      sessionFound: Boolean(req.user?.activeSession?.sessionId),
      sessionActive: Boolean(req.user?.activeSession?.sessionId),
      deviceMatch: null,
      failureReason: 'handler_error',
      error: String(error?.message || error || 'unknown'),
      httpStatus: 500,
    });
    console.error('[subscriptions/me] failed:', error);
    res.status(500).json({ error: 'Could not load subscription state.', code: 'SUBSCRIPTION_ME_FAILED' });
  }
});

app.post('/api/subscriptions/purchase', authMiddleware, async (_req, res) => {
  res.status(410).json({
    error: 'Use the Subscription page for automated checkout.',
    code: 'USE_AUTOMATED_CHECKOUT',
    checkoutPlanId: PREMIUM_CHECKOUT_PLAN_ID,
  });
});

app.post('/api/subscriptions/request-activation', authMiddleware, async (req, res) => {
  const planId = String(req.body?.planId || '').trim();
  const paymentMethod = normalizePaymentMethod(req.body?.paymentMethod);
  const paymentTransactionId = sanitizePlainText(req.body?.paymentTransactionId || '', 120);
  const plan = resolveSubscriptionPlan(planId);

  let paymentProof;
  try {
    paymentProof = normalizePaymentProof(req.body?.paymentProof);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Payment proof is invalid.' });
    return;
  }

  if (!plan) {
    res.status(400).json({ error: 'Invalid plan selected.' });
    return;
  }

  if (!['easypaisa', 'jazzcash', 'bank_transfer'].includes(paymentMethod)) {
    res.status(400).json({ error: 'Payment method must be one of: easypaisa, jazzcash, bank_transfer.' });
    return;
  }

  if (!paymentTransactionId || paymentTransactionId.length < 4) {
    res.status(400).json({ error: 'Payment transaction ID is required for verification.' });
    return;
  }

  const normalizedMobile = normalizeMobileNumber(req.user.phone || '');
  if (!isValidWhatsAppNumber(normalizedMobile)) {
    res.status(400).json({ error: 'Your account mobile number must be in international format (e.g. +923XXXXXXXXX).' });
    return;
  }

  const existingPending = await PremiumSubscriptionRequestModel.findOne({
    userId: req.user._id,
    status: 'pending',
  }).lean();
  if (existingPending) {
    res.status(409).json({ error: 'A premium activation request is already pending for your account.' });
    return;
  }

  const request = await PremiumSubscriptionRequestModel.create({
    userId: req.user._id,
    email: req.user.email,
    mobileNumber: normalizedMobile,
    planId: plan.id,
    paymentMethod,
    paymentTransactionId,
    paymentProof,
    status: 'pending',
  });

  res.status(201).json({
    ok: true,
    request: serializePremiumSubscriptionRequest(request, plan.name),
    message: 'Premium activation request submitted. Wait for admin verification and token.',
  });
});

app.get('/api/subscriptions/activation-token-inbox', authMiddleware, async (req, res) => {
  const request = await PremiumSubscriptionRequestModel.findOne({
    userId: req.user._id,
    status: 'approved',
    activationTokenId: { $ne: null },
  }).sort({ updatedAt: -1 });

  if (!request?.activationTokenId) {
    res.json({ tokenCode: '', requestStatus: 'pending' });
    return;
  }

  const activationToken = await PremiumActivationTokenModel.findById(request.activationTokenId);
  if (!activationToken) {
    res.json({ tokenCode: '', requestStatus: 'pending' });
    return;
  }

  if (activationToken.status !== 'active') {
    res.json({ tokenCode: '', requestStatus: activationToken.status });
    return;
  }

  if (!activationToken.inAppSentAt) {
    res.json({ tokenCode: '', requestStatus: 'approved' });
    return;
  }

  if (new Date(activationToken.expiresAt).getTime() <= Date.now()) {
    activationToken.status = 'expired';
    await activationToken.save();
    res.json({ tokenCode: '', requestStatus: 'expired' });
    return;
  }

  res.json({
    tokenCode: activationToken.code,
    requestStatus: 'sent',
    sentAt: activationToken.inAppSentAt ? new Date(activationToken.inAppSentAt).toISOString() : null,
    expiresAt: activationToken.expiresAt ? new Date(activationToken.expiresAt).toISOString() : null,
  });
});

app.post('/api/subscriptions/activate-with-token', authMiddleware, async (req, res) => {
  const tokenCode = String(req.body?.tokenCode || '').trim().toUpperCase();
  if (!tokenCode) {
    res.status(400).json({ error: 'Activation token is required.' });
    return;
  }

  const activationToken = await PremiumActivationTokenModel.findOne({ code: tokenCode });
  if (!activationToken) {
    res.status(400).json({ error: 'Invalid activation token.' });
    return;
  }

  if (String(activationToken.userId) !== String(req.user._id)) {
    res.status(403).json({ error: 'This token does not belong to your account.' });
    return;
  }

  if (activationToken.status !== 'active') {
    res.status(400).json({ error: 'This activation token is no longer active.' });
    return;
  }

  if (new Date(activationToken.expiresAt).getTime() <= Date.now()) {
    activationToken.status = 'expired';
    await activationToken.save();
    res.status(400).json({ error: 'Activation token expired. Request a new one from admin.' });
    return;
  }

  const request = await PremiumSubscriptionRequestModel.findById(activationToken.premiumRequestId);
  if (!request) {
    res.status(400).json({ error: 'Premium activation request not found for this token.' });
    return;
  }

  if (request.status !== 'approved') {
    res.status(400).json({ error: 'This premium activation request is not approved yet.' });
    return;
  }

  const plan = resolveSubscriptionPlan(request.planId);
  if (!plan) {
    res.status(400).json({ error: 'Approved plan is invalid. Contact admin.' });
    return;
  }

  const startedAt = new Date();
  let expiresAt = new Date(startedAt.getTime() + plan.expiresInDays * 24 * 60 * 60 * 1000);
  if (Number(plan.expiresInMonths) > 0) {
    expiresAt = addMonths(startedAt, plan.expiresInMonths);
  }
  const existingSub = mergedSubscription(
    await UserModel.findById(req.user._id).select('subscription').lean(),
  );
  const nextSubscription = {
    ...existingSub,
    status: 'active',
    planId: plan.id,
    billingCycle: plan.billingCycle,
    startedAt,
    expiresAt,
    paymentReference: request.paymentTransactionId,
    lastActivatedAt: startedAt,
    paymentGateway: existingSub.paymentGateway || 'admin_token',
    lastPaymentAt: startedAt,
  };

  await UserModel.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        subscription: nextSubscription,
      },
    },
    { runValidators: true },
  );

  await invalidateUserSubscriptionCache(req.user._id);
  try {
    notifySubscriptionRefresh(String(req.user._id), { reason: 'admin_token_activation' });
  } catch {
    // ignore
  }

  req.user.subscription = nextSubscription;

  activationToken.status = 'used';
  activationToken.usedAt = new Date();
  await activationToken.save();

  request.status = 'completed';
  await request.save();

  const updatedUser = await UserModel.findById(req.user._id).lean();
  const normalizedSubscription = normalizeSubscription(updatedUser || req.user);

  res.status(201).json({
    ok: true,
    subscription: {
      ...normalizedSubscription,
      isActive: isSubscriptionActive(normalizedSubscription),
      planName: plan.name,
      dailyAiLimit: plan.dailyAiLimit,
    },
  });
});

app.post('/api/ai/mentor/solve-image', authMiddleware, async (req, res) => {
  const premium = await ensurePremiumAccess(req.user, res);
  if (!premium) return;

  const openAiContext = await getOpenAiClientContext();
  const aiClient = openAiContext.client;
  const aiModel = openAiContext.model;

  if (!aiClient) {
    res.status(503).json({ error: 'OpenAI API is not configured. Set OPENAI_API_KEY on the server to use Question Solver.' });
    return;
  }

  const imageDataUrl = String(req.body?.imageDataUrl || '').trim();
  const providedText = String(req.body?.questionText || '').trim();
  const mimeType = String(req.body?.mimeType || '').trim().toLowerCase();

  const isImageAllowed = !mimeType || mimeType === 'image/png' || mimeType === 'image/jpeg' || mimeType === 'image/jpg';
  if (!isImageAllowed) {
    res.status(400).json({ error: 'Only JPG and PNG images are supported.' });
    return;
  }

  if (!imageDataUrl && !providedText) {
    res.status(400).json({ error: 'Question image or extracted question text is required.' });
    return;
  }

  const day = new Date().toISOString().slice(0, 10);
  let usage = await AIUsageModel.findOne({ userId: req.user._id, day });
  if (!usage) {
    usage = await AIUsageModel.create({ userId: req.user._id, day, chatCount: 0, solverCount: 0, tokenConsumed: 0 });
  }

  const usedToday = (usage.chatCount || 0) + (usage.solverCount || 0);
  if (usedToday >= premium.plan.dailyAiLimit) {
    res.status(429).json({ error: `Daily guidance limit reached (${premium.plan.dailyAiLimit}). Please continue tomorrow.` });
    return;
  }

  let extractedQuestion = providedText;

  if (!extractedQuestion && imageDataUrl && aiClient) {
    try {
      const ocrCompletion = await aiClient.chat.completions.create({
        model: aiModel,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content: 'Extract only the readable question text from this educational image. Return plain text only.',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Extract question text exactly as visible.' },
              { type: 'image_url', image_url: { url: imageDataUrl } },
            ],
          },
        ],
      });
      extractedQuestion = (ocrCompletion.choices?.[0]?.message?.content || '').trim();
    } catch {
      extractedQuestion = '';
    }
  }

  if (!extractedQuestion) {
    extractedQuestion = providedText || 'Could not extract text from image. Please type the question manually.';
  }

  const subject = inferSubject(extractedQuestion);
  const topic = inferTopic(extractedQuestion, subject);
  let structured = null;

  try {
    const prompt = [
      'You are an expert NET exam tutor and problem-solver.',
      `Detected subject: ${subject}`,
      `Detected topic: ${topic}`,
      'Solve the question accurately and educationally like ChatGPT teaching a student.',
      'Return ONLY valid JSON with EXACT keys:',
      'conceptExplanation: string',
      'stepByStepSolution: string[]',
      'finalAnswer: string',
      'shortestTrick: string',
      'Requirements:',
      '- conceptExplanation: clear and concise, 3 to 6 lines.',
      '- stepByStepSolution: 4 to 8 ordered steps, each explicit and practical.',
      '- Include formulas, substitutions, and unit checks where relevant.',
      '- finalAnswer must be explicit and unambiguous.',
      '- shortestTrick must be a fast test-taking method for similar problems.',
      '- If information is ambiguous, state assumptions and proceed logically.',
      'Question:',
      extractedQuestion,
    ].join('\n');

    const solveCompletion = await aiClient.chat.completions.create({
      model: aiModel,
      temperature: 0.15,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Return strict JSON only. No markdown. No code fences. No extra keys.' },
        { role: 'user', content: prompt },
      ],
    });

    const raw = (solveCompletion.choices?.[0]?.message?.content || '').trim();
    const parsed = extractJsonObject(raw);
    structured = tightenStructuredTutorAnswer(parsed, null);
  } catch {
    structured = null;
  }

  if (!structured) {
    structured = fallbackStructuredSolver(extractedQuestion, subject, topic);
  }

  usage.solverCount = (usage.solverCount || 0) + 1;
  usage.tokenConsumed = (usage.tokenConsumed || 0) + estimateTokenUsage(`${extractedQuestion}\n${JSON.stringify(structured)}`);
  await usage.save();

  res.status(201).json({
    questionText: extractedQuestion,
    detected: { subject, topic },
    result: structured,
    usage: {
      usedToday: (usage.chatCount || 0) + (usage.solverCount || 0),
      remainingToday: Math.max(0, premium.plan.dailyAiLimit - ((usage.chatCount || 0) + (usage.solverCount || 0))),
      tokenConsumed: usage.tokenConsumed || 0,
    },
  });
});

app.post('/api/study-plans/generate', ...studentPremiumSurface, async (req, res) => {
  const targetDate = String(req.body?.targetDate || '').trim();
  const preparationLevel = String(req.body?.preparationLevel || '').trim() || 'intermediate';
  const weakSubjects = Array.isArray(req.body?.weakSubjects)
    ? req.body.weakSubjects.map((item) => String(item).toLowerCase().trim()).filter(Boolean)
    : [];
  const dailyStudyHours = clamp(Number(req.body?.dailyStudyHours) || 3, 1, 14);

  const plan = generateStudyPlan({
    targetDate,
    preparationLevel,
    weakSubjects,
    dailyStudyHours,
  });

  req.user.progress = { ...defaultProgress(), ...(req.user.progress || {}), studyPlan: plan };
  await req.user.save();

  res.status(201).json({ studyPlan: plan });
});

app.get('/api/study-plans/latest', ...studentPremiumSurface, async (req, res) => {
  const studyPlan = req.user.progress?.studyPlan || null;
  res.json({ studyPlan });
});

function subjectVariantFilter(subjects) {
  const values = new Set();
  const list = Array.isArray(subjects) ? subjects : [subjects];
  for (const subject of list) {
    const canonical = canonicalizeSubject(subject);
    const variants = SUBJECT_QUERY_VARIANTS[canonical] || (canonical ? [canonical] : []);
    variants.forEach((item) => {
      const text = String(item || '').trim().toLowerCase();
      if (text) values.add(text);
    });
  }
  const rows = Array.from(values);
  if (!rows.length) return null;
  return { subject: { $in: rows } };
}

async function sampleQuestionMeta(match, size) {
  if (!match || !Object.keys(match).length) return [];
  const requested = clamp(Number(size) || 1, 1, 400);
  const count = await MCQModel.countDocuments(match);
  if (!count) return [];
  const sampleSize = Math.min(requested, count);
  return MCQModel.aggregate([
    { $match: match },
    { $sample: { size: sampleSize } },
    { $project: { _id: 1, subject: 1, part: 1, chapter: 1, section: 1, topic: 1, difficulty: 1 } },
  ]);
}

async function loadMcqsByIds(ids) {
  const unique = [];
  const seen = new Set();
  for (const id of ids) {
    const key = String(id || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(id);
  }
  if (!unique.length) return [];
  const docs = await MCQModel.find({ _id: { $in: unique } }).lean();
  const order = new Map(unique.map((id, index) => [String(id), index]));
  docs.sort((a, b) => (order.get(String(a._id)) ?? 0) - (order.get(String(b._id)) ?? 0));
  return docs;
}

app.post('/api/tests/start', ...studentPremiumSurface, async (req, res) => {
  const {
    subject,
    part,
    chapter,
    section,
    difficulty,
    topic,
    mode,
    questionCount = 20,
    netType,
    testType,
    selectedSubject,
  } = req.body || {};

  if (!mode) {
    res.status(400).json({ error: 'mode is required.' });
    return;
  }

  const normalizedMode = String(mode);
  const normalizedSubject = canonicalizeSubject(subject || 'mathematics') || 'mathematics';
  const normalizedDifficulty = String(difficulty || 'Medium');
  const normalizedPart = String(part || '').toLowerCase().trim();
  const normalizedChapter = String(chapter || '').trim();
  const normalizedSection = String(section || '').trim();
  const normalizedTopic = String(topic || '').trim();
  const normalizedNetType = normalizeNetType(netType);
  const profile = NET_TEST_PROFILES[normalizedNetType] || NET_TEST_PROFILES['net-engineering'];
  const normalizedTestType = String(testType || '').toLowerCase();
  const isPreparationTopicSession = normalizedMode === 'topic';
  const topicSessionScope = String(normalizedTopic || normalizedSection || topic || '').trim();
  const requestedQuestions = Number(questionCount) || (normalizedMode === 'mock' ? profile.totalQuestions : 20);
  const desiredQuestions = isPreparationTopicSession
    ? 25
    : clamp(requestedQuestions, 1, 200);

  const escapeRegexText = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactCaseInsensitiveRegex = (value) => {
    const normalized = String(value || '').trim();
    if (!normalized) return null;
    return { $regex: `^${escapeRegexText(normalized)}$`, $options: 'i' };
  };
  if (!IS_PRODUCTION) {
    const maskedMongoUri = MONGODB_URI
      ? MONGODB_URI.replace(/\/\/([^:]+):[^@]+@/, '//$1:***@')
      : '(missing)';
    console.log('[TEST START] Incoming params', {
      subject,
      part,
      chapter,
      section,
      topic,
      difficulty,
      mode,
      questionCount,
      testType,
      desiredQuestions,
    });
    console.log('[TEST START] Mongo context', {
      uri: maskedMongoUri,
      db: MCQModel?.db?.name || '(unknown)',
      collection: MCQModel?.collection?.name || '(unknown)',
    });
  }

  // Answer with JSON (and the existing CORS headers) instead of letting the socket
  // time out into a proxy 502 that browsers report as a CORS failure.
  res.setTimeout(45_000, () => {
    if (!res.headersSent) {
      res.status(503).json({ error: 'Test launch timed out before a session could be created. Please try again.' });
    }
  });

  let selected = [];
  try {
  // Sample only the questions this session needs. Loading the full bank (including
  // image payloads) on every start exceeded the proxy timeout and returned 502.
  if (normalizedTestType === 'full-mock' || normalizedMode === 'mock') {
    const counts = allocateDistributionCounts(profile.distribution, profile.totalQuestions);
    const metaPool = [];
    const seenMeta = new Set();
    for (const entry of counts) {
      const filter = subjectVariantFilter(entry.sourceSubjects);
      const rows = filter ? await sampleQuestionMeta(filter, Math.max(entry.count, 1)) : [];
      for (const row of rows) {
        const id = String(row?._id || '');
        if (!id || seenMeta.has(id)) continue;
        seenMeta.add(id);
        metaPool.push(row);
      }
    }
    if (metaPool.length < profile.totalQuestions) {
      const refill = subjectVariantFilter(profile.distribution.flatMap((item) => item.sourceSubjects));
      const extra = refill ? await sampleQuestionMeta(refill, profile.totalQuestions) : [];
      for (const row of extra) {
        const id = String(row?._id || '');
        if (!id || seenMeta.has(id)) continue;
        seenMeta.add(id);
        metaPool.push(row);
      }
    }
    const pickedMeta = pickFromPoolsByDistribution({
      distribution: profile.distribution,
      pool: metaPool,
      totalQuestions: profile.totalQuestions,
    });
    selected = await loadMcqsByIds(pickedMeta.map((item) => item._id));
  } else if (normalizedTestType === 'subject-wise') {
    const pickedSubject = canonicalizeSubject(selectedSubject || normalizedSubject || '');
    const subjectCount = profile.subjectWiseQuestions[pickedSubject] || desiredQuestions;
    const filter = subjectVariantFilter([pickedSubject]);
    const meta = filter ? await sampleQuestionMeta(filter, subjectCount) : [];
    selected = await loadMcqsByIds(meta.map((item) => item._id));
  } else if (normalizedTestType === 'adaptive' || normalizedMode === 'adaptive') {
    const weakTopics = req.user.progress?.weakTopics || [];
    const adaptivePool = [];
    const seenAdaptive = new Set();
    for (const entry of profile.distribution) {
      const filter = subjectVariantFilter(entry.sourceSubjects);
      const rows = filter ? await sampleQuestionMeta(filter, Math.max(desiredQuestions, 200)) : [];
      for (const row of rows) {
        const id = String(row?._id || '');
        if (!id || seenAdaptive.has(id)) continue;
        seenAdaptive.add(id);
        adaptivePool.push(row);
      }
    }
    const pickedMeta = generateAdaptiveSet({
      profile,
      allQuestions: adaptivePool,
      weakTopics,
      questionCount: desiredQuestions,
      userProgress: req.user.progress || defaultProgress(),
    });
    selected = await loadMcqsByIds(pickedMeta.map((item) => item._id));
  } else {
    const baseFilter = {};
    const andClauses = [];
    const subjectExpr = exactCaseInsensitiveRegex(normalizedSubject);
    if (subjectExpr) {
      andClauses.push({ subject: subjectExpr });
    }
    if (normalizedPart) {
      const partExpr = exactCaseInsensitiveRegex(normalizedPart);
      if (partExpr) {
        andClauses.push({ part: partExpr });
      }
    }
    if (normalizedChapter && normalizedChapter !== 'All Chapters') {
      const chapterExpr = exactCaseInsensitiveRegex(normalizedChapter);
      if (chapterExpr) {
        andClauses.push({
          $or: [
            { chapter: chapterExpr },
            { chapter_id: chapterExpr },
          ],
        });
      }
    }

    const normalizedSectionOrTopic = String(normalizedSection || normalizedTopic || '').trim();
    if (normalizedSectionOrTopic && normalizedSectionOrTopic !== 'All Sections' && normalizedSectionOrTopic !== 'All Topics') {
      const sectionOrTopicExpr = exactCaseInsensitiveRegex(normalizedSectionOrTopic);
      if (sectionOrTopicExpr) {
        andClauses.push({
          $or: [
            { section: sectionOrTopicExpr },
            { section_id: sectionOrTopicExpr },
            { topic: sectionOrTopicExpr },
            { topic_id: sectionOrTopicExpr },
            // Defensive fallback for inconsistent documents that may use "topics".
            { topics: sectionOrTopicExpr },
          ],
        });
      }
    }
    if (andClauses.length) {
      baseFilter.$and = andClauses;
    }

    const difficultyFilter = { ...baseFilter };
    const difficultyExpr = exactCaseInsensitiveRegex(normalizedDifficulty);
    if (difficultyExpr) {
      difficultyFilter.difficulty = difficultyExpr;
    }

    let pool = await MCQModel.find(difficultyFilter).select('_id').lean();

    // If selected difficulty has no rows, fallback to any difficulty for same subject/chapter/topic scope.
    if (!pool.length) {
      pool = await MCQModel.find(baseFilter).select('_id').lean();
    }

    if (!IS_PRODUCTION) {
      console.log('[TEST START] Mongo filtered count', {
        withDifficulty: Array.isArray(pool) ? pool.length : 0,
        usedFilterKeys: Object.keys(difficultyFilter || {}),
        usedBaseFilterKeys: Object.keys(baseFilter || {}),
      });
    }

    if (!pool.length) {
      // Debug fallback: inspect subject-level pool to explain why filters removed all records.
      const subjectOnlyFilter = {};
      if (subjectExpr) {
        subjectOnlyFilter.subject = subjectExpr;
      }
      if (normalizedPart) {
        const partExpr = exactCaseInsensitiveRegex(normalizedPart);
        if (partExpr) {
          subjectOnlyFilter.part = partExpr;
        }
      }
      const subjectOnlyPool = await MCQModel.find(subjectOnlyFilter)
        .select('subject part chapter section topic topics difficulty')
        .limit(200)
        .lean();

      if (!IS_PRODUCTION) {
        console.log('[TEST START] Empty filtered result diagnostics', {
          requested: {
            subject: normalizedSubject,
            part: normalizedPart,
            chapter: normalizedChapter,
            section: normalizedSection,
            topic: normalizedTopic,
            difficulty: normalizedDifficulty,
          },
          subjectOnlyCount: subjectOnlyPool.length,
          sample: subjectOnlyPool.slice(0, 5).map((item) => ({
            chapter: String(item?.chapter || ''),
            section: String(item?.section || ''),
            topic: String(item?.topic || ''),
            topics: String(item?.topics || ''),
            difficulty: String(item?.difficulty || ''),
          })),
        });
      }
    }

    const shuffledPool = shuffle(pool);

    if (isPreparationTopicSession && topicSessionScope) {
      const lastAttempt = await AttemptModel.findOne({
        userId: req.user._id,
        subject: normalizedSubject,
        mode: 'topic',
        topic: topicSessionScope,
      })
        .sort({ attemptedAt: -1 })
        .select('sessionId')
        .lean();

      if (lastAttempt?.sessionId) {
        const previousSession = await TestSessionModel.findOne({
          _id: lastAttempt.sessionId,
          userId: req.user._id,
          mode: 'topic',
        })
          .select('questionIds')
          .lean();

        const previousQuestionIds = new Set(
          Array.isArray(previousSession?.questionIds)
            ? previousSession.questionIds.map((id) => String(id))
            : [],
        );

        if (previousQuestionIds.size) {
          const unseenQuestions = shuffledPool.filter((item) => !previousQuestionIds.has(String(item?._id || '')));
          const seenQuestions = shuffledPool.filter((item) => previousQuestionIds.has(String(item?._id || '')));
          const preferredSelection = unseenQuestions.length
            ? [...unseenQuestions, ...seenQuestions]
            : seenQuestions;
          selected = preferredSelection.slice(0, Math.min(desiredQuestions, preferredSelection.length));
        } else {
          selected = shuffledPool.slice(0, Math.min(desiredQuestions, shuffledPool.length));
        }
      } else {
        selected = shuffledPool.slice(0, Math.min(desiredQuestions, shuffledPool.length));
      }
    } else {
      selected = shuffledPool.slice(0, Math.min(desiredQuestions, shuffledPool.length));
    }
    selected = await loadMcqsByIds(selected.map((item) => item?._id));
  }

  console.log('TEST FILTER', {
    subject: normalizedSubject,
    part: normalizedPart,
    chapter: normalizedChapter,
    section: normalizedSection,
    difficulty: normalizedDifficulty,
    topic: normalizedTopic,
    mode: normalizedMode,
    testType: normalizedTestType,
  });
  console.log('MCQ COUNT', selected.length);

  if (!selected.length) {
    res.status(404).json({
      error: 'No questions available for this configuration.',
      reason: 'No rows matched the selected subject/chapter/topic filters.',
    });
    return;
  }

  const questions = [];
  const answerKey = {};
  selected.forEach((question) => {
    const serialized = serializeMcq(question);
    const mapped = {
      id: serialized.id,
      subject: canonicalizeSubject(question.subject) || normalizedSubject,
      part: String(question.part || '').trim(),
      chapter: String(question.chapter || '').trim(),
      section: String(question.section || '').trim(),
      topic: question.topic,
      question: question.question,
      questionImageUrl: String(question.questionImageUrl || '').trim(),
      imageUrl: String(question.imageUrl || question.questionImageUrl || '').trim(),
      videoUrl: String(question.videoUrl || '').trim(),
      questionImage: serialized.questionImage || null,
      options: serialized.options,
      optionMedia: serialized.optionMedia || [],
      difficulty: question.difficulty,
      explanation: serialized.explanationText || '',
      explanationImage: serialized.explanationImage || null,
      shortTrick: serialized.shortTrickText || '',
      shortTrickImage: serialized.shortTrickImage || null,
    };
    questions.push(mapped);

    const answerRaw = String(question.answer || '').trim();
    const loweredAnswer = answerRaw.toLowerCase();
    let answerKeyValue = '';
    (Array.isArray(mapped.optionMedia) ? mapped.optionMedia : []).forEach((option) => {
      if (!answerKeyValue && String(option?.text || '').trim().toLowerCase() === loweredAnswer) {
        answerKeyValue = String(option.key || '').trim().toUpperCase();
      }
    });
    if (!answerKeyValue) {
      const direct = answerRaw.match(/^(?:option\s*)?([A-Ha-h]|\d{1,2})(?:\b|\)|\.|:)?/i);
      if (direct) {
        const token = direct[1];
        const idx = /^\d+$/.test(token) ? Number(token) - 1 : token.toUpperCase().charCodeAt(0) - 65;
        if (idx >= 0 && idx < mapped.optionMedia.length) {
          answerKeyValue = String(mapped.optionMedia[idx].key || '').trim().toUpperCase();
        }
      }
    }
    if (!answerKeyValue) {
      answerKeyValue = String(serialized.answerKey || 'A').trim().toUpperCase() || 'A';
    }
    answerKey[String(mapped.id)] = answerKeyValue;
  });

  const session = await TestSessionModel.create({
    userId: req.user._id,
    subject: normalizedMode === 'mock' ? normalizedSubject : normalizedSubject,
    difficulty: normalizedDifficulty,
    topic: String(topic || (normalizedMode === 'mock' ? 'Full Mock' : 'All Topics')),
    mode: normalizedMode,
    questions,
    answerKey,
    questionIds: questions.map((item) => item.id),
    questionCount: questions.length,
    durationMinutes:
      normalizedMode === 'mock' || normalizedTestType === 'full-mock'
        ? profile.durationMinutes
        : Math.max(10, Math.round(questions.length * 1.2)),
    startedAt: new Date(),
    finishedAt: null,
  });

  const serialized = serializeSession(session);
  serialized.netType = normalizedNetType;
  serialized.testType = normalizedTestType || normalizedMode;
  serialized.config = {
    profile: profile.label,
    requestedTestType: normalizedTestType || normalizedMode,
    distribution: profile.distribution,
    selectedSubject: selectedSubject || null,
  };

  res.status(201).json({ session: serialized });
  } catch (error) {
    console.error('[tests/start] failed', error?.message || error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Could not start the test. Please try again.' });
    }
  }
});

app.get('/api/tests/attempts', ...studentPremiumSurface, async (req, res) => {
  try {
    const attempts = await AttemptModel.find({ userId: req.user._id }).sort({ attemptedAt: -1 }).lean();
    res.json({ attempts: attempts.map((item) => serializeAttempt(item)) });
  } catch (error) {
    console.error('[tests/attempts] failed', error?.message || error);
    res.status(500).json({ error: 'Could not load test attempts.' });
  }
});

app.get('/api/tests/:sessionId', ...studentPremiumSurface, async (req, res) => {
  if (!isValidObjectId(req.params.sessionId)) {
    res.status(400).json({ error: 'Invalid session id.' });
    return;
  }

  const session = await TestSessionModel.findOne({ _id: req.params.sessionId, userId: req.user._id });
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  res.json({ session: serializeSession(session) });
});

app.post('/api/tests/:sessionId/cancel', ...studentPremiumSurface, async (req, res) => {
  if (!isValidObjectId(req.params.sessionId)) {
    res.status(400).json({ error: 'Invalid session id.' });
    return;
  }

  const session = await TestSessionModel.findOne({ _id: req.params.sessionId, userId: req.user._id });
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  if (session.cancelledAt) {
    res.json({ session: serializeSession(session) });
    return;
  }

  const existingAttempt = await AttemptModel.findOne({ sessionId: session._id, userId: req.user._id });
  if (existingAttempt) {
    res.status(409).json({ error: 'Session already submitted and cannot be cancelled.' });
    return;
  }

  const reason = String(req.body?.reason || 'Left secured test environment.').trim().slice(0, 200);
  const trigger = String(req.body?.trigger || '').trim().slice(0, 80);
  session.cancelledAt = new Date();
  session.cancelReason = reason;
  session.cancelTrigger = trigger;
  session.finishedAt = session.finishedAt || session.cancelledAt;
  await session.save();

  broadcastCommunityEventsToUserIds([String(req.user._id)], {
    type: 'test.session.cancelled',
    userId: String(req.user._id),
    sessionId: String(session._id),
  });

  res.json({ session: serializeSession(session) });
});

app.post('/api/tests/:sessionId/finish', ...studentPremiumSurface, async (req, res) => {
  if (!isValidObjectId(req.params.sessionId)) {
    res.status(400).json({ error: 'Invalid session id.' });
    return;
  }

  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const elapsedSeconds = Math.max(1, Number(req.body?.elapsedSeconds) || 60);

  const session = await TestSessionModel.findOne({ _id: req.params.sessionId, userId: req.user._id });
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  if (session.cancelledAt) {
    res.status(409).json({ error: 'This test session was cancelled and cannot be submitted.' });
    return;
  }

  const existingAttempt = await AttemptModel.findOne({ sessionId: session._id, userId: req.user._id });
  if (existingAttempt) {
    res.json({ attempt: serializeAttempt(existingAttempt) });
    return;
  }

  const answerMap = new Map();
  answers.forEach((entry) => {
    if (!entry || !entry.questionId) return;
    answerMap.set(String(entry.questionId), entry.selectedOption == null ? null : String(entry.selectedOption));
  });

  let correctAnswers = 0;
  let wrongAnswers = 0;
  let unanswered = 0;

  const questionIds = Array.isArray(session.questionIds) ? session.questionIds : [];
  questionIds.forEach((questionId) => {
    const selectedOption = answerMap.has(questionId) ? answerMap.get(questionId) : null;
    const expected = String(session.answerKey?.get?.(questionId) || session.answerKey?.[questionId] || '').trim().toLowerCase();

    if (!selectedOption || String(selectedOption).trim().length === 0) {
      unanswered += 1;
      return;
    }

    const normalizedSelection = String(selectedOption).trim().toLowerCase();

    const questionRow = Array.isArray(session.questions)
      ? session.questions.find((item) => String(item?.id || '') === String(questionId))
      : null;
    const optionRows = Array.isArray(questionRow?.optionMedia) ? questionRow.optionMedia : [];
    const selectedOptionRow = optionRows.find((item) => String(item?.key || '').trim().toLowerCase() === normalizedSelection);
    const normalizedSelectionText = String(selectedOptionRow?.text || '').trim().toLowerCase();

    if (normalizedSelection === expected || (normalizedSelectionText && normalizedSelectionText === expected)) {
      correctAnswers += 1;
    } else {
      wrongAnswers += 1;
    }
  });

  const totalQuestions = questionIds.length || session.questionCount || 0;
  const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  const submittedAt = new Date();

  session.finishedAt = submittedAt;
  await session.save();

  const attempt = await AttemptModel.create({
    sessionId: session._id,
    userId: req.user._id,
    subject: session.subject,
    topic: session.topic,
    difficulty: session.difficulty,
    mode: session.mode,
    score,
    totalQuestions,
    correctAnswers,
    wrongAnswers,
    unanswered,
    submittedAnswers: totalQuestions - unanswered,
    durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
    attemptedAt: submittedAt,
    submittedAt,
    metadata: {
      elapsedSeconds,
    },
  });

  void invalidateCommunityLeaderboardCache();
  await refreshUserProgress(req.user._id);
  broadcastCommunityEventsToUserIds([String(req.user._id)], {
    type: 'attempt.finished',
    userId: String(req.user._id),
    sessionId: String(session._id),
  });
  broadcastSyncEvent({ role: 'admin', event: 'sync', data: { type: 'admin.analytics.updated' } });

  const review = (Array.isArray(session.questions) ? session.questions : []).map((item) => {
    const questionId = String(item?.id || '');
    const selectedKeyRaw = answerMap.has(questionId) ? answerMap.get(questionId) : null;
    const selectedKey = selectedKeyRaw ? String(selectedKeyRaw).trim().toUpperCase() : null;
    const expectedKey = String(session.answerKey?.get?.(questionId) || session.answerKey?.[questionId] || '').trim().toUpperCase();
    const optionMedia = Array.isArray(item?.optionMedia) ? item.optionMedia : [];
    const selectedOption = optionMedia.find((option) => String(option?.key || '').trim().toUpperCase() === selectedKey) || null;
    const correctOption = optionMedia.find((option) => String(option?.key || '').trim().toUpperCase() === expectedKey) || null;

    return {
      questionId,
      question: String(item?.question || ''),
      questionImage: item?.questionImage || null,
      optionMedia,
      selectedKey,
      correctKey: expectedKey,
      selectedText: selectedOption ? String(selectedOption.text || '') : '',
      correctText: correctOption ? String(correctOption.text || '') : '',
      isCorrect: Boolean(selectedKey) && selectedKey === expectedKey,
      explanationText: String(item?.explanation || '').trim(),
      explanationImage: item?.explanationImage || null,
      shortTrickText: String(item?.shortTrick || '').trim(),
      shortTrickImage: item?.shortTrickImage || null,
    };
  });

  res.status(201).json({ attempt: serializeAttempt(attempt), review });
});

app.get('/api/analytics/summary', authMiddleware, async (req, res) => {
  const attempts = await AttemptModel.find({ userId: req.user._id }).lean();
  const testsAttempted = attempts.length;
  const averageScore = testsAttempted
    ? Math.round(attempts.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / testsAttempted)
    : 0;
  const studyHours = Number((attempts.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0) / 60).toFixed(1));
  const questionsSolved = attempts.reduce((sum, item) => sum + (Number(item.totalQuestions) || 0), 0);

  res.json({
    testsAttempted,
    averageScore,
    studyHours,
    questionsSolved,
    weakTopics: req.user.progress?.weakTopics || [],
  });
});

app.get('/api/reports/export', authMiddleware, async (req, res) => {
  const format = String(req.query.format || 'pdf').toLowerCase();
  const attempts = await AttemptModel.find({ userId: req.user._id }).sort({ attemptedAt: -1 }).lean();
  if (format !== 'pdf') {
    res.status(400).json({ error: 'Only PDF export is supported.' });
    return;
  }

  const questionBankTotal = await MCQModel.countDocuments();
  const bytes = await buildAnalyticsPdfBuffer({ attempts, user: req.user, questionBankTotal });
  const nameSeed = `${String(req.user.firstName || '').trim()} ${String(req.user.lastName || '').trim()}`.trim() || req.user.email || 'Student';
  const reportFileName = `NET360_Performance_Report_${sanitizeReportName(nameSeed)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${reportFileName}"`);
  res.send(bytes);
});

app.get('/api/admin/overview', authMiddleware, requireAdmin, async (req, res) => {
  const managedUserFilter = { role: { $ne: 'admin' } };
  const [usersCount, mcqCount, attemptsCount, latestAttempts, pendingQuestionSubmissions, approvedQuestionSubmissions, rejectedQuestionSubmissions, practiceBoardCount] = await Promise.all([
    UserModel.countDocuments(managedUserFilter),
    MCQModel.countDocuments(),
    AttemptModel.countDocuments(),
    AttemptModel.find().sort({ attemptedAt: -1 }).limit(12).lean(),
    QuestionSubmissionModel.countDocuments({ status: 'pending' }),
    QuestionSubmissionModel.countDocuments({ status: 'approved' }),
    QuestionSubmissionModel.countDocuments({ status: 'rejected' }),
    PracticeBoardQuestionModel.countDocuments(),
  ]);

  const averageScore = latestAttempts.length
    ? Math.round(latestAttempts.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / latestAttempts.length)
    : 0;

  res.json({
    usersCount,
    mcqCount,
    attemptsCount,
    pendingSignupRequests: 0,
    pendingPremiumRequests: 0,
    pendingQuestionSubmissions,
    approvedQuestionSubmissions,
    rejectedQuestionSubmissions,
    practiceBoardCount,
    recoveryRequestCount: 0,
    recoveryStatusCounts: {
      sent: 0,
      partial: 0,
      failed: 0,
      not_found: 0,
    },
    averageScore,
    recentAttempts: latestAttempts.map((item) => serializeAttempt(item)),
  });
});

app.get('/api/admin/configurations', authMiddleware, requireAdmin, async (req, res) => {
  if (!CONFIG_CRYPTO_KEY) {
    res.status(503).json({ error: 'Secure config service is unavailable because CONFIG_ENCRYPTION_KEY is missing.' });
    return;
  }

  const liveVerify = String(req.query.verify || '').trim() === '1';
  const rows = await RuntimeConfigModel.find({}).sort({ key: 1 }).lean();
  const payload = await buildAdminConfigurationListPayload(rows, liveVerify);
  res.json(payload);
});

app.put('/api/admin/configurations/:key', authMiddleware, requireAdmin, async (req, res) => {
  if (!CONFIG_CRYPTO_KEY) {
    res.status(503).json({ error: 'Secure config service is unavailable because CONFIG_ENCRYPTION_KEY is missing.' });
    return;
  }

  const key = normalizeConfigKey(req.params.key || req.body?.key || '');
  const value = String(req.body?.value || '');
  const description = sanitizePlainText(req.body?.description || '', 220);
  const isSecret = req.body?.isSecret !== false;

  if (!isValidConfigKey(key)) {
    res.status(400).json({ error: 'Invalid key. Use uppercase letters, numbers, and underscore only (e.g. OPENAI_API_KEY).' });
    return;
  }

  if (!value.trim()) {
    res.status(400).json({ error: 'Value is required.' });
    return;
  }

  if (value.length > 8000) {
    res.status(400).json({ error: 'Value is too long. Maximum 8000 characters.' });
    return;
  }

  const encryptedValue = encryptConfigValue(value);
  const saved = await RuntimeConfigModel.findOneAndUpdate(
    { key },
    {
      $set: {
        key,
        encryptedValue,
        isSecret,
        description,
        updatedByEmail: String(req.user?.email || ''),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();

  clearRuntimeConfigCache();

  const listPayload = await buildAdminConfigurationListPayload(saved ? [saved] : [], false);
  const variable = listPayload.variables[0] || {
    key: String(saved?.key || key),
    isSecret: Boolean(saved?.isSecret),
    description: String(saved?.description || ''),
    updatedByEmail: String(saved?.updatedByEmail || ''),
    updatedAt: saved?.updatedAt ? new Date(saved.updatedAt).toISOString() : null,
    valuePreview: isSecret ? maskConfigValue(value) : value.slice(0, 120),
    effectiveSource: 'runtime',
    status: 'neutral',
    statusLabel: 'Stored',
    statusDetail: '',
  };

  res.json({ variable });
});

app.delete('/api/admin/configurations/:key', authMiddleware, requireAdmin, async (req, res) => {
  const key = normalizeConfigKey(req.params.key || '');
  if (!isValidConfigKey(key)) {
    res.status(400).json({ error: 'Invalid key.' });
    return;
  }

  await RuntimeConfigModel.deleteOne({ key });
  clearRuntimeConfigCache();
  res.json({ ok: true, key });
});

app.get('/api/admin/password-recovery-requests', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/users/security-info', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/question-submissions', authMiddleware, requireAdmin, async (req, res) => {
  const status = String(req.query.status || 'all').trim().toLowerCase();
  const subject = String(req.query.subject || '').trim();

  const filter = {};
  if (status !== 'all') {
    filter.status = status;
  }
  if (subject) {
    filter.subject = { $regex: subject, $options: 'i' };
  }

  const submissions = await QuestionSubmissionModel.find(filter).sort({ createdAt: -1 }).limit(600).lean();
  res.json({ submissions: submissions.map((item) => serializeQuestionSubmission(item)) });
});

app.get('/api/admin/question-submissions/policy', authMiddleware, requireAdmin, async (_req, res) => {
  try {
    const policy = await getContributionPolicy();
    res.json({ policy: serializeContributionPolicy(policy) });
  } catch {
    res.status(500).json({ error: 'Failed to load submission policy.' });
  }
});

app.put('/api/admin/question-submissions/policy', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const maxSubmissionsPerDay = clamp(Number(req.body?.maxSubmissionsPerDay) || DEFAULT_CONTRIBUTION_POLICY.maxSubmissionsPerDay, 1, 100);
    const maxFilesPerSubmission = clamp(Number(req.body?.maxFilesPerSubmission) || DEFAULT_CONTRIBUTION_POLICY.maxFilesPerSubmission, 1, 10);
    const maxFileSizeBytes = clamp(Number(req.body?.maxFileSizeBytes) || DEFAULT_CONTRIBUTION_POLICY.maxFileSizeBytes, 64 * 1024, 10 * 1024 * 1024);
    const blockDurationMinutes = clamp(Number(req.body?.blockDurationMinutes) || DEFAULT_CONTRIBUTION_POLICY.blockDurationMinutes, 5, 10080);

    const next = await ContributionPolicyModel.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          maxSubmissionsPerDay,
          maxFilesPerSubmission,
          maxFileSizeBytes,
          blockDurationMinutes,
          allowedMimeTypes: DEFAULT_CONTRIBUTION_POLICY.allowedMimeTypes,
          updatedByEmail: req.user.email,
        },
        $setOnInsert: {
          key: 'default',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    res.json({ policy: serializeContributionPolicy(next) });
  } catch {
    res.status(500).json({ error: 'Failed to update submission policy.' });
  }
});

app.post('/api/admin/question-submissions/:submissionId/review', authMiddleware, requireAdmin, async (req, res) => {
  const submission = await QuestionSubmissionModel.findById(req.params.submissionId);
  if (!submission) {
    res.status(404).json({ error: 'Question submission not found.' });
    return;
  }

  const nextStatus = String(req.body?.status || '').trim().toLowerCase();
  const reviewNotes = String(req.body?.reviewNotes || '').trim();

  if (!['approved', 'rejected'].includes(nextStatus)) {
    res.status(400).json({ error: 'status must be approved or rejected.' });
    return;
  }

  if (nextStatus === 'rejected' && !reviewNotes) {
    res.status(400).json({ error: 'Please provide a short explanation for rejection.' });
    return;
  }

  submission.status = nextStatus;
  submission.queuedForBank = nextStatus === 'approved';
  submission.reviewNotes = reviewNotes;
  submission.reviewedAt = new Date();
  submission.reviewedByEmail = req.user.email;
  if (nextStatus === 'approved' && submission.moderation?.result === 'rejected') {
    submission.moderation.result = 'manual-override';
    submission.moderation.reviewedAt = new Date();
  }
  await submission.save();

  res.json({ submission: serializeQuestionSubmission(submission) });
});

function parseAccessType(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (raw === ACCESS_TYPES.mentor || raw === ACCESS_TYPES.preparation) return raw;
  return '';
}

async function upsertGlobalAccessGrants({
  types,
  startsAt,
  expiresAt,
  days,
  adminUser,
  notes,
  announcement,
}) {
  const now = new Date();
  const results = {};
  for (const type of types) {
    await GlobalAccessGrantModel.updateOne(
      { accessType: type },
      {
        $set: {
          accessType: type,
          status: 'active',
          startsAt,
          expiresAt,
          durationDays: days,
          grantedByUserId: String(adminUser?._id || ''),
          grantedByEmail: String(adminUser?.email || ''),
          lastActionByUserId: String(adminUser?._id || ''),
          lastActionByEmail: String(adminUser?.email || ''),
          lastActionAt: now,
          notes,
          announcement,
        },
      },
      { upsert: true, runValidators: true },
    );
    results[type] = accessStatusPayload({
      allowed: true,
      status: 'active',
      source: 'global',
      startsAt,
      expiresAt,
      durationDays: days,
    });
  }
  await invalidateGlobalAccessGrantSnapshot();
  return results;
}

async function revokeGlobalAccessGrants({ types, adminUser, notes }) {
  const now = new Date();
  for (const type of types) {
    await GlobalAccessGrantModel.updateOne(
      { accessType: type },
      {
        $set: {
          accessType: type,
          status: 'revoked',
          lastActionByUserId: String(adminUser?._id || ''),
          lastActionByEmail: String(adminUser?.email || ''),
          lastActionAt: now,
          notes: String(notes || '').slice(0, 300),
          announcement: '',
        },
      },
      { upsert: true, runValidators: true },
    );
  }
  await invalidateGlobalAccessGrantSnapshot();
}

function buildGlobalFreeAccessResponse(globalGrants, serverNow = Date.now()) {
  const prepActive = isGrantActive(globalGrants?.preparation, serverNow);
  const mentorActive = isGrantActive(globalGrants?.mentor, serverNow);
  const enabled = prepActive || mentorActive;
  const primary = prepActive
    ? globalGrants.preparation
    : (mentorActive ? globalGrants.mentor : (globalGrants?.preparation || {}));
  return {
    enabled,
    startsAt: enabled ? toIsoOrNull(primary?.startsAt) : null,
    expiresAt: enabled ? toIsoOrNull(primary?.expiresAt) : null,
    reason: enabled ? String(primary?.notes || '').trim() : '',
    announcement: enabled ? String(primary?.announcement || '').trim() : '',
    grants: {
      preparation: accessStatusPayload({
        ...globalGrants?.preparation,
        allowed: prepActive,
        source: prepActive ? 'global' : 'none',
      }),
      mentor: accessStatusPayload({
        ...globalGrants?.mentor,
        allowed: mentorActive,
        source: mentorActive ? 'global' : 'none',
      }),
    },
  };
}

async function resolveGlobalGrantWindow(req, { requireAccessType = false } = {}) {
  const accessType = parseAccessType(req.body?.accessType);
  const notes = String(req.body?.notes || req.body?.reason || '').trim().slice(0, 300);
  const announcement = String(req.body?.announcement || '').trim().slice(0, 600);
  const applyToAllPremiumSurfaces = Boolean(
    req.body?.applyToAllPremiumSurfaces
    || req.body?.enableForAllStudents
    || (!accessType && !requireAccessType),
  );
  const now = new Date();

  let startsAt = now;
  let expiresAt = null;
  let days = 0;

  const startsAtRaw = String(req.body?.startsAt || req.body?.startDate || '').trim();
  const expiresAtRaw = String(req.body?.expiresAt || req.body?.endDate || '').trim();
  if (startsAtRaw) {
    const parsedStart = new Date(startsAtRaw);
    if (!Number.isNaN(parsedStart.getTime())) startsAt = parsedStart;
  }
  if (expiresAtRaw) {
    const parsedEnd = new Date(expiresAtRaw);
    if (!Number.isNaN(parsedEnd.getTime())) expiresAt = parsedEnd;
  }

  if (!expiresAt) {
    const durationDays = Number(req.body?.durationDays || 0);
    if (!Number.isFinite(durationDays) || durationDays <= 0) {
      return {
        error: {
          status: 400,
          body: {
            error: 'Choose a valid end date or duration for Global Free Access.',
            code: 'GLOBAL_FREE_ACCESS_INVALID_WINDOW',
          },
        },
      };
    }
    days = Math.max(1, Math.min(3650, durationDays));
    const existing = accessType ? await GlobalAccessGrantModel.findOne({ accessType }) : null;
    const activeExisting = existing
      && existing.status === 'active'
      && existing.expiresAt
      && new Date(existing.expiresAt).getTime() > now.getTime();
    const startMs = activeExisting ? new Date(existing.expiresAt).getTime() : startsAt.getTime();
    if (activeExisting && existing.startsAt) startsAt = existing.startsAt;
    expiresAt = new Date(startMs + (days * 24 * 60 * 60 * 1000));
  } else {
    if (expiresAt.getTime() <= startsAt.getTime()) {
      return {
        error: {
          status: 400,
          body: {
            error: 'End date must be after the start date.',
            code: 'GLOBAL_FREE_ACCESS_INVALID_WINDOW',
          },
        },
      };
    }
    if (expiresAt.getTime() <= now.getTime()) {
      return {
        error: {
          status: 400,
          body: {
            error: 'End date must be in the future.',
            code: 'GLOBAL_FREE_ACCESS_INVALID_WINDOW',
          },
        },
      };
    }
    days = Math.max(1, Math.ceil((expiresAt.getTime() - startsAt.getTime()) / (24 * 60 * 60 * 1000)));
  }

  const typesToGrant = applyToAllPremiumSurfaces || !accessType
    ? [ACCESS_TYPES.preparation, ACCESS_TYPES.mentor]
    : [accessType];

  if (!typesToGrant.length) {
    return {
      error: {
        status: 400,
        body: {
          error: 'Could not determine which Premium surfaces to unlock.',
          code: 'GLOBAL_FREE_ACCESS_INVALID_TYPE',
        },
      },
    };
  }

  return {
    accessType,
    notes,
    announcement,
    startsAt,
    expiresAt,
    days,
    typesToGrant,
  };
}

function buildManualGrantPayload(existing, { durationDays, adminUser, source, notes }) {
  const now = new Date();
  const days = Math.max(1, Math.min(3650, Number(durationDays || 0)));
  const fromMs = isGrantActive(existing, now.getTime())
    ? new Date(existing.expiresAt).getTime()
    : now.getTime();
  const expiresAt = new Date(fromMs + (days * 24 * 60 * 60 * 1000));
  return {
    ...(normalizeManualGrant(existing) || defaultManualGrant()),
    status: 'active',
    startsAt: isGrantActive(existing, now.getTime()) ? existing.startsAt || now : now,
    expiresAt,
    durationDays: days,
    source: String(source || 'manual'),
    grantedAt: now,
    grantedByUserId: String(adminUser?._id || ''),
    grantedByEmail: String(adminUser?.email || ''),
    lastUpdatedAt: now,
    notes: String(notes || '').slice(0, 300),
  };
}

function buildRevokedManualGrant(existing, adminUser, notes = '') {
  const now = new Date();
  return {
    ...(normalizeManualGrant(existing) || defaultManualGrant()),
    status: 'revoked',
    source: 'manual',
    lastUpdatedAt: now,
    grantedByUserId: String(adminUser?._id || ''),
    grantedByEmail: String(adminUser?.email || ''),
    notes: String(notes || '').slice(0, 300),
  };
}

function parsePaidServiceType(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (raw === PAID_SERVICE_TYPES.tests || raw === PAID_SERVICE_TYPES.preparation || raw === PAID_SERVICE_TYPES.community) {
    return raw;
  }
  return '';
}

function parseDurationUnit(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (raw === 'days' || raw === 'weeks' || raw === 'months') return raw;
  return 'days';
}

function durationToDays(durationValue, durationUnit) {
  const value = Math.max(1, Math.min(3650, Number(durationValue || 0)));
  if (durationUnit === 'weeks') return value * 7;
  if (durationUnit === 'months') return value * 30;
  return value;
}

function computeExpiryFromDuration(baseDate, durationValue, durationUnit) {
  const base = new Date(baseDate);
  const value = Math.max(1, Math.min(3650, Number(durationValue || 0)));
  if (durationUnit === 'months') {
    const d = new Date(base);
    d.setMonth(d.getMonth() + value);
    return d;
  }
  const days = durationUnit === 'weeks' ? value * 7 : value;
  return new Date(base.getTime() + (days * 24 * 60 * 60 * 1000));
}

function normalizeSelectedPaidServices(payload) {
  const selected = payload && typeof payload === 'object' ? payload : {};
  const tests = Boolean(selected.tests);
  const preparation = Boolean(selected.preparation);
  const community = Boolean(selected.community);
  const videos = Boolean(selected.videos);
  return { tests, preparation, community, videos };
}

app.get('/api/admin/subscriptions/overview', authMiddleware, requireAdmin, async (_req, res) => {
  const routeTag = 'subscriptions-overview';
  const guard = createAdminSubscriptionRouteGuard(res, routeTag, emptyAdminSubscriptionOverviewFallback);
  try {
    const now = new Date();
    const managedUserFilter = { role: { $ne: 'admin' } };
    const globalGrants = await getGlobalAccessGrantSnapshot();
    const mentorGlobalActive = isGrantActive(globalGrants.mentor, now.getTime());
    const preparationGlobalActive = isGrantActive(globalGrants.preparation, now.getTime());

    const [activeUsers, expiredUsers, totalUsers, dailyUsage, mentorManualUsers, prepManualUsers, prepLegacyUsers] = await Promise.all([
      safeAdminSubscriptionCount(
        UserModel,
        { ...managedUserFilter, 'subscription.status': 'active', 'subscription.expiresAt': { $gt: now } },
        `${routeTag}:count-active`,
      ),
      safeAdminSubscriptionCount(
        UserModel,
        { ...managedUserFilter, 'subscription.status': { $in: ['expired', 'cancelled'] } },
        `${routeTag}:count-expired`,
      ),
      safeAdminSubscriptionCount(UserModel, managedUserFilter, `${routeTag}:count-total`),
      withAdminSubscriptionTimeout(
        `${routeTag}:ai-usage-aggregate`,
        () => AIUsageModel.aggregate([
          { $group: { _id: '$day', chatCount: { $sum: '$chatCount' }, solverCount: { $sum: '$solverCount' }, tokenConsumed: { $sum: '$tokenConsumed' } } },
          { $sort: { _id: -1 } },
          { $limit: 14 },
        ]).option({ maxTimeMS: ADMIN_SUBSCRIPTION_MONGO_MAX_MS }),
        ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
        [],
      ),
      safeAdminSubscriptionCount(
        UserModel,
        {
          ...managedUserFilter,
          'accessControls.mentorManual.status': 'active',
          'accessControls.mentorManual.expiresAt': { $gt: now },
        },
        `${routeTag}:count-mentor-manual`,
      ),
      safeAdminSubscriptionCount(
        UserModel,
        {
          ...managedUserFilter,
          'accessControls.preparationManual.status': 'active',
          'accessControls.preparationManual.expiresAt': { $gt: now },
        },
        `${routeTag}:count-prep-manual`,
      ),
      safeAdminSubscriptionCount(
        UserModel,
        {
          ...managedUserFilter,
          'subscription.status': 'active',
          'subscription.expiresAt': { $gt: now },
        },
        `${routeTag}:count-prep-legacy`,
      ),
    ]);

    const mentorActiveUsers = mentorGlobalActive ? totalUsers : Math.min(totalUsers, activeUsers + mentorManualUsers);
    const preparationActiveUsers = preparationGlobalActive
      ? totalUsers
      : Math.min(totalUsers, prepLegacyUsers + prepManualUsers);
    const mentorInactiveUsers = Math.max(0, totalUsers - mentorActiveUsers);
    const preparationInactiveUsers = Math.max(0, totalUsers - preparationActiveUsers);

    guard.send(200, {
      totalUsers,
      activeUsers,
      expiredUsers,
      mentorAccess: {
        activeUsers: mentorActiveUsers,
        inactiveUsers: mentorInactiveUsers,
        global: accessStatusPayload({
          ...globalGrants.mentor,
          allowed: mentorGlobalActive,
          source: mentorGlobalActive ? 'global' : 'none',
        }),
      },
      preparationAccess: {
        activeUsers: preparationActiveUsers,
        inactiveUsers: preparationInactiveUsers,
        global: accessStatusPayload({
          ...globalGrants.preparation,
          allowed: preparationGlobalActive,
          source: preparationGlobalActive ? 'global' : 'none',
        }),
      },
      plans: Object.values(SUBSCRIPTION_PLANS),
      dailyUsage: (dailyUsage || []).map((item) => ({
        day: item._id,
        chatCount: item.chatCount || 0,
        solverCount: item.solverCount || 0,
        tokenConsumed: item.tokenConsumed || 0,
      })),
    });
  } catch (error) {
    guard.fail(error);
  } finally {
    guard.finish();
  }
});

app.get('/api/admin/subscriptions/users', authMiddleware, requireAdmin, async (req, res) => {
  const routeTag = 'subscriptions-users';
  const guard = createAdminSubscriptionRouteGuard(res, routeTag, emptyAdminSubscriptionUsersFallback);
  try {
    const status = String(req.query?.status || 'all').toLowerCase();
    const accessType = String(req.query?.accessType || '').trim().toLowerCase();
    const filter = { role: 'student' };
    if (status !== 'all' && (!accessType || accessType === 'mentor')) {
      filter['subscription.status'] = status;
    }

    const [users, globalGrants] = await Promise.all([
      withAdminSubscriptionTimeout(
        `${routeTag}:find-users`,
        () => UserModel.find(filter, {
          email: 1,
          firstName: 1,
          lastName: 1,
          subscription: 1,
          accessControls: 1,
        }).sort({ updatedAt: -1 }).limit(500).maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS).lean(),
        ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
        [],
      ),
      getGlobalAccessGrantSnapshot(),
    ]);
    const now = Date.now();

    const rows = (users || []).map((item) => {
      const entitlement = resolveUserEntitlements(item, globalGrants, now);
      const mentor = accessStatusPayload(entitlement.mentor);
      const preparation = accessStatusPayload(entitlement.preparation);
      return { item, entitlement, mentor, preparation };
    }).filter(({ mentor, preparation }) => {
      if (status === 'all') return true;
      const target = accessType === 'preparation' ? preparation : mentor;
      if (status === 'active') return target.allowed;
      if (status === 'inactive') return !target.allowed;
      if (status === 'expired' || status === 'cancelled') {
        return !target.allowed && ['expired', 'inactive', 'revoked', 'cancelled'].includes(target.status);
      }
      return true;
    });

    guard.send(200, {
      users: rows.map(({ item, mentor, preparation }) => {
        const subscription = normalizeSubscription(item);
        const plan = resolveSubscriptionPlan(subscription.planId);
        return {
          id: String(item._id),
          email: item.email,
          firstName: item.firstName || '',
          lastName: item.lastName || '',
          subscription: {
            ...subscription,
            isActive: isSubscriptionActive(subscription),
            planName: plan?.name || '',
            dailyAiLimit: plan?.dailyAiLimit || 0,
          },
          access: {
            mentor,
            preparation,
          },
        };
      }),
    });
  } catch (error) {
    guard.fail(error);
  } finally {
    guard.finish();
  }
});

app.get('/api/admin/paid-services/overview', authMiddleware, requireAdmin, async (_req, res) => {
  const now = new Date();
  const managedUserFilter = { role: { $ne: 'admin' } };
  const activeAdminService = (key) => ({
    ...managedUserFilter,
    [`paidServices.${key}.status`]: 'active',
    [`paidServices.${key}.expiresAt`]: { $gt: now },
    [`paidServices.${key}.source`]: { $nin: ['trial'] },
    $nor: [{ [`paidServices.${key}.source`]: 'legacy_migrated', [`paidServices.${key}.notes`]: /free-trial/i }],
  });
  const [totalUsers, testsManualActive, prepManualActive, communityManualActive] = await Promise.all([
    UserModel.countDocuments(managedUserFilter),
    UserModel.countDocuments(activeAdminService('tests')),
    UserModel.countDocuments(activeAdminService('preparation')),
    UserModel.countDocuments(activeAdminService('community')),
  ]);
  const testsActiveUsers = Math.min(totalUsers, testsManualActive);
  const preparationActiveUsers = Math.min(totalUsers, prepManualActive);
  const communityActiveUsers = Math.min(totalUsers, communityManualActive);
  res.json({
    totalUsers,
    testsAccess: { activeUsers: testsActiveUsers, inactiveUsers: Math.max(0, totalUsers - testsActiveUsers) },
    preparationAccess: { activeUsers: preparationActiveUsers, inactiveUsers: Math.max(0, totalUsers - preparationActiveUsers) },
    communityAccess: { activeUsers: communityActiveUsers, inactiveUsers: Math.max(0, totalUsers - communityActiveUsers) },
  });
});

app.get('/api/admin/paid-services/users', authMiddleware, requireAdmin, async (req, res) => {
  const q = String(req.query?.q || '').trim().toLowerCase();
  const status = String(req.query?.status || 'all').trim().toLowerCase();
  const serviceType = parsePaidServiceType(req.query?.serviceType) || PAID_SERVICE_TYPES.tests;
  const filter = { role: 'student' };
  const users = await UserModel.find(filter, {
    email: 1,
    firstName: 1,
    lastName: 1,
    subscription: 1,
    paidServices: 1,
  }).sort({ updatedAt: -1 }).limit(700).lean();
  const now = Date.now();
  const globalGrants = await getGlobalAccessGrantSnapshot();
  const rows = users
    .map((item) => {
      const paidServices = resolvePaidServices(item, globalGrants, now);
      const current = resolveRequestedServiceAccess(paidServices, serviceType);
      return {
        item,
        paidServices,
        current,
      };
    })
    .filter(({ item, current }) => {
      const haystack = `${item.email || ''} ${item.firstName || ''} ${item.lastName || ''}`.toLowerCase();
      if (q && !haystack.includes(q)) return false;
      if (status === 'all') return true;
      if (status === 'active') return Boolean(current?.allowed);
      if (status === 'inactive') return !current?.allowed;
      if (status === 'expired') return !current?.allowed && current?.status === 'expired';
      return true;
    });

  res.json({
    users: rows.map(({ item, paidServices }) => ({
      id: String(item._id),
      email: item.email,
      firstName: item.firstName || '',
      lastName: item.lastName || '',
      paidServices: {
        tests: accessStatusPayload(paidServices.tests),
        preparation: accessStatusPayload(paidServices.preparation),
        community: accessStatusPayload(paidServices.community),
        videos: accessStatusPayload(paidServices.videos),
      },
    })),
  });
});

// Read-only list of every student who has been given paid access (by admin grant or payment).
// Used by the "Paid Access Users" toggle in the admin Subscriptions section.
app.get('/api/admin/paid-access/users', authMiddleware, requireAdmin, async (_req, res) => {
  try {
    const nowMs = Date.now();
    const grantKeys = [
      ...['tests', 'preparation', 'community', 'videos'].map((key) => ({ key, label: key, path: `paidServices.${key}` })),
      { key: 'mentorManual', label: 'ai_mentor', path: 'accessControls.mentorManual' },
      { key: 'preparationManual', label: 'preparation_legacy', path: 'accessControls.preparationManual' },
    ];
    const grantedStatuses = ['active', 'expired', 'revoked'];
    const orFilters = [
      ...grantKeys.map(({ path: p }) => ({ [`${p}.status`]: { $in: grantedStatuses } })),
      { 'subscription.status': { $in: ['active', 'expired', 'cancelled'] }, 'subscription.planId': { $nin: ['', null] } },
    ];
    const users = await UserModel.find(
      { role: { $ne: 'admin' }, $or: orFilters },
      { email: 1, firstName: 1, lastName: 1, subscription: 1, paidServices: 1, accessControls: 1, updatedAt: 1 },
    ).sort({ updatedAt: -1 }).limit(2000).lean();

    const isTrialGrant = (grant) => {
      const source = String(grant?.source || '').toLowerCase();
      const notes = String(grant?.notes || '').toLowerCase();
      return source === 'trial' || (source === 'legacy_migrated' && notes.includes('free-trial'));
    };
    const toIso = (value) => {
      if (!value) return null;
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    };

    const rows = [];
    for (const user of users || []) {
      const grants = [];
      for (const { key, label } of grantKeys) {
        const raw = key === 'mentorManual' || key === 'preparationManual'
          ? user.accessControls?.[key]
          : user.paidServices?.[key];
        const grant = normalizeManualGrant(raw);
        if (!grantedStatuses.includes(String(grant.status || ''))) continue;
        if (isTrialGrant(grant)) continue;
        const active = isGrantActive(grant, nowMs);
        grants.push({
          service: label,
          status: active ? 'active' : (grant.status === 'revoked' ? 'revoked' : 'expired'),
          source: String(grant.source || ''),
          startsAt: toIso(grant.startsAt),
          expiresAt: toIso(grant.expiresAt),
          grantedAt: toIso(grant.grantedAt),
          grantedByEmail: String(grant.grantedByEmail || ''),
          notes: String(grant.notes || ''),
        });
      }
      const sub = user.subscription || {};
      if (sub.planId && ['active', 'expired', 'cancelled'].includes(String(sub.status || ''))) {
        const expiresMs = sub.expiresAt ? new Date(sub.expiresAt).getTime() : NaN;
        const subActive = sub.status === 'active' && Number.isFinite(expiresMs) && expiresMs > nowMs;
        grants.push({
          service: 'subscription',
          status: subActive ? 'active' : 'expired',
          source: String(sub.paymentGateway || (String(sub.paymentReference || '').startsWith('admin-') ? 'admin' : 'payment')),
          startsAt: toIso(sub.startedAt),
          expiresAt: toIso(sub.expiresAt),
          grantedAt: toIso(sub.lastActivatedAt || sub.startedAt),
          grantedByEmail: '',
          notes: String(sub.planId || ''),
        });
      }
      if (!grants.length) continue;
      const hasActive = grants.some((g) => g.status === 'active');
      const latestExpiry = grants
        .map((g) => (g.expiresAt ? new Date(g.expiresAt).getTime() : 0))
        .reduce((a, b) => Math.max(a, b), 0);
      rows.push({
        id: String(user._id),
        email: user.email || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        hasActiveAccess: hasActive,
        latestExpiresAt: latestExpiry ? new Date(latestExpiry).toISOString() : null,
        grants,
      });
    }

    res.json({
      total: rows.length,
      activeCount: rows.filter((r) => r.hasActiveAccess).length,
      users: rows,
    });
  } catch (error) {
    console.error('[admin] paid-access users failed', error);
    res.status(500).json({ error: 'Could not load paid access users.' });
  }
});

app.post('/api/admin/paid-services/:userId/grant', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const selected = normalizeSelectedPaidServices(req.body?.services);
  const durationValue = Math.max(1, Number(req.body?.durationValue || 0));
  const durationUnit = parseDurationUnit(req.body?.durationUnit);
  const customExpiryRaw = String(req.body?.customExpiry || '').trim();
  const notes = String(req.body?.notes || '').trim();
  const selectedKeys = Object.entries(selected).filter(([, enabled]) => enabled).map(([k]) => k);
  if (!userId || !selectedKeys.length) {
    res.status(400).json({ error: 'userId and at least one selected service are required.' });
    return;
  }
  if (!customExpiryRaw && (!Number.isFinite(durationValue) || durationValue <= 0)) {
    res.status(400).json({ error: 'durationValue must be greater than 0 when customExpiry is not provided.' });
    return;
  }
  const user = await UserModel.findById(userId).select('role authProvider paidServices');
  if (!user || user.role === 'admin') {
    res.status(404).json({ error: 'Managed user not found.' });
    return;
  }

  const now = new Date();
  const updates = {};
  for (const key of selectedKeys) {
    const current = normalizeManualGrant(user.paidServices?.[key]);
    const activeCurrent = isGrantActive(current, now.getTime());
    const baseDate = activeCurrent && current.expiresAt ? new Date(current.expiresAt) : now;
    const expiresAt = customExpiryRaw
      ? new Date(customExpiryRaw)
      : computeExpiryFromDuration(baseDate, durationValue, durationUnit);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) {
      res.status(400).json({ error: `Invalid expiry for service ${key}.` });
      return;
    }
    const durationDays = customExpiryRaw
      ? Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)))
      : durationToDays(durationValue, durationUnit);
    updates[`paidServices.${key}`] = {
      ...current,
      status: 'active',
      startsAt: activeCurrent ? (current.startsAt || now) : now,
      expiresAt,
      durationDays,
      durationValue: customExpiryRaw ? durationDays : durationValue,
      durationUnit: customExpiryRaw ? 'days' : durationUnit,
      source: 'admin_paid_services',
      grantedAt: now,
      grantedByUserId: String(req.user?._id || ''),
      grantedByEmail: String(req.user?.email || ''),
      lastUpdatedAt: now,
      notes: notes.slice(0, 300),
    };
  }
  await UserModel.updateOne({ _id: userId }, { $set: updates }, { runValidators: true });
  await invalidateUserSubscriptionCache(userId);
  notifySubscriptionRefresh(String(userId), { reason: 'admin_paid_services_grant' });
  const fresh = await UserModel.findById(userId).select('email firstName lastName paidServices subscription').lean();
  const paidServices = resolvePaidServices(fresh, await getGlobalAccessGrantSnapshot(), Date.now());
  res.json({
    ok: true,
    user: {
      id: String(userId),
      email: fresh?.email || '',
      firstName: fresh?.firstName || '',
      lastName: fresh?.lastName || '',
      paidServices: {
        tests: accessStatusPayload(paidServices.tests),
        preparation: accessStatusPayload(paidServices.preparation),
        community: accessStatusPayload(paidServices.community),
        videos: accessStatusPayload(paidServices.videos),
      },
    },
  });
});

app.post('/api/admin/paid-services/:userId/deactivate', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const selected = normalizeSelectedPaidServices(req.body?.services);
  const selectedKeys = Object.entries(selected).filter(([, enabled]) => enabled).map(([k]) => k);
  const notes = String(req.body?.notes || '').trim();
  if (!userId || !selectedKeys.length) {
    res.status(400).json({ error: 'userId and at least one selected service are required.' });
    return;
  }
  const user = await UserModel.findById(userId).select('role authProvider paidServices');
  if (!user || user.role === 'admin') {
    res.status(404).json({ error: 'Managed user not found.' });
    return;
  }
  const now = new Date();
  const updates = {};
  for (const key of selectedKeys) {
    const current = normalizeManualGrant(user.paidServices?.[key]);
    updates[`paidServices.${key}`] = {
      ...current,
      status: 'revoked',
      source: 'admin_paid_services',
      lastUpdatedAt: now,
      grantedByUserId: String(req.user?._id || ''),
      grantedByEmail: String(req.user?.email || ''),
      notes: notes.slice(0, 300) || 'Deactivated by admin',
    };
  }
  await UserModel.updateOne({ _id: userId }, { $set: updates }, { runValidators: true });
  await invalidateUserSubscriptionCache(userId);
  notifySubscriptionRefresh(String(userId), { reason: 'admin_paid_services_deactivate' });
  res.json({ ok: true, userId });
});

app.post('/api/admin/subscriptions/:userId/update', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const planId = String(req.body?.planId || '').trim();
  const status = String(req.body?.status || '').trim().toLowerCase();
  const paymentReference = String(req.body?.paymentReference || '').trim();
  const plan = resolveSubscriptionPlan(planId);

  if (!userId || !plan || !['active', 'inactive', 'expired', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'Valid userId, planId, and status are required.' });
    return;
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + plan.expiresInDays * 24 * 60 * 60 * 1000);
  user.subscription = {
    status,
    planId: plan.id,
    billingCycle: plan.billingCycle,
    startedAt,
    expiresAt,
    paymentReference,
    lastActivatedAt: startedAt,
  };
  await user.save();

  res.json({ ok: true, userId, subscription: normalizeSubscription(user) });
});

app.get('/api/admin/global-free-access', authMiddleware, requireAdmin, async (_req, res) => {
  try {
    const globalGrants = await getGlobalAccessGrantSnapshot();
    res.json({
      ok: true,
      ...buildGlobalFreeAccessResponse(globalGrants),
    });
  } catch (error) {
    console.error('[global-free-access] status failed:', error);
    res.status(500).json({
      error: 'Could not load Global Free Access status. Please try again.',
      code: 'GLOBAL_FREE_ACCESS_STATUS_FAILED',
    });
  }
});

app.post('/api/admin/global-free-access/enable', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const resolved = await resolveGlobalGrantWindow({
      body: {
        ...req.body,
        applyToAllPremiumSurfaces: true,
        notes: req.body?.reason ?? req.body?.notes,
      },
    });
    if (resolved.error) {
      res.status(resolved.error.status).json(resolved.error.body);
      return;
    }

    const results = await upsertGlobalAccessGrants({
      types: resolved.typesToGrant,
      startsAt: resolved.startsAt,
      expiresAt: resolved.expiresAt,
      days: resolved.days,
      adminUser: req.user,
      notes: resolved.notes,
      announcement: resolved.announcement,
    });

    const globalGrants = await getGlobalAccessGrantSnapshot();
    res.json({
      ok: true,
      message: 'Global Free Access is enabled for every student.',
      ...buildGlobalFreeAccessResponse(globalGrants),
      grants: results,
    });
  } catch (error) {
    console.error('[global-free-access] enable failed:', error);
    res.status(500).json({
      error: 'Could not enable Global Free Access. Please try again.',
      code: 'GLOBAL_FREE_ACCESS_ENABLE_FAILED',
    });
  }
});

app.post('/api/admin/global-free-access/disable', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const notes = String(req.body?.notes || req.body?.reason || 'Global Free Access disabled by admin').trim().slice(0, 300);
    await revokeGlobalAccessGrants({
      types: [ACCESS_TYPES.preparation, ACCESS_TYPES.mentor],
      adminUser: req.user,
      notes,
    });
    const globalGrants = await getGlobalAccessGrantSnapshot();
    res.json({
      ok: true,
      message: 'Global Free Access disabled. Individual subscriptions resume normally.',
      ...buildGlobalFreeAccessResponse(globalGrants),
    });
  } catch (error) {
    console.error('[global-free-access] disable failed:', error);
    res.status(500).json({
      error: 'Could not disable Global Free Access. Please try again.',
      code: 'GLOBAL_FREE_ACCESS_DISABLE_FAILED',
    });
  }
});

// Legacy aliases — registered BEFORE :userId so "global" is never captured as a user id.
app.post('/api/admin/subscriptions/access/global/grant', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const resolved = await resolveGlobalGrantWindow(req);
    if (resolved.error) {
      res.status(resolved.error.status).json(resolved.error.body);
      return;
    }
    const results = await upsertGlobalAccessGrants({
      types: resolved.typesToGrant,
      startsAt: resolved.startsAt,
      expiresAt: resolved.expiresAt,
      days: resolved.days,
      adminUser: req.user,
      notes: resolved.notes,
      announcement: resolved.announcement,
    });
    res.json({
      ok: true,
      globalAccess: results.preparation || results.mentor || null,
      grants: results,
      announcement: resolved.announcement,
    });
  } catch (error) {
    console.error('[global-access] grant failed:', error);
    res.status(500).json({
      error: 'Could not enable Global Free Access. Please try again.',
      code: 'GLOBAL_FREE_ACCESS_ENABLE_FAILED',
    });
  }
});

app.post('/api/admin/subscriptions/access/global/revoke', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const accessType = parseAccessType(req.body?.accessType);
    const notes = String(req.body?.notes || '').trim();
    const revokeAll = Boolean(req.body?.revokeAll || req.body?.applyToAllPremiumSurfaces);
    const typesToRevoke = revokeAll || !accessType
      ? [ACCESS_TYPES.preparation, ACCESS_TYPES.mentor]
      : [accessType];
    if (!typesToRevoke.length) {
      res.status(400).json({
        error: 'Could not determine which Premium surfaces to revoke.',
        code: 'GLOBAL_FREE_ACCESS_INVALID_TYPE',
      });
      return;
    }
    await revokeGlobalAccessGrants({
      types: typesToRevoke,
      adminUser: req.user,
      notes,
    });
    res.json({
      ok: true,
      accessType: typesToRevoke[0],
      revoked: typesToRevoke,
      globalAccess: accessStatusPayload({ allowed: false, status: 'revoked', source: 'none' }),
    });
  } catch (error) {
    console.error('[global-access] revoke failed:', error);
    res.status(500).json({
      error: 'Could not disable Global Free Access. Please try again.',
      code: 'GLOBAL_FREE_ACCESS_DISABLE_FAILED',
    });
  }
});

app.post('/api/admin/subscriptions/access/:userId/grant', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  if (userId === 'global') {
    res.status(400).json({
      error: 'Use the Global Free Access controls to unlock Premium for all students.',
      code: 'GLOBAL_FREE_ACCESS_USE_DEDICATED_ENDPOINT',
    });
    return;
  }
  const accessType = parseAccessType(req.body?.accessType);
  const durationDays = Number(req.body?.durationDays || 0);
  const notes = String(req.body?.notes || '').trim();
  if (!userId || !accessType || !Number.isFinite(durationDays) || durationDays <= 0) {
    res.status(400).json({
      error: 'Select a student, access type, and duration in days to continue.',
      code: 'MANUAL_ACCESS_GRANT_INVALID',
    });
    return;
  }

  const user = await UserModel.findById(userId).select('subscription accessControls role authProvider email firstName lastName');
  if (!user || user.role === 'admin') {
    res.status(404).json({ error: 'Managed user not found.' });
    return;
  }

  const pathKey = accessType === ACCESS_TYPES.mentor
    ? 'accessControls.mentorManual'
    : 'accessControls.preparationManual';
  const existing = normalizeManualGrant(accessType === ACCESS_TYPES.mentor
    ? user.accessControls?.mentorManual
    : user.accessControls?.preparationManual);
  const nextGrant = buildManualGrantPayload(existing, {
    durationDays,
    adminUser: req.user,
    source: 'manual',
    notes,
  });

  await UserModel.updateOne(
    { _id: userId },
    { $set: { [pathKey]: nextGrant } },
    { runValidators: true },
  );
  await invalidateUserSubscriptionCache(userId);
  notifySubscriptionRefresh(String(userId), { reason: `admin_${accessType}_manual_grant` });

  const fresh = await UserModel.findById(userId).select('email firstName lastName subscription accessControls').lean();
  const entitlements = await resolveEntitlementsForUser(fresh);
  res.json({
    ok: true,
    user: {
      id: String(userId),
      email: fresh?.email || '',
      firstName: fresh?.firstName || '',
      lastName: fresh?.lastName || '',
      access: {
        mentor: accessStatusPayload(entitlements?.mentor),
        preparation: accessStatusPayload(entitlements?.preparation),
      },
    },
  });
});

app.post('/api/admin/subscriptions/access/:userId/revoke', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  if (userId === 'global') {
    res.status(400).json({
      error: 'Use the Global Free Access controls to disable Premium for all students.',
      code: 'GLOBAL_FREE_ACCESS_USE_DEDICATED_ENDPOINT',
    });
    return;
  }
  const accessType = parseAccessType(req.body?.accessType);
  const notes = String(req.body?.notes || '').trim();
  if (!userId || !accessType) {
    res.status(400).json({
      error: 'Select a student and access type to revoke.',
      code: 'MANUAL_ACCESS_REVOKE_INVALID',
    });
    return;
  }
  const user = await UserModel.findById(userId).select('accessControls role authProvider');
  if (!user || user.role === 'admin') {
    res.status(404).json({ error: 'Managed user not found.' });
    return;
  }
  const pathKey = accessType === ACCESS_TYPES.mentor
    ? 'accessControls.mentorManual'
    : 'accessControls.preparationManual';
  const existing = normalizeManualGrant(accessType === ACCESS_TYPES.mentor
    ? user.accessControls?.mentorManual
    : user.accessControls?.preparationManual);
  const nextGrant = buildRevokedManualGrant(existing, req.user, notes);
  await UserModel.updateOne({ _id: userId }, { $set: { [pathKey]: nextGrant } }, { runValidators: true });
  await invalidateUserSubscriptionCache(userId);
  notifySubscriptionRefresh(String(userId), { reason: `admin_${accessType}_manual_revoke` });
  res.json({ ok: true, userId, accessType, access: accessStatusPayload(nextGrant) });
});

function normalizeSubscriptionSearch(input) {
  return String(input || '').trim().toLowerCase();
}

function isStrictEmail(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

function isBlockedEmailFragmentSearch(value) {
  const normalized = normalizeSubscriptionSearch(value);
  if (!normalized) return false;
  if (normalized.startsWith('@') || normalized.startsWith('.')) return true;
  if (normalized.includes('@') && !isStrictEmail(normalized)) return true;
  if (normalized.includes('.com') && !isStrictEmail(normalized)) return true;
  if (normalized === 'gmail' || normalized === '@gmail' || normalized === '@gmail.com' || normalized === '.com') {
    return true;
  }
  return false;
}

function buildSubscriptionManagementSearchFilter(value) {
  const normalized = normalizeSubscriptionSearch(value);
  if (!normalized) return { blocked: false, filter: {} };
  if (isBlockedEmailFragmentSearch(normalized)) {
    return { blocked: true, filter: {} };
  }

  const escaped = escapeRegexLiteral(normalized, 80);
  if (!escaped) return { blocked: false, filter: {} };

  if (isStrictEmail(normalized)) {
    return {
      blocked: false,
      filter: {
        email: { $regex: `^${escaped}$`, $options: 'i' },
      },
    };
  }

  return {
    blocked: false,
    filter: {
      $or: [
        { firstName: { $regex: escaped, $options: 'i' } },
        { lastName: { $regex: escaped, $options: 'i' } },
        { displayName: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { firebaseUid: { $regex: `^${escaped}`, $options: 'i' } },
      ],
    },
  };
}

async function syncMissingFirebaseUsersToBackend() {
  if (!firebaseAdminAuth) return { synced: 0, scanned: 0 };
  const limit = 500;
  let nextPageToken = undefined;
  let synced = 0;
  let scanned = 0;
  try {
    do {
      const page = await firebaseAdminAuth.listUsers(limit, nextPageToken);
      const batch = Array.isArray(page?.users) ? page.users : [];
      scanned += batch.length;
      for (const fbUser of batch) {
        const uid = String(fbUser?.uid || '').trim();
        const email = normalizeEmail(fbUser?.email || '');
        if (!uid || !email) continue;

        const providerCandidates = Array.isArray(fbUser?.providerData) ? fbUser.providerData : [];
        const providerIdRaw = String(providerCandidates[0]?.providerId || '').trim().toLowerCase();
        const provider = providerIdRaw === 'google.com'
          ? 'google'
          : providerIdRaw === 'password'
            ? 'password'
            : 'unknown';
        const displayName = String(fbUser?.displayName || '').trim();
        const { firstName, lastName } = splitDisplayNameParts(displayName);
        const photoURL = String(fbUser?.photoURL || '').trim();
        const createdAtRaw = String(fbUser?.metadata?.creationTime || '').trim();
        const lastSignInRaw = String(fbUser?.metadata?.lastSignInTime || '').trim();
        const createdAt = createdAtRaw ? new Date(createdAtRaw) : new Date();
        const lastLoginAt = lastSignInRaw ? new Date(lastSignInRaw) : null;

        const existing = await UserModel.findOne({
          $or: [
            { firebaseUid: uid },
            { email: { $regex: `^${escapeRegexLiteral(email, 254)}$`, $options: 'i' } },
          ],
        }).select('_id email authProvider role firebaseUid firstName lastName displayName profilePhotoUrl authProviderDetail').lean();

        if (!existing) {
          const passwordHash = await hashPassword(`firebase:${uid}:${crypto.randomUUID()}`);
          await UserModel.create({
            email,
            passwordHash,
            firstName: firstName || '',
            lastName: lastName || '',
            displayName: displayName || `${firstName} ${lastName}`.trim(),
            profilePhotoUrl: photoURL,
            role: 'student',
            authProvider: 'firebase',
            authProviderDetail: normalizeAuthProviderDetail(provider),
            firebaseUid: uid,
            lastLoginAt,
            createdAt,
            preferences: defaultPreferences(),
            progress: defaultProgress(),
            platformUsage: {
              lastPlatform: 'unknown',
              lastSeenAt: lastLoginAt,
              androidLogins: 0,
              webLogins: 0,
              unknownLogins: 0,
            },
          });
          synced += 1;
          continue;
        }

        const updates = {};
        if (existing.role === 'admin') continue;
        if (String(existing.authProvider || '') !== 'firebase') updates.authProvider = 'firebase';
        if (String(existing.firebaseUid || '') !== uid) updates.firebaseUid = uid;
        if (!String(existing.authProviderDetail || '').trim()) updates.authProviderDetail = normalizeAuthProviderDetail(provider);
        if (!String(existing.firstName || '').trim() && firstName) updates.firstName = firstName;
        if (!String(existing.lastName || '').trim() && lastName) updates.lastName = lastName;
        if (!String(existing.displayName || '').trim() && displayName) updates.displayName = displayName;
        if (!String(existing.profilePhotoUrl || '').trim() && photoURL) updates.profilePhotoUrl = photoURL;
        if (!existing.lastLoginAt && lastLoginAt) updates.lastLoginAt = lastLoginAt;
        if (Object.keys(updates).length) {
          await UserModel.updateOne({ _id: existing._id }, { $set: updates }, { runValidators: true });
          synced += 1;
        }
      }
      nextPageToken = String(page?.pageToken || '').trim() || undefined;
    } while (nextPageToken);
  } catch (error) {
    console.error('[admin-user-sync] Firebase user sync failed:', error);
  }

  return { synced, scanned };
}

const ADMIN_USER_SYNC_MAX_AGE_MS = 5 * 60 * 1000;
const adminUserSyncState = {
  lastSyncedAt: 0,
  inFlight: null,
};

async function ensureCentralizedAppUsersSync(options = {}) {
  try {
    const force = Boolean(options?.force);
    if (!firebaseAdminAuth) return { synced: 0, scanned: 0, skipped: true };
    const now = Date.now();
    if (!force && adminUserSyncState.lastSyncedAt > 0 && (now - adminUserSyncState.lastSyncedAt) < ADMIN_USER_SYNC_MAX_AGE_MS) {
      return { synced: 0, scanned: 0, skipped: true };
    }
    if (adminUserSyncState.inFlight) {
      return adminUserSyncState.inFlight;
    }
    adminUserSyncState.inFlight = syncMissingFirebaseUsersToBackend()
      .then((result) => {
        adminUserSyncState.lastSyncedAt = Date.now();
        return result;
      })
      .catch((error) => {
        console.error('[admin-user-sync] ensureCentralizedAppUsersSync failed:', error);
        return { synced: 0, scanned: 0, skipped: true, error: String(error?.message || error) };
      })
      .finally(() => {
        adminUserSyncState.inFlight = null;
      });
    return adminUserSyncState.inFlight;
  } catch (error) {
    console.error('[admin-user-sync] ensureCentralizedAppUsersSync failed:', error);
    return { synced: 0, scanned: 0, skipped: true, error: String(error?.message || error) };
  }
}

function calculateRemainingDays(expiresAt, nowMs = Date.now()) {
  if (!expiresAt) return 0;
  const endMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(endMs) || endMs <= nowMs) return 0;
  return Math.max(0, Math.ceil((endMs - nowMs) / (24 * 60 * 60 * 1000)));
}

function inferServiceLifecycleStatus(detail, nowMs = Date.now()) {
  const access = detail || {};
  if (access.allowed) {
    if (access.source === 'legacy' && access.freeTrialActive) return 'free_trial';
    return 'active';
  }
  if (String(access.status || '').toLowerCase() === 'expired') return 'expired';
  if (access.expiresAt && new Date(access.expiresAt).getTime() <= nowMs) return 'expired';
  return 'inactive';
}

function inferActivatedBy(access, manualGrant, subscription, serviceKey) {
  const source = String(access?.source || '').toLowerCase();
  if (source === 'global') return 'admin';
  if (source === 'legacy') {
    const sub = mergedSubscription({ subscription });
    if (trialIsActive(sub)) return 'user';
    if (isSubscriptionActive(sub)) return 'user';
    return 'system';
  }
  if (source === 'manual') {
    const grant = normalizeManualGrant(manualGrant);
    const grantSource = String(grant?.source || '').toLowerCase();
    if (grantSource.includes('admin') || grant?.grantedByEmail) return 'admin';
    if (serviceKey === 'mentor' && grantSource === 'manual') return 'admin';
    return 'user';
  }
  return 'system';
}

function buildManagedServiceDetail({
  key,
  label,
  access,
  manualGrant,
  subscription,
  nowMs,
}) {
  const sub = mergedSubscription({ subscription });
  const trialActive = trialIsActive(sub);
  const freeTrialActive = Boolean(access?.allowed && access?.source === 'legacy' && trialActive);
  const active = Boolean(access?.allowed);
  const lifecycleStatus = inferServiceLifecycleStatus({ ...access, freeTrialActive }, nowMs);
  // An inactive module must not show another module's or a stale grant's window as if it were running.
  const showWindow = lifecycleStatus !== 'inactive';
  const expiresAt = showWindow ? (access?.expiresAt || manualGrant?.expiresAt) : null;
  return {
    key,
    label,
    active,
    status: lifecycleStatus,
    source: String(access?.source || 'none'),
    freeTrialUsed: Boolean(sub?.hasUsedTrial),
    freeTrialActive,
    paidPlanActive: active && String(access?.source || '') === 'manual',
    activatedBy: inferActivatedBy(access, manualGrant, sub, key),
    startedAt: showWindow ? toIsoOrNull(access?.startsAt || manualGrant?.startsAt) : null,
    expiresAt: toIsoOrNull(expiresAt),
    remainingDays: showWindow ? calculateRemainingDays(expiresAt, nowMs) : 0,
  };
}

function emptyAdminSubscriptionOverviewFallback(warning = 'temporary backend issue') {
  return {
    totalUsers: 0,
    activeUsers: 0,
    expiredUsers: 0,
    mentorAccess: {
      activeUsers: 0,
      inactiveUsers: 0,
      global: accessStatusPayload({ allowed: false, status: 'inactive', source: 'none' }),
    },
    preparationAccess: {
      activeUsers: 0,
      inactiveUsers: 0,
      global: accessStatusPayload({ allowed: false, status: 'inactive', source: 'none' }),
    },
    plans: Object.values(SUBSCRIPTION_PLANS || {}),
    dailyUsage: [],
    warning,
  };
}

function emptyAdminSubscriptionUsersFallback(warning = 'temporary backend issue') {
  return { users: [], warning };
}

function emptyAdminManagedUsersFallback({
  page = 1,
  pageSize = 25,
  showAll = false,
  warning = 'temporary backend issue',
} = {}) {
  return {
    users: [],
    totalMatched: 0,
    page,
    pageSize,
    totalPages: 0,
    hasMore: false,
    showAll,
    warning,
  };
}

async function fetchAdminManagedUsers({
  q,
  page,
  pageSize,
  showAll,
  forceSync = false,
  routeTag = 'subscriptions-management',
}) {
  try {
    const normalizedQuery = normalizeSubscriptionSearch(q);
    // Include every non-admin account (firebase / google / password / local legacy).
    const managedUserFilter = { role: { $ne: 'admin' } };
    const nowMs = Date.now();
    const mongoHealth = getMongoHealth();
    let degradedWarning = '';

    const globalGrants = await getGlobalAccessGrantSnapshot();
    if (forceSync) {
      const syncResult = await withAdminSubscriptionTimeout(
        `${routeTag}:firebase-sync`,
        () => ensureCentralizedAppUsersSync({ force: true }),
        ADMIN_SUBSCRIPTION_ROUTE_TIMEOUT_MS,
        { synced: 0, scanned: 0, skipped: true, timedOut: true },
      );
      if (syncResult?.timedOut) {
        degradedWarning = 'Firebase sync timed out; showing Mongo users only.';
      } else {
        console.info('[admin-subscriptions] firebase-sync', {
          synced: Number(syncResult?.synced || 0),
          scanned: Number(syncResult?.scanned || 0),
          skipped: Boolean(syncResult?.skipped),
        });
      }
    }

    const searchFilter = buildSubscriptionManagementSearchFilter(normalizedQuery);
    if (searchFilter.blocked) {
      return {
        users: [],
        totalMatched: 0,
        page,
        pageSize,
        totalPages: 0,
        hasMore: false,
        showAll,
        warning: 'Search blocked: use a full email, a name, or enable Show All Users.',
      };
    }

    const skip = Math.max(0, (page - 1) * pageSize);
    const combinedFilter = {
      ...managedUserFilter,
      ...(searchFilter.filter || {}),
    };

    const findTimeoutToken = Symbol('find-timeout');
    const countTimeoutToken = Symbol('count-timeout');

    const [usersRaw, totalRaw] = await Promise.all([
      withAdminSubscriptionTimeout(
        `${routeTag}:find-page`,
        () => UserModel.find(
          combinedFilter,
          {
            email: 1,
            firstName: 1,
            lastName: 1,
            displayName: 1,
            profilePhotoUrl: 1,
            authProvider: 1,
            authProviderDetail: 1,
            firebaseUid: 1,
            createdAt: 1,
            lastLoginAt: 1,
            platformUsage: 1,
            subscription: 1,
            accessControls: 1,
            paidServices: 1,
          },
        )
          .sort({ lastLoginAt: -1, updatedAt: -1, createdAt: -1 })
          .skip(skip)
          .limit(pageSize)
          .maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS)
          .lean(),
        ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
        findTimeoutToken,
      ),
      withAdminSubscriptionTimeout(
        `${routeTag}:count-matched`,
        () => UserModel.countDocuments(combinedFilter).maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS),
        ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
        countTimeoutToken,
      ),
    ]);

    if (usersRaw === findTimeoutToken || totalRaw === countTimeoutToken) {
      degradedWarning = degradedWarning || 'User query timed out. Retry Show All Users or narrow the search.';
      console.error('[admin-subscriptions] managed-users-timeout', {
        db: mongoHealth.dbName,
        host: mongoHealth.host,
        filter: combinedFilter,
        showAll,
        q: normalizedQuery || null,
        findTimedOut: usersRaw === findTimeoutToken,
        countTimedOut: totalRaw === countTimeoutToken,
      });
    }

    const users = usersRaw === findTimeoutToken ? [] : (usersRaw || []);
    const totalMatched = totalRaw === countTimeoutToken ? users.length : Number(totalRaw || 0);

    console.info('[admin-subscriptions] managed-users', {
      db: mongoHealth.dbName,
      host: mongoHealth.host,
      collection: UserModel.collection?.collectionName || 'users',
      filter: combinedFilter,
      showAll,
      q: normalizedQuery || null,
      page,
      pageSize,
      totalMatched,
      returned: users.length,
      warning: degradedWarning || null,
    });

    const userIds = users.map((item) => item?._id).filter(Boolean);
    const profiles = userIds.length
      ? await withAdminSubscriptionTimeout(
        `${routeTag}:community-profiles`,
        () => CommunityProfileModel.find({ userId: { $in: userIds } })
          .select('userId profilePictureUrl shareProfilePicture')
          .maxTimeMS(ADMIN_SUBSCRIPTION_MONGO_MAX_MS)
          .lean(),
        ADMIN_SUBSCRIPTION_OP_TIMEOUT_MS,
        [],
      )
      : [];
    const profileByUserId = new Map(
      (profiles || []).map((item) => [String(item.userId), item]),
    );

    const mapped = users
      .map((item) => {
        const userId = String(item._id);
        const fullName = `${item.firstName || ''} ${item.lastName || ''}`.trim();

        const entitlements = resolveUserEntitlements(item, globalGrants, nowMs);
        const paidServices = resolvePaidServices(item, globalGrants, nowMs);
        const profile = profileByUserId.get(userId);
        const sub = mergedSubscription(item);

        const mentorCard = buildManagedServiceDetail({
          key: 'mentor',
          label: 'Mentor',
          access: accessStatusPayload(entitlements?.mentor),
          manualGrant: normalizeManualGrant(item?.accessControls?.mentorManual),
          subscription: sub,
          nowMs,
        });
        const testsCard = buildManagedServiceDetail({
          key: PAID_SERVICE_TYPES.tests,
          label: 'Tests',
          access: accessStatusPayload(paidServices?.tests),
          manualGrant: normalizeManualGrant(item?.paidServices?.tests),
          subscription: sub,
          nowMs,
        });
        const preparationCard = buildManagedServiceDetail({
          key: PAID_SERVICE_TYPES.preparation,
          label: 'Preparation',
          access: accessStatusPayload(paidServices?.preparation),
          manualGrant: normalizeManualGrant(item?.paidServices?.preparation),
          subscription: sub,
          nowMs,
        });
        const communityCard = buildManagedServiceDetail({
          key: PAID_SERVICE_TYPES.community,
          label: 'Community',
          access: accessStatusPayload(paidServices?.community),
          manualGrant: normalizeManualGrant(item?.paidServices?.community),
          subscription: sub,
          nowMs,
        });
        const videosCard = buildManagedServiceDetail({
          key: PAID_SERVICE_TYPES.videos,
          label: 'Videos',
          access: accessStatusPayload(paidServices?.videos),
          manualGrant: normalizeManualGrant(item?.paidServices?.videos),
          subscription: sub,
          nowMs,
        });
        const accountStatus = [mentorCard, testsCard, preparationCard, communityCard].some((card) => card.active)
          ? 'active'
          : 'inactive';

        return {
          id: userId,
          fullName: fullName || String(item.displayName || '').trim() || 'No name',
          email: String(item.email || ''),
          profileImageUrl: String(profile?.shareProfilePicture ? (profile?.profilePictureUrl || '') : (item.profilePhotoUrl || '')),
          accountStatus,
          provider: normalizeAuthProviderDetail(item.authProviderDetail || item.authProvider),
          firebaseUid: String(item.firebaseUid || ''),
          joinedAt: toIsoOrNull(item.createdAt),
          lastLoginAt: toIsoOrNull(item.lastLoginAt),
          platformUsage: {
            lastPlatform: String(item?.platformUsage?.lastPlatform || 'unknown'),
            lastSeenAt: toIsoOrNull(item?.platformUsage?.lastSeenAt),
          },
          badges: {
            tests: testsCard.status,
            preparation: preparationCard.status,
            community: communityCard.status,
            videos: videosCard.status,
            mentor: mentorCard.status,
          },
        };
      })
      .filter(Boolean);

    return {
      users: mapped,
      totalMatched,
      page,
      pageSize,
      totalPages: totalMatched === 0 ? 0 : Math.max(1, Math.ceil(totalMatched / pageSize)),
      hasMore: skip + mapped.length < totalMatched,
      showAll,
      ...(degradedWarning ? { warning: degradedWarning } : {}),
    };
  } catch (error) {
    console.error('[admin-subscriptions] fetchAdminManagedUsers failed:', error);
    return emptyAdminManagedUsersFallback({
      page,
      pageSize,
      showAll,
      warning: `User list failed: ${String(error?.message || error || 'unknown')}`,
    });
  }
}

app.get('/api/admin/subscriptions/management/users', authMiddleware, requireAdmin, async (req, res) => {
  const routeTag = 'subscriptions-management';
  const pageSize = Math.max(10, Math.min(200, Number(req.query?.pageSize || 25) || 25));
  const page = Math.max(1, Number(req.query?.page || 1) || 1);
  const showAll = String(req.query?.showAll || '').trim().toLowerCase() === 'true';
  const guard = createAdminSubscriptionRouteGuard(
    res,
    routeTag,
    (warning) => emptyAdminManagedUsersFallback({ page, pageSize, showAll, warning }),
  );
  try {
    const q = normalizeSubscriptionSearch(req.query?.q);
    const resolvedPageSize = Math.max(
      10,
      Math.min(200, Number(req.query?.pageSize || (showAll ? 100 : 25)) || (showAll ? 100 : 25)),
    );
    const resolvedPage = Math.max(1, Number(req.query?.page || 1) || 1);
    const syncRequested = String(req.query?.sync || '').trim().toLowerCase() === 'true';
    const payload = await fetchAdminManagedUsers({
      q,
      page: resolvedPage,
      pageSize: resolvedPageSize,
      showAll,
      forceSync: syncRequested,
      routeTag,
    });
    guard.send(200, payload);
  } catch (error) {
    guard.fail(error);
  } finally {
    guard.finish();
  }
});

app.get('/api/admin/users/search', authMiddleware, requireAdmin, async (req, res) => {
  const q = normalizeSubscriptionSearch(req.query?.q);
  const pageSize = Math.max(10, Math.min(200, Number(req.query?.pageSize || 25) || 25));
  const page = Math.max(1, Number(req.query?.page || 1) || 1);
  const payload = await fetchAdminManagedUsers({
    q,
    page,
    pageSize,
    showAll: false,
    forceSync: false,
  });
  res.json(payload);
});

app.get('/api/admin/users/all', authMiddleware, requireAdmin, async (req, res) => {
  const pageSize = Math.max(10, Math.min(200, Number(req.query?.pageSize || 100) || 100));
  const page = Math.max(1, Number(req.query?.page || 1) || 1);
  const payload = await fetchAdminManagedUsers({
    q: '',
    page,
    pageSize,
    showAll: true,
    forceSync: false,
  });
  res.json(payload);
});

app.get('/api/admin/subscriptions/management/users/:userId', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  if (!userId) {
    res.status(400).json({ error: 'userId is required.' });
    return;
  }
  const user = await UserModel.findById(userId).lean();
  if (!user || user.role === 'admin') {
    res.status(404).json({ error: 'Managed user not found.' });
    return;
  }

  const profile = await CommunityProfileModel.findOne({ userId }).select('profilePictureUrl shareProfilePicture').lean();
  const nowMs = Date.now();
  const globalGrants = await getGlobalAccessGrantSnapshot();
  const sub = mergedSubscription(user);
  const normalizedSub = normalizeSubscription(user);
  await migrateSharedSubscriptionToIndependentPaidServices(UserModel, userId);
  await finalizeExpiredPaidServices(UserModel, userId);
  const freshUser = await UserModel.findById(userId).lean() || user;
  const entitlements = resolveUserEntitlements(freshUser, globalGrants, nowMs);
  const paidServices = resolvePaidServices(freshUser, globalGrants, nowMs);
  const mentorAccess = accessStatusPayload(entitlements?.mentor);
  const testsAccess = accessStatusPayload(paidServices?.tests);
  const prepAccess = accessStatusPayload(paidServices?.preparation);
  const communityAccess = accessStatusPayload(paidServices?.community);
  const videosAccess = accessStatusPayload(paidServices?.videos);
  const activeSession = freshUser?.activeSession || null;
  const activeUserAgent = String(activeSession?.userAgent || '').toLowerCase();

  const services = {
    tests: buildManagedServiceDetail({
      key: PAID_SERVICE_TYPES.tests,
      label: 'Tests Access',
      access: testsAccess,
      manualGrant: normalizeManualGrant(freshUser?.paidServices?.tests),
      subscription: sub,
      nowMs,
    }),
    preparation: buildManagedServiceDetail({
      key: PAID_SERVICE_TYPES.preparation,
      label: 'Preparation Materials Access',
      access: prepAccess,
      manualGrant: normalizeManualGrant(freshUser?.paidServices?.preparation),
      subscription: sub,
      nowMs,
    }),
    community: buildManagedServiceDetail({
      key: PAID_SERVICE_TYPES.community,
      label: 'Community Access',
      access: communityAccess,
      manualGrant: normalizeManualGrant(freshUser?.paidServices?.community),
      subscription: sub,
      nowMs,
    }),
    videos: buildManagedServiceDetail({
      key: PAID_SERVICE_TYPES.videos,
      label: 'Videos Access',
      access: videosAccess,
      manualGrant: normalizeManualGrant(freshUser?.paidServices?.videos),
      subscription: sub,
      nowMs,
    }),
    mentor: {
      ...buildManagedServiceDetail({
        key: 'mentor',
        label: 'Smart Study Mentor',
        access: mentorAccess,
        manualGrant: normalizeManualGrant(freshUser?.accessControls?.mentorManual),
        subscription: sub,
        nowMs,
      }),
      subscriptionStatus: String(normalizedSub?.status || 'inactive'),
      planId: String(normalizedSub?.planId || ''),
      billingCycle: String(normalizedSub?.billingCycle || ''),
    },
  };

  const currentPlan = resolveSubscriptionPlan(normalizedSub.planId);
  res.json({
    user: {
      id: String(freshUser._id),
      fullName: `${freshUser.firstName || ''} ${freshUser.lastName || ''}`.trim() || 'No name',
      firstName: String(freshUser.firstName || ''),
      lastName: String(freshUser.lastName || ''),
      email: String(freshUser.email || ''),
      firebaseUid: String(freshUser.firebaseUid || ''),
      joinedAt: toIsoOrNull(freshUser.createdAt),
      profileImageUrl: profile?.shareProfilePicture ? String(profile?.profilePictureUrl || '') : '',
      syncStatus: {
        firebaseLinked: Boolean(freshUser.firebaseUid),
        android: activeUserAgent.includes('android') || activeUserAgent.includes(' wv') ? 'active' : 'not_detected',
        web: activeUserAgent.includes('mozilla') || activeUserAgent.includes('chrome') ? 'active' : 'not_detected',
        lastLoginAt: toIsoOrNull(freshUser.lastLoginAt),
        provider: normalizeAuthProviderDetail(freshUser.authProviderDetail),
        platformUsage: {
          lastPlatform: String(freshUser?.platformUsage?.lastPlatform || 'unknown'),
          lastSeenAt: toIsoOrNull(freshUser?.platformUsage?.lastSeenAt),
          androidLogins: Number(freshUser?.platformUsage?.androidLogins || 0),
          webLogins: Number(freshUser?.platformUsage?.webLogins || 0),
          unknownLogins: Number(freshUser?.platformUsage?.unknownLogins || 0),
        },
      },
      mentorPlan: {
        status: String(normalizedSub.status || 'inactive'),
        planId: String(normalizedSub.planId || ''),
        planName: String(currentPlan?.name || ''),
        billingCycle: String(normalizedSub.billingCycle || ''),
        expiresAt: toIsoOrNull(normalizedSub.expiresAt),
      },
    },
    services,
    availableMentorPlans: Object.values(SUBSCRIPTION_PLANS),
  });
});

app.post('/api/admin/subscriptions/management/sync-firebase-users', authMiddleware, requireAdmin, async (_req, res) => {
  try {
    const result = await ensureCentralizedAppUsersSync({ force: true });
    res.json({ ok: true, ...result });
  } catch (error) {
    console.error('Admin Firebase user sync failed:', error);
    res.status(500).json({ error: 'Could not sync Firebase users.' });
  }
});

app.get('/api/admin/subscriptions/requests', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/subscriptions/requests/:requestId/approve', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/subscriptions/requests/:requestId/send-code', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/subscriptions/requests/:requestId/reject', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/signup-requests', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/signup-requests/:requestId/payment-proof', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/signup-requests/:requestId/approve', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/signup-requests/:requestId/send-code', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.post('/api/admin/signup-requests/:requestId/reject', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/subscriptions/requests/:requestId/payment-proof', authMiddleware, requireAdmin, respondLegacyAdminWorkflowGone);

app.get('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  const users = await UserModel.find({ role: 'student' }, {
    email: 1,
    firstName: 1,
    lastName: 1,
    authProvider: 1,
    authProviderDetail: 1,
  })
    .sort({ firstName: 1, lastName: 1, email: 1 })
    .lean();

  res.json({
    users: users.map((item) => ({
      id: String(item._id),
      email: item.email,
      firstName: item.firstName || '',
      lastName: item.lastName || '',
    })),
  });
});

app.post('/api/admin/users/create', authMiddleware, requireAdmin, async (req, res) => {
  res.status(410).json({
    error: 'Admin-created local accounts are disabled. Use Firebase signup/login from the profile page.',
  });
  return;

  const email = normalizeEmail(req.body?.email);
  const firstName = sanitizeHumanName(req.body?.firstName || '');
  const lastName = sanitizeHumanName(req.body?.lastName || '');
  const mobileNumber = normalizeMobileNumber(req.body?.mobileNumber || '');
  const password = String(req.body?.password || '');
  const planId = String(req.body?.planId || '').trim();
  const activatePlan = Boolean(req.body?.activatePlan);

  if (!email || !password || !mobileNumber) {
    res.status(400).json({ error: 'Email, mobile number, and password are required.' });
    return;
  }

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }

  if (!isValidMobileNumber(mobileNumber)) {
    res.status(400).json({ error: 'Enter a valid mobile number.' });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const [existingByEmail, existingByMobile] = await Promise.all([
    UserModel.findOne({ email }).lean(),
    findUserByMobileNumber(mobileNumber),
  ]);

  if (existingByEmail || existingByMobile) {
    const matchedBy = existingByEmail && existingByMobile
      ? 'both'
      : existingByEmail
        ? 'email'
        : 'mobile';
    res.status(409).json({ error: `Account already exists for this ${getDuplicateAccountFieldLabel(matchedBy)}.` });
    return;
  }

  let subscription = {
    status: 'inactive',
    planId: '',
    billingCycle: '',
    startedAt: null,
    expiresAt: null,
    paymentReference: '',
    lastActivatedAt: null,
  };

  if (activatePlan) {
    const plan = resolveSubscriptionPlan(planId);
    if (!plan) {
      res.status(400).json({ error: 'Valid planId is required when activatePlan is enabled.' });
      return;
    }
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + plan.expiresInDays * 24 * 60 * 60 * 1000);
    subscription = {
      status: 'active',
      planId: plan.id,
      billingCycle: plan.billingCycle,
      startedAt,
      expiresAt,
      paymentReference: `admin-created-${Date.now()}`,
      lastActivatedAt: startedAt,
    };
  }

  const passwordHash = await hashPassword(password);
  const user = await UserModel.create({
    email,
    passwordHash,
    firstName,
    lastName,
    phone: mobileNumber,
    role: 'student',
    subscription,
  });

  res.status(201).json({
    ok: true,
    user: {
      id: String(user._id),
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      mobileNumber: user.phone || '',
      subscription: {
        ...normalizeSubscription(user),
        isActive: isSubscriptionActive(normalizeSubscription(user)),
      },
    },
  });
});

app.post('/api/admin/subscriptions/assign', authMiddleware, requireAdmin, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const planId = String(req.body?.planId || '').trim();
  const status = String(req.body?.status || 'active').trim().toLowerCase();
  const paymentReference = sanitizePlainText(req.body?.paymentReference || `admin-${Date.now()}`, 120);

  if (!email || !planId) {
    res.status(400).json({ error: 'User email and planId are required.' });
    return;
  }

  const user = await UserModel.findOne({ email });
  if (!user) {
    res.status(404).json({ error: 'User not found for provided email.' });
    return;
  }

  const plan = resolveSubscriptionPlan(planId);
  if (!plan) {
    res.status(400).json({ error: 'Invalid planId provided.' });
    return;
  }

  if (!['active', 'inactive', 'expired', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'status must be active, inactive, expired, or cancelled.' });
    return;
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + plan.expiresInDays * 24 * 60 * 60 * 1000);
  user.subscription = {
    status,
    planId: plan.id,
    billingCycle: plan.billingCycle,
    startedAt,
    expiresAt,
    paymentReference,
    lastActivatedAt: startedAt,
  };
  await user.save();

  res.json({
    ok: true,
    userId: String(user._id),
    email: user.email,
    subscription: {
      ...normalizeSubscription(user),
      isActive: isSubscriptionActive(normalizeSubscription(user)),
      planName: plan.name,
      dailyAiLimit: plan.dailyAiLimit,
    },
  });
});

app.delete('/api/admin/users/:userId', authMiddleware, requireAdmin, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  if (!userId) {
    res.status(400).json({ error: 'User id is required.' });
    return;
  }

  if (String(req.user._id) === userId) {
    res.status(400).json({ error: 'You cannot delete your own admin account.' });
    return;
  }

  const user = await UserModel.findById(userId).lean();
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  await Promise.all([
    UserModel.findByIdAndDelete(userId),
    AttemptModel.deleteMany({ userId }),
    TestSessionModel.deleteMany({ userId }),
    AIUsageModel.deleteMany({ userId }),
  ]);

  res.json({ ok: true, removedUserId: userId });
});

const adminMcqStructureCache = new Map();
const ADMIN_MCQ_STRUCTURE_TTL_MS = 60_000;

function adminMcqStructureCacheId(subject) {
  return subject || 'all';
}

async function invalidateAdminMcqReadCaches() {
  adminMcqStructureCache.clear();
  await Promise.all([
    cacheDel(cacheKey('mcqs:counts:v1')),
    cacheDel(cacheKey('admin:mcq-structure:all')),
  ]);
}

app.get('/api/admin/mcq-bank/structure', authMiddleware, requireAdmin, async (req, res) => {
  const subject = canonicalizeSubject(req.query.subject || '');
  const cacheId = adminMcqStructureCacheId(subject);
  const memo = adminMcqStructureCache.get(cacheId);
  if (memo && Date.now() - memo.at < ADMIN_MCQ_STRUCTURE_TTL_MS) {
    res.json(memo.payload);
    return;
  }
  if (!subject) {
    const cached = await cacheGetJson(cacheKey('admin:mcq-structure:all'));
    if (cached && Array.isArray(cached.structure)) {
      adminMcqStructureCache.set(cacheId, { at: Date.now(), payload: cached });
      res.json(cached);
      return;
    }
  }
  const subjectClause = buildAdminMcqSubjectClause(subject);
  const filter = subjectClause || {};

  const rows = await MCQModel.aggregate([
    { $match: filter },
    {
      $project: {
        normalizedSubject: { $ifNull: ['$subject', '$subject_id'] },
        normalizedPart: { $ifNull: ['$part', '$part_id'] },
        normalizedChapter: { $ifNull: ['$chapter', '$chapter_id'] },
        normalizedSection: {
          $ifNull: [
            '$section',
            {
              $ifNull: [
                '$section_id',
                {
                  $ifNull: ['$topic', '$topic_id'],
                },
              ],
            },
          ],
        },
      },
    },
    {
      $group: {
        _id: {
          subject: '$normalizedSubject',
          part: '$normalizedPart',
          chapter: '$normalizedChapter',
          section: '$normalizedSection',
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.subject': 1, '_id.part': 1, '_id.chapter': 1, '_id.section': 1 } },
  ]);

  const payload = {
    structure: rows.map((item) => ({
      subject: canonicalizeSubject(item._id?.subject || ''),
      part: String(item._id?.part || ''),
      chapter: String(item._id?.chapter || ''),
      section: String(item._id?.section || ''),
      count: Number(item.count || 0),
    })),
  };
  adminMcqStructureCache.set(cacheId, { at: Date.now(), payload });
  if (!subject) {
    void cacheSetJson(cacheKey('admin:mcq-structure:all'), payload, 60);
  }
  res.json(payload);
});

app.get('/api/admin/mcqs', authMiddleware, requireAdmin, async (req, res) => {
  const subject = canonicalizeSubject(req.query.subject || '');
  const part = String(req.query.part || '').trim().toLowerCase();
  const chapter = String(req.query.chapter || '').trim();
  const section = String(req.query.section || '').trim();
  const topic = String(req.query.topic || '').trim();
  const difficulty = String(req.query.difficulty || '').trim();
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 200, maxLimit: 500 });

  const clauses = [];
  const subjectClause = buildAdminMcqSubjectClause(subject);
  if (subjectClause) clauses.push(subjectClause);

  if (part && isPartSelectionRequiredSubject(subject)) {
    const partClause = buildAdminMcqPartClause(part);
    if (partClause) clauses.push(partClause);
  }

  const chapterClause = buildAdminMcqChapterClause(chapter);
  if (chapterClause) clauses.push(chapterClause);

  const sectionClause = buildAdminMcqSectionClause(section);
  if (sectionClause) clauses.push(sectionClause);

  const topicClause = buildAdminMcqTopicClause(topic);
  if (topicClause) clauses.push(topicClause);

  if (difficulty) clauses.push({ difficulty });

  const filter = buildAdminMcqFilterFromClauses(clauses);

  const mcqs = await MCQModel.find(filter)
    .select(MCQ_SELECT)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.json({
    page,
    limit,
    mcqs: mcqs.map((item) => serializeMcq(item)),
  });
});

app.post('/api/admin/mcqs/bulk-delete', authMiddleware, requireAdmin, async (req, res) => {
  const mode = String(req.body?.mode || '').trim().toLowerCase();
  const subject = String(req.body?.subject || '').trim().toLowerCase();
  const part = String(req.body?.part || '').trim().toLowerCase();
  const chapter = String(req.body?.chapter || '').trim();
  const sectionOrTopic = String(req.body?.sectionOrTopic || '').trim();

  if (!['all', 'subject', 'chapter', 'section-topic'].includes(mode)) {
    res.status(400).json({ error: 'mode must be one of: all, subject, chapter, section-topic.' });
    return;
  }

  if (part && part !== 'part1' && part !== 'part2') {
    res.status(400).json({ error: 'part must be one of: part1, part2, or empty.' });
    return;
  }

  const clauses = [];

  if (mode === 'subject') {
    if (!subject) {
      res.status(400).json({ error: 'subject is required for subject deletion.' });
      return;
    }
    const subjectClause = buildAdminMcqSubjectClause(subject);
    if (subjectClause) clauses.push(subjectClause);
    if (part) {
      const partClause = buildAdminMcqPartClause(part);
      if (partClause) clauses.push(partClause);
    }
  }

  if (mode === 'chapter') {
    if (!subject || !chapter) {
      res.status(400).json({ error: 'subject and chapter are required for chapter deletion.' });
      return;
    }
    const subjectClause = buildAdminMcqSubjectClause(subject);
    if (subjectClause) clauses.push(subjectClause);
    if (part) {
      const partClause = buildAdminMcqPartClause(part);
      if (partClause) clauses.push(partClause);
    }
    const chapterClause = buildAdminMcqChapterClause(chapter);
    if (chapterClause) clauses.push(chapterClause);
  }

  if (mode === 'section-topic') {
    if (!subject || !sectionOrTopic) {
      res.status(400).json({ error: 'subject and section/topic are required for section/topic deletion.' });
      return;
    }
    const subjectClause = buildAdminMcqSubjectClause(subject);
    if (subjectClause) clauses.push(subjectClause);
    if (part) {
      const partClause = buildAdminMcqPartClause(part);
      if (partClause) clauses.push(partClause);
    }
    if (chapter) {
      const chapterClause = buildAdminMcqChapterClause(chapter);
      if (chapterClause) clauses.push(chapterClause);
    }

    const sectionClause = buildAdminMcqSectionClause(sectionOrTopic);
    if (sectionClause) clauses.push(sectionClause);
  }

  const filter = buildAdminMcqFilterFromClauses(clauses);

  const result = await MCQModel.deleteMany(filter);

  broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'bulk-delete' } });

  res.json({
    ok: true,
    mode,
    removed: result.deletedCount || 0,
  });
});

app.delete('/api/admin/mcqs/purge-all', authMiddleware, requireAdmin, async (_req, res) => {
  const [mcqResult, sessionResult, attemptResult] = await Promise.all([
    MCQModel.deleteMany({}),
    TestSessionModel.deleteMany({}),
    AttemptModel.deleteMany({}),
  ]);

  broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'purge-all' } });

  res.json({
    ok: true,
    removed: {
      mcqs: mcqResult.deletedCount || 0,
      sessions: sessionResult.deletedCount || 0,
      attempts: attemptResult.deletedCount || 0,
    },
  });
});

async function parseMcqsFromSourceText(sourceText) {
  const text = String(sourceText || '').trim();
  if (!text) {
    return { parsed: [], errors: ['No readable content found to parse.'] };
  }

  const aiResult = await withRetries(async () => {
    const result = await parseBulkMcqsWithAi(text);
    if (!Array.isArray(result?.parsed) || result.parsed.length === 0) {
      throw new Error(result?.errors?.[0] || 'No MCQs were extracted from this document.');
    }
    return result;
  }, AI_PARSE_MAX_RETRIES, AI_PARSE_RETRY_BASE_DELAY_MS);

  const parsed = Array.isArray(aiResult.parsed) ? aiResult.parsed.slice(0, BULK_PARSE_LIMIT) : [];
  const errors = Array.isArray(aiResult.errors) ? [...aiResult.errors] : [];
  if ((aiResult.parsed?.length || 0) > BULK_PARSE_LIMIT && !errors.some((item) => /first 15 mcqs/i.test(String(item)))) {
    errors.unshift(`Only the first ${BULK_PARSE_LIMIT} MCQs were kept from this import.`);
  }

  if (!parsed.length) {
    return {
      parsed: [],
      errors: errors.length ? errors : ['No valid MCQs were extracted after retries.'],
    };
  }

  return { parsed, errors };
}

function normalizeMcqDedupText(value) {
  return flattenRichMcqTextForMatch(value)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildTextTokenSet(value) {
  const normalized = normalizeMcqDedupText(value);
  if (!normalized) return new Set();
  return new Set(normalized.split(' ').filter((item) => item.length > 1));
}

function jaccardSimilarity(a, b) {
  if (!(a instanceof Set) || !(b instanceof Set) || (!a.size && !b.size)) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function buildMcqSignature(question, options) {
  const normalizedQuestion = normalizeMcqDedupText(question);
  const normalizedOptions = (Array.isArray(options) ? options : [])
    .slice(0, 4)
    .map((item) => normalizeMcqDedupText(item));
  return `${normalizedQuestion}||${normalizedOptions.join('||')}`;
}

function validateGeneratedMcqStructure(candidate, requestedDifficulty = 'Medium') {
  const question = normalizeRichMcqText(String(candidate?.question || ''));
  const options = parseOptionsFromUnknown(candidate?.options)
    .slice(0, 4)
    .map((item) => normalizeRichMcqText(String(item || '')))
    .filter(Boolean);

  if (!question) {
    return { valid: false, reason: 'Question text is missing.', mcq: null };
  }

  if (options.length !== 4) {
    return { valid: false, reason: `Expected exactly 4 options (A-D), got ${options.length}.`, mcq: null };
  }

  const distinctOptions = new Set(options.map((item) => normalizeMcqDedupText(item))).size;
  if (distinctOptions !== 4) {
    return { valid: false, reason: 'Options must be distinct. Duplicate options were generated.', mcq: null };
  }

  const answer = resolveAnswerToOption(candidate?.answer, options);
  const normalizedAnswer = options.find((item) => flattenRichMcqTextForMatch(item) === flattenRichMcqTextForMatch(answer || '')) || '';
  if (!normalizedAnswer) {
    return { valid: false, reason: 'Correct answer does not match options A-D.', mcq: null };
  }

  const explanation = normalizeRichMcqText(String(candidate?.explanation || ''));
  if (!explanation) {
    return { valid: false, reason: 'Explanation is missing.', mcq: null };
  }

  return {
    valid: true,
    reason: '',
    mcq: {
      question,
      options,
      answer: normalizedAnswer,
      explanation,
      difficulty: normalizeDifficulty(String(candidate?.difficulty || requestedDifficulty || 'Medium')),
    },
  };
}

function buildMcqDuplicateFingerprint(row, index = 0) {
  const question = String(row?.question || '').trim();
  const options = (Array.isArray(row?.options) ? row.options : []).slice(0, 4).map((item) => String(item || '').trim());
  const contentFingerprint = String(row?.contentFingerprint || buildMcqContentFingerprint({ question, options }) || '').trim();
  return {
    id: String(row?.externalId || row?._id || row?.id || `ref-${index + 1}`),
    externalId: String(row?.externalId || '').trim(),
    contentFingerprint,
    signature: buildMcqSignature(question, options),
    question,
    options,
    questionTokens: buildTextTokenSet(question),
    optionsTokens: buildTextTokenSet(options.join(' ')),
  };
}

function detectDuplicateGeneratedMcq(candidate, existingFingerprints) {
  const candidateFingerprint = buildMcqDuplicateFingerprint(candidate);
  if (!candidateFingerprint.signature) {
    return { duplicate: true, reason: 'Generated MCQ is empty after normalization.', similarity: 1, matchedId: '' };
  }

  for (const existing of existingFingerprints) {
    if (existing.contentFingerprint && candidateFingerprint.contentFingerprint && existing.contentFingerprint === candidateFingerprint.contentFingerprint) {
      return {
        duplicate: true,
        reason: `Duplicate of existing MCQ ${existing.id} (content fingerprint match).`,
        similarity: 1,
        matchedId: existing.id,
      };
    }

    if (existing.signature && existing.signature === candidateFingerprint.signature) {
      return { duplicate: true, reason: `Duplicate of existing MCQ ${existing.id} (exact normalized match).`, similarity: 1, matchedId: existing.id };
    }

    const questionSimilarity = jaccardSimilarity(candidateFingerprint.questionTokens, existing.questionTokens);
    const optionsSimilarity = jaccardSimilarity(candidateFingerprint.optionsTokens, existing.optionsTokens);
    const combinedSimilarity = (questionSimilarity * 0.7) + (optionsSimilarity * 0.3);
    const highlySimilar = combinedSimilarity >= AI_SINGLE_MCQ_SIMILARITY_THRESHOLD
      || (questionSimilarity >= 0.92 && optionsSimilarity >= 0.7);

    if (highlySimilar) {
      return {
        duplicate: true,
        reason: `Too similar to existing MCQ ${existing.id} (similarity ${(combinedSimilarity * 100).toFixed(1)}%).`,
        similarity: combinedSimilarity,
        matchedId: existing.id,
      };
    }
  }

  return { duplicate: false, reason: '', similarity: 0, matchedId: '' };
}

function buildExistingMcqReferenceForPrompt(existingRows) {
  const lines = (Array.isArray(existingRows) ? existingRows : []).map((row, index) => {
    const externalId = String(row?.externalId || '').trim();
    const contentFingerprint = String(row?.contentFingerprint || buildMcqContentFingerprint({ question: row?.question || '', options: row?.options || [] }) || '').trim();
    const question = normalizeRichMcqText(row?.question || '').slice(0, 260);
    const options = (Array.isArray(row?.options) ? row.options : [])
      .slice(0, 4)
      .map((item) => normalizeRichMcqText(item || '').slice(0, 160));
    return [
      `#${index + 1}`,
      externalId ? `ID: ${externalId}` : '',
      contentFingerprint ? `FP: ${contentFingerprint}` : '',
      `Q: ${question}`,
      `A: ${options[0] || ''}`,
      `B: ${options[1] || ''}`,
      `C: ${options[2] || ''}`,
      `D: ${options[3] || ''}`,
    ].join('\n');
  });

  const joined = lines.join('\n\n');
  return joined.length > AI_SINGLE_MCQ_REFERENCE_MAX_TEXT
    ? joined.slice(0, AI_SINGLE_MCQ_REFERENCE_MAX_TEXT)
    : joined;
}

async function fetchExistingMcqsForHierarchy(hierarchy) {
  const normalizedHierarchy = normalizeParsedHierarchyContext(hierarchy || {});
  const subject = normalizeSubjectKey(normalizedHierarchy.subject || '');
  if (!subject) return [];

  const filter = { subject };
  const isFlatTopicSubject = MCQ_FLAT_TOPIC_SUBJECTS.has(subject);
  const requiresPartSelection = !isFlatTopicSubject && isPartSelectionRequiredSubject(subject);

  if (requiresPartSelection && normalizedHierarchy.part) {
    filter.part = normalizedHierarchy.part;
  }

  if (!isFlatTopicSubject && normalizedHierarchy.chapter) {
    const escapedChapter = normalizedHierarchy.chapter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.chapter = { $regex: `^${escapedChapter}$`, $options: 'i' };
  }

  const sectionOrTopic = String(normalizedHierarchy.section || normalizedHierarchy.topic || '').trim();
  if (sectionOrTopic) {
    const escaped = sectionOrTopic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { section: { $regex: `^${escaped}$`, $options: 'i' } },
      { topic: { $regex: `^${escaped}$`, $options: 'i' } },
    ];
  }

  return MCQModel.find(filter)
    .select({ _id: 1, externalId: 1, contentFingerprint: 1, question: 1, options: 1 })
    .lean();
}

async function generateSingleMcqWithAi({
  sourceText,
  imageDataUrl,
  instructions,
  difficulty,
  requestedCount = 1,
  hierarchy,
  existingMcqs = [],
}) {
  const openAiContext = await getOpenAiClientContext();
  const aiClient = openAiContext.client;
  const aiModel = String(openAiContext.model || AI_PARSE_DEFAULT_MODEL).trim() || AI_PARSE_DEFAULT_MODEL;

  if (!aiClient) {
    return { mcq: null, errors: ['OpenAI API is not configured for AI generation. Set OPENAI_API_KEY to continue.'] };
  }

  const requestedDifficulty = normalizeDifficulty(difficulty || 'Medium');
  const userInstructions = String(instructions || '').trim();
  const safeSourceText = String(sourceText || '').trim();
  const safeImageDataUrl = String(imageDataUrl || '').trim();

  const baseHierarchy = normalizeParsedHierarchyContext(hierarchy || {});
  const existingRows = Array.isArray(existingMcqs) ? existingMcqs : [];
  const existingFingerprints = existingRows.map((row, index) => buildMcqDuplicateFingerprint(row, index));
  const existingReference = buildExistingMcqReferenceForPrompt(existingRows);
  const generatedSignatures = new Set();
  const regenerationErrors = [];
  const safeRequestedCount = clamp(Number(requestedCount || 1), 1, 15);

  for (let generationAttempt = 1; generationAttempt <= AI_SINGLE_MCQ_MAX_REGENERATIONS; generationAttempt += 1) {
    const rejectionHint = regenerationErrors.length
      ? `Previous attempt was rejected: ${regenerationErrors[regenerationErrors.length - 1]}`
      : '';

    const runCompletion = async () => {
      const subjectLine = String(baseHierarchy.subject || '').trim() || 'Intelligence';
      const chapterLine = String(baseHierarchy.chapter || baseHierarchy.part || '').trim() || 'Critical Thinking';
      const sectionLine = String(baseHierarchy.section || baseHierarchy.topic || '').trim() || 'Problem Solving';
      const sourceTextReference = safeSourceText
        ? safeSourceText.slice(0, AI_PARSE_MAX_INPUT_CHARS)
        : (safeImageDataUrl ? '[image-uploaded-source]' : '[none]');
      const seenMcqsReference = existingReference || '[none]';

      const generationCommand = [
        'You are an expert MCQ examiner and test designer for competitive exams like NUST NET.',
        '',
        'Your task is to generate HIGH-QUALITY, EXAM-LEVEL MCQs that test deep understanding, not memorization.',
        '',
        '----------------------------------------',
        'CONTEXT:',
        `Subject: ${subjectLine}`,
        `Chapter: ${chapterLine}`,
        `Section/Topic: ${sectionLine}`,
        `Difficulty Level: ${requestedDifficulty}`,
        '',
        'Additional Instructions:',
        userInstructions || '[none]',
        '',
        'Source Content (if any):',
        sourceTextReference,
        '',
        'Previously seen MCQs (do not repeat):',
        seenMcqsReference,
        '',
        '----------------------------------------',
        'OBJECTIVE:',
        '',
        `Generate ${safeRequestedCount} MCQ(s) based on the above context.`,
        '',
        'If no source content is provided, intelligently generate MCQs using your own knowledge of the subject, chapter, and topic.',
        '',
        '----------------------------------------',
        'STRICT RULES (VERY IMPORTANT):',
        '',
        '1. Each MCQ must include:',
        '   - A clear, well-structured QUESTION',
        '   - EXACTLY 4 OPTIONS (A, B, C, D)',
        '   - ONLY ONE correct answer',
        '   - A clear and logical EXPLANATION',
        '',
        '2. QUALITY REQUIREMENTS:',
        '   - Questions must test CONCEPTUAL understanding',
        '   - Avoid trivial or definition-based questions',
        '   - Make options realistic and confusing (distractors must be strong)',
        '   - Avoid obvious wrong answers',
        '   - Avoid repetition of patterns',
        '   - Use exam-style wording (like real NET papers)',
        '',
        '3. DIFFICULTY CONTROL:',
        '   - EASY -> basic concept clarity',
        '   - MEDIUM -> application-based',
        '   - HARD -> multi-step reasoning or tricky logic',
        '',
        '4. UNIQUENESS:',
        '   - Do NOT repeat previously seen MCQs',
        '   - Do NOT rephrase common textbook questions',
        '   - Ensure each MCQ is UNIQUE',
        '',
        '5. STRUCTURE:',
        '   - Keep language clean and precise',
        '   - No unnecessary text',
        '   - No formatting errors',
        '',
        '----------------------------------------',
        'SPECIAL RULES (IMPORTANT FOR QUALITY):',
        '',
        '- If topic is Mathematics:',
        '  include calculations, expressions, or logic-based solving',
        '  avoid overly simple arithmetic',
        '',
        '- If topic is Intelligence / Logical Reasoning:',
        '  ensure logical consistency',
        '  conclusions must be separate and clear',
        '',
        '- If topic is English:',
        '  ensure grammar accuracy',
        '  avoid ambiguous answers',
        '',
        '----------------------------------------',
        'NEVER DO:',
        '',
        '- Do NOT generate less than 4 options',
        '- Do NOT generate multiple correct answers',
        '- Do NOT leave any field empty',
        '- Do NOT generate vague or incomplete explanations',
        '- Do NOT copy from source text directly',
        '',
        '----------------------------------------',
        'SELF-CHECK (VERY IMPORTANT):',
        '',
        'Before returning the answer, internally verify:',
        '',
        'Does each MCQ have exactly 4 options?',
        'Is only ONE option correct?',
        'Are options meaningful and non-repetitive?',
        'Is explanation logically correct?',
        'Is question aligned with difficulty level?',
        '',
        'If ANY check fails -> FIX the MCQ before returning.',
        '',
        '----------------------------------------',
        'OUTPUT FORMAT (STRICT JSON):',
        '',
        'Return ONLY valid JSON (no extra text):',
        '[',
        '  {',
        '    "question": "",',
        '    "options": {',
        '      "A": "",',
        '      "B": "",',
        '      "C": "",',
        '      "D": ""',
        '    },',
        '    "correct_answer": "A/B/C/D",',
        '    "explanation": "",',
        `    "difficulty": "${requestedDifficulty}"`,
        '  }',
        ']',
        '',
        '----------------------------------------',
        '',
        'Generate now.',
      ].join('\n');

      const userContent = [generationCommand, rejectionHint]
        .filter(Boolean)
        .join('\n\n');

      const messagePayload = safeImageDataUrl
        ? [
          {
            role: 'user',
            content: [
              { type: 'text', text: userContent || 'Generate one MCQ from this image.' },
              { type: 'image_url', image_url: { url: safeImageDataUrl } },
            ],
          },
        ]
        : [
          {
            role: 'user',
            content: userContent,
          },
        ];

      const completion = await aiClient.chat.completions.create({
        model: aiModel,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'Follow the provided NUST NET command and constraints exactly for content style and logic.',
              'Return valid JSON only.',
              'Generate exactly ONE MCQ using this schema:',
              '{"mcq":{"question":"...","options":["A option","B option","C option","D option"],"correctAnswer":"A|B|C|D|option text","explanation":"...","difficulty":"Easy|Medium|Hard"},"errors":["..."]}',
              'Rules:',
              '- Return exactly 4 DISTINCT options in A-D order.',
              '- Ensure exactly one correct answer.',
              '- Explanation is required and must be non-empty.',
              '- Keep explanation concise (one logical step).',
              '- Keep output concise and educational.',
              '- The MCQ must be completely NEW and unique versus every Existing MCQ reference.',
              '- Do not match or closely resemble any provided Existing MCQ (stem, wording pattern, options, or concept framing).',
              '- Never add markdown code fences.',
            ].join('\n'),
          },
          ...messagePayload,
        ],
      });

      const raw = completion.choices?.[0]?.message?.content || '';
      const parsedJson = extractJsonObject(raw);
      const row = parsedJson?.mcq
        || (Array.isArray(parsedJson?.mcqs) ? parsedJson.mcqs[0] : null)
        || (parsedJson?.question ? parsedJson : null);
      const normalized = normalizeAiParsedRows(row ? [row] : [], baseHierarchy, 'ai-generate', { minimumOptions: 4 });
      const extraErrors = Array.isArray(parsedJson?.errors)
        ? parsedJson.errors.map((item) => String(item || '').trim()).filter(Boolean)
        : [];

      if (!normalized.parsed.length) {
        throw new Error(normalized.errors[0] || extraErrors[0] || 'AI could not generate a valid MCQ.');
      }

      const first = normalized.parsed[0];
      return {
        mcq: {
          question: first.question,
          options: (first.options || []).slice(0, 4),
          answer: first.answer,
          explanation: first.tip || '',
          difficulty: normalizeDifficulty(first.difficulty || requestedDifficulty),
        },
        errors: [...normalized.errors, ...extraErrors],
      };
    };

    let generatedResult = null;
    try {
      generatedResult = await withRetries(runCompletion, 2, AI_PARSE_RETRY_BASE_DELAY_MS);
    } catch (error) {
      regenerationErrors.push(`Attempt ${generationAttempt}: ${error instanceof Error ? error.message : 'AI generation failed.'}`);
      continue;
    }

    const candidate = generatedResult?.mcq;
    if (!candidate) {
      regenerationErrors.push(`Attempt ${generationAttempt}: generated MCQ payload was empty.`);
      continue;
    }

    const structureValidation = validateGeneratedMcqStructure(candidate, requestedDifficulty);
    if (!structureValidation.valid || !structureValidation.mcq) {
      regenerationErrors.push(`Attempt ${generationAttempt}: ${structureValidation.reason}`);
      continue;
    }

    const normalizedCandidate = structureValidation.mcq;

    const signature = buildMcqSignature(normalizedCandidate.question, normalizedCandidate.options);
    if (generatedSignatures.has(signature)) {
      regenerationErrors.push(`Attempt ${generationAttempt}: AI repeated a previous generated MCQ.`);
      continue;
    }
    generatedSignatures.add(signature);

    const duplicateResult = detectDuplicateGeneratedMcq(normalizedCandidate, existingFingerprints);
    if (duplicateResult.duplicate) {
      regenerationErrors.push(`Attempt ${generationAttempt}: ${duplicateResult.reason}`);
      continue;
    }

    return {
      mcq: normalizedCandidate,
      errors: [...(generatedResult.errors || []), ...regenerationErrors],
    };
  }

  return {
    mcq: null,
    errors: regenerationErrors.length
      ? [`Could not generate a unique MCQ after ${AI_SINGLE_MCQ_MAX_REGENERATIONS} attempt(s).`, ...regenerationErrors]
      : ['Could not generate a unique MCQ.'],
  };
}

async function generateMultipleMcqsWithAi({
  sourceText,
  imageDataUrl,
  instructions,
  difficulty,
  hierarchy,
  existingMcqs = [],
  count = AI_MULTI_MCQ_GENERATION_COUNT,
}) {
  const targetCount = clamp(Number(count || AI_MULTI_MCQ_GENERATION_COUNT), 1, 15);
  const generated = [];
  const errors = [];
  const comparisonPool = Array.isArray(existingMcqs) ? [...existingMcqs] : [];

  for (let index = 0; index < targetCount; index += 1) {
    let accepted = false;
    for (let slotAttempt = 1; slotAttempt <= AI_MULTI_SINGLE_SLOT_RETRIES; slotAttempt += 1) {
      const result = await generateSingleMcqWithAi({
        sourceText,
        imageDataUrl,
        instructions,
        difficulty,
        requestedCount: targetCount,
        hierarchy,
        existingMcqs: comparisonPool,
      });

      if (!result?.mcq) {
        if (Array.isArray(result?.errors) && result.errors.length) {
          errors.push(...result.errors.map((item) => `MCQ #${index + 1} retry ${slotAttempt}: ${item}`));
        }
        continue;
      }

      generated.push(result.mcq);
      if (Array.isArray(result.errors) && result.errors.length) {
        errors.push(...result.errors);
      }

      comparisonPool.push({
        _id: `generated-${index + 1}`,
        question: result.mcq.question,
        options: result.mcq.options,
      });
      accepted = true;
      break;
    }

    if (!accepted) {
      errors.push(`Failed to generate a valid MCQ for slot #${index + 1} after ${AI_MULTI_SINGLE_SLOT_RETRIES} retry cycle(s).`);
    }
  }

  return {
    mcqs: generated,
    generatedCount: generated.length,
    errors,
  };
}

async function extractTextFromImageForMcqGeneration({ imageDataUrl, instructions, hierarchy }) {
  const safeImageDataUrl = String(imageDataUrl || '').trim();
  if (!safeImageDataUrl) return '';

  try {
    const openAiContext = await getOpenAiClientContext();
    const aiClient = openAiContext.client;
    const aiModel = String(openAiContext.model || AI_PARSE_DEFAULT_MODEL).trim() || AI_PARSE_DEFAULT_MODEL;
    if (!aiClient) return '';

    const hierarchyContext = normalizeParsedHierarchyContext(hierarchy || {});
    const prompt = [
      'Extract readable educational text from this image for MCQ generation.',
      'Return plain text only. No markdown. No JSON.',
      'If little or no text is readable, return an empty string.',
      `Subject: ${hierarchyContext.subject || ''}`,
      `Chapter: ${hierarchyContext.chapter || ''}`,
      `Section: ${hierarchyContext.section || ''}`,
      `Topic: ${hierarchyContext.topic || ''}`,
      instructions ? `Instructions: ${String(instructions || '').trim()}` : '',
    ].filter(Boolean).join('\n');

    const completion = await aiClient.chat.completions.create({
      model: aiModel,
      temperature: 0,
      max_tokens: 700,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: safeImageDataUrl } },
          ],
        },
      ],
    });

    return String(completion.choices?.[0]?.message?.content || '').trim();
  } catch (error) {
    console.warn('AI image text extraction skipped:', error?.message || error);
    return '';
  }
}

app.post('/api/ai/parse-mcqs', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  try {
    const sourceType = String(req.body?.sourceType || 'file').trim().toLowerCase();
    let sourceText = '';

    if (sourceType === 'file') {
      const upload = req.file;
      if (!upload?.buffer?.length) {
        res.status(400).json({ parsed: [], errors: ['Upload a PDF, DOC, DOCX, or TXT file before running AI analysis.'] });
        return;
      }

      const filePayload = {
        name: String(upload.originalname || 'upload.bin').trim(),
        mimeType: String(upload.mimetype || 'application/octet-stream').toLowerCase().trim(),
        size: Number(upload.size || upload.buffer.length || 0),
        dataUrl: `data:${String(upload.mimetype || 'application/octet-stream').toLowerCase()};base64,${upload.buffer.toString('base64')}`,
      };

      sourceText = await extractTextFromUpload(filePayload);
    } else {
      sourceText = String(req.body?.rawText || '').trim();
    }

    const result = await parseMcqsFromSourceText(sourceText);
    res.json(result);
  } catch (error) {
    console.error('AI MCQ parse failed:', error);
    res.status(400).json({
      parsed: [],
      errors: [error instanceof Error ? error.message : 'Could not parse content via AI.'],
    });
  }
});

app.get('/api/admin/ai-generate-mcq', authMiddleware, requireAdmin, (_req, res) => {
  res.setHeader('Allow', 'POST');
  res.status(405).json({
    error: 'Method not allowed for /api/admin/ai-generate-mcq. Use POST with JSON body (text mode) or multipart/form-data (file mode).',
  });
});

app.get('/api/admin/mcq-prompts/:subject', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const subject = normalizeSubjectKey(String(req.params?.subject || '').trim().toLowerCase());
    if (!subject) {
      res.status(400).json({ error: 'Missing subject.' });
      return;
    }

    const promptTemplate = await loadBasePromptForSubject(subject);
    res.json({
      ok: true,
      subject,
      promptFile: promptTemplate.fileName,
      promptLength: promptTemplate.text.length,
      preview: promptTemplate.text.slice(0, 240),
    });
  } catch (error) {
    res.status(400).json({
      ok: false,
      error: error instanceof Error ? error.message : 'Could not load prompt template.',
    });
  }
});

async function handleGenerateMcqs(req, res) {
  try {
    const sourceTypeRaw = String(req.body?.sourceType || '').trim().toLowerCase();
    const upload = req.file;
    const rawText = String(req.body?.rawText || '').trim();
    const instructions = String(req.body?.instructions || '').trim();
    const difficulty = normalizeDifficulty(String(req.body?.difficulty || 'Medium').trim());

    const sourceType = sourceTypeRaw === 'file' || sourceTypeRaw === 'text'
      ? sourceTypeRaw
      : (upload?.buffer?.length ? 'file' : 'text');

    const hierarchyContext = {
      subject: String(req.body?.subject || '').trim().toLowerCase(),
      part: String(req.body?.part || '').trim().toLowerCase(),
      chapter: String(req.body?.chapter || '').trim(),
      section: String(req.body?.section || '').trim(),
      topic: String(req.body?.topic || '').trim(),
    };

    let sourceText = rawText;
    let uploadedDocumentText = '';
    let imageDataUrl = '';

    if (upload?.buffer?.length) {
      const mimeType = String(upload.mimetype || 'application/octet-stream').toLowerCase().trim();
      const filePayload = {
        name: String(upload.originalname || 'upload.bin').trim(),
        mimeType,
        size: Number(upload.size || upload.buffer.length || 0),
        dataUrl: `data:${mimeType};base64,${upload.buffer.toString('base64')}`,
      };

      const isImage = /^image\/(png|jpe?g)$/i.test(mimeType);
      if (isImage) {
        imageDataUrl = filePayload.dataUrl;
        const extractedText = await extractTextFromImageForMcqGeneration({
          imageDataUrl,
          instructions,
          hierarchy: hierarchyContext,
        });
        if (extractedText) {
          uploadedDocumentText = [uploadedDocumentText, extractedText].filter(Boolean).join('\n\n');
        }
      } else {
        uploadedDocumentText = await extractTextFromUpload(filePayload);
      }
    } else if (sourceType === 'file') {
      console.warn('AI MCQ generate called with sourceType=file but no file uploaded; continuing with text/instructions.');
    }

    const normalizedHierarchy = normalizeParsedHierarchyContext(hierarchyContext);
    const isFlatTopicSubject = MCQ_FLAT_TOPIC_SUBJECTS.has(normalizedHierarchy.subject);
    const requiresPartSelection = !isFlatTopicSubject && isPartSelectionRequiredSubject(normalizedHierarchy.subject);

    if (!normalizedHierarchy.subject) {
      res.status(400).json({ mcq: null, error: 'Missing required field: subject.', errors: ['Missing required field: subject.'] });
      return;
    }

    if (requiresPartSelection && !normalizedHierarchy.part) {
      res.status(400).json({ mcq: null, error: 'Missing required field: part for this subject.', errors: ['Missing required field: part for this subject.'] });
      return;
    }

    if (!isFlatTopicSubject && !normalizedHierarchy.chapter) {
      res.status(400).json({ mcq: null, error: 'Missing required field: chapter.', errors: ['Missing required field: chapter.'] });
      return;
    }

    if (!String(normalizedHierarchy.section || normalizedHierarchy.topic || '').trim()) {
      res.status(400).json({ mcq: null, error: 'Missing required field: section/topic.', errors: ['Missing required field: section/topic.'] });
      return;
    }

    const existingMcqs = await fetchExistingMcqsForHierarchy(normalizedHierarchy);
    const duplicateReference = buildPromptDuplicateReference(existingMcqs);
    const promptTemplate = await loadBasePromptForSubject(normalizedHierarchy.subject);
    const finalPrompt = buildFinalPrompt({
      basePrompt: promptTemplate.text,
      subject: normalizedHierarchy.subject,
      part: normalizedHierarchy.part,
      chapter: normalizedHierarchy.chapter,
      section: normalizedHierarchy.section,
      topic: normalizedHierarchy.topic,
      sourceText,
      uploadedDocumentText,
      instructions,
      duplicateMcqsText: duplicateReference,
      difficulty,
    });

    const openAiContext = await getOpenAiClientContext();
    if (!openAiContext.client) {
      res.status(503).json({
        mcq: null,
        mcqs: [],
        generatedCount: 0,
        errors: ['OpenAI API is not configured for AI generation. Set OPENAI_API_KEY to continue.'],
      });
      return;
    }

    const aiModel = String(openAiContext.model || AI_PARSE_DEFAULT_MODEL).trim() || AI_PARSE_DEFAULT_MODEL;
    const existingFingerprints = existingMcqs.map((item, index) => buildMcqDuplicateFingerprint(item, index));
    const collected = [];
    const generationErrors = [];

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const completion = await openAiContext.client.chat.completions.create({
        model: aiModel,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You are an expert MCQ writer for NUST NET style conceptual questions.',
              'Return JSON only.',
              'Generate exactly 5 MCQs with explanations.',
              'Avoid duplicates with provided references.',
            ].join('\n'),
          },
          {
            role: 'user',
            content: finalPrompt,
          },
        ],
      });

      const raw = String(completion.choices?.[0]?.message?.content || '').trim();
      const parsed = parseGeneratedMcqsFromAi(raw, difficulty);
      if (parsed.errors.length) {
        generationErrors.push(...parsed.errors.map((item) => `Attempt ${attempt}: ${item}`));
      }

      for (const mcq of parsed.mcqs) {
        if (collected.length >= AI_FINAL_GENERATION_COUNT) break;

        const localDuplicate = collected.some((item) => buildMcqSignature(item.question, item.options) === buildMcqSignature(mcq.question, mcq.options));
        if (localDuplicate) {
          generationErrors.push(`Attempt ${attempt}: AI repeated an already generated MCQ in this batch.`);
          continue;
        }

        const duplicateCheck = detectDuplicateGeneratedMcq(mcq, existingFingerprints);
        if (duplicateCheck.duplicate) {
          generationErrors.push(`Attempt ${attempt}: ${duplicateCheck.reason}`);
          continue;
        }

        collected.push(mcq);
      }

      if (collected.length >= AI_FINAL_GENERATION_COUNT) {
        break;
      }
    }

    const generatedMcqs = collected.slice(0, AI_FINAL_GENERATION_COUNT);
    if (generatedMcqs.length !== AI_FINAL_GENERATION_COUNT) {
      res.status(400).json({
        mcq: null,
        mcqs: [],
        generatedCount: 0,
        error: generationErrors[0] || 'AI could not generate exactly 5 unique MCQs.',
        errors: generationErrors.length
          ? generationErrors
          : ['AI could not generate exactly 5 unique MCQs.'],
      });
      return;
    }

    res.json({
      mcq: generatedMcqs[0],
      mcqs: generatedMcqs,
      generatedCount: generatedMcqs.length,
      error: '',
      promptFile: promptTemplate.fileName,
      errors: generationErrors,
    });
  } catch (error) {
    console.error('AI MCQ generation failed:', {
      message: error?.message || error,
      sourceType: String(req.body?.sourceType || '').trim().toLowerCase() || '(missing)',
      hasFile: Boolean(req.file?.buffer?.length),
      hasRawText: Boolean(String(req.body?.rawText || '').trim()),
      hasInstructions: Boolean(String(req.body?.instructions || '').trim()),
      subject: String(req.body?.subject || '').trim().toLowerCase(),
      chapter: String(req.body?.chapter || '').trim(),
      section: String(req.body?.section || '').trim(),
      topic: String(req.body?.topic || '').trim(),
    });
    res.status(400).json({
      mcq: null,
      error: error instanceof Error ? error.message : 'Could not generate AI MCQ.',
      errors: [error instanceof Error ? error.message : 'Could not generate AI MCQ.'],
    });
  }
}

app.post('/generate-mcqs', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  console.log('[mcq] API HIT (/generate-mcqs)');
  console.log('Request received:', req.body);
  await handleGenerateMcqs(req, res);
  console.log(`[mcq] Request completed with status ${res.statusCode}`);
});

app.post('/api/generate-mcqs', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  console.log('[mcq] API HIT (/api/generate-mcqs)');
  console.log('Request received:', req.body);
  await handleGenerateMcqs(req, res);
  console.log(`[mcq] Request completed with status ${res.statusCode}`);
});

app.post('/api/admin/generate-mcqs', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  await handleGenerateMcqs(req, res);
});

app.post('/api/admin/ai-generate-mcq', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  await handleGenerateMcqs(req, res);
});

app.post('/api/admin/mcqs/parse', authMiddleware, requireAdmin, async (req, res) => {
  const sourceType = String(req.body?.sourceType || 'text').trim().toLowerCase();

  try {
    let sourceText = '';
    if (sourceType === 'file') {
      sourceText = await extractTextFromUpload(req.body?.file || {});
    } else {
      sourceText = String(req.body?.rawText || '').trim();
    }

    const result = await parseMcqsFromSourceText(sourceText);
    res.json(result);
  } catch (error) {
    console.error('Admin MCQ parse failed:', error);
    res.status(400).json({
      parsed: [],
      errors: [error instanceof Error ? error.message : 'Could not parse content.'],
    });
  }
});

app.post('/api/analyze', authMiddleware, requireAdmin, aiParseUpload.single('file'), async (req, res) => {
  console.log('[analyze] API HIT (/api/analyze)');
  console.log('[analyze] Body:', req.body);
  const sourceType = String(req.body?.sourceType || 'text').trim().toLowerCase();

  try {
    const filePayload = req.file?.buffer?.length
      ? {
        name: String(req.file.originalname || '').trim() || 'upload',
        mimeType: String(req.file.mimetype || '').trim().toLowerCase() || 'application/octet-stream',
        size: Number(req.file.size || req.file.buffer.length || 0),
        dataUrl: `data:${String(req.file.mimetype || 'application/octet-stream').trim().toLowerCase()};base64,${req.file.buffer.toString('base64')}`,
      }
      : null;

    const sourceText = sourceType === 'file'
      ? await extractTextFromUpload(filePayload || {})
      : String(req.body?.rawText || req.body?.sourceText || '').trim();

    const result = await parseMcqsFromSourceText(sourceText);
    res.json(result);
  } catch (error) {
    console.error('AI analyze failed:', error);
    res.status(400).json({
      parsed: [],
      errors: [error instanceof Error ? error.message : 'Could not analyze content.'],
    });
  }
});

function buildAdminMcqDocument(input = {}) {
  const {
    question,
    questionImageUrl = '',
    imageUrl = '',
    videoUrl = '',
    questionImage = null,
    options,
    optionMedia,
    answer,
    subject,
    part,
    chapter,
    section,
    topic,
    difficulty = 'Medium',
    tip = '',
    explanationText = '',
    explanationImage = null,
    shortTrickText = '',
    shortTrickImage = null,
  } = input || {};

  const normalizedSubject = canonicalizeSubject(subject || '');
  const normalizedSubjectKey = canonicalizeSubject(normalizedSubject);
  const normalizedPart = String(part || '').toLowerCase().trim();
  const normalizedChapter = String(chapter || '').trim();
  const normalizedSection = String(section || '').trim();
  const normalizedTopic = String(topic || '').trim();
  const isFlatTopicSubject = MCQ_FLAT_TOPIC_SUBJECTS.has(normalizedSubjectKey);
  const requiresPartSelection = !isFlatTopicSubject && isPartSelectionRequiredSubject(normalizedSubjectKey);

  if (!answer || !normalizedSubject) {
    throw new Error('answer and subject are required.');
  }

  if (!isFlatTopicSubject && (!normalizedChapter || !normalizedSection || (requiresPartSelection && !normalizedPart))) {
    throw new Error(
      requiresPartSelection
        ? 'part, chapter, and section are required for this subject.'
        : 'chapter and section are required for this subject.',
    );
  }

  if (isFlatTopicSubject && !normalizedTopic && !normalizedSection) {
    throw new Error('topic is required for this subject.');
  }

  const normalizedQuestionText = normalizeRichMcqText(question || '');
  const normalizedQuestionImage = normalizeMcqImageFile(questionImage, 'Question image');
  const normalizedExplanationImage = normalizeMcqImageFile(explanationImage, 'Explanation image');
  const normalizedShortTrickImage = normalizeMcqImageFile(shortTrickImage, 'Short trick image');
  const normalized = sanitizeMcqOptionsWithMedia(options, optionMedia);
  const normalizedOptions = normalized.options;
  const normalizedOptionMedia = normalized.optionMedia;

  const resolvedQuestionImageUrl = String(questionImageUrl || imageUrl || '').trim();
  const resolvedVideoUrl = String(videoUrl || '').trim();
  const hasQuestionImage = Boolean(normalizedQuestionImage) || Boolean(resolvedQuestionImageUrl) || Boolean(resolvedVideoUrl);

  if (!normalizedQuestionText && !hasQuestionImage) {
    throw new Error('Question text, question image, or question video is required.');
  }

  const resolvedTopic = isFlatTopicSubject
    ? (normalizedTopic || normalizedSection)
    : String(normalizedTopic || `${normalizedChapter} - ${normalizedSection}`).trim();
  const resolvedSection = isFlatTopicSubject ? (normalizedSection || resolvedTopic) : normalizedSection;
  const resolvedAnswerKey = resolveAnswerToOptionKey(answer, normalizedOptionMedia, normalizedOptions);

  if (!resolvedAnswerKey) {
    throw new Error('Correct answer must match one option (A/B/C/D, 1/2/3/4, or exact option text).');
  }

  const normalizedExplanationText = normalizeRichMcqText(explanationText || tip || '');

  return {
    question: normalizedQuestionText || 'Refer to attached image.',
    questionImageUrl: resolvedQuestionImageUrl,
    imageUrl: resolvedQuestionImageUrl,
    videoUrl: resolvedVideoUrl,
    questionImage: normalizedQuestionImage,
    options: normalizedOptions,
    optionMedia: normalizedOptionMedia,
    answer: resolvedAnswerKey,
    subject: normalizedSubject,
    part: isFlatTopicSubject ? '' : (requiresPartSelection ? normalizedPart : ''),
    chapter: isFlatTopicSubject ? '' : normalizedChapter,
    section: resolvedSection,
    topic: resolvedTopic,
    difficulty: String(difficulty),
    tip: normalizedExplanationText,
    explanationText: normalizedExplanationText,
    explanationImage: normalizedExplanationImage,
    shortTrickText: normalizeRichMcqText(shortTrickText || ''),
    shortTrickImage: normalizedShortTrickImage,
    source: 'Admin',
  };
}

app.post('/api/admin/mcqs', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const mcqDocument = buildAdminMcqDocument(req.body || {});
    const mcq = await MCQModel.create(mcqDocument);

    await invalidateAdminMcqReadCaches();
    broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'create' } });

    res.status(201).json({
      mcq: serializeMcq(mcq),
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Could not save MCQ.' });
  }
});

app.post('/api/admin/upload-mcqs-bulk', authMiddleware, requireAdmin, async (req, res) => {
  const requestBody = req.body || {};
  const incomingMcqs = Array.isArray(requestBody.mcqs) ? requestBody.mcqs : [];

  if (!incomingMcqs.length) {
    res.status(400).json({ success: false, createdCount: 0, failedCount: 0, errors: ['No MCQs provided for bulk upload.'] });
    return;
  }

  const scope = {
    subject: String(requestBody.subject || '').trim(),
    part: String(requestBody.part || '').trim(),
    chapter: String(requestBody.chapter || '').trim(),
    section: String(requestBody.section || '').trim(),
    topic: String(requestBody.topic || '').trim(),
  };

  const created = [];
  const errors = [];

  const candidates = incomingMcqs.slice(0, BULK_PARSE_LIMIT);
  if (incomingMcqs.length > BULK_PARSE_LIMIT) {
    errors.push(`Only the first ${BULK_PARSE_LIMIT} MCQs were processed.`);
  }

  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index];
    const payload = {
      ...(item && typeof item === 'object' ? item : {}),
      subject: scope.subject || item?.subject,
      part: scope.part || item?.part,
      chapter: scope.chapter || item?.chapter,
      section: scope.section || item?.section,
      topic: scope.topic || item?.topic || scope.section || item?.section,
    };

    try {
      const mcqDocument = buildAdminMcqDocument(payload);
      const mcq = await MCQModel.create(mcqDocument);
      created.push(serializeMcq(mcq));
    } catch (error) {
      errors.push(`MCQ #${index + 1}: ${error instanceof Error ? error.message : 'Could not save.'}`);
    }
  }

  if (created.length > 0) {
    await invalidateAdminMcqReadCaches();
    broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'bulk-create' } });
  }

  res.status(created.length ? 201 : 400).json({
    success: created.length > 0,
    createdCount: created.length,
    failedCount: candidates.length - created.length,
    errors,
    mcqs: created,
  });
});

app.put('/api/admin/mcqs/:mcqId', authMiddleware, requireAdmin, async (req, res) => {
  const mcqId = String(req.params.mcqId || '').trim();
  if (!mcqId) {
    res.status(400).json({ error: 'MCQ id is required.' });
    return;
  }

  const payload = {};
  ['question', 'questionImageUrl', 'imageUrl', 'videoUrl', 'answer', 'subject', 'part', 'chapter', 'section', 'topic', 'difficulty', 'tip', 'explanationText', 'shortTrickText'].forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      const value = String(req.body[field] ?? '');
      payload[field] = field === 'subject'
        ? canonicalizeSubject(value)
        : field === 'part'
          ? value.toLowerCase().trim()
        : ['question', 'tip', 'explanationText', 'shortTrickText'].includes(field)
          ? normalizeRichMcqText(value)
          : value;
    }
  });

  if (Object.prototype.hasOwnProperty.call(req.body, 'questionImageUrl') || Object.prototype.hasOwnProperty.call(req.body, 'imageUrl')) {
    const fromQuestion = Object.prototype.hasOwnProperty.call(req.body, 'questionImageUrl')
      ? String(req.body.questionImageUrl ?? '').trim()
      : '';
    const fromImage = Object.prototype.hasOwnProperty.call(req.body, 'imageUrl')
      ? String(req.body.imageUrl ?? '').trim()
      : '';
    const merged = fromQuestion || fromImage;
    payload.questionImageUrl = merged;
    payload.imageUrl = merged;
  }

  try {
    if (Object.prototype.hasOwnProperty.call(req.body, 'questionImage')) {
      payload.questionImage = normalizeMcqImageFile(req.body.questionImage, 'Question image');
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'explanationImage')) {
      payload.explanationImage = normalizeMcqImageFile(req.body.explanationImage, 'Explanation image');
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'shortTrickImage')) {
      payload.shortTrickImage = normalizeMcqImageFile(req.body.shortTrickImage, 'Short trick image');
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid image payload.' });
    return;
  }

  if (Array.isArray(req.body?.options)) {
    try {
      const normalized = sanitizeMcqOptionsWithMedia(req.body.options, req.body.optionMedia);
      payload.options = normalized.options;
      payload.optionMedia = normalized.optionMedia;
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid options payload.' });
      return;
    }
  } else if (Array.isArray(req.body?.optionMedia)) {
    try {
      const existing = await findMcqByAdminIdentifier(mcqId, { lean: true });
      if (!existing) {
        res.status(404).json({ error: 'MCQ not found.' });
        return;
      }
      const normalized = sanitizeMcqOptionsWithMedia(existing.options || [], req.body.optionMedia);
      payload.options = normalized.options;
      payload.optionMedia = normalized.optionMedia;
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid options payload.' });
      return;
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'answer')) {
    const existingForAnswer = await findMcqByAdminIdentifier(mcqId, { lean: true });
    if (!existingForAnswer) {
      res.status(404).json({ error: 'MCQ not found.' });
      return;
    }

    const answerKey = resolveAnswerToOptionKey(
      payload.answer,
      payload.optionMedia || existingForAnswer.optionMedia || [],
      payload.options || existingForAnswer.options || [],
    );

    if (!answerKey) {
      res.status(400).json({ error: 'Correct answer must match one option (A/B/C/D, 1/2/3/4, or exact option text).' });
      return;
    }

    payload.answer = answerKey;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'explanationText') || Object.prototype.hasOwnProperty.call(payload, 'tip')) {
    const explanation = normalizeRichMcqText(payload.explanationText || payload.tip || '');
    payload.explanationText = explanation;
    payload.tip = explanation;
  }

  const needsQuestionValidation =
    Object.prototype.hasOwnProperty.call(payload, 'question')
    || Object.prototype.hasOwnProperty.call(payload, 'questionImage')
    || Object.prototype.hasOwnProperty.call(payload, 'questionImageUrl')
    || Object.prototype.hasOwnProperty.call(payload, 'imageUrl')
    || Object.prototype.hasOwnProperty.call(payload, 'videoUrl');

  if (needsQuestionValidation) {
    const existingForQuestion = await findMcqByAdminIdentifier(mcqId, { lean: true });
    if (!existingForQuestion) {
      res.status(404).json({ error: 'MCQ not found.' });
      return;
    }

    const nextQuestion = Object.prototype.hasOwnProperty.call(payload, 'question')
      ? normalizeRichMcqText(payload.question || '')
      : normalizeRichMcqText(existingForQuestion.question || '');
    const nextQuestionImage = Object.prototype.hasOwnProperty.call(payload, 'questionImage')
      ? payload.questionImage
      : existingForQuestion.questionImage || null;
    const nextLegacyImageUrl = String(
      payload.questionImageUrl !== undefined ? payload.questionImageUrl : existingForQuestion.questionImageUrl || '',
    ).trim()
      || String(payload.imageUrl !== undefined ? payload.imageUrl : existingForQuestion.imageUrl || '').trim();
    const nextVideoUrl = String(
      payload.videoUrl !== undefined ? payload.videoUrl : existingForQuestion.videoUrl || '',
    ).trim();
    if (!nextQuestion && !nextQuestionImage && !nextLegacyImageUrl && !nextVideoUrl) {
      res.status(400).json({ error: 'Question text, question image, or question video is required.' });
      return;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'question')) {
      payload.question = nextQuestion || 'Refer to attached image.';
    }
  }

  if (!payload.topic && (payload.chapter || payload.section)) {
    const chapterText = String(payload.chapter || '').trim();
    const sectionText = String(payload.section || '').trim();
    payload.topic = `${chapterText} - ${sectionText}`.trim();
  }

  const mcq = await findMcqByAdminIdentifier(mcqId);
  if (!mcq) {
    res.status(404).json({ error: 'MCQ not found.' });
    return;
  }

  Object.assign(mcq, payload);
  await mcq.save();

  await invalidateAdminMcqReadCaches();
  broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'update' } });

  res.json({
    mcq: serializeMcq(mcq),
  });
});

app.delete('/api/admin/mcqs/:mcqId', authMiddleware, requireAdmin, async (req, res) => {
  const mcqId = String(req.params.mcqId || '').trim();
  if (!mcqId) {
    res.status(400).json({ error: 'MCQ id is required.' });
    return;
  }

  const removed = await findMcqByAdminIdentifier(mcqId, { lean: true });
  if (!removed) {
    res.status(404).json({ error: 'MCQ not found.' });
    return;
  }

  await MCQModel.deleteOne({ _id: removed._id });

  await invalidateAdminMcqReadCaches();
  broadcastSyncEvent({ role: 'all', event: 'sync', data: { type: 'mcq.bank.changed', action: 'delete' } });

  res.json({ ok: true, removedMcqId: String(removed._id || mcqId) });
});

app.get('/api/admin/practice-board/questions', authMiddleware, requireAdmin, async (req, res) => {
  const subject = String(req.query.subject || '').trim().toLowerCase();
  const difficulty = String(req.query.difficulty || '').trim();
  const search = String(req.query.search || '').trim();
  const { page, limit, skip } = readPagination(req.query, { defaultLimit: 200, maxLimit: 500 });

  const filter = {};
  if (subject) filter.subject = subject;
  if (difficulty) filter.difficulty = difficulty;
  if (search) {
    const expr = containsRegex(search, 120);
    filter.$or = [
      { questionText: expr },
      { solutionText: expr },
    ];
  }

  const questions = await PracticeBoardQuestionModel.find(filter)
    .select(PRACTICE_BOARD_CLIENT_SELECT)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  // File bytes stay on the single-file route. Embedding every data URL made this list exceed the admin request budget.
  res.json({ page, limit, questions: questions.map((item) => serializePracticeBoardQuestion(item)) });
});

app.post('/api/admin/practice-board/questions', authMiddleware, requireAdmin, async (req, res) => {
  const {
    subject,
    difficulty = 'Medium',
    questionText = '',
    questionFile = null,
    solutionText = '',
    solutionFile = null,
  } = req.body || {};

  const normalizedSubject = String(subject || '').trim().toLowerCase();
  if (!normalizedSubject) {
    res.status(400).json({ error: 'subject is required.' });
    return;
  }

  let normalizedQuestionFile;
  let normalizedSolutionFile;
  try {
    normalizedQuestionFile = normalizePracticeBoardFile(questionFile);
    normalizedSolutionFile = normalizePracticeBoardFile(solutionFile);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid uploaded file.' });
    return;
  }

  if (!String(questionText || '').trim() && !normalizedQuestionFile) {
    res.status(400).json({ error: 'Provide question text or a question file.' });
    return;
  }

  if (!String(solutionText || '').trim() && !normalizedSolutionFile) {
    res.status(400).json({ error: 'Provide solution text or a solution file.' });
    return;
  }

  const created = await PracticeBoardQuestionModel.create({
    subject: normalizedSubject,
    difficulty: String(difficulty || 'Medium').trim() || 'Medium',
    questionText: String(questionText || '').trim(),
    questionFile: normalizedQuestionFile,
    solutionText: String(solutionText || '').trim(),
    solutionFile: normalizedSolutionFile,
    source: 'Admin',
  });

  res.status(201).json({ question: serializePracticeBoardQuestion(created, { embedFiles: true }) });
});

app.put('/api/admin/practice-board/questions/:questionId', authMiddleware, requireAdmin, async (req, res) => {
  const existing = await PracticeBoardQuestionModel.findById(req.params.questionId);
  if (!existing) {
    res.status(404).json({ error: 'Practice board question not found.' });
    return;
  }

  const next = {
    subject: Object.prototype.hasOwnProperty.call(req.body, 'subject')
      ? String(req.body.subject ?? '').trim().toLowerCase()
      : String(existing.subject || '').trim().toLowerCase(),
    difficulty: Object.prototype.hasOwnProperty.call(req.body, 'difficulty')
      ? String(req.body.difficulty ?? '').trim()
      : String(existing.difficulty || '').trim(),
    questionText: Object.prototype.hasOwnProperty.call(req.body, 'questionText')
      ? String(req.body.questionText ?? '').trim()
      : String(existing.questionText || '').trim(),
    solutionText: Object.prototype.hasOwnProperty.call(req.body, 'solutionText')
      ? String(req.body.solutionText ?? '').trim()
      : String(existing.solutionText || '').trim(),
  };

  let nextQuestionFile = existing.questionFile || null;
  let nextSolutionFile = existing.solutionFile || null;
  try {
    if (Object.prototype.hasOwnProperty.call(req.body, 'questionFile')) {
      nextQuestionFile = normalizePracticeBoardFile(req.body.questionFile);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'solutionFile')) {
      nextSolutionFile = normalizePracticeBoardFile(req.body.solutionFile);
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid uploaded file.' });
    return;
  }

  next.questionFile = nextQuestionFile;
  next.solutionFile = nextSolutionFile;

  if (!next.subject) {
    res.status(400).json({ error: 'subject is required.' });
    return;
  }

  if (!next.questionText && !next.questionFile) {
    res.status(400).json({ error: 'Provide question text or a question file.' });
    return;
  }

  if (!next.solutionText && !next.solutionFile) {
    res.status(400).json({ error: 'Provide solution text or a solution file.' });
    return;
  }

  Object.assign(existing, next);
  const updated = await existing.save();

  res.json({ question: serializePracticeBoardQuestion(updated, { embedFiles: true }) });
});

app.delete('/api/admin/practice-board/questions/:questionId', authMiddleware, requireAdmin, async (req, res) => {
  const questionId = String(req.params.questionId || '').trim();
  if (!questionId) {
    res.status(400).json({ error: 'Question id is required.' });
    return;
  }

  const removed = await PracticeBoardQuestionModel.findByIdAndDelete(questionId).lean();
  if (!removed) {
    res.status(404).json({ error: 'Practice board question not found.' });
    return;
  }

  res.json({ ok: true, removedQuestionId: questionId });
});

registerClosingMeritRoutes(app, { authMiddleware, requireAdmin });

app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API route not found: ${String(req.method || 'GET').toUpperCase()} ${String(req.originalUrl || req.path || '').trim()}`,
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled API error:', {
    path: req.path,
    method: req.method,
    message: err?.message,
  });

  if (res.headersSent) {
    next(err);
    return;
  }

  if (
    err?.code === 'LIMIT_FILE_SIZE'
    || err?.type === 'entity.too.large'
    || err?.status === 413
    || err?.statusCode === 413
  ) {
    const isAiParseRoute = String(req?.path || '').includes('/api/ai/parse-mcqs');
    res.status(413).json({
      error: isAiParseRoute
        ? `Uploaded file is too large. Upload PDF, DOC, DOCX, or TXT up to ${AI_PARSE_MAX_FILE_MB}MB.`
        : 'Uploaded file is too large. Upload a JPG, PNG, or PDF up to 5MB.',
    });
    return;
  }

  res.status(500).json({ error: 'Internal server error.' });
});

function validateCriticalConfiguration() {
  const warnings = [];

  if (IS_PRODUCTION && !MONGODB_URI) {
    warnings.push('MONGODB_URI (or DATABASE_URL / MONGO_URI) is not set; database features will be unavailable.');
  }
  if (IS_PRODUCTION && !JWT_SECRET_RAW) {
    warnings.push('JWT_SECRET is not set; authentication cannot issue or verify access tokens.');
  }
  if (IS_PRODUCTION && !JWT_REFRESH_SECRET_RAW) {
    warnings.push('JWT_REFRESH_SECRET is not set; refresh tokens cannot be verified.');
  }
  if (IS_PRODUCTION && !firebaseAdminAuth) {
    warnings.push('Firebase Admin SDK is not initialized; set FIREBASE_SERVICE_ACCOUNT_JSON (or BASE64 / PROJECT_ID+CLIENT_EMAIL+PRIVATE_KEY) in Railway secrets.');
  }
  if (IS_PRODUCTION && isEnvAdminLoginConfigured()) {
    warnings.push('ADMIN_LOGIN_EMAIL/ADMIN_LOGIN_PASSWORD are configured; env admin login is enabled.');
  }
  if (IS_PRODUCTION && !RESEND_API_KEY && !smtpRuntime.enabled) {
    warnings.push(`SMTP is not configured (${smtpMissingEnv.join(', ') || 'unknown'}); Google account deletion emails will return 503.`);
  }
  if (AUTH_COOKIE_DOMAIN && /railway/i.test(String(process.env.RAILWAY_PUBLIC_DOMAIN || process.env.RAILWAY_STATIC_URL || ''))) {
    warnings.push('AUTH_COOKIE_DOMAIN does not match the Railway API host; cookies will be set host-only. Body JWTs remain the auth transport.');
  }

  if (IS_PRODUCTION && JWT_SECRET && (JWT_SECRET === 'dev-secret-change-me' || JWT_SECRET.length < 32)) {
    if (String(process.env.ALLOW_WEAK_JWT_BOOTSTRAP || '').toLowerCase() === 'true') {
      warnings.push('JWT_SECRET is weak or default; set a strong secret before public traffic.');
    } else {
      warnings.push('JWT_SECRET must be a strong random value with at least 32 characters in production.');
    }
  }

  if (IS_PRODUCTION && JWT_REFRESH_SECRET && JWT_REFRESH_SECRET.length < 32) {
    if (String(process.env.ALLOW_WEAK_JWT_BOOTSTRAP || '').toLowerCase() === 'true') {
      warnings.push('JWT_REFRESH_SECRET is weak; set a strong secret before public traffic.');
    } else {
      warnings.push('JWT_REFRESH_SECRET must be a strong random value with at least 32 characters in production.');
    }
  }

  warnings.forEach((message) => console.warn(`[config] ${message}`));
}

function isMongoNetworkError(error) {
  const name = String(error?.name || '');
  const message = String(error?.message || '').toLowerCase();

  if (name.includes('MongoNetworkTimeoutError') || name.includes('MongoServerSelectionError')) {
    return true;
  }

  return message.includes('timed out')
    && (message.includes('mongodb') || message.includes('mongo'));
}

process.on('unhandledRejection', (reason) => {
  if (isMongoNetworkError(reason)) {
    console.error('[mongo] Unhandled rejection due to transient network issue:', String(reason?.message || reason));
    return;
  }

  console.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (error) => {
  if (isMongoNetworkError(error)) {
    console.error('[mongo] Uncaught exception due to transient network issue:', error?.message || error);
    return;
  }

  console.error('Uncaught exception:', error);
  process.exit(1);
});

async function bootstrap() {
  validateCriticalConfiguration();

  const httpServer = http.createServer(app);

  // Listen first so Railway health checks can pass while Socket.IO/Redis warm up.
  const server = httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] running on 0.0.0.0:${PORT}`);
    void ensureR2Cors();
    const retryVideoEmails = () => {
      void retryIncompleteVideoPublicationEmails().catch((error) => {
        console.warn('[videos] publication email retry failed:', error instanceof Error ? error.message : 'unknown');
      });
    };
    setTimeout(retryVideoEmails, 20_000).unref?.();
    setInterval(retryVideoEmails, 2 * 60 * 1000).unref?.();
    if (NODE_ENV) {
      console.log(`[server] NODE_ENV=${NODE_ENV}`);
    }
    // Safe presence diagnostics (no secret values).
    console.log('[env-presence]', {
      NODE_ENV: Boolean(String(process.env.NODE_ENV || '').trim()),
      MONGODB_URI: Boolean(MONGODB_URI),
      JWT_SECRET: Boolean(JWT_SECRET_RAW),
      JWT_REFRESH_SECRET: Boolean(JWT_REFRESH_SECRET_RAW),
      FIREBASE_JSON: Boolean(String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()),
      FIREBASE_PROJECT_ID: Boolean(String(process.env.FIREBASE_PROJECT_ID || '').trim()),
      FIREBASE_CLIENT_EMAIL: Boolean(String(process.env.FIREBASE_CLIENT_EMAIL || '').trim()),
      FIREBASE_PRIVATE_KEY: Boolean(String(process.env.FIREBASE_PRIVATE_KEY || '').trim()),
      ADMIN_LOGIN: Boolean(ENV_ADMIN_LOGIN_EMAIL_RAW && ENV_ADMIN_LOGIN_PASSWORD),
      CORS: Boolean(String(process.env.CORS_ALLOWED_ORIGINS || process.env.NET360_CORS_ORIGINS || '').trim()),
      RAILWAY_SERVICE: String(process.env.RAILWAY_SERVICE_NAME || '').trim() || '(unset)',
      RAILWAY_ENV: String(process.env.RAILWAY_ENVIRONMENT_NAME || '').trim() || '(unset)',
    });
    const build = getBuildInfo();
    if (build.commit && build.commit !== 'unknown') {
      console.log(`[server] build commit=${build.commitShort} branch=${build.branch} deployedAt=${build.deployedAt || 'n/a'}`);
    }
    if (typeof process.send === 'function') {
      process.send('ready');
    }
  });

  void initSocketIo(httpServer, {
    jwtSecret: JWT_SECRET,
    UserModel,
    accessTokenCookieName: ACCESS_TOKEN_COOKIE_NAME,
    corsOrigins: corsAllowedOriginsList || true,
    isSocketSessionValid: (user, payload) => {
      if ((user.role || 'student') !== 'student') return true;
      const tokenSessionId = String(payload.sessionId || '');
      const activeSessionId = String(user.activeSession?.sessionId || '');
      return Boolean(tokenSessionId && activeSessionId && tokenSessionId === activeSessionId);
    },
    onStudentPresenceRegister: registerStudentPresence,
    onStudentPresenceUnregister: unregisterStudentPresence,
    onStudentPresenceHeartbeat: heartbeatStudentPresence,
  }).catch((error) => {
    console.error('[socket.io] Initialization failed (HTTP still runs):', error?.message || error);
  });

  let shuttingDown = false;
  const gracefulShutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.warn(`[server] ${signal} received — closing HTTP server`);
    const forceTimer = setTimeout(() => {
      console.warn('[server] forced exit after shutdown timeout');
      process.exit(1);
    }, 10_000);
    forceTimer.unref();
    try {
      await new Promise((resolve) => {
        server.close(() => {
          console.log('[server] HTTP server closed');
          resolve();
        });
      });
      await mongoose.connection.close(false);
      console.log('[mongo] connection closed');
      clearTimeout(forceTimer);
      process.exit(0);
    } catch (error) {
      console.error('[server] shutdown error:', error?.message || error);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };
  process.on('SIGTERM', () => { void gracefulShutdown('SIGTERM'); });
  process.on('SIGINT', () => { void gracefulShutdown('SIGINT'); });

  server.on('error', (error) => {
    console.error('[server] HTTP server error:', error?.message || error);
    process.exit(1);
  });

  server.headersTimeout = clamp(REQUEST_TIMEOUT_MS + 5_000, 10_000, 180_000);
  server.requestTimeout = REQUEST_TIMEOUT_MS;
  server.keepAliveTimeout = 15_000;

  // Run potentially slow external startup tasks after the server is listening
  // so deployment health checks are not blocked by Mongo/network latency.
  void (async () => {
    try {
      if (isRedisConfigured()) {
        void getRedisMain().then((client) => {
          if (client) console.log('[startup] Redis cache client warmed up');
        }).catch(() => undefined);
      }

      let mongoConnection;
      try {
        mongoConnection = await connectMongo(MONGODB_URI);
      } catch (error) {
        console.error('[startup] MongoDB connect threw (non-fatal):', error?.message || error);
        mongoConnection = null;
      }

      if (mongoConnection?.readyState === 1) {
        console.log('[startup] MongoDB is connected and ready.');
        try {
          await ensureBootstrapAdminAccount();
        } catch (error) {
          console.error('[startup] Bootstrap admin setup failed (non-fatal):', error?.message || error);
        }
        try {
          await repairCorruptMcqDocumentIds();
        } catch (error) {
          lastMcqIdRepair = {
            ranAt: new Date().toISOString(),
            scanned: lastMcqIdRepair?.scanned || 0,
            corruptCandidates: lastMcqIdRepair?.corruptCandidates || 0,
            repaired: lastMcqIdRepair?.repaired || 0,
            error: String(error?.message || error || 'unknown'),
          };
          console.error('[startup] MCQ id repair failed (non-fatal):', error?.message || error);
        }
        try {
          const openAiProbe = await runOpenAiConnectionProbe('startup');
          logOpenAiProbeStatus(openAiProbe);
        } catch (error) {
          console.error('[openai] Startup probe failed unexpectedly:', error?.message || error);
        }
        void backfillCommunityNotificationsGlobal().catch((error) => {
          console.warn('[community-notify] startup backfill failed:', error?.message || error);
        });
      } else {
        const rs = mongoConnection?.readyState ?? '(no connection)';
        console.warn(`[startup] MongoDB not ready (readyState=${rs}). Background reconnect may be active; see [mongo] logs.`);
        console.warn('[openai] Skipping startup probe (MongoDB not connected).');
      }

        try {
          await hydrateNustAdmissionsCacheFromMongo();
          await refreshNustAdmissionsCache({ force: true });
        } catch (error) {
          console.error('[startup] NUST admissions cache refresh failed (non-fatal):', error?.message || error);
        }

      setInterval(() => {
        void refreshNustAdmissionsCache({ force: true }).catch((err) => {
          console.error('[nust-cache] Scheduled refresh failed:', err?.message || err);
        });
      }, NUST_ADMISSIONS_REFRESH_MS);
    } catch (error) {
      console.error('[startup] Deferred initialization error (server keeps running):', error?.message || error);
    }
  })().catch((error) => {
    console.error('[startup] Unhandled deferred initialization rejection:', error?.message || error);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error?.message || error);
  console.error('Startup error details:', {
    name: error?.name,
    code: error?.code,
  });

  const message = String(error?.message || '').toLowerCase();
  if (message.includes('authentication failed')) {
    console.error('Hint: MongoDB credentials are invalid. Check DB username/password and URL-encoding of special password characters.');
  }
  if (message.includes('querysrv') || message.includes('enotfound') || message.includes('econnrefused')) {
    console.error('Hint: Atlas SRV/network resolution failed. Verify cluster hostname, Atlas network access (allowlist), and connection string format.');
  }
  if (message.includes('bad auth') || message.includes('not authorized')) {
    console.error('Hint: MongoDB user lacks required permissions. Ensure readWrite access on the target database.');
  }

  if (!MONGODB_URI) {
    console.error('Missing required env var: MONGODB_URI (or DATABASE_URL / MONGO_URI)');
  }
  process.exit(1);
});


