import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ReportEntryForm } from "@/components/report-entry-form";
import { currentQuarterLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function NewReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: {
      accounts: { orderBy: [{ type: "asc" }, { order: "asc" }] },
      reports: {
        orderBy: { reportDate: "desc" },
        take: 1,
        include: { balances: true },
      },
    },
  });

  if (!client) notFound();

  const lastReport = client.reports[0] ?? null;
  const lastByAccountId = new Map<string, { amount: number; cashAmount: number | null }>();
  if (lastReport) {
    for (const b of lastReport.balances) {
      lastByAccountId.set(b.accountId, { amount: b.amount, cashAmount: b.cashAmount });
    }
  }

  const initialBalances = client.accounts.map((a) => ({
    accountId: a.id,
    label: a.label,
    type: a.type as "retirement" | "non_retirement" | "liability",
    owner: a.owner as "client1" | "client2" | "joint",
    last4: a.last4,
    interestRate: a.interestRate,
    lastAmount: lastByAccountId.get(a.id)?.amount ?? null,
    lastCashAmount: lastByAccountId.get(a.id)?.cashAmount ?? null,
  }));

  const deductibles: { label: string; amount: number }[] = JSON.parse(client.insuranceDeductibles);
  const name = client.client2Name ? `${client.client1Name} & ${client.client2Name}` : client.client1Name;

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/clients/${id}`} className="text-sm text-muted hover:text-brand">
          ← Back to {name}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Generate report</h1>
        <p className="text-sm text-muted mt-1">
          {lastReport
            ? `Previous report: ${lastReport.quarterLabel}. Last values shown as reference.`
            : "First report for this household. No prior values to reference."}
        </p>
      </div>

      <ReportEntryForm
        clientId={id}
        clientName={name}
        defaultQuarter={currentQuarterLabel()}
        monthlyInflow={client.monthlyInflow}
        monthlyOutflow={client.monthlyOutflow}
        privateReserveTargetOverride={client.privateReserveTargetOverride}
        trustValue={client.trustValue}
        trustAddress={client.trustAddress}
        deductibles={deductibles}
        accounts={initialBalances}
        lastPrivateReserveBalance={lastReport?.privateReserveBalance ?? null}
      />
    </div>
  );
}
