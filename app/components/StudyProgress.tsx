"use client";

import { TAX_RULES } from "../data/taxData";
import type { StudyProgress as SP } from "../lib/store";

interface Props {
  progress: Record<string, SP>;
}

export default function StudyProgressBar({ progress }: Props) {
  const total = TAX_RULES.length;
  const seen = Object.values(progress).filter((p) => p.seen).length;
  const correct = Object.values(progress).filter((p) => p.correct === true).length;
  const pct = Math.round((seen / total) * 100);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">Study Progress</span>
        <span className="text-sm text-gray-500">
          {seen}/{total} reviewed
        </span>
      </div>
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-purple-500 rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="text-green-600 font-medium">{correct} correct</span>
        <span>{pct}% complete</span>
        <span className="text-red-500 font-medium">
          {Object.values(progress).filter((p) => p.correct === false).length} to
          review
        </span>
      </div>
    </div>
  );
}
