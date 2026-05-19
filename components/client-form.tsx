"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AccountOwner, AccountType, InsuranceDeductible } from "@/lib/types";

type AccountRow = {
  id?: string;
  label: string;
  type: AccountType;
  owner: AccountOwner;
  last4: string;
  interestRate: string;
};

type Initial = {
  client1Name?: string;
  client1Dob?: string | Date | null;
  client1Ssn4?: string;
  client2Name?: string | null;
  client2Dob?: string | Date | null;
  client2Ssn4?: string | null;
  monthlyInflow?: number;
  monthlyOutflow?: number;
  privateReserveTargetOverride?: number | null;
  trustAddress?: string | null;
  trustValue?: number | null;
  accounts?: AccountRow[];
  insuranceDeductibles?: InsuranceDeductible[];
};

type Props = {
  mode: "create" | "edit";
  clientId?: string;
  initial?: Initial;
};

function toDateInput(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toISOString().slice(0, 10);
}

export function ClientForm({ mode, clientId, initial }: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [client1Name, setClient1Name] = useState(initial?.client1Name ?? "");
  const [client1Dob, setClient1Dob] = useState(toDateInput(initial?.client1Dob));
  const [client1Ssn4, setClient1Ssn4] = useState(initial?.client1Ssn4 ?? "");
  const [hasSpouse, setHasSpouse] = useState(!!initial?.client2Name);
  const [client2Name, setClient2Name] = useState(initial?.client2Name ?? "");
  const [client2Dob, setClient2Dob] = useState(toDateInput(initial?.client2Dob));
  const [client2Ssn4, setClient2Ssn4] = useState(initial?.client2Ssn4 ?? "");

  const [monthlyInflow, setMonthlyInflow] = useState(String(initial?.monthlyInflow ?? ""));
  const [monthlyOutflow, setMonthlyOutflow] = useState(String(initial?.monthlyOutflow ?? ""));
  const [reserveOverride, setReserveOverride] = useState(
    initial?.privateReserveTargetOverride ? String(initial.privateReserveTargetOverride) : "",
  );

  const [trustAddress, setTrustAddress] = useState(initial?.trustAddress ?? "");
  const [trustValue, setTrustValue] = useState(initial?.trustValue ? String(initial.trustValue) : "");

  const [deductibles, setDeductibles] = useState<InsuranceDeductible[]>(
    initial?.insuranceDeductibles ?? [],
  );

  const [accounts, setAccounts] = useState<AccountRow[]>(
    initial?.accounts ?? [
      { label: "", type: "retirement", owner: "client1", last4: "", interestRate: "" },
    ],
  );

  function addAccount(type: AccountType) {
    setAccounts((prev) => [
      ...prev,
      {
        label: "",
        type,
        owner: type === "non_retirement" || type === "liability" ? "joint" : "client1",
        last4: "",
        interestRate: "",
      },
    ]);
  }

  function updateAccount(idx: number, patch: Partial<AccountRow>) {
    setAccounts((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  }

  function removeAccount(idx: number) {
    setAccounts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      client1Name,
      client1Dob,
      client1Ssn4,
      client2Name: hasSpouse ? client2Name : null,
      client2Dob: hasSpouse ? client2Dob : null,
      client2Ssn4: hasSpouse ? client2Ssn4 : null,
      monthlyInflow: parseInt(monthlyInflow || "0", 10),
      monthlyOutflow: parseInt(monthlyOutflow || "0", 10),
      privateReserveTargetOverride: reserveOverride ? parseInt(reserveOverride, 10) : null,
      insuranceDeductibles: deductibles,
      trustAddress: trustAddress || null,
      trustValue: trustValue ? parseInt(trustValue, 10) : null,
      accounts: accounts.map((a, idx) => ({
        id: a.id,
        label: a.label,
        type: a.type,
        owner: a.owner,
        last4: a.last4 || null,
        interestRate: a.interestRate ? parseFloat(a.interestRate) : null,
        order: idx,
      })),
    };

    const url = mode === "create" ? "/api/clients" : `/api/clients/${clientId}`;
    const method = mode === "create" ? "POST" : "PATCH";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(JSON.stringify(data.error ?? "Failed to save"));
      setSubmitting(false);
      return;
    }

    const { id } = await res.json();
    router.push(`/clients/${id}`);
    router.refresh();
  }

  const accountsByType = {
    retirement: accounts.map((a, i) => ({ a, i })).filter((x) => x.a.type === "retirement"),
    non_retirement: accounts.map((a, i) => ({ a, i })).filter((x) => x.a.type === "non_retirement"),
    liability: accounts.map((a, i) => ({ a, i })).filter((x) => x.a.type === "liability"),
  };

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <Section title="Household">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Client 1 name">
            <input className={inputCls} value={client1Name} onChange={(e) => setClient1Name(e.target.value)} required />
          </Field>
          <Field label="Date of birth">
            <input type="date" className={inputCls} value={client1Dob} onChange={(e) => setClient1Dob(e.target.value)} required />
          </Field>
          <Field label="Last 4 SSN">
            <input className={inputCls} maxLength={4} value={client1Ssn4} onChange={(e) => setClient1Ssn4(e.target.value)} required />
          </Field>
        </div>
        <label className="inline-flex items-center gap-2 mt-4 text-sm">
          <input type="checkbox" checked={hasSpouse} onChange={(e) => setHasSpouse(e.target.checked)} />
          Married / joint household
        </label>
        {hasSpouse && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <Field label="Client 2 name">
              <input className={inputCls} value={client2Name} onChange={(e) => setClient2Name(e.target.value)} required={hasSpouse} />
            </Field>
            <Field label="Date of birth">
              <input type="date" className={inputCls} value={client2Dob} onChange={(e) => setClient2Dob(e.target.value)} required={hasSpouse} />
            </Field>
            <Field label="Last 4 SSN">
              <input className={inputCls} maxLength={4} value={client2Ssn4} onChange={(e) => setClient2Ssn4(e.target.value)} required={hasSpouse} />
            </Field>
          </div>
        )}
      </Section>

      <Section title="Cashflow basics" subtitle="Static values that rarely change quarter-to-quarter">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Monthly inflow (after tax)" prefix="$">
            <input type="number" className={inputCls} value={monthlyInflow} onChange={(e) => setMonthlyInflow(e.target.value)} required />
          </Field>
          <Field label="Monthly outflow (agreed budget)" prefix="$">
            <input type="number" className={inputCls} value={monthlyOutflow} onChange={(e) => setMonthlyOutflow(e.target.value)} required />
          </Field>
          <Field label="Private Reserve target override" prefix="$" hint="Leave blank to auto-compute">
            <input type="number" className={inputCls} value={reserveOverride} onChange={(e) => setReserveOverride(e.target.value)} />
          </Field>
        </div>
      </Section>

      <Section title="Insurance deductibles" subtitle="Used to compute the Private Reserve target">
        <div className="space-y-2">
          {deductibles.map((d, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <input
                className={inputCls + " flex-1"}
                placeholder="Label (e.g. Home, Auto, Health)"
                value={d.label}
                onChange={(e) =>
                  setDeductibles((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                }
              />
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
                <input
                  type="number"
                  className={inputCls + " pl-7 w-40"}
                  value={d.amount || ""}
                  onChange={(e) =>
                    setDeductibles((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, amount: parseInt(e.target.value || "0", 10) } : x)),
                    )
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => setDeductibles((prev) => prev.filter((_, i) => i !== idx))}
                className="text-xs text-muted hover:text-red-600 px-2"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setDeductibles((prev) => [...prev, { label: "", amount: 0 }])}
            className="text-sm font-medium text-brand hover:underline"
          >
            + Add deductible
          </button>
        </div>
      </Section>

      <Section title="Trust" subtitle="Usually the client's primary residence (updated quarterly from Zillow)">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <Field label="Property address">
              <input className={inputCls} value={trustAddress} onChange={(e) => setTrustAddress(e.target.value)} />
            </Field>
          </div>
          <Field label="Current Zillow value" prefix="$">
            <input type="number" className={inputCls} value={trustValue} onChange={(e) => setTrustValue(e.target.value)} />
          </Field>
        </div>
      </Section>

      <Section title="Accounts" subtitle="Static account structure. Quarterly balances are entered when generating a report.">
        <AccountGroup
          title="Retirement"
          rows={accountsByType.retirement}
          allowOwner={["client1", "client2"]}
          onUpdate={updateAccount}
          onRemove={removeAccount}
          showInterest={false}
        />
        <button type="button" onClick={() => addAccount("retirement")} className="text-sm font-medium text-brand hover:underline mt-2">
          + Add retirement account
        </button>

        <div className="mt-6">
          <AccountGroup
            title="Non-retirement"
            rows={accountsByType.non_retirement}
            allowOwner={["client1", "client2", "joint"]}
            onUpdate={updateAccount}
            onRemove={removeAccount}
            showInterest={false}
          />
          <button type="button" onClick={() => addAccount("non_retirement")} className="text-sm font-medium text-brand hover:underline mt-2">
            + Add non-retirement account
          </button>
        </div>

        <div className="mt-6">
          <AccountGroup
            title="Liabilities"
            rows={accountsByType.liability}
            allowOwner={["client1", "client2", "joint"]}
            onUpdate={updateAccount}
            onRemove={removeAccount}
            showInterest
          />
          <button type="button" onClick={() => addAccount("liability")} className="text-sm font-medium text-brand hover:underline mt-2">
            + Add liability
          </button>
        </div>
      </Section>

      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</div>}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-light disabled:opacity-50"
        >
          {submitting ? "Saving…" : mode === "create" ? "Create client" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

const inputCls =
  "block w-full rounded-md border border-border bg-surface px-3 py-2 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-surface p-6">
      <div className="mb-4">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  prefix,
  children,
}: {
  label: string;
  hint?: string;
  prefix?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="text-xs font-medium text-foreground mb-1">{label}</div>
      {prefix ? (
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">{prefix}</span>
          <div className="[&_input]:pl-7">{children}</div>
        </div>
      ) : (
        children
      )}
      {hint && <div className="text-xs text-muted mt-1">{hint}</div>}
    </label>
  );
}

