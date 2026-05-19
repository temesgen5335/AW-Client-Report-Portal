"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AccountOwner, AccountType, InsuranceDeductible } from "@/lib/types";
import { computeCalculations, type CalcAccount } from "@/lib/calculations";
import { formatCurrency } from "@/lib/format";

type AccountRow = {
  accountId: string;
  label: string;
  type: AccountType;
  owner: AccountOwner;
  last4: string | null;
  interestRate: number | null;
  lastAmount: number | null;
  lastCashAmount: number | null;
};

type Props = {
  clientId: string;
  clientName: string;
  defaultQuarter: string;
  monthlyInflow: number;
  monthlyOutflow: number;
  privateReserveTargetOverride: number | null;
  trustValue: number | null;
  trustAddress: string | null;
  deductibles: InsuranceDeductible[];
  accounts: AccountRow[];
  lastPrivateReserveBalance: number | null;
};

export function ReportEntryForm(props: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [quarterLabel, setQuarterLabel] = useState(props.defaultQuarter);
  const [privateReserveBalance, setPrivateReserveBalance] = useState<string>("");
  const [trustValueOverride, setTrustValueOverride] = useState<string>("");

  const [balances, setBalances] = useState<Record<string, string>>({});
  const [cashAmounts, setCashAmounts] = useState<Record<string, string>>({});

  function parseNum(v: string): number {
    const n = parseInt(v.replace(/[^0-9-]/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
  }

  const allRequiredFilled = useMemo(() => {
    if (privateReserveBalance === "") return false;
    for (const a of props.accounts) {
      if (balances[a.accountId] === undefined || balances[a.accountId] === "") return false;
    }
    return true;
  }, [balances, privateReserveBalance, props.accounts]);

  const calcInput = useMemo(() => {
    const calcAccounts: CalcAccount[] = props.accounts.map((a) => ({
      id: a.accountId,
      label: a.label,
      type: a.type,
      owner: a.owner,
      last4: a.last4,
      interestRate: a.interestRate,
      balance: parseNum(balances[a.accountId] ?? ""),
      cashAmount: cashAmounts[a.accountId] ? parseNum(cashAmounts[a.accountId]) : null,
    }));
    return {
      monthlyInflow: props.monthlyInflow,
      monthlyOutflow: props.monthlyOutflow,
      privateReserveTargetOverride: props.privateReserveTargetOverride,
      privateReserveBalance: parseNum(privateReserveBalance),
      insuranceDeductibles: props.deductibles,
      trustValue: trustValueOverride ? parseNum(trustValueOverride) : props.trustValue,
      accounts: calcAccounts,
    };
  }, [balances, cashAmounts, privateReserveBalance, trustValueOverride, props]);

  const calcs = useMemo(() => computeCalculations(calcInput), [calcInput]);

  function useLast(accountId: string, lastAmount: number | null) {
    if (lastAmount == null) return;
    setBalances((prev) => ({ ...prev, [accountId]: String(lastAmount) }));
  }

  function useLastReserve() {
    if (props.lastPrivateReserveBalance == null) return;
    setPrivateReserveBalance(String(props.lastPrivateReserveBalance));
  }

  function useAllLast() {
    const next: Record<string, string> = {};
    for (const a of props.accounts) {
      if (a.lastAmount != null) next[a.accountId] = String(a.lastAmount);
    }
    setBalances(next);
    if (props.lastPrivateReserveBalance != null) {
      setPrivateReserveBalance(String(props.lastPrivateReserveBalance));
    }
  }

  async function onSubmit() {
    setError(null);
    setSubmitting(true);
    const payload = {
      clientId: props.clientId,
      quarterLabel,
      reportDate: new Date().toISOString(),
      privateReserveBalance: parseNum(privateReserveBalance),
      trustValueOverride: trustValueOverride ? parseNum(trustValueOverride) : null,
      balances: props.accounts.map((a) => ({
        accountId: a.accountId,
        amount: parseNum(balances[a.accountId] ?? "0"),
        cashAmount: cashAmounts[a.accountId] ? parseNum(cashAmounts[a.accountId]) : null,
      })),
    };
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(JSON.stringify(data.error ?? "Failed to create report"));
      setSubmitting(false);
      return;
    }
    const { id } = await res.json();
    router.push(`/clients/${props.clientId}/reports/${id}`);
    router.refresh();
  }

  const grouped = {
    client1Retirement: props.accounts.filter((a) => a.type === "retirement" && a.owner === "client1"),
    client2Retirement: props.accounts.filter((a) => a.type === "retirement" && a.owner === "client2"),
    nonRetirement: props.accounts.filter((a) => a.type === "non_retirement"),
    liabilities: props.accounts.filter((a) => a.type === "liability"),
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Section title="Report header">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Quarter">
              <input className={inputCls} value={quarterLabel} onChange={(e) => setQuarterLabel(e.target.value)} />
            </Field>
            <div className="flex items-end">
              <button
                type="button"
                onClick={useAllLast}
                disabled={!props.lastPrivateReserveBalance && !props.accounts.some((a) => a.lastAmount != null)}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Use all last-quarter values
              </button>
            </div>
          </div>
        </Section>

        <Section title="SACS — Cashflow" subtitle="Static cashflow values are inherited from the client profile.">
          <div className="grid grid-cols-3 gap-4 mb-4 text-sm">
            <Stat label="Inflow / mo" value={formatCurrency(props.monthlyInflow)} />
            <Stat label="Outflow / mo" value={formatCurrency(props.monthlyOutflow)} />
            <Stat label="Excess / mo" value={formatCurrency(calcs.excess)} highlight />
          </div>
          <BalanceField
            label="Private Reserve balance (current)"
            value={privateReserveBalance}
            onChange={setPrivateReserveBalance}
            lastValue={props.lastPrivateReserveBalance}
            onUseLast={useLastReserve}
          />
          <div className="mt-3 text-xs text-muted">
            Target = 6 × outflow + insurance deductibles ={" "}
            <span className="font-medium text-foreground">{formatCurrency(calcs.privateReserveTarget)}</span>
          </div>
        </Section>

        {(grouped.client1Retirement.length > 0 || grouped.client2Retirement.length > 0) && (
          <Section title="TCC — Retirement balances">
            {grouped.client1Retirement.length > 0 && (
              <BalanceGroup
                title="Client 1"
                rows={grouped.client1Retirement}
                balances={balances}
                onBalanceChange={(id, v) => setBalances((p) => ({ ...p, [id]: v }))}
                onUseLast={useLast}
              />
            )}
            {grouped.client2Retirement.length > 0 && (
              <BalanceGroup
                title="Client 2"
                rows={grouped.client2Retirement}
                balances={balances}
                onBalanceChange={(id, v) => setBalances((p) => ({ ...p, [id]: v }))}
                onUseLast={useLast}
              />
            )}
          </Section>
        )}

        {grouped.nonRetirement.length > 0 && (
          <Section title="TCC — Non-retirement balances">
            <BalanceGroup
              rows={grouped.nonRetirement}
              balances={balances}
              onBalanceChange={(id, v) => setBalances((p) => ({ ...p, [id]: v }))}
              cashAmounts={cashAmounts}
              onCashChange={(id, v) => setCashAmounts((p) => ({ ...p, [id]: v }))}
              showCash
              onUseLast={useLast}
            />
          </Section>
        )}

        <Section title="TCC — Trust" subtitle={props.trustAddress ?? "No trust on file"}>
          <BalanceField
            label="Zillow value (this quarter)"
            value={trustValueOverride}
            onChange={setTrustValueOverride}
            lastValue={props.trustValue}
            onUseLast={() => props.trustValue && setTrustValueOverride(String(props.trustValue))}
            optional
          />
        </Section>

        {grouped.liabilities.length > 0 && (
          <Section title="TCC — Liabilities" subtitle="Tracked separately. Never subtracted from net worth.">
            <BalanceGroup
              rows={grouped.liabilities}
              balances={balances}
              onBalanceChange={(id, v) => setBalances((p) => ({ ...p, [id]: v }))}
              onUseLast={useLast}
              showRate
            />
          </Section>
        )}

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
            type="button"
            onClick={onSubmit}
            disabled={!allRequiredFilled || submitting}
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-light disabled:opacity-40 disabled:cursor-not-allowed"
            title={!allRequiredFilled ? "Fill every balance to enable" : ""}
          >
            {submitting ? "Generating…" : "Generate report"}
          </button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 self-start space-y-4">
        <div className="rounded-lg border border-border bg-surface p-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted mb-3">Live totals</h3>
          <div className="space-y-2 text-sm">
            <Total label="Excess / mo" value={calcs.excess} />
            <Total label="Reserve target" value={calcs.privateReserveTarget} />
            <hr className="border-border my-2" />
            {grouped.client1Retirement.length > 0 && (
              <Total label="Client 1 retirement" value={calcs.client1RetirementTotal} />
            )}
            {grouped.client2Retirement.length > 0 && (
              <Total label="Client 2 retirement" value={calcs.client2RetirementTotal} />
            )}
            <Total label="Non-retirement" value={calcs.nonRetirementTotal} />
            <Total label="Trust" value={calcs.trustValue} />
            <hr className="border-border my-2" />
            <Total label="Grand total net worth" value={calcs.grandTotalNetWorth} big />
            {grouped.liabilities.length > 0 && (
              <>
                <hr className="border-border my-2" />
                <Total label="Liabilities (separate)" value={calcs.liabilitiesTotal} muted />
              </>
            )}
          </div>
          <p className="text-xs text-muted mt-4">
            Updates as you type. Liabilities are tracked separately — never subtracted.
          </p>
        </div>
      </aside>
    </div>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs font-medium mb-1">{label}</div>
      {children}
    </label>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-md border border-border p-3 ${highlight ? "bg-blue-50 border-brand/30" : "bg-slate-50"}`}>
      <div className="text-xs text-muted">{label}</div>
      <div className={`text-base font-semibold mt-0.5 ${highlight ? "text-brand" : ""}`}>{value}</div>
    </div>
  );
}

function BalanceField({
  label,
  value,
  onChange,
  lastValue,
  onUseLast,
  optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  lastValue: number | null;
  onUseLast: () => void;
  optional?: boolean;
}) {
  return (
    <div>
      <div className="flex items-end justify-between mb-1">
        <div className="text-xs font-medium">
          {label}
          {!optional && <span className="text-red-500 ml-1">*</span>}
        </div>
        {lastValue != null && (
          <button type="button" onClick={onUseLast} className="text-xs text-brand hover:underline">
            Use last: {formatCurrency(lastValue)}
          </button>
        )}
      </div>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">$</span>
        <input
          type="number"
          className={inputCls + " pl-7"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={!optional}
        />
      </div>
    </div>
  );
}

function BalanceGroup({
  title,
  rows,
  balances,
  onBalanceChange,
  cashAmounts,
  onCashChange,
  showCash,
  showRate,
  onUseLast,
}: {
  title?: string;
  rows: AccountRow[];
  balances: Record<string, string>;
  onBalanceChange: (id: string, v: string) => void;
  cashAmounts?: Record<string, string>;
  onCashChange?: (id: string, v: string) => void;
  showCash?: boolean;
  showRate?: boolean;
  onUseLast: (id: string, lastAmount: number | null) => void;
}) {
  return (
    <div className="mb-4 last:mb-0">
      {title && <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{title}</h3>}
      <div className="space-y-2">
        {rows.map((a) => (
          <div key={a.accountId} className="grid grid-cols-12 gap-2 items-center">
            <div className="col-span-5">
              <div className="text-sm font-medium">{a.label}</div>
              <div className="text-xs text-muted">
                {a.last4 && `••${a.last4}`}
                {showRate && a.interestRate != null && ` · ${a.interestRate.toFixed(2)}%`}
              </div>
            </div>
            <div className="col-span-4">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">$</span>
                <input
                  type="number"
                  className={inputCls + " pl-7"}
                  placeholder="Balance"
                  value={balances[a.accountId] ?? ""}
                  onChange={(e) => onBalanceChange(a.accountId, e.target.value)}
                  required
                />
              </div>
            </div>
            {showCash && (
              <div className="col-span-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs">$</span>
                  <input
                    type="number"
                    className={inputCls + " pl-7 text-xs"}
                    placeholder="Cash"
                    value={cashAmounts?.[a.accountId] ?? ""}
                    onChange={(e) => onCashChange?.(a.accountId, e.target.value)}
                  />
                </div>
              </div>
            )}
            <div className={showCash ? "col-span-1" : "col-span-3"}>
              {a.lastAmount != null ? (
                <button
                  type="button"
                  onClick={() => onUseLast(a.accountId, a.lastAmount)}
                  className="text-xs text-brand hover:underline truncate w-full text-right"
                  title={`Use last: ${formatCurrency(a.lastAmount)}`}
                >
                  Use last
                </button>
              ) : (
                <span className="text-xs text-muted">new</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Total({
  label,
  value,
  big,
  muted,
}: {
  label: string;
  value: number;
  big?: boolean;
  muted?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between ${muted ? "text-muted" : ""}`}>
      <span className={`${big ? "font-semibold" : "text-muted"}`}>{label}</span>
      <span className={`${big ? "text-lg font-semibold text-brand" : "font-medium"}`}>
        {formatCurrency(value)}
      </span>
    </div>
  );
}
