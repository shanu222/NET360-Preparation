import { useEffect, useMemo, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Loader2,
  MessageCircle,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { Label } from '../ui/label';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import {
  FSC_GROUP_LABELS,
  FSC_PART_LABELS,
  NET_ATTEMPT_OPTIONS,
  ONLINE_CLASS_SUBJECTS,
  type FscGroup,
  type FscPart,
  type OnlineClassRegistrationInput,
} from '../../lib/onlineClasses';
import { isVideosOfferActive, useSubscriptionPlans } from '../../lib/subscriptionPlans';
import { handleApiError, showErrorToast } from '../../lib/userToast';
import { cn } from '../ui/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate?: (section: string) => void;
}

const EMPTY_FORM: OnlineClassRegistrationInput = {
  fullName: '',
  whatsapp: '',
  email: '',
  city: '',
  preferredProgram: '',
  netAttempt: '',
  subjects: [],
  fscGroup: '',
  fscPart: '',
  appearedInNetBefore: null,
  previousNet: '',
  previousNetYear: '',
  previousNetScore: '',
};

/** Six months of access ≈ 182 days. */
const SUBSCRIPTION_DAYS = 182;

function formatPkr(value: number) {
  return `PKR ${Math.round(value).toLocaleString('en-PK')}`;
}

/** Explicit light/dark colours so the form never depends on page-level theme overrides. */
const INPUT_CLASS =
  'min-h-11 rounded-xl border-slate-300 bg-white text-base text-slate-900 placeholder:text-slate-400 shadow-none '
  + 'focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400/40 '
  + '[.dark_&]:border-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-100 [.dark_&]:placeholder:text-slate-500 sm:text-sm';

const PRIMARY_BTN =
  'inline-flex items-center justify-center transition-colors min-h-12 w-full rounded-xl border-0 bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-base font-semibold text-white shadow-md '
  + 'hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 sm:w-auto sm:min-h-11 sm:text-sm';

const SECONDARY_BTN =
  'inline-flex items-center justify-center transition-colors min-h-12 w-full rounded-xl border border-slate-300 bg-white px-6 text-base font-medium text-slate-700 shadow-none '
  + 'hover:bg-slate-100 hover:text-slate-900 [.dark_&]:border-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-100 '
  + '[.dark_&]:hover:bg-slate-700 [.dark_&]:hover:text-white sm:w-auto sm:min-h-11 sm:text-sm';

