export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border)]">
      <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-[var(--muted)]">
        <p>
          As estimativas apresentadas são indicativas, geradas a partir de dados públicos e de inteligência
          artificial — não substituem uma avaliação presencial por um perito certificado.
        </p>
        <p className="mt-2">© {new Date().getFullYear()} Quanto Vale. Feito em Portugal.</p>
      </div>
    </footer>
  );
}
