"use client";

import { useState } from "react";
import { X, Eye, ThumbsUp, ThumbsDown, RotateCcw } from "lucide-react";
import type { TaxRule } from "../data/taxData";
import type { StudyProgress } from "../lib/store";
import CategoryBadge from "./CategoryBadge";
import DifficultyBadge from "./DifficultyBadge";

interface Props {
  rule: TaxRule;
  progress?: StudyProgress;
  onClose: () => void;
  onAnswer: (correct: boolean) => void;
}

type Phase = "question" | "revealed";

export default function StudyCard({ rule, progress, onClose, onAnswer }: Props) {
  const [phase, setPhase] = useState<Phase>("question");

  const reveal = () => setPhase("revealed");
  const reset = () => setPhase("question");

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 p-6 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <CategoryBadge category={rule.category} />
            <DifficultyBadge difficulty={rule.difficulty} />
            <span className="text-xs text-gray-400">
              {rule.code} &bull; {rule.publication}
            </span>
          </div>
          <h2 className="text-lg font-bold text-gray-900">{rule.title}</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col">
        <div className="mb-6">
          <p className="text-xs font-semibold text-purple-500 uppercase tracking-wider mb-3">
            Study Question
          </p>
          <p className="text-gray-900 font-medium leading-relaxed text-base">
            {rule.studyQuestion}
          </p>
        </div>

        {phase === "question" ? (
          <div className="mt-auto">
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 mb-4">
              <p className="text-sm text-purple-600 text-center">
                Formulate your answer, then reveal the model answer.
              </p>
            </div>
            <button
              onClick={reveal}
              className="w-full flex items-center justify-center gap-2 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors"
            >
              <Eye size={16} />
              Reveal Answer
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col flex-1">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Model Answer
              </p>
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-sm text-gray-700 leading-relaxed">
                  {rule.studyAnswer}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs text-center text-gray-400 mb-3">
                How did you do?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => onAnswer(false)}
                  className="flex items-center justify-center gap-2 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-medium transition-colors border border-red-100"
                >
                  <ThumbsDown size={15} />
                  Needs Review
                </button>
                <button
                  onClick={() => onAnswer(true)}
                  className="flex items-center justify-center gap-2 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl font-medium transition-colors border border-green-100"
                >
                  <ThumbsUp size={15} />
                  Got It
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Key Points
              </h3>
              <ul className="space-y-1.5">
                {rule.keyPoints.map((pt, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-gray-600"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 flex-shrink-0" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={reset}
              className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-gray-600 transition-colors"
            >
              <RotateCcw size={13} />
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
