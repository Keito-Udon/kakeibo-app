import Link from "next/link";

import { CONTACT_EMAIL, LEGAL_UPDATED_AT, OPERATOR_NAME } from "@/lib/app-info";

// 利用規約とプライバシーポリシーの共通の形（013 FR-001, FR-006）。ログインなしで読める
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 text-sm leading-relaxed text-foreground">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{title}</h1>
        <p data-testid="legal-updated" className="text-muted">
          最終更新日: {LEGAL_UPDATED_AT}
        </p>
      </header>

      {children}

      <LegalSection heading="運営者と問い合わせ先">
        <p data-testid="legal-operator">運営者: {OPERATOR_NAME}</p>
        <p data-testid="legal-contact">
          問い合わせ先:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="break-all text-primary hover:underline">
            {CONTACT_EMAIL}
          </a>
        </p>
      </LegalSection>

      <Link href="/" className="font-medium text-primary hover:underline">
        トップへ
      </Link>
    </main>
  );
}

export function LegalSection({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-semibold">{heading}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
