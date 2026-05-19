import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { computeCalculations, type CalcAccount } from "@/lib/calculations";
import { formatCurrency, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportViewPage({
  params,
}: {
  params: Promise<{ id: string; reportId: string }>;
}) {
  const { id, reportId } = await params;
  const report = await db.report.findUnique({
    where: { id: reportId },
    include: {
      client: { include: { accounts: { orderBy: [{ type: "asc" }, { order: "asc" }] } } },
      balances: true,
    },
  });
  if (!report || report.clientId !== id) notFound();

  const balanceMap = new Map(report.balances.map((b) => [b.accountId, b]));
  const calcAccounts: CalcAccount[] = report.client.accounts.map((a) => {
    const b = balanceMap.get(a.id);
    return {
      id: a.id,
      label: a.label,
      type: a.type as CalcAccount["type"],
      owner: a.owner as CalcAccount["owner"],
      last4: a.last4,
      interestRate: a.interestRate,
      balance: b?.amount ?? 0,
      cashAmount: b?.cashAmount ?? null,
    };
  });

  const deductibles: { label: string; amount: number }[] = JSON.parse(report.client.insuranceDeductibles);
  const calcs = computeCalculations({
    monthlyInflow: report.client.monthlyInflow,
    monthlyOutflow: report.client.monthlyOutflow,
    privateReserveTargetOverride: report.client.privateReserveTargetOverride,
    privateReserveBalance: report.privateReserveBalance,
    insuranceDeductibles: deductibles,
    trustValue: report.trustValueOverride ?? report.client.trustValue,
    accounts: calcAccounts,
  });

  const name = report.client.client2Name
    ? `${report.client.client1Name} & ${report.client.client2Name}`
    : report.client.client1Name;

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/clients/${id}`} className="text-sm text-muted hover:text-brand">
          ← Back to {name}
        </Link>
        <div className="flex items-end justify-between mt-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {report.quarterLabel} report
            </h1>
            <p className="text-sm text-muted mt-1">Generated {formatDate(report.reportDate)}</p>
          </div>
          <div className="flex gap-2">
            <a
              href={`/api/reports/${report.id}/sacs`}
              className="rounded-md border border-brand bg-surface px-4 py-2 text-sm font-medium text-brand hover:bg-blue-50"
              target="_blank"
              rel="noreferrer"
            >
              Download SACS PDF
            </a>
            <a
              href={`/api/reports/${report.id}/tcc`}
              className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-light"
              target="_blank"
              rel="noreferrer"
            >
              Download TCC PDF
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Inflow / mo" value={formatCurrency(report.client.monthlyInflow)} />
        <Stat label="Outflow / mo" value={formatCurrency(report.client.monthlyOutflow)} />
        <Stat label="Excess / mo" value={formatCurrency(calcs.excess)} highlight />
        <Stat label="Reserve target" value={formatCurrency(calcs.privateReserveTarget)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Client 1 retirement" value={formatCurrency(calcs.client1RetirementTotal)} />
        <Stat label="Client 2 retirement" value={formatCurrency(calcs.client2RetirementTotal)} />
        <Stat label="Non-retirement" value={formatCurrency(calcs.nonRetirementTotal)} />
        <Stat label="Trust" value={formatCurrency(calcs.trustValue)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-brand/30 bg-blue-50 p-6">
          <div className="text-xs uppercase tracking-wide text-brand font-semibold mb-1">
            Grand total net worth
          </div>
          <div className="text-3xl font-semibold text-brand">{formatCurrency(calcs.grandTotalNetWorth)}</div>
          <div className="text-xs text-muted mt-2">
            Sum of retirement + non-retirement + trust. Liabilities tracked separately.
          </div>
        </div>
        <div className="rounded-lg border border-border bg-surface p-6">
          <div className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">Liabilities</div>
          <div className="text-3xl font-semibold">{formatCurrency(calcs.liabilitiesTotal)}</div>
          <div className="text-xs text-muted mt-2">Separate box. Not subtracted from net worth.</div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={`rounded-lg border p-4 ${
        highlight ? "border-brand/30 bg-blue-50" : "border-border bg-surface"
      }`}
    >
      <div className="text-xs text-muted">{label}</div>
      <div className={`text-xl font-semibold mt-1 ${highlight ? "text-brand" : ""}`}>{value}</div>
    </div>
  );
}
