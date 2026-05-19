import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ClientInput } from "@/lib/types";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ClientInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { accounts, insuranceDeductibles, client1Dob, client2Dob, ...rest } = parsed.data;

  const created = await db.client.create({
    data: {
      ...rest,
      client1Dob: new Date(client1Dob),
      client2Dob: client2Dob ? new Date(client2Dob) : null,
      insuranceDeductibles: JSON.stringify(insuranceDeductibles),
      accounts: {
        create: accounts.map((a, idx) => ({
          label: a.label,
          type: a.type,
          owner: a.owner,
          last4: a.last4 || null,
          interestRate: a.interestRate ?? null,
          order: a.order ?? idx,
        })),
      },
    },
  });

  return NextResponse.json({ id: created.id });
}
