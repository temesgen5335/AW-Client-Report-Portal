import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AW Client Report Portal",
  description: "Quarterly SACS and TCC report generation for advisory clients.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <header className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
            <Link href="/clients" className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-md bg-brand grid place-items-center text-white font-semibold">
                AW
              </div>
              <div>
                <div className="text-sm font-semibold tracking-tight">Client Report Portal</div>
                <div className="text-xs text-muted">Windbrook Solutions</div>
              </div>
            </Link>
            <div className="text-xs text-muted">Quarterly SACS &amp; TCC reports</div>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-8">{children}</main>
        <footer className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-6 py-4 text-xs text-muted">
            Demo build · Manual data entry only · V2 will add integrations
          </div>
        </footer>
      </body>
    </html>
  );
}
