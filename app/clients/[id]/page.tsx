import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { calculateAge, formatCurrency, formatDate, formatPercent } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: {
      accounts: { orderBy: [{ type: "asc" }, { order: "asc" }] },
      reports: { orderBy: { reportDate: "desc" } },
    },
  });

  if (!client) notFound();

  const deductibles: { label: string; amount: number }[] = JSON.parse(client.insuranceDeductibles);
  const name = client.client2Name ? `${client.client1Name} & ${client.client2Name}` : client.client1Name;

  const retirement = client.accounts.filter((a) => a.type === "retirement");
  const nonRetirement = client.accounts.filter((a) => a.type === "non_retirement");
  const liabilities = client.accounts.filter((a) => a.type === "liability");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/clients" className="text-sm text-muted hover:text-brand">
          ← Back to clients
        </Link>
        <div className="flex items-end justify-between mt-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
            <p className="text-sm text-muted mt-1">
              {client.client1Name}, age {calculateAge(client.client1Dob)}
              {client.client2Name && client.client2Dob && (
                <>
                  {" · "}
                  {client.client2Name}, age {calculateAge(client.client2Dob)}
                </>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/clients/${client.id}/edit`}
              className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              Edit
            </Link>
            <Link
              href={`/clients/${client.id}/reports/new`}
              className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-light"
            >
              Generate report
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Cashflow basics">
          <Row label="Monthly inflow" value={formatCurrency(client.monthlyInflow)} />
          <Row label="Monthly outflow" value={formatCurrency(client.monthlyOutflow)} />
          <Row label="Excess / month" value={formatCurrency(client.monthlyInflow - client.monthlyOutflow)} highlight />
          {client.privateReserveTargetOverride != null && (
            <Row label="Reserve target (override)" value={formatCurrency(client.privateReserveTargetOverride)} />
          )}
        </Card>

        <Card title="Trust">
          {client.trustAddress ? (
            <>
              <Row label="Address" value={client.trustAddress} />
              <Row label="Zillow value" value={formatCurrency(client.trustValue)} />
            </>
          ) : (
            <p className="text-sm text-muted italic">No trust on file</p>
          )}
        </Card>

        <Card title="Insurance deductibles">
          {deductibles.length === 0 ? (
            <p className="text-sm text-muted italic">None</p>
          ) : (
            <>
              {deductibles.map((d, i) => (
                <Row key={i} label={d.label} value={formatCurrency(d.amount)} />
              ))}
              <Row
                label="Total"
                value={formatCurrency(deductibles.reduce((s, d) => s + d.amount, 0))}
                highlight
              />
            </>
          )}
        </Card>

        <Card title="Recent reports">
          {client.reports.length === 0 ? (
            <p className="text-sm text-muted italic">No reports yet</p>
          ) : (
            <ul className="space-y-1.5">
              {client.reports.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center justify-between text-sm">
                  <Link href={`/clients/${client.id}/reports/${r.id}`} className="hover:text-brand">
                    {r.quarterLabel}
                  </Link>
                  <span className="text-muted text-xs">{formatDate(r.reportDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Accounts">
        <AccountTable title="Retirement" accounts={retirement} />
        <AccountTable title="Non-retirement" accounts={nonRetirement} />
        <AccountTable title="Liabilities" accounts={liabilities} showRate />
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted mb-3">{title}</h2>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between text-sm ${highlight ? "font-semibold" : ""}`}>
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function AccountTable({
  title,
  accounts,
  showRate,
}: {
  title: string;
  accounts: { id: string; label: string; owner: string; last4: string | null; interestRate: number | null }[];
  showRate?: boolean;
}) {
  if (accounts.length === 0) return null;
  return (
    <div className="mt-4 first:mt-0">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{title}</h3>
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Label</th>
              <th className="text-left px-3 py-2 font-medium">Owner</th>
              <th className="text-left px-3 py-2 font-medium">Last 4</th>
              {showRate && <th className="text-right px-3 py-2 font-medium">Rate</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {accounts.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2">{a.label}</td>
                <td className="px-3 py-2 text-muted">
                  {a.owner === "joint" ? "Joint" : a.owner === "client1" ? "Client 1" : "Client 2"}
                </td>
                <td className="px-3 py-2 text-muted">{a.last4 ?? "—"}</td>
                {showRate && <td className="px-3 py-2 text-right">{formatPercent(a.interestRate)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
