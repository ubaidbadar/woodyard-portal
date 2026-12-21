export default function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="inline-flex whitespace-nowrap shrink-0 items-center gap-[0.55em] text-lg font-extrabold tracking-tight">
    <img src="/woodyard-logo.png" alt="" className="size-[1.95em] rounded-control" />
    <span className={compact ? "max-sm:sr-only" : undefined}>WoodYard</span>
  </span>;
}
