import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const clients = await db.client.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      reports: {
        orderBy: { reportDate: "desc" },
        take: 1,
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted mt-1">
            {clients.length === 0
              ? "No clients yet. Add your first to begin."
              : `${clients.length} ${clients.length === 1 ? "household" : "households"} on file`}
          </p>
        </div>
        <Link
          href="/clients/new"
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-light transition-colors"
        >
          New client
        </Link>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-12 text-center">
          <p className="text-sm text-muted">Start by adding a client household.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Household</th>
                <th className="text-left px-4 py-3 font-medium">Last report</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clients.map((c) => {
                const last = c.reports[0];
                const name = c.client2Name
                  ? `${c.client1Name} & ${c.client2Name}`
                  : c.client1Name;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <Link href={`/clients/${c.id}`} className="font-medium text-foreground hover:text-brand">
                        {name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {last ? `${last.quarterLabel} · ${formatDate(last.reportDate)}` : "No reports yet"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/clients/${c.id}/reports/new`}
                        className="text-sm font-medium text-brand hover:underline"
                      >
                        New report →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