function AccountGroup({
  title,
  rows,
  allowOwner,
  onUpdate,
  onRemove,
  showInterest,
}: {
  title: string;
  rows: { a: AccountRow; i: number }[];
  allowOwner: AccountOwner[];
  onUpdate: (idx: number, patch: Partial<AccountRow>) => void;
  onRemove: (idx: number) => void;
  showInterest: boolean;
}) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-muted italic">None</p>
      ) : (
        <div className="space-y-2">
          {rows.map(({ a, i }) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <input
                className={inputCls + " col-span-4"}
                placeholder="Account label"
                value={a.label}
                onChange={(e) => onUpdate(i, { label: e.target.value })}
                required
              />
              <select
                className={inputCls + " col-span-2"}
                value={a.owner}
                onChange={(e) => onUpdate(i, { owner: e.target.value as AccountOwner })}
              >
                {allowOwner.map((o) => (
                  <option key={o} value={o}>
                    {o === "joint" ? "Joint" : o === "client1" ? "Client 1" : "Client 2"}
                  </option>
                ))}
              </select>
              <input
                className={inputCls + " col-span-2"}
                placeholder="Last 4"
                maxLength={4}
                value={a.last4}
                onChange={(e) => onUpdate(i, { last4: e.target.value })}
              />
              {showInterest ? (
                <input
                  type="number"
                  step="0.01"
                  className={inputCls + " col-span-2"}
                  placeholder="Rate %"
                  value={a.interestRate}
                  onChange={(e) => onUpdate(i, { interestRate: e.target.value })}
                />
              ) : (
                <div className="col-span-2" />
              )}
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="col-span-2 text-xs text-muted hover:text-red-600 text-right"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
