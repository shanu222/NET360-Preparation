import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../app/lib/api';
import {
  FSC_GROUP_LABELS,
  FSC_PART_LABELS,
  REGISTRATION_STATUS_LABELS,
  type OnlineClassRegistration,
  type RegistrationStatus,
} from '../app/lib/onlineClasses';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../app/components/ui/card';
import { Button } from '../app/components/ui/button';
import { Input } from '../app/components/ui/input';
import { Badge } from '../app/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../app/components/ui/alert-dialog';
import { handleApiError, showSuccessToast } from '../app/lib/userToast';

const STATUS_TONE: Record<RegistrationStatus, string> = {
  new: 'bg-sky-100 text-sky-800',
  contacted: 'bg-amber-100 text-amber-800',
  enrolled: 'bg-emerald-100 text-emerald-800',
  not_interested: 'bg-slate-200 text-slate-700',
};

function whatsappLink(number: string) {
  let digits = number.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `92${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

function csvCell(value: unknown) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function AdminOnlineClassRegistrations() {
  const [rows, setRows] = useState<OnlineClassRegistration[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | 'all'>('all');
  const [pendingDelete, setPendingDelete] = useState<OnlineClassRegistration | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await apiRequest<{ registrations: OnlineClassRegistration[] }>('/api/admin/online-classes/registrations');
      setRows(payload.registrations || []);
    } catch (error) {
      handleApiError(error, 'Could not load Online Classes registrations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return [row.fullName, row.whatsapp, row.email, row.city, row.preferredProgram]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [rows, query, statusFilter]);

  const updateStatus = async (row: OnlineClassRegistration, status: RegistrationStatus) => {
    try {
      await apiRequest(`/api/admin/online-classes/registrations/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setRows((current) => current.map((r) => (r.id === row.id ? { ...r, status } : r)));
    } catch (error) {
      handleApiError(error, 'Could not update status.');
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await apiRequest(`/api/admin/online-classes/registrations/${pendingDelete.id}`, { method: 'DELETE' });
      setRows((current) => current.filter((r) => r.id !== pendingDelete.id));
      showSuccessToast('Registration deleted.');
    } catch (error) {
      handleApiError(error, 'Could not delete registration.');
    } finally {
      setPendingDelete(null);
    }
  };

  const exportCsv = () => {
    const header = [
      'Date', 'Full Name', 'WhatsApp', 'Email', 'City', 'Group', 'FSc Part', 'Preferred Program', 'NET Attempt',
      'Subjects', 'Appeared Before', 'Previous NET', 'Previous Year', 'Previous Score', 'Status', 'Account Email',
    ];
    const lines = filtered.map((r) => [
      new Date(r.createdAt).toLocaleString(), r.fullName, r.whatsapp, r.email, r.city,
      FSC_GROUP_LABELS[r.fscGroup] || r.fscGroup, FSC_PART_LABELS[r.fscPart] || r.fscPart, r.preferredProgram,
      r.netAttempt, r.subjects.join('; '), r.appearedInNetBefore ? 'Yes' : 'No', r.previousNet, r.previousNetYear,
      r.previousNetScore, REGISTRATION_STATUS_LABELS[r.status] || r.status, r.accountEmail,
    ].map(csvCell).join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `online-classes-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }, [rows]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Online Classes — Registered Students</CardTitle>
            <CardDescription>Students who filled the Online Classes registration form on the website.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={exportCsv} disabled={!filtered.length}>
              Export CSV
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
              {loading ? 'Loading…' : 'Refresh'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, WhatsApp, email, city…"
            className="max-w-xs"
          />
          {(['all', 'new', 'contacted', 'enrolled', 'not_interested'] as const).map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              variant={statusFilter === s ? 'default' : 'outline'}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : REGISTRATION_STATUS_LABELS[s]} ({counts[s] || 0})
            </Button>
          ))}
        </div>

        {!filtered.length ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
            {loading ? 'Loading registrations…' : 'No registrations yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <div key={r.id} className="rounded-xl border bg-white p-4 shadow-sm [.dark_&]:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 [.dark_&]:text-slate-100">{r.fullName}</p>
                    <p className="text-xs text-slate-500">
                      Registered {new Date(r.createdAt).toLocaleString()}
                      {r.accountEmail ? ` · account ${r.accountEmail}` : ''}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[r.status]}`}>
                    {REGISTRATION_STATUS_LABELS[r.status]}
                  </span>
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div><dt className="text-xs text-slate-500">WhatsApp</dt><dd><a className="text-indigo-600 underline" href={whatsappLink(r.whatsapp)} target="_blank" rel="noopener noreferrer">{r.whatsapp}</a></dd></div>
                  <div><dt className="text-xs text-slate-500">Email</dt><dd>{r.email ? <a className="text-indigo-600 underline" href={`mailto:${r.email}`}>{r.email}</a> : '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">City</dt><dd>{r.city || '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">Group</dt><dd>{FSC_GROUP_LABELS[r.fscGroup] || r.fscGroup}</dd></div>
                  <div><dt className="text-xs text-slate-500">FSc</dt><dd>{FSC_PART_LABELS[r.fscPart] || r.fscPart}</dd></div>
                  <div><dt className="text-xs text-slate-500">Preferred program</dt><dd>{r.preferredProgram || '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">NET attempt</dt><dd>{r.netAttempt || '—'}</dd></div>
                  <div>
                    <dt className="text-xs text-slate-500">Subjects</dt>
                    <dd className="flex flex-wrap gap-1">{r.subjects.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Appeared in NET before</dt>
                    <dd>
                      {r.appearedInNetBefore
                        ? `Yes — ${r.previousNet}, ${r.previousNetYear}, score ${r.previousNetScore}`
                        : 'No'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                  <span className="text-xs text-slate-500">Set status:</span>
                  {(Object.keys(REGISTRATION_STATUS_LABELS) as RegistrationStatus[]).map((s) => (
                    <Button
                      key={s}
                      type="button"
                      size="sm"
                      variant={r.status === s ? 'default' : 'outline'}
                      onClick={() => void updateStatus(r, s)}
                      disabled={r.status === s}
                    >
                      {REGISTRATION_STATUS_LABELS[s]}
                    </Button>
                  ))}
                  <Button type="button" size="sm" variant="ghost" className="ml-auto text-rose-600" onClick={() => setPendingDelete(r)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this registration?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.fullName}'s registration will be removed permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