function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn('flex w-full min-w-0 border px-3 py-2 outline-none transition-[color,box-shadow]', INPUT_CLASS, className)} />;
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-900">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950 [.dark_&]:text-slate-100 sm:text-[15px]">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white">
          {step}
        </span>
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function FieldBlock({ label, required, htmlFor, children }: { label: string; required?: boolean; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-[13px] font-medium leading-snug text-slate-700 [.dark_&]:text-slate-200">
        {label}
        {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
      </Label>
      {children}
    </div>
  );
}

function ChoicePills<T extends string>({
  options,
  value,
  onChange,
  labels,
  multi,
  gridClass,
}: {
  options: readonly T[];
  value: T | T[] | '';
  onChange: (next: T) => void;
  labels?: Partial<Record<T, string>>;
  multi?: boolean;
  /** Layout for the pills; defaults to wrapping chips. */
  gridClass?: string;
}) {
  const isActive = (option: T) => (multi ? (value as T[]).includes(option) : value === option);
  return (
    <div className={gridClass ?? 'flex flex-wrap gap-2'} role={multi ? 'group' : 'radiogroup'}>
      {options.map((option) => {
        const active = isActive(option);
        return (
          <button
            key={option}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={active}
            onClick={() => onChange(option)}
            className={cn(
              'min-h-11 rounded-xl border px-3 py-2 text-center text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
              active
                ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-[0_6px_16px_rgba(99,102,241,0.35)]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 [.dark_&]:border-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-100 [.dark_&]:hover:border-indigo-400 [.dark_&]:hover:bg-slate-700',
            )}
          >
            {labels?.[option] ?? option}
          </button>
        );
      })}
    </div>
  );
}

export function OnlineClassesRegistrationDialog({ open, onOpenChange, onNavigate }: Props) {
  const { token, user } = useAuth();
  const { profile } = useAppData();
  const plans = useSubscriptionPlans();
  const [form, setForm] = useState<OnlineClassRegistrationInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Prefill from the student's profile each time the form is opened fresh.
  useEffect(() => {
    if (!open || submitted) return;
    setForm((current) => ({
      ...current,
      fullName: current.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim(),
      email: current.email || profile.email || '',
      whatsapp: current.whatsapp || profile.phone || '',
      city: current.city || profile.city || '',
      preferredProgram: current.preferredProgram || profile.targetProgram || '',
    }));
  }, [open, submitted, profile.firstName, profile.lastName, profile.email, profile.phone, profile.city, profile.targetProgram]);

  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, i) => String(now - i));
  }, []);

  const pricing = useMemo(() => {
    const videosPrice = isVideosOfferActive(plans.videos) ? plans.videos.offerPrice : plans.videos.regularPrice;
    const modules = [
      { key: 'videos', icon: PlayCircle, title: plans.videos.title, description: plans.videos.description, price: videosPrice },
      { key: 'tests', icon: ClipboardCheck, title: plans.tests.title, description: plans.tests.description, price: plans.tests.price },
      { key: 'preparation', icon: BookOpen, title: plans.preparation.title, description: plans.preparation.description, price: plans.preparation.price },
      { key: 'community', icon: Users, title: plans.community.title, description: plans.community.description, price: plans.community.price },
    ];
    const total = modules.reduce((sum, m) => sum + m.price, 0);
    return { modules, total, perDay: Math.ceil(total / SUBSCRIPTION_DAYS) };
  }, [plans]);

  const set = <K extends keyof OnlineClassRegistrationInput>(key: K, value: OnlineClassRegistrationInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const toggleSubject = (subject: string) => {
    setForm((current) => {
      if (subject === 'All Subjects') {
        return { ...current, subjects: current.subjects.includes('All Subjects') ? [] : ['All Subjects'] };
      }
      const withoutAll = current.subjects.filter((s) => s !== 'All Subjects');
      return {
        ...current,
        subjects: withoutAll.includes(subject) ? withoutAll.filter((s) => s !== subject) : [...withoutAll, subject],
      };
    });
    setError('');
  };

  const validate = (): string => {
    if (form.fullName.trim().length < 2) return 'Please enter your full name.';
    if (!/^\+?[0-9][0-9 -]{8,17}$/.test(form.whatsapp.trim())) return 'Please enter a valid WhatsApp number (e.g. 03001234567).';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Please enter a valid email address.';
    if (!form.city.trim()) return 'Please enter your city.';
    if (!form.fscGroup) return 'Are you Pre-Engineering or Pre-Medical?';
    if (!form.fscPart) return 'Are you in FSc Part 1 or Part 2?';
    if (!form.netAttempt) return 'Please choose which NET you are preparing for.';
    if (!form.subjects.length) return 'Please choose at least one subject.';
    if (form.appearedInNetBefore === null) return 'Have you appeared in NET before?';
    if (form.appearedInNetBefore) {
      if (!form.previousNet) return 'Which NET did you appear in?';
      if (!form.previousNetYear) return 'In which year did you appear in NET?';
      const score = Number(form.previousNetScore);
      if (!form.previousNetScore.trim() || !Number.isFinite(score) || score < 0 || score > 200) {
        return 'Please enter your previous NET score (0–200).';
      }
    }
    return '';
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    const sendToLogin = () => {
      showErrorToast('Please login first to register for Online Classes. Redirecting to login...');
      onOpenChange(false);
      onNavigate?.('profile');
    };
    if (!token && !user) {
      sendToLogin();
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(
        '/api/online-classes/registrations',
        {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            appearedInNetBefore: form.appearedInNetBefore === true,
          }),
        },
        token,
      );
      setSubmitted(true);
      requestAnimationFrame(() => document.querySelector('[data-slot="dialog-content"]')?.scrollTo({ top: 0 }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/missing authentication|authentication token|unauthori[sz]ed|login|sign in|session (has )?expired/i.test(msg)) {
        sendToLogin();
      } else {
        handleApiError(err, 'Could not submit your registration. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next && submitted) {
      // Start fresh next time after a successful submission.
      setTimeout(() => {
        setSubmitted(false);
        setForm(EMPTY_FORM);
      }, 250);
    }
  };

  const goToSubscription = () => {
    handleOpenChange(false);
    onNavigate?.('subscription');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          'block w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] gap-0 overflow-x-hidden rounded-2xl border border-slate-200 bg-slate-50 p-0 text-slate-900',
          '[.dark_&]:border-slate-700 [.dark_&]:bg-slate-950 [.dark_&]:text-slate-100 sm:w-full sm:max-w-2xl md:max-w-2xl',
          // Close (X) button sits on the coloured header.
          '[&>button:last-child]:top-3 [&>button:last-child]:right-3 [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/20 [&>button:last-child]:p-1.5 [&>button:last-child]:text-white [&>button:last-child]:opacity-100',
        )}
      >
        {!submitted ? (
          <form onSubmit={submit} noValidate>
            <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 px-4 pb-5 pt-6 pr-12 text-white sm:px-6 sm:pb-6 sm:pt-7">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" aria-hidden />
              <div className="relative flex items-start gap-3">
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur min-[400px]:flex">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-bold leading-tight text-white sm:text-xl">Register for Online Classes</DialogTitle>
                  <DialogDescription className="mt-1 text-[13px] leading-snug text-white/90 sm:text-sm">
                    Live classes with NUST alumni and gold medalists. Fill in your details and our team will confirm your seat on WhatsApp.
                  </DialogDescription>
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-slate-50 px-3 py-4 sm:space-y-4 sm:px-6 sm:py-5 [.dark_&]:bg-slate-950">
              <Section step={1} title="Your details">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FieldBlock label="Full name" required htmlFor="oc-name">
                    <TextInput id="oc-name" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="e.g. Ali Khan" autoComplete="name" maxLength={80} />
                  </FieldBlock>
                  <FieldBlock label="WhatsApp number" required htmlFor="oc-whatsapp">
                    <TextInput id="oc-whatsapp" value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="03XX XXXXXXX" inputMode="tel" autoComplete="tel" maxLength={20} />
                  </FieldBlock>
                  <FieldBlock label="Email address" htmlFor="oc-email">
                    <TextInput id="oc-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" autoComplete="email" maxLength={120} />
                  </FieldBlock>
                  <FieldBlock label="City" required htmlFor="oc-city">
                    <TextInput id="oc-city" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Islamabad" autoComplete="address-level2" maxLength={60} />
                  </FieldBlock>
                </div>
              </Section>

              <Section step={2} title="Your studies">
                <FieldBlock label="Are you Pre-Engineering or Pre-Medical?" required>
                  <ChoicePills<FscGroup>
                    options={['pre-engineering', 'pre-medical']}
                    labels={FSC_GROUP_LABELS}
                    gridClass="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
                    value={form.fscGroup}
                    onChange={(v) => set('fscGroup', v)}
                  />
                </FieldBlock>
                <FieldBlock label="Are you in FSc Part 1 or Part 2?" required>
                  <ChoicePills<FscPart>
                    options={['part-1', 'part-2']}
                    labels={FSC_PART_LABELS}
                    gridClass="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
                    value={form.fscPart}
                    onChange={(v) => set('fscPart', v)}
                  />
                </FieldBlock>
                <FieldBlock label="Preferred study program / NUST program" htmlFor="oc-program">
                  <TextInput id="oc-program" value={form.preferredProgram} onChange={(e) => set('preferredProgram', e.target.value)} placeholder="e.g. Electrical Engineering" maxLength={100} />
                </FieldBlock>
                <FieldBlock label="Which NET are you preparing for?" required>
                  <ChoicePills options={NET_ATTEMPT_OPTIONS} gridClass="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4" value={form.netAttempt as (typeof NET_ATTEMPT_OPTIONS)[number] | ''} onChange={(v) => set('netAttempt', v)} />
                </FieldBlock>
                <FieldBlock label="Subjects you want help with" required>
                  <ChoicePills multi gridClass="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" options={ONLINE_CLASS_SUBJECTS} value={form.subjects as (typeof ONLINE_CLASS_SUBJECTS)[number][]} onChange={toggleSubject} />
                </FieldBlock>
              </Section>

              <Section step={3} title="Previous NET experience">
                <FieldBlock label="Have you appeared in NET before?" required>
                  <ChoicePills<'yes' | 'no'>
                    options={['yes', 'no']}
                    labels={{ yes: 'Yes', no: 'No' }}
                    gridClass="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
                    value={form.appearedInNetBefore === null ? '' : form.appearedInNetBefore ? 'yes' : 'no'}
                    onChange={(v) => set('appearedInNetBefore', v === 'yes')}
                  />
                </FieldBlock>
                {form.appearedInNetBefore ? (
                  <div className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3 [.dark_&]:border-indigo-500/40 [.dark_&]:bg-indigo-950/40">
                    <FieldBlock label="Which NET?" required>
                      <ChoicePills options={NET_ATTEMPT_OPTIONS} gridClass="grid grid-cols-2 gap-2 min-[420px]:grid-cols-4" value={form.previousNet as (typeof NET_ATTEMPT_OPTIONS)[number] | ''} onChange={(v) => set('previousNet', v)} />
                    </FieldBlock>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldBlock label="Year" required htmlFor="oc-year">
                        <select
                          id="oc-year"
                          value={form.previousNetYear}
                          onChange={(e) => set('previousNetYear', e.target.value)}
                          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400/40 [.dark_&]:border-slate-600 [.dark_&]:bg-slate-800 [.dark_&]:text-slate-100 [.dark_&]:[color-scheme:dark] sm:text-sm"
                        >
                          <option value="">Select year</option>
                          {yearOptions.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </FieldBlock>
                      <FieldBlock label="Score (out of 200)" required htmlFor="oc-score">
                        <TextInput id="oc-score" value={form.previousNetScore} onChange={(e) => set('previousNetScore', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 135" inputMode="decimal" maxLength={6} />
                      </FieldBlock>
                    </div>
                  </div>
                ) : null}
              </Section>


            </div>
            <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:px-6 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-900/95">
                {error ? (
                <p role="alert" className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 [.dark_&]:border-rose-500/40 [.dark_&]:bg-rose-950/40 [.dark_&]:text-rose-200">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" className={SECONDARY_BTN} onClick={() => handleOpenChange(false)} disabled={submitting}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={PRIMARY_BTN}
                  disabled={submitting}
                >
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Submit registration
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div>
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 px-4 pb-6 pt-8 text-center text-white sm:px-6">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <DialogTitle className="mt-3 text-lg font-bold text-white sm:text-xl">Registration received!</DialogTitle>
              <DialogDescription className="mx-auto mt-1 max-w-md text-sm text-white/90">
                Thank you{form.fullName ? `, ${form.fullName.split(' ')[0]}` : ''}. A member of our team will contact you on WhatsApp
                {form.whatsapp ? ` (${form.whatsapp})` : ''} shortly to confirm your seat.
              </DialogDescription>
              <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs">
                <MessageCircle className="h-3.5 w-3.5" /> Keep your WhatsApp active
              </p>
              {form.email ? (
                <p className="mx-auto mt-2 max-w-md text-xs text-white/85">
                  We have also sent a confirmation to <span className="font-semibold">{form.email}</span>.
                </p>
              ) : null}
            </div>

            <div className="space-y-4 bg-slate-50 px-3 py-4 sm:px-6 sm:py-5 [.dark_&]:bg-slate-950">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-indigo-950 [.dark_&]:text-slate-100">
                  <Sparkles className="h-4 w-4 text-amber-500" /> Want to stand out in the crowd?
                </h3>
                <p className="mt-1 text-sm text-slate-600 [.dark_&]:text-slate-300">
                  Classes teach you the concepts — practice is what gets you the merit. Thousands of students sit NET every year;
                  these NET360 tools on the website help you practise more, find your weak areas, and stay ahead of the competition.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {pricing.modules.map(({ key, icon: Icon, title, description, price }) => (
                  <div key={key} className="flex min-w-0 gap-3 rounded-2xl border border-slate-200 bg-white p-3 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-900">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 [.dark_&]:bg-indigo-500/20 [.dark_&]:text-indigo-200">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 [.dark_&]:text-slate-100">{title}</p>
                      <p className="text-xs text-slate-500 [.dark_&]:text-slate-400">{description}</p>
                      <p className="mt-1 text-sm font-semibold text-violet-700 [.dark_&]:text-violet-300">
                        {formatPkr(price)} <span className="text-xs font-normal text-slate-500 [.dark_&]:text-slate-400">/ 6 months</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-center [.dark_&]:border-amber-500/30 [.dark_&]:from-amber-950/40 [.dark_&]:to-orange-950/30">
                <p className="text-sm text-slate-700 [.dark_&]:text-slate-200">
                  All 4 modules together: <span className="font-semibold">{formatPkr(pricing.total)}</span> for 6 months
                </p>
                <p className="mt-1 text-xl font-extrabold text-orange-600 sm:text-2xl [.dark_&]:text-amber-300">
                  Just about PKR {pricing.perDay} per day
                </p>
                <p className="text-xs text-slate-500 [.dark_&]:text-slate-400">Less than the cost of a cup of tea — for your NUST admission.</p>
              </div>

            </div>
            <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:flex-row sm:justify-end sm:px-6 [.dark_&]:border-slate-700 [.dark_&]:bg-slate-900/95">
                <button type="button" className={SECONDARY_BTN} onClick={() => handleOpenChange(false)}>
                  Maybe later
                </button>
                {onNavigate ? (
                  <button type="button" className={PRIMARY_BTN} onClick={goToSubscription}>
                    View paid features
                  </button>
                ) : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
