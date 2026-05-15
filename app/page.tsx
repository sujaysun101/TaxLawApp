"use client";

import { useState, useEffect, useMemo } from "react";
import { Scale, BookOpen, GraduationCap, Filter } from "lucide-react";
import { TAX_RULES, CATEGORIES, type TaxRule, type Category } from "./data/taxData";
import {
  loadState,
  saveState,
  markSeen,
  markAnswer,
  type Mode,
  type StudyProgress,
} from "./lib/store";
import ModeToggle from "./components/ModeToggle";
import SearchBar from "./components/SearchBar";
import RuleCard from "./components/RuleCard";
import ProfessionalDetail from "./components/ProfessionalDetail";
import StudyCard from "./components/StudyCard";
import StudyProgressBar from "./components/StudyProgress";

const ALL_CATEGORIES = Object.entries(CATEGORIES).map(([id, cfg]) => ({
  id: id as Category,
  label: cfg.label,
}));

export default function Home() {
  const [mode, setMode] = useState<Mode>("professional");
  const [progress, setProgress] = useState<Record<string, StudyProgress>>({});
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedRule, setSelectedRule] = useState<TaxRule | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const state = loadState();
    setMode(state.mode);
    setProgress(state.progress);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    saveState({ mode, progress });
  }, [mode, progress, mounted]);

  const handleModeChange = (m: Mode) => {
    setMode(m);
    setSelectedRule(null);
  };

  const filtered = useMemo(() => {
    return TAX_RULES.filter((rule) => {
      const matchCat = !selectedCategory || rule.category === selectedCategory;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        rule.title.toLowerCase().includes(q) ||
        rule.code.toLowerCase().includes(q) ||
        rule.summary.toLowerCase().includes(q) ||
        rule.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [search, selectedCategory]);

  const openRule = (rule: TaxRule) => {
    setSelectedRule(rule);
    if (mode === "study") {
      setProgress((prev) => markSeen(prev, rule.id));
    }
  };

  const handleAnswer = (correct: boolean) => {
    if (!selectedRule) return;
    setProgress((prev) => markAnswer(prev, selectedRule.id, correct));
    setSelectedRule(null);
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                mode === "professional" ? "bg-blue-600" : "bg-purple-600"
              }`}
            >
              <Scale size={15} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-base tracking-tight">
              Filex
            </span>
            <span className="hidden sm:inline text-gray-300 text-sm">|</span>
            <span className="hidden sm:inline text-gray-500 text-sm">
              Tax Law Reference
            </span>
          </div>
          <ModeToggle mode={mode} onChange={handleModeChange} />
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        {/* Mode Banner */}
        <div
          className={`rounded-2xl p-5 mb-6 ${
            mode === "professional"
              ? "bg-blue-600 text-white"
              : "bg-purple-600 text-white"
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {mode === "professional" ? (
                  <BookOpen size={16} />
                ) : (
                  <GraduationCap size={16} />
                )}
                <span className="text-sm font-medium opacity-90">
                  {mode === "professional" ? "Professional Mode" : "Study Mode"}
                </span>
              </div>
              <h1 className="text-xl font-bold leading-tight">
                {mode === "professional"
                  ? "Tax Authority Reference"
                  : "Adaptive Exam Prep"}
              </h1>
              <p className="text-sm mt-1 opacity-80">
                {mode === "professional"
                  ? "Quick access to IRC sections, IRS publications, and key rules for client work."
                  : "Flashcard-style review with self-grading to focus your study time efficiently."}
              </p>
            </div>
          </div>
          {mode === "study" && (
            <div className="mt-4">
              <StudyProgressBar progress={progress} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <div className="space-y-4 sticky top-20">
              <SearchBar value={search} onChange={setSearch} />

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Filter size={11} />
                  Filter by Category
                </p>
                <div className="space-y-1">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      !selectedCategory
                        ? "bg-gray-900 text-white font-medium"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    All Topics
                    <span className="float-right text-xs opacity-60">
                      {TAX_RULES.length}
                    </span>
                  </button>
                  {ALL_CATEGORIES.map((cat) => {
                    const count = TAX_RULES.filter(
                      (r) => r.category === cat.id
                    ).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() =>
                          setSelectedCategory(
                            selectedCategory === cat.id ? null : cat.id
                          )
                        }
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          selectedCategory === cat.id
                            ? "bg-gray-900 text-white font-medium"
                            : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {cat.label}
                        <span className="float-right text-xs opacity-60">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* Rule list */}
          <div className="lg:col-span-2 space-y-3">
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Scale size={32} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium">No results found</p>
                <p className="text-sm mt-1">Try a different search or category</p>
              </div>
            ) : (
              filtered.map((rule) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  mode={mode}
                  progress={progress[rule.id]}
                  onClick={() => openRule(rule)}
                />
              ))
            )}
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-1">
            {selectedRule ? (
              <div className="sticky top-20 bg-white border border-gray-200 rounded-2xl overflow-hidden max-h-[calc(100vh-6rem)] flex flex-col">
                {mode === "professional" ? (
                  <ProfessionalDetail
                    rule={selectedRule}
                    onClose={() => setSelectedRule(null)}
                  />
                ) : (
                  <StudyCard
                    rule={selectedRule}
                    progress={progress[selectedRule.id]}
                    onClose={() => setSelectedRule(null)}
                    onAnswer={handleAnswer}
                  />
                )}
              </div>
            ) : (
              <div className="sticky top-20 bg-white border border-dashed border-gray-200 rounded-2xl p-8 text-center text-gray-400">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 ${
                    mode === "professional" ? "bg-blue-50" : "bg-purple-50"
                  }`}
                >
                  {mode === "professional" ? (
                    <BookOpen
                      size={18}
                      className="text-blue-400"
                    />
                  ) : (
                    <GraduationCap size={18} className="text-purple-400" />
                  )}
                </div>
                <p className="text-sm font-medium text-gray-500">
                  {mode === "professional"
                    ? "Select a rule to view full details"
                    : "Select a rule to start studying"}
                </p>
                <p className="text-xs mt-1">
                  {mode === "professional"
                    ? "IRC sections, key points, and analysis"
                    : "Answer questions and track your progress"}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between text-xs text-gray-400">
          <span>Filex &mdash; Tax Law Reference &amp; Exam Prep</span>
          <span>Content is illustrative. Verify against current IRS publications.</span>
        </div>
      </footer>
    </div>
  );
}
