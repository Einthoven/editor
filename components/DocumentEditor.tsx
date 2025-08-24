"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

async function convertDocxToHtml(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();

  if (!window.mammoth || typeof window.mammoth.convertToHtml !== "function") {
    throw new Error("Mammoth library failed to load. Please reload the page.");
  }

  const result = await window.mammoth.convertToHtml({ arrayBuffer });
  return result.value as string;
}

async function htmlToDocxBlob(html: string): Promise<Blob> {
  if (!window.htmlDocx || typeof window.htmlDocx.asBlob !== "function") {
    throw new Error("html-docx library failed to load. Please reload the page.");
  }
  return window.htmlDocx.asBlob(html);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DocumentEditor() {
  const [fileName, setFileName] = useState<string>("Untitled.docx");
  const [html, setHtml] = useState<string>("<p></p>");
  const [loading, setLoading] = useState<boolean>(false);
  const [mammothReady, setMammothReady] = useState<boolean>(false);
  const [docxJsReady, setDocxJsReady] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const pendingHtmlRef = useRef<string | null>(null);

  useEffect(() => {
    Promise.all([
      loadScript("https://unpkg.com/mammoth@latest/mammoth.browser.min.js")
        .then(() => {
          if (window.mammoth && typeof window.mammoth.convertToHtml === "function") {
            setMammothReady(true);
          }
        })
        .catch(() => {}),
      loadScript("https://unpkg.com/html-docx-js/dist/html-docx.js")
        .then(() => {
          if (window.htmlDocx && typeof window.htmlDocx.asBlob === "function") {
            setDocxJsReady(true);
          }
        })
        .catch(() => {}),
    ]);
  }, []);

  useEffect(() => {
    pendingHtmlRef.current = html;
  }, []);

  useEffect(() => {
    if (!loading && mammothReady && editorRef.current) {
      const htmlToSet = pendingHtmlRef.current ?? html;
      editorRef.current.innerHTML = htmlToSet;
      pendingHtmlRef.current = null;
    }
  }, [loading, mammothReady]);

  const setEditorContent = useCallback((content: string) => {
    setHtml(content);
    pendingHtmlRef.current = content;
    // If the editor is already visible, set immediately
    if (!loading && mammothReady && editorRef.current) {
      editorRef.current.innerHTML = content;
      pendingHtmlRef.current = null;
    }
  }, [loading, mammothReady]);

  const onFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!mammothReady) {
        alert("Please wait, the DOCX converter is still loading...");
        return;
      }
      const f = e.target.files?.[0];
      if (!f) return;
      if (!f.name.toLowerCase().endsWith(".docx")) {
        alert("Please select a .docx file.");
        return;
      }
      try {
        setLoading(true);
        const contentHtml = await convertDocxToHtml(f);
        setEditorContent(contentHtml || "<p></p>");
        setFileName(f.name.replace(/\.docx$/i, "") + ".docx");
      } catch (err: any) {
        console.error(err);
        alert("Failed to read DOCX file. Please ensure it is a valid .docx.");
      } finally {
        setLoading(false);
      }
    },
    [mammothReady, setEditorContent]
  );

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (!mammothReady) {
        alert("Please wait, the DOCX converter is still loading...");
        return;
      }
      const f = e.dataTransfer.files?.[0];
      if (f) {
        const synthetic = { target: { files: [f] } } as unknown as React.ChangeEvent<HTMLInputElement>;
        await onFileChange(synthetic);
      }
    },
    [onFileChange, mammothReady]
  );

  const onExportDocx = useCallback(async () => {
    if (!docxJsReady) {
      alert("DOCX export library is still loading...");
      return;
    }
    try {
      const htmlToExport = editorRef.current?.innerHTML ?? html;
      const blob = await htmlToDocxBlob(htmlToExport);
      downloadBlob(blob, fileName || "Document.docx");
    } catch (err) {
      console.error(err);
      alert("Failed to export DOCX.");
    }
  }, [html, fileName, docxJsReady]);

  const onExportHtml = useCallback(() => {
    const htmlToExport = editorRef.current?.innerHTML ?? html;
    const blob = new Blob([htmlToExport], { type: "text/html;charset=utf-8" });
    const fallback = (fileName || "Document.docx").replace(/\.docx$/i, ".html");
    downloadBlob(blob, fallback);
  }, [html, fileName]);

  const onNew = useCallback(() => {
    setEditorContent("<p></p>");
    setFileName("Untitled.docx");
    fileInputRef.current && (fileInputRef.current.value = "");
  }, [setEditorContent]);

  useEffect(() => {
    const preventDefaults = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("dragover", preventDefaults);
    window.addEventListener("drop", preventDefaults);
    return () => {
      window.removeEventListener("dragover", preventDefaults);
      window.removeEventListener("drop", preventDefaults);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div
        className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={onDrop}
      >
        <div className="flex items-center gap-2">
          {/* Upload DOCX Button */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx"
            onChange={onFileChange}
            className="hidden"
            id="docx-input"
            disabled={!mammothReady}
          />
          <label
            htmlFor="docx-input"
            className={`inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-blue-50 active:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
              !mammothReady ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer"
            }`}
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
            Upload .docx
          </label>

          {/* New Document Button */}
          <button
            type="button"
            onClick={onNew}
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-green-50 active:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-400"
          >
            <svg
              className="mr-2 h-5 w-5 text-green-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Document
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            className="input w-64 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="File name"
          />

          {/* Export HTML Button */}
          <button
            type="button"
            onClick={onExportHtml}
            title="Export the current HTML"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium transition hover:bg-yellow-50 active:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-yellow-400"
          >
            <svg
              className="mr-2 h-5 w-5 text-yellow-500"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v16h16V4H4zm8 4v4m0 0v4m0-4h4m-4 0H8" />
            </svg>
            Export HTML
          </button>

          {/* Export DOCX Button */}
          <button
            type="button"
            onClick={onExportDocx}
            title="Export as .docx"
            disabled={!docxJsReady}
            className={`inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white font-medium transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
              !docxJsReady ? "opacity-50 pointer-events-none cursor-not-allowed" : ""
            }`}
          >
            <svg
              className="mr-2 h-5 w-5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Export DOCX
          </button>
        </div>
      </div>

      <div className="rounded-md border border-dashed border-gray-300 p-2">
        {!mammothReady ? (
          <div className="p-10 text-center text-gray-400">Loading DOCX converter...</div>
        ) : loading ? (
          <div className="p-10 text-center text-gray-600">Loading document...</div>
        ) : (
          <div
            ref={editorRef}
            className="min-h-[300px] outline-none content-editable"
            contentEditable
            spellCheck={true}
            suppressContentEditableWarning={true}
            style={{
              padding: "1rem",
              background: "#fff",
              borderRadius: "0.5rem",
              border: "1px solid #e5e7eb",
              minHeight: "300px",
              maxHeight: "500px",
              overflowY: "auto",
              direction: "ltr",
              textAlign: "left"
            }}
            aria-label="Document editor"
            tabIndex={0}
            onInput={e => {
              setHtml((e.target as HTMLDivElement).innerHTML);
            }}
          />
        )}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    mammoth: {
      convertToHtml: (options: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    };
    htmlDocx: {
      asBlob: (html: string) => Blob;
    };
  }
}