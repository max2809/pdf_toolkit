// Reusable page shell for every hackathon tool — header, content area, footer.
import type { ReactNode } from "react";

type ToolShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export default function ToolShell({
  title,
  description,
  children,
}: ToolShellProps) {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-130px)] max-w-3xl flex-col px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-slate-600">{description}</p>
      </header>
      <section className="flex-1">{children}</section>
      <footer className="mt-12 border-t border-slate-200 pt-4 text-xs text-slate-500">
        Built at Break the Paywall Hackathon
      </footer>
    </main>
  );
}
