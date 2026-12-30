import { useEffect, useState, type FormEvent } from 'react';
import { PayoutStatusBadge } from '../components/ResellerUi';
import api, { type ResellerDashboardData, type ResellerPayout } from '../services/api';
import { referralJoinLink } from '../utils/referral';
import { formatCommission, formatDateTime, formatMoney, formatPayoutMethod } from '../utils/resellerFormat';

const panel = 'rounded-xl border border-slate-200 bg-white p-5 sm:p-6';
const button = 'rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';
const primary = 'rounded-lg bg-[#2F4858] px-4 py-2 text-sm font-semibold text-white hover:bg-[#243845] disabled:opacity-50';
const field = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2';
const row = 'flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-3 text-sm';

export default function ResellerDashboard({ view = 'overview' }: { view?: 'overview' | 'payouts' }) {
  const isOverview = view === 'overview';
  const [data, setData] = useState<ResellerDashboardData | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPayout, setShowPayout] = useState(false);
  const [method, setMethod] = useState<ResellerPayout['method']>('mobile_money');
  const [cancelId, setCancelId] = useState<number | null>(null);

  useEffect(() => {
    let ignore = false;
    void api.getMyResellerDashboard().then((response) => {
      if (ignore) return;
      if (response.data) setData(response.data);
      setLoadError(response.error || (response.data ? '' : 'Could not load the dashboard.'));
      setLoading(false);
    });
    return () => { ignore = true; };
  }, [revision]);

  function reload() {
    setLoadError('');
    setLoading(true);
    setRevision((value) => value + 1);
  }

  async function copyLink() {
    if (!data) return;
    setActionError('');
    setFeedback('');
    try {
      await navigator.clipboard.writeText(referralJoinLink(data.reseller.referral_code));
      setFeedback('Referral link copied.');
    } catch {
      setActionError('Could not copy the link. Select and copy it from the referral field.');
    }
  }

  async function requestPayout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || saving || loading || loadError) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setActionError('');
    setFeedback('');
    const response = await api.requestMyResellerPayout({
      amount: Number(form.get('amount')),
      method,
      account_name: String(form.get('account_name') || '').trim(),
      account_number: String(form.get('account_number') || '').trim(),
      bank_name: method === 'bank' ? String(form.get('bank_name') || '').trim() : undefined,
    });
    setSaving(false);
    if (response.error) {
      setActionError(response.error);
      return;
    }
    setShowPayout(false);
    setFeedback(response.message || 'Payout request sent.');
    reload();
  }

  async function cancelPayout(id: number) {
    if (saving || loading || loadError) return;
    setSaving(true);
    setActionError('');
    setFeedback('');
    const response = await api.cancelMyResellerPayout(id);
    setSaving(false);
    if (response.error) {
      setActionError(response.error);
      return;
    }
    setCancelId(null);
    setFeedback(response.message || 'Payout request cancelled.');
    reload();
  }

  const money = (amount: number) => formatMoney(amount, data?.currency);
  const canRequest = data && data.balance.available_balance >= data.min_payout_amount;

  return (
    <div className="space-y-5 text-slate-900" aria-busy={loading}>
      {isOverview && data && <h2 className="text-2xl font-bold">{data.reseller.name}</h2>}
      {loading && <p role="status">Loading dashboard…</p>}
      {loadError && (
        <div className={panel}>
          <p role="alert" className="mb-3 text-red-700">{loadError}</p>
          <button className={button} onClick={reload}>Try again</button>
        </div>
      )}
      {feedback && <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-green-900">{feedback}</p>}
      {actionError && <p role="alert" className="rounded-lg bg-red-100 px-4 py-3 text-red-900">{actionError}</p>}

      {data && <>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ['Available balance', data.balance.available_balance],
            ['Total earned', data.balance.total_earned],
            ['Pending payouts', data.balance.pending_payouts],
            ['Paid out', data.balance.paid_out],
          ].map(([label, amount], index) => (
            <div key={label} className={index === 0 ? 'rounded-xl bg-[#2F4858] p-5 text-white' : panel}>
              <dt className="text-sm font-medium">{label}</dt>
              <dd className="mt-2 text-xl font-bold">{money(Number(amount))}</dd>
            </div>
          ))}
        </dl>

        {isOverview ? <>
          <section className={panel}>
            <h2 className="text-lg font-semibold">Referral link</h2>
            <p className="mt-1 text-sm text-slate-600">
              Code <strong>{data.reseller.referral_code}</strong> · {formatCommission(data.reseller.commission_type, data.reseller.commission_value)}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input aria-label="Referral link" readOnly value={referralJoinLink(data.reseller.referral_code)}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm"
                onFocus={(event) => event.currentTarget.select()} />
              <button className={button} onClick={() => void copyLink()}>Copy link</button>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className={panel}>
              <h2 className="mb-3 text-lg font-semibold">Referred garages ({data.garages.length})</h2>
              {data.garages.length === 0 && <p className="text-sm text-slate-600">No garages have joined through your referral yet.</p>}
              <ul className="max-h-96 overflow-y-auto">
                {data.garages.map((garage) => (
                  <li key={garage.garage_id ?? `owner-${garage.garage_admin_id}`} className={row}>
                    <div>
                      <p className="font-semibold">{garage.garage_name || garage.owner_name}</p>
                      <p className="text-slate-600">{garage.approved ? `${garage.paid_services_count} paid services` : 'Awaiting approval'}</p>
                    </div>
                    <span className="font-semibold">{money(garage.total_earned)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className={panel}>
              <h2 className="mb-3 text-lg font-semibold">Recent commissions</h2>
              {data.recent_commissions.length === 0 && <p className="text-sm text-slate-600">No commissions earned yet.</p>}
              <ul>
                {data.recent_commissions.map((commission) => (
                  <li key={commission.id} className={row}>
                    <div>
                      <p className="font-semibold">{commission.garage?.name || `Service #${commission.service_id}`}</p>
                      <p className="text-slate-600">{formatDateTime(commission.earned_at)}</p>
                    </div>
                    <span className="font-semibold">{money(commission.amount)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </> : (
          <section className={panel}>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Recent payouts</h2>
                <p className="text-sm text-slate-600">Minimum payout {money(data.min_payout_amount)}</p>
              </div>
              {!showPayout && <button className={primary} disabled={!canRequest || saving || loading || !!loadError}
                onClick={() => { setMethod('mobile_money'); setShowPayout(true); }}>Request payout</button>}
            </div>
            {showPayout && (
              <form onSubmit={requestPayout} className="mb-5 grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
                <label className="text-sm font-medium">Amount ({data.currency})
                  <input className={field} type="number" name="amount" required step={1}
                    min={data.min_payout_amount} max={data.balance.available_balance} />
                </label>
                <label className="text-sm font-medium">Payment method
                  <select className={field} value={method} onChange={(event) => setMethod(event.target.value === 'bank' ? 'bank' : 'mobile_money')}>
                    <option value="mobile_money">Mobile money</option>
                    <option value="bank">Bank transfer</option>
                  </select>
                </label>
                <label className="text-sm font-medium">Account holder
                  <input className={field} name="account_name" required />
                </label>
                <label className="text-sm font-medium">{method === 'bank' ? 'Account number' : 'Mobile money number'}
                  <input className={field} name="account_number" required />
                </label>
                {method === 'bank' && <label className="text-sm font-medium">Bank name
                  <input className={field} name="bank_name" required />
                </label>}
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button className={primary} disabled={saving || loading || !canRequest || !!loadError}>{saving ? 'Saving…' : 'Submit payout request'}</button>
                  <button type="button" className={button} disabled={saving} onClick={() => setShowPayout(false)}>Close</button>
                </div>
              </form>
            )}
            {data.recent_payouts.length === 0 && <p className="text-sm text-slate-600">No payout requests yet.</p>}
            <ul>
              {data.recent_payouts.map((payout) => (
                <li key={payout.id} className={row}>
                  <div>
                    <p className="font-semibold">{money(payout.amount)} · {formatPayoutMethod(payout)}</p>
                    <p className="text-slate-600">{formatDateTime(payout.created_at)}</p>
                    {payout.admin_note && <p className="text-slate-600">{payout.admin_note}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PayoutStatusBadge status={payout.status} />
                    {payout.status === 'pending' && (
                      cancelId === payout.id ? <>
                        <button className={button} disabled={saving || loading || !!loadError} onClick={() => void cancelPayout(payout.id)}>Confirm cancellation</button>
                        <button className={button} disabled={saving} onClick={() => setCancelId(null)}>Keep request</button>
                      </> : <button className={button} disabled={saving || loading || !!loadError} onClick={() => setCancelId(payout.id)}>Cancel request</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>}
    </div>
  );
}
