import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ClientInput } from "@/lib/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = ClientInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { accounts, insuranceDeductibles, client1Dob, client2Dob, ...rest } = parsed.data;

  await db.$transaction(async (tx) => {
    await tx.client.update({
      where: { id },
      data: {
        ...rest,
        client1Dob: new Date(client1Dob),
        client2Dob: client2Dob ? new Date(client2Dob) : null,
        insuranceDeductibles: JSON.stringify(insuranceDeductibles),
      },
    });

    const existing = await tx.account.findMany({ where: { clientId: id } });
    const incomingIds = new Set(accounts.filter((a) => a.id).map((a) => a.id!));
    const toDelete = existing.filter((a) => !incomingIds.has(a.id));
    if (toDelete.length) {
      await tx.account.deleteMany({ where: { id: { in: toDelete.map((a) => a.id) } } });
    }

    for (let idx = 0; idx < accounts.length; idx++) {
      const a = accounts[idx];
      const data = {
        label: a.label,
        type: a.type,
        owner: a.owner,
        last4: a.last4 || null,
        interestRate: a.interestRate ?? null,
        order: a.order ?? idx,
      };
      if (a.id) {
        await tx.account.update({ where: { id: a.id }, data });
      } else {
        await tx.account.create({ data: { ...data, clientId: id } });
      }
    }
  });

  return NextResponse.json({ id });
}
