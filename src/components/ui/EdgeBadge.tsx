import { ruleEdgeLabel, type RuleEdge } from "@/lib/ruleEdges";

/** Tiny pill telling which rule gives this roll Advantage/Disadvantage (or that they cancel). */
export function EdgeBadge({ edge, full = false }: { edge: RuleEdge; full?: boolean }) {
  const label = ruleEdgeLabel(edge);
  if (!label) return null;
  const tone = edge.edge === "adv" ? "border-success text-success" : edge.edge === "dis" ? "border-danger text-danger" : "border-border text-muted";
  const short = edge.edge === "adv" ? "V" : edge.edge === "dis" ? "D" : "V/D";
  return (
    <span
      role="img"
      title={label}
      aria-label={label}
      className={`inline-flex items-center shrink-0 rounded border px-1 text-[0.65rem] leading-4 font-heading ${tone}`}
    >
      {full ? label : short}
    </span>
  );
}
