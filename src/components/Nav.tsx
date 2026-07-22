export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5 lg:px-8">
        <span className="text-[15px] font-medium tracking-tight text-fg">
          UXRadar
        </span>
        <span className="text-[11px] uppercase tracking-[0.14em] text-fg-dim">
          Verifiable reports
        </span>
      </div>
    </header>
  );
}
