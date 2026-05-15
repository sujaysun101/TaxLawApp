"use client";

import { Briefcase, GraduationCap } from "lucide-react";
import type { Mode } from "../lib/store";

interface Props {
  mode: Mode;
  onChange: (mode: Mode) => void;
}

export default function ModeToggle({ mode, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-full p-1">
      <button
        onClick={() => onChange("professional")}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
          mode === "professional"
            ? "bg-white text-blue-700 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        <Briefcase size={15} />
        Professional
      </button>
      <button
        onClick={() => onChange("study")}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
          mode === "study"
            ? "bg-white text-purple-700 shadow-sm"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        <GraduationCap size={15} />
        Study
      </button>
    </div>
  );
}
