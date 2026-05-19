import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { computeCalculations, type CalcAccount } from "@/lib/calculations";
import { SacsDocument } from "@/components/pdfs/sacs";
import { formatDate } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    include: {
      client: { include: { accounts: { orderBy: [{ type: "asc" }, { order: "asc" }] } } },
      balances: true,
    },
  });
  if (!report) return NextResponse.json({ error: "not found" }, { status: 404 });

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

  const clientName = report.client.client2Name
    ? `${report.client.client1Name} & ${report.client.client2Name}`
    : report.client.client1Name;

  const buffer = await renderToBuffer(
    SacsDocument({
      clientName,
      quarterLabel: report.quarterLabel,
      reportDate: formatDate(report.reportDate),
      monthlyInflow: report.client.monthlyInflow,
      monthlyOutflow: report.client.monthlyOutflow,
      privateReserveBalance: report.privateReserveBalance,
      privateReserveTarget: calcs.privateReserveTarget,
      nonRetirementTotal: calcs.nonRetirementTotal,
      nonRetirementAccounts: calcs.nonRetirementAccounts,
    }),
  );

  const safeName = clientName.replace(/[^a-z0-9]+/gi, "-");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="SACS-${safeName}-${report.quarterLabel.replace(/\s+/g, "")}.pdf"`,
    },
  });
}
