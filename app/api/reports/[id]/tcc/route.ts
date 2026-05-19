import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { computeCalculations, type CalcAccount } from "@/lib/calculations";
import { TccDocument } from "@/components/pdfs/tcc";
import { calculateAge, formatDate } from "@/lib/format";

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
    TccDocument({
      clientName,
      quarterLabel: report.quarterLabel,
      reportDate: formatDate(report.reportDate),
      client1Label: report.client.client1Name,
      client1Age: calculateAge(report.client.client1Dob),
      client1Ssn4: report.client.client1Ssn4,
      client2Label: report.client.client2Name,
      client2Age: report.client.client2Dob ? calculateAge(report.client.client2Dob) : null,
      client2Ssn4: report.client.client2Ssn4,
      trustAddress: report.client.trustAddress,
      calcs,
    }),
  );

  const safeName = clientName.replace(/[^a-z0-9]+/gi, "-");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="TCC-${safeName}-${report.quarterLabel.replace(/\s+/g, "")}.pdf"`,
    },
  });
}
