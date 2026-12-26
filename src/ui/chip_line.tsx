export interface ChipLineProps {
  /** What a screen reader says for the group. */
  label: string;
  items: { label: string; on: boolean; onClick: () => void }[];
}

/** A few chips that share one line, each as wide as its words need: the usual days above a calendar. */
export default function ChipLine({ label, items }: ChipLineProps) {
  return <div role="group" aria-label={label} className="mb-3 flex gap-1.5">
    {items.map((item) => <button key={item.label} type="button" className="chip shrink! grow px-1! text-[0.8125rem]" aria-pressed={item.on} onClick={item.onClick}>{item.label}</button>)}
  </div>;
}
