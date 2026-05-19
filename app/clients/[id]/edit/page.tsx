import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ClientForm } from "@/components/client-form";

export const dynamic = "force-dynamic";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: { accounts: { orderBy: [{ type: "asc" }, { order: "asc" }] } },
  });

  if (!client) notFound();

  const initial = {
    client1Name: client.client1Name,
    client1Dob: client.client1Dob.toISOString(),
    client1Ssn4: client.client1Ssn4,
    client2Name: client.client2Name,
    client2Dob: client.client2Dob?.toISOString() ?? null,
    client2Ssn4: client.client2Ssn4,
    monthlyInflow: client.monthlyInflow,
    monthlyOutflow: client.monthlyOutflow,
    privateReserveTargetOverride: client.privateReserveTargetOverride,
    insuranceDeductibles: JSON.parse(client.insuranceDeductibles),
    trustAddress: client.trustAddress,
    trustValue: client.trustValue,
    accounts: client.accounts.map((a) => ({
      id: a.id,
      label: a.label,
      type: a.type as "retirement" | "non_retirement" | "liability",
      owner: a.owner as "client1" | "client2" | "joint",
      last4: a.last4 ?? "",
      interestRate: a.interestRate?.toString() ?? "",
    })),
  };

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/clients/${id}`} className="text-sm text-muted hover:text-brand">
          ← Back to client
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">Edit client</h1>
      </div>
      <ClientForm mode="edit" clientId={id} initial={initial} />
    </div>
  );
}
