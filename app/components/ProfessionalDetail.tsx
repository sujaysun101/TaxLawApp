"use client";

import { X, ExternalLink, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { TaxRule } from "../data/taxData";
import CategoryBadge from "./CategoryBadge";
import DifficultyBadge from "./DifficultyBadge";

interface Props {
  rule: TaxRule;
  onClose: () => void;
}

export default function ProfessionalDetail({ rule, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(rule.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 p-6 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <CategoryBadge category={rule.category} />
            <DifficultyBadge difficulty={rule.difficulty} />
          </div>
          <h2 className="text-xl font-bold text-gray-900">{rule.title}</h2>
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={copyCode}
              className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {rule.code}
            </button>
            <span className="text-gray-300">|</span>
            <span className="text-sm text-gray-500">{rule.publication}</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Summary
          </h3>
          <p className="text-gray-700 leading-relaxed">{rule.summary}</p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Detailed Analysis
          </h3>
          <p className="text-gray-700 leading-relaxed text-sm">{rule.detail}</p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Key Points
          </h3>
          <ul className="space-y-2">
            {rule.keyPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                {pt}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Tags
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {rule.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
