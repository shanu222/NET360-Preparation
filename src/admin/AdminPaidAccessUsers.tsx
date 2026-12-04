import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../app/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../app/components/ui/card';
import { Button } from '../app/components/ui/button';
import { Input } from '../app/components/ui/input';
import { Badge } from '../app/components/ui/badge';
import { Switch } from '../app/components/ui/switch';
import { handleApiError } from '../app/lib/userToast';

type PaidAccessGrant = {
  service: string;
  status: 'active' | 'expired' | 'revoked';
  source: string;
  startsAt: string | null;
  expiresAt: string | null;
  grantedAt: string | null;
  grantedByEmail: string;
  notes: string;
};

type PaidAccessUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  hasActiveAccess: boolean;
  latestExpiresAt: string | null;
  grants: PaidAccessGrant[];
};

type PaidAccessPayload = {
  total: number;
  activeCount: number;
  users: PaidAccessUser[];
};

const SERVICE_LABELS: Record<string, string> = {
  tests: 'Tests',
  preparation: 'Preparation',
  community: 'Community',
  videos: 'Videos',
  ai_mentor: 'AI Mentor',
  preparation_legacy: 'Preparation (old grant)',
  subscription: 'Subscription',
};

const STATUS_TONE: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  expired: 'bg-amber-100 text-amber-800',
  revoked: 'bg-slate-200 text-slate-700',
};

function formatDate(value: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}

function csvCell(value: unknown) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function AdminPaidAccessUsers() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PaidAccessPayload | null>(null);
  const [query, setQuery] = useState('');
  const [onlyActive, setOnlyActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await apiRequest<PaidAccessPayload>('/api/admin/paid-access/users');
      setData(payload);
    } catch (error) {
      handleApiError(error, 'Could not load paid access users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && !data) void load();
  }, [open, data, load]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.users || []).filter((user) => {
      if (onlyActive && !user.hasActiveAccess) return false;
      if (!q) return true;
      return `${user.email} ${user.firstName} ${user.lastName}`.toLowerCase().includes(q);
    });
  }, [data, query, onlyActive]);

  const exportCsv = () => {
    const header = ['Name', 'Email', 'Service', 'Status', 'Source', 'Starts', 'Expires', 'Granted by'];
    const lines = [header.join(',')];
    for (const user of rows) {
      for (const grant of user.grants) {
        lines.push([
          `${user.firstName} ${user.lastName}`.trim(),
          user.email,
          SERVICE_LABELS[grant.service] || grant.service,
          grant.status,
          grant.source,
          formatDate(grant.startsAt),
          formatDate(grant.expiresAt),
          grant.grantedByEmail,
        ].map(csvCell).join(','));
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `net360-paid-access-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Paid Access Users</CardTitle>
            <CardDescription>
              Everyone who has been given paid access, by an admin or by payment.
            </CardDescription>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch checked={open} onCheckedChange={setOpen} aria-label="Show paid access users" />
            {open ? 'Hide' : 'Show'}
          </label>
        </div>
      </CardHeader>
      {open ? (
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-100 text-emerald-800">Active: {data?.activeCount ?? 0}</Badge>
            <Badge className="bg-slate-100 text-slate-800">Total ever granted: {data?.total ?? 0}</Badge>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or email"
              className="h-9 max-w-xs"
            />
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={onlyActive} onCheckedChange={setOnlyActive} aria-label="Only active access" />
              Only active
            </label>
            <Button type="button" size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
              {loading ? 'Loading...' : 'Refresh'}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={exportCsv} disabled={!rows.length}>
              Export CSV
            </Button>
          </div>

          {loading && !data ? <p className="text-sm text-muted-foreground">Loading...</p> : null}
          {!loading && data && !rows.length ? (
            <p className="text-sm text-muted-foreground">No users match.</p>
          ) : null}

          {rows.length ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  <tr>
                    <th className="px-3 py-2">User</th>
                    <th className="px-3 py-2">Access</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((user) => (
                    <tr key={user.id} className="border-t align-top">
                      <td className="px-3 py-2">
                        <p className="font-medium">{`${user.firstName} ${user.lastName}`.trim() || '—'}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col gap-1">
                          {user.grants.map((grant) => (
                            <div key={grant.service} className="flex flex-wrap items-center gap-2">
                              <span className="min-w-[150px] font-medium">{SERVICE_LABELS[grant.service] || grant.service}</span>
                              <Badge className={STATUS_TONE[grant.status] || STATUS_TONE.revoked}>{grant.status}</Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(grant.startsAt)} → {formatDate(grant.expiresAt)}
                                {grant.grantedByEmail ? ` · by ${grant.grantedByEmail}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  );
}
