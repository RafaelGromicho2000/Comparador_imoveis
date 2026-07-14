import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--border)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight">
          Quanto Vale
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/avaliar" className="hover:text-[var(--accent)]">
            Avaliar imóvel
          </Link>
          <Link href="/comparar" className="hover:text-[var(--accent)]">
            Comparar imóveis
          </Link>
          <Link
            href="/b2b"
            className="rounded-full border border-[var(--border)] px-4 py-1.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Sou agência / empresa de obras
          </Link>
        </nav>
      </div>
    </header>
  );
}
