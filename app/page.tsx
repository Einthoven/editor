"use client";

import { useState } from "react";
import DocumentEditor from "@/components/DocumentEditor";
import SpreadsheetEditor from "@/components/SpreadsheetEditor";

type TabKey = "docx" | "xlsx";

export default function Page() {
  const [tab, setTab] = useState<TabKey>("docx");

  return (
    <main className="mx-auto max-w-3xl md:max-w-5xl px-4 py-8 space-y-10">

      <nav className="flex w-full justify-center gap-4 my-4">
        <button
          className={`px-6 py-2 rounded-full font-semibold transition-colors duration-150 text-base border shadow-sm
            ${tab === "docx"
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white text-blue-700 border-gray-200 hover:bg-blue-50"
            }`}
          onClick={() => setTab("docx")}
          aria-pressed={tab === "docx"}
        >
          Document (.docx)
        </button>
        <button
          className={`px-6 py-2 rounded-full font-semibold transition-colors duration-150 text-base border shadow-sm
            ${tab === "xlsx"
              ? "bg-green-500 text-white border-green-500"
              : "bg-white text-green-600 border-gray-200 hover:bg-green-50"
            }`}
          onClick={() => setTab("xlsx")}
          aria-pressed={tab === "xlsx"}
        >
          Spreadsheet (.xlsx)
        </button>
      </nav>

      <section className="rounded-xl shadow bg-white p-6 border border-gray-100 min-h-[400px] transition-all duration-200">
        {tab === "docx" ? <DocumentEditor /> : <SpreadsheetEditor />}
      </section>

      <footer className="text-xs text-gray-400 text-center pt-6">
        <span className="inline-block px-3 py-2 bg-white rounded-lg font-mono border border-gray-200 shadow-sm">
          Tip: Modern formats only (.docx, .xlsx). Legacy .doc files are not supported.
        </span>
      </footer>
    </main>
  );
}