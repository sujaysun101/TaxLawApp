"use client";

import { ChevronRight, BookOpen, CheckCircle2 } from "lucide-react";
import CategoryBadge from "./CategoryBadge";
import DifficultyBadge from "./DifficultyBadge";
import type { TaxRule } from "../data/taxData";
import type { StudyProgress } from "../lib/store";
import type { Mode } from "../lib/store";

interface Props {
  rule: TaxRule;
  mode: Mode;
  progress?: StudyProgress;
  onClick: () => void;
}

export default function RuleCard({ rule, mode, progress, onClick }: Props) {
  const studied = progress?.seen;
  const correct = progress?.correct;

  return (
    <button
      onClick={onClick}
      className="w-full text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm transition-all group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <CategoryBadge category={rule.category} />
            {mode === "study" && <DifficultyBadge difficulty={rule.difficulty} />}
            {mode === "study" && studied && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  correct === true
                    ? "text-green-600"
                    : correct === false
                    ? "text-red-500"
                    : "text-gray-400"
                }`}
              >
                <CheckCircle2 size={12} />
                {correct === true ? "Correct" : correct === false ? "Review" : "Seen"}
              </span>
            )}
          </div>
          <h3 className="font-semibold text-gray-900 text-sm leading-snug mb-1">
            {rule.title}
          </h3>
          <p className="text-xs text-gray-500 mb-2">
            {rule.code} &bull; {rule.publication}
          </p>
          <p className="text-sm text-gray-600 line-clamp-2">{rule.summary}</p>
        </div>
        <div className="flex-shrink-0 flex items-center gap-1 text-gray-400 group-hover:text-blue-500 transition-colors mt-0.5">
          {mode === "professional" ? (
            <BookOpen size={15} />
          ) : (
            <ChevronRight size={16} />
          )}
        </div>
      </div>
    </button>
  );
}
