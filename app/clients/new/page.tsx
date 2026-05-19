import Link from "next/link";
import { ClientForm } from "@/components/client-form";

export default function NewClientPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link href="/clients" className="text-sm text-muted hover:text-brand">
          ← Back to clients
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2">New client</h1>
        <p className="text-sm text-muted mt-1">
          Enter household details once. Quarterly balances are entered when you generate a report.
        </p>
      </div>
      <ClientForm mode="create" />
    </div>
  );
}
