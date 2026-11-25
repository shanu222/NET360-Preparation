import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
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
import { Button } from '../ui/button';
import { Input } from '../ui/input';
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
import { handleApiError } from '../../lib/userToast';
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

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-slate-700 dark:bg-slate-900/50">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950 dark:text-slate-100">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white">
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
      <Label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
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
}: {
  options: readonly T[];
  value: T | T[] | '';
  onChange: (next: T) => void;
  labels?: Partial<Record<T, string>>;
  multi?: boolean;
}) {
  const isActive = (option: T) => (multi ? (value as T[]).includes(option) : value === option);
  return (
    <div className="flex flex-wrap gap-2" role={multi ? 'group' : 'radiogroup'}>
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
              'min-h-10 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all',
              active
                ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-[0_6px_16px_rgba(99,102,241,0.35)]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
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
  const { token } = useAuth();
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
    } catch (err) {
      handleApiError(err, 'Could not submit your registration. Please try again.');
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
      <DialogContent className="gap-0 overflow-x-hidden border-0 p-0 sm:max-w-2xl md:max-w-2xl">
        {!submitted ? (
          <form onSubmit={submit} noValidate>
            <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 px-6 pb-6 pt-7 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" aria-hidden />
              <div className="relative flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div>
                  <DialogTitle className="text-xl font-bold text-white">Register for Online Classes</DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-white/85">
                    Live classes with NUST alumni and gold medalists. Fill in your details and our team will confirm your seat on WhatsApp.
                  </DialogDescription>
                </div>
              </div>
            </div>

            <div className="space-y-4 bg-slate-50 px-4 py-5 sm:px-6 dark:bg-slate-950">
              <Section step={1} title="Your details">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FieldBlock label="Full name" required htmlFor="oc-name">
                    <Input id="oc-name" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="e.g. Ali Khan" autoComplete="name" maxLength={80} />
                  </FieldBlock>
                  <FieldBlock label="WhatsApp number" required htmlFor="oc-whatsapp">
                    <Input id="oc-whatsapp" value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="03XX XXXXXXX" inputMode="tel" autoComplete="tel" maxLength={20} />
                  </FieldBlock>
                  <FieldBlock label="Email address" htmlFor="oc-email">
                    <Input id="oc-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" autoComplete="email" maxLength={120} />
                  </FieldBlock>
                  <FieldBlock label="City" required htmlFor="oc-city">
                    <Input id="oc-city" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Islamabad" autoComplete="address-level2" maxLength={60} />
                  </FieldBlock>
                </div>
              </Section>

              <Section step={2} title="Your studies">
                <FieldBlock label="Are you Pre-Engineering or Pre-Medical?" required>
                  <ChoicePills<FscGroup>
                    options={['pre-engineering', 'pre-medical']}
                    labels={FSC_GROUP_LABELS}
                    value={form.fscGroup}
                    onChange={(v) => set('fscGroup', v)}
                  />
                </FieldBlock>
                <FieldBlock label="Are you in FSc Part 1 or Part 2?" required>
                  <ChoicePills<FscPart>
                    options={['part-1', 'part-2']}
                    labels={FSC_PART_LABELS}
                    value={form.fscPart}
                    onChange={(v) => set('fscPart', v)}
                  />
                </FieldBlock>
                <FieldBlock label="Preferred study program / NUST program" htmlFor="oc-program">
                  <Input id="oc-program" value={form.preferredProgram} onChange={(e) => set('preferredProgram', e.target.value)} placeholder="e.g. Electrical Engineering" maxLength={100} />
                </FieldBlock>
                <FieldBlock label="Which NET are you preparing for?" required>
                  <ChoicePills options={NET_ATTEMPT_OPTIONS} value={form.netAttempt as (typeof NET_ATTEMPT_OPTIONS)[number] | ''} onChange={(v) => set('netAttempt', v)} />
                </FieldBlock>
                <FieldBlock label="Subjects you want help with" required>
                  <ChoicePills multi options={ONLINE_CLASS_SUBJECTS} value={form.subjects as (typeof ONLINE_CLASS_SUBJECTS)[number][]} onChange={toggleSubject} />
                </FieldBlock>
              </Section>

              <Section step={3} title="Previous NET experience">
                <FieldBlock label="Have you appeared in NET before?" required>
                  <ChoicePills<'yes' | 'no'>
                    options={['yes', 'no']}
                    labels={{ yes: 'Yes', no: 'No' }}
                    value={form.appearedInNetBefore === null ? '' : form.appearedInNetBefore ? 'yes' : 'no'}
                    onChange={(v) => set('appearedInNetBefore', v === 'yes')}
                  />
                </FieldBlock>
                {form.appearedInNetBefore ? (
                  <div className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-500/30 dark:bg-indigo-950/30">
                    <FieldBlock label="Which NET?" required>
                      <ChoicePills options={NET_ATTEMPT_OPTIONS} value={form.previousNet as (typeof NET_ATTEMPT_OPTIONS)[number] | ''} onChange={(v) => set('previousNet', v)} />
                    </FieldBlock>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldBlock label="Year" required htmlFor="oc-year">
                        <select
                          id="oc-year"
                          value={form.previousNetYear}
                          onChange={(e) => set('previousNetYear', e.target.value)}
                          className="border-input h-9 w-full rounded-md border bg-white px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:bg-slate-900"
                        >
                          <option value="">Select year</option>
                          {yearOptions.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </FieldBlock>
                      <FieldBlock label="Score (out of 200)" required htmlFor="oc-score">
                        <Input id="oc-score" value={form.previousNetScore} onChange={(e) => set('previousNetScore', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 135" inputMode="decimal" maxLength={6} />
                      </FieldBlock>
                    </div>
                  </div>
                ) : null}
              </Section>

              {error ? (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" className="min-h-11 rounded-xl" onClick={() => handleOpenChange(false)} disabled={submitting}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-white shadow-md hover:from-indigo-500 hover:to-violet-500"
                  disabled={submitting}
                >
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Submit registration
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div>
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 px-6 pb-6 pt-8 text-center text-white">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <DialogTitle className="mt-3 text-xl font-bold text-white">Registration received!</DialogTitle>
              <DialogDescription className="mx-auto mt-1 max-w-md text-sm text-white/90">
                Thank you{form.fullName ? `, ${form.fullName.split(' ')[0]}` : ''}. A member of our team will contact you on WhatsApp
                {form.whatsapp ? ` (${form.whatsapp})` : ''} shortly to confirm your seat.
              </DialogDescription>
              <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs">
                <MessageCircle className="h-3.5 w-3.5" /> Keep your WhatsApp active
              </p>
            </div>

            <div className="space-y-4 bg-slate-50 px-4 py-5 sm:px-6 dark:bg-slate-950">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-indigo-950 dark:text-slate-100">
                  <Sparkles className="h-4 w-4 text-amber-500" /> Want to stand out in the crowd?
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Classes teach you the concepts — practice is what gets you the merit. Thousands of students sit NET every year;
                  these NET360 tools on the website help you practise more, find your weak areas, and stay ahead of the competition.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {pricing.modules.map(({ key, icon: Icon, title, description, price }) => (
                  <div key={key} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
                      <p className="mt-1 text-sm font-semibold text-violet-700 dark:text-violet-300">
                        {formatPkr(price)} <span className="text-xs font-normal text-slate-500">/ 6 months</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-center dark:border-amber-500/30 dark:from-amber-950/40 dark:to-orange-950/30">
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  All 4 modules together: <span className="font-semibold">{formatPkr(pricing.total)}</span> for 6 months
                </p>
                <p className="mt-1 text-2xl font-extrabold text-orange-600 dark:text-amber-300">
                  Just about PKR {pricing.perDay} per day
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Less than the cost of a cup of tea — for your NUST admission.</p>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" className="min-h-11 rounded-xl" onClick={() => handleOpenChange(false)}>
                  Maybe later
                </Button>
                {onNavigate ? (
                  <Button
                    type="button"
                    className="min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-white shadow-md hover:from-indigo-500 hover:to-violet-500"
                    onClick={goToSubscription}
                  >
                    View paid features
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
