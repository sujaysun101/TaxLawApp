import { CATEGORIES, type Category } from "../data/taxData";

const colorMap: Record<string, string> = {
  blue: "bg-blue-100 text-blue-700",
  green: "bg-green-100 text-green-700",
  purple: "bg-purple-100 text-purple-700",
  orange: "bg-orange-100 text-orange-700",
  red: "bg-red-100 text-red-700",
  teal: "bg-teal-100 text-teal-700",
  yellow: "bg-yellow-100 text-yellow-700",
  rose: "bg-rose-100 text-rose-700",
};

export default function CategoryBadge({ category }: { category: Category }) {
  const cfg = CATEGORIES[category];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[cfg.color]}`}
    >
      {cfg.label}
    </span>
  );
}
