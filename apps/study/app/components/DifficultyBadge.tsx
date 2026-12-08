import type { TaxRule } from "../data/taxData";

const styles: Record<TaxRule["difficulty"], string> = {
  basic: "bg-gray-100 text-gray-600",
  intermediate: "bg-amber-100 text-amber-700",
  advanced: "bg-red-100 text-red-700",
};

const labels: Record<TaxRule["difficulty"], string> = {
  basic: "Basic",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export default function DifficultyBadge({
  difficulty,
}: {
  difficulty: TaxRule["difficulty"];
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[difficulty]}`}
    >
      {labels[difficulty]}
    </span>
  );
}
