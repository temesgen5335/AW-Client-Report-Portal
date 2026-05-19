import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const Body = z.object({
  clientId: z.string(),
  quarterLabel: z.string().min(1),
  reportDate: z.string().optional(),
  privateReserveBalance: z.number().int().nonnegative(),
  trustValueOverride: z.number().int().nonnegative().optional().nullable(),
  balances: z.array(
    z.object({
      accountId: z.string(),
      amount: z.number().int().nonnegative(),
      cashAmount: z.number().int().nonnegative().optional().nullable(),
    }),
  ),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { clientId, balances, reportDate, ...rest } = parsed.data;

  const report = await db.report.create({
    data: {
      clientId,
      reportDate: reportDate ? new Date(reportDate) : new Date(),
      ...rest,
      balances: {
        create: balances.map((b) => ({
          accountId: b.accountId,
          amount: b.amount,
          cashAmount: b.cashAmount ?? null,
        })),
      },
    },
  });

  return NextResponse.json({ id: report.id, clientId });
}
