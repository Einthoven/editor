"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

type AOA = (string | number | boolean | null)[][];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SpreadsheetEditor() {
  const [fileName, setFileName] = useState<string>("Sheet.xlsx");
  const [data, setData] = useState<AOA>([
    ["", "", ""],
    ["", "", ""],
    ["", "", ""]
  ]);
  const [sheetName, setSheetName] = useState<string>("Sheet1");
  const [loading, setLoading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".xlsx")) {
      alert("Please select a .xlsx file.");
      return;
    }
    try {
      setLoading(true);
      const ab = await f.arrayBuffer();
      const wb = XLSX.read(ab, { type: "array" });
      const name = wb.SheetNames[0] || "Sheet1";
      const ws = wb.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 }) as AOA;
      setSheetName(name);
      setData(rows.length ? rows : [[""]]);
      setFileName(f.name.replace(/\.xlsx$/i, "") + ".xlsx");
    } catch (err) {
      console.error(err);
      alert("Failed to read XLSX file.");
    } finally {
      setLoading(false);
    }
  }, []);

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const f = e.dataTransfer.files?.[0];
      if (f) {
        const synthetic = { target: { files: [f] } } as unknown as React.ChangeEvent<HTMLInputElement>;
        await onFileChange(synthetic);
      }
    },
    [onFileChange]
  );

  const onNew = useCallback(() => {
    setData([
      ["", "", ""],
      ["", "", ""],
      ["", "", ""]
    ]);
    setSheetName("Sheet1");
    setFileName("Sheet.xlsx");
    fileInputRef.current && (fileInputRef.current.value = "");
  }, []);

  const setCell = useCallback((r: number, c: number, value: string) => {
    setData(prev => {
      const next = prev.map(row => row.slice());
      next[r] = next[r] || [];
      next[r][c] = value;
      return next;
    });
  }, []);

  const addRow = useCallback(() => {
    setData(prev => [...prev, new Array(Math.max(1, prev[0]?.length || 1)).fill("")]);
  }, []);

  const addCol = useCallback(() => {
    setData(prev => prev.map(row => [...row, ""]));
  }, []);

  const exportXlsx = useCallback(() => {
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName || "Sheet1");
    const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    const blob = new Blob([out], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    downloadBlob(blob, fileName || "Sheet.xlsx");
  }, [data, fileName, sheetName]);

  const exportCsv = useCallback(() => {
    const ws = XLSX.utils.aoa_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const fallback = (fileName || "Sheet.xlsx").replace(/\.xlsx$/i, ".csv");
    downloadBlob(blob, fallback);
  }, [data, fileName]);

  const colHeaders = useMemo(() => {
    const cols = Math.max(...data.map(r => r.length), 1);
    const headers: string[] = [];
    for (let i = 0; i < cols; i++) {
      let n = i + 1;
      let label = "";
      while (n > 0) {
        const rem = (n - 1) % 26;
        label = String.fromCharCode(65 + rem) + label;
        n = Math.floor((n - 1) / 26);
      }
      headers.push(label);
    }
    return headers;
  }, [data]);

  return (
    <div className="space-y-4">
      <div
        className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
        onDragOver={e => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={onDrop}
      >
        <div className="flex items-center gap-2 flex-wrap">
          {/* Upload XLSX */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={onFileChange}
            className="hidden"
            id="xlsx-input"
          />
          <label
            htmlFor="xlsx-input"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
          >
            <svg
              className="mr-2 h-5 w-5 text-blue-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
            </svg>
            Upload .xlsx
          </label>

          {/* Add Row */}
          <button
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-indigo-50 active:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            onClick={addRow}
          >
            <svg
              className="mr-2 h-5 w-5 text-indigo-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4m8-8v16" />
            </svg>
            Add Row
          </button>
          {/* Add Column */}
          <button
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-indigo-50 active:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            onClick={addCol}
          >
            <svg
              className="mr-2 h-5 w-5 text-indigo-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add Column
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            className="input w-36 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={sheetName}
            onChange={e => setSheetName(e.target.value)}
            placeholder="Sheet name"
            title="Sheet name"
          />
          <input
            className="input w-56 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={fileName}
            onChange={e => setFileName(e.target.value)}
            placeholder="File name"
            title="File name"
          />
          <button
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-yellow-50 active:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-yellow-400"
            onClick={exportCsv}
            title="Export as CSV"
          >
            <svg
              className="mr-2 h-5 w-5 text-yellow-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 17l4 4 4-4m-4-5v9" />
            </svg>
            Export CSV
          </button>
          <button
            className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white font-medium transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
            onClick={exportXlsx}
            title="Export as .xlsx"
          >
            <svg
              className="mr-2 h-5 w-5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 17l4 4 4-4m-4-5v9" />
            </svg>
            Export XLSX
          </button>
        </div>
      </div>

      <div className="overflow-auto rounded-md border border-gray-200">
        {loading ? (
          <div className="p-10 text-center text-gray-600">Loading sheet...</div>
        ) : (
          <table className="min-w-full border-separate border-spacing-0">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="sticky left-0 z-20 bg-gray-50 p-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">
                  #
                </th>
                {colHeaders.map((h, idx) => (
                  <th key={idx} className="p-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={colHeaders.length + 1} className="text-center py-8 text-gray-400">
                    Sheet is empty
                  </td>
                </tr>
              ) : (
                data.map((row, r) => (
                  <tr key={r} className="odd:bg-white even:bg-gray-50">
                    <th className="sticky left-0 z-10 bg-gray-50 p-2 text-xs text-gray-500 border-b border-gray-200">
                      {r + 1}
                    </th>
                    {colHeaders.map((_, c) => (
                      <td key={c} className="border-b border-gray-200 p-0">
                        <input
                          className="block w-full min-w-[6rem] border-0 bg-transparent px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                          value={String(row[c] ?? "")}
                          onChange={e => setCell(r, c, e.target.value)}
                          aria-label={`Row ${r + 1} Col ${colHeaders[c]}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}