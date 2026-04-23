'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolShell from '@/components/ToolShell';

type MergeFile = {
  file: File;
  pageCount: number;
};

type ReorderedPage = {
  originalIndex: number;
};

export default function PDFToolkit() {
  const [activeTab, setActiveTab] = useState<'merge' | 'split' | 'reorder'>('merge');

  // Merge tab state
  const [mergeFiles, setMergeFiles] = useState<MergeFile[]>([]);
  const [mergeLoading, setMergeLoading] = useState(false);
  const [mergeError, setMergeError] = useState('');

  // Split tab state
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitPageCount, setSplitPageCount] = useState(0);
  const [splitFrom, setSplitFrom] = useState(1);
  const [splitTo, setSplitTo] = useState(1);
  const [splitLoading, setSplitLoading] = useState(false);
  const [splitError, setSplitError] = useState('');

  // Reorder tab state
  const [reorderFile, setReorderFile] = useState<File | null>(null);
  const [reorderPages, setReorderPages] = useState<ReorderedPage[]>([]);
  const [reorderLoading, setReorderLoading] = useState(false);
  const [reorderError, setReorderError] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Handle merge file selection - add file to list instead of replacing
  const handleMergeFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setMergeError('');
    const file = e.currentTarget.files?.[0];

    if (!file) return;

    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      setMergeFiles([
        ...mergeFiles,
        {
          file,
          pageCount: doc.getPageCount(),
        },
      ]);
      // Reset input so user can select the same file again if needed
      e.currentTarget.value = '';
    } catch (err) {
      setMergeError(`Failed to read PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  // Merge PDFs together
  const handleMergePDFs = async () => {
    if (mergeFiles.length < 2) return;

    setMergeLoading(true);
    setMergeError('');

    try {
      const merged = await PDFDocument.create();

      for (const { file } of mergeFiles) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((page) => merged.addPage(page));
      }

      const pdfBytes = await merged.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'merged.pdf';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMergeError(`Failed to merge PDFs: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setMergeLoading(false);
    }
  };

  // Handle split file selection
  const handleSplitFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setSplitError('');
    const file = e.currentTarget.files?.[0];

    if (!file) {
      setSplitFile(null);
      setSplitPageCount(0);
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const pageCount = doc.getPageCount();
      setSplitFile(file);
      setSplitPageCount(pageCount);
      setSplitFrom(1);
      setSplitTo(pageCount);
    } catch (err) {
      setSplitError(`Failed to read PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setSplitFile(null);
      setSplitPageCount(0);
    }
  };

  // Extract page range from PDF
  const handleSplitPDF = async () => {
    if (!splitFile || splitFrom < 1 || splitTo < 1 || splitFrom > splitPageCount || splitTo > splitPageCount || splitFrom > splitTo) {
      setSplitError('Invalid page range');
      return;
    }

    setSplitLoading(true);
    setSplitError('');

    try {
      const bytes = await splitFile.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const out = await PDFDocument.create();
      const indices: number[] = [];

      for (let i = splitFrom - 1; i <= splitTo - 1; i++) {
        indices.push(i);
      }

      const pages = await out.copyPages(src, indices);
      pages.forEach((page) => out.addPage(page));

      const pdfBytes = await out.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `split-${splitFrom}-${splitTo}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setSplitError(`Failed to split PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setSplitLoading(false);
    }
  };

  // Handle reorder file selection
  const handleReorderFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setReorderError('');
    const file = e.currentTarget.files?.[0];

    if (!file) {
      setReorderFile(null);
      setReorderPages([]);
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const pageCount = doc.getPageCount();
      const pages: ReorderedPage[] = [];
      for (let i = 0; i < pageCount; i++) {
        pages.push({ originalIndex: i });
      }
      setReorderFile(file);
      setReorderPages(pages);
    } catch (err) {
      setReorderError(`Failed to read PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setReorderFile(null);
      setReorderPages([]);
    }
  };

  // Handle drag start for page reordering
  const handleDragStart = (idx: number) => {
    setDraggedIndex(idx);
  };

  // Handle drag over to allow drop
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // Handle drop to reorder pages
  const handleDrop = (targetIdx: number) => {
    if (draggedIndex === null || draggedIndex === targetIdx) return;

    const newPages = [...reorderPages];
    const draggedPage = newPages[draggedIndex];
    newPages.splice(draggedIndex, 1);
    newPages.splice(targetIdx, 0, draggedPage);
    setReorderPages(newPages);
    setDraggedIndex(null);
  };

  // Reorder pages in PDF
  const handleReorderPDF = async () => {
    if (!reorderFile || reorderPages.length === 0) {
      setReorderError('Please select a PDF');
      return;
    }

    setReorderLoading(true);
    setReorderError('');

    try {
      const bytes = await reorderFile.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const out = await PDFDocument.create();
      const indices = reorderPages.map((p) => p.originalIndex);

      const pages = await out.copyPages(src, indices);
      pages.forEach((page) => out.addPage(page));

      const pdfBytes = await out.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'reordered.pdf';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setReorderError(`Failed to reorder PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setReorderLoading(false);
    }
  };

  return (
    <ToolShell
      title="PDF Toolkit"
      description="Merge, split, and reorder PDFs — entirely in your browser. No uploads, no accounts, no limits."
    >
      {/* Tab bar */}
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        {(['merge', 'split', 'reorder'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === tab
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Merge Tab */}
      {activeTab === 'merge' && (
        <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <label className="block text-sm font-medium text-slate-900">
              Select a PDF file to add
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleMergeFilesChange}
              className="mt-2 block w-full text-sm text-slate-500 file:mr-4 file:rounded file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="mt-2 text-xs text-slate-500">
              Select files one at a time. They'll appear in the list below, where you can reorder or remove them.
            </p>
          </div>

          {mergeFiles.length > 0 && (
            <div>
              <p className="mb-3 text-sm font-medium text-slate-900">Selected files:</p>
              <div className="space-y-2">
                {mergeFiles.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded bg-slate-50 p-3"
                  >
                    <span className="text-sm text-slate-700">
                      {item.file.name} ({item.pageCount} page{item.pageCount !== 1 ? 's' : ''})
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const newFiles = [...mergeFiles];
                          if (idx > 0) {
                            [newFiles[idx], newFiles[idx - 1]] = [newFiles[idx - 1], newFiles[idx]];
                            setMergeFiles(newFiles);
                          }
                        }}
                        disabled={idx === 0}
                        className="text-xs text-slate-600 hover:text-slate-900 disabled:opacity-50"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => {
                          const newFiles = [...mergeFiles];
                          if (idx < newFiles.length - 1) {
                            [newFiles[idx], newFiles[idx + 1]] = [newFiles[idx + 1], newFiles[idx]];
                            setMergeFiles(newFiles);
                          }
                        }}
                        disabled={idx === mergeFiles.length - 1}
                        className="text-xs text-slate-600 hover:text-slate-900 disabled:opacity-50"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => setMergeFiles(mergeFiles.filter((_, i) => i !== idx))}
                        className="text-xs text-red-600 hover:text-red-900"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mergeError && (
            <div className="rounded bg-red-50 p-3 text-sm text-red-700">{mergeError}</div>
          )}

          <button
            onClick={handleMergePDFs}
            disabled={mergeFiles.length < 2 || mergeLoading}
            className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mergeLoading ? 'Merging…' : 'Merge PDFs'}
          </button>
        </div>
      )}

      {/* Split Tab */}
      {activeTab === 'split' && (
        <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <label className="block text-sm font-medium text-slate-900">
              Select a PDF file
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleSplitFileChange}
              className="mt-2 block w-full text-sm text-slate-500 file:mr-4 file:rounded file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {splitFile && (
            <>
              <div className="text-sm text-slate-600">
                Total pages: <span className="font-semibold">{splitPageCount}</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-900">
                    From page
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={splitPageCount}
                    value={splitFrom}
                    onChange={(e) => setSplitFrom(Math.max(1, parseInt(e.target.value) || 1))}
                    className="mt-1 block w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900">
                    To page
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={splitPageCount}
                    value={splitTo}
                    onChange={(e) => setSplitTo(Math.min(splitPageCount, parseInt(e.target.value) || splitPageCount))}
                    className="mt-1 block w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {splitError && (
            <div className="rounded bg-red-50 p-3 text-sm text-red-700">{splitError}</div>
          )}

          <button
            onClick={handleSplitPDF}
            disabled={!splitFile || splitLoading}
            className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {splitLoading ? 'Extracting…' : 'Extract pages'}
          </button>
        </div>
      )}

      {/* Reorder Tab */}
      {activeTab === 'reorder' && (
        <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <label className="block text-sm font-medium text-slate-900">
              Select a PDF file
            </label>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleReorderFileChange}
              className="mt-2 block w-full text-sm text-slate-500 file:mr-4 file:rounded file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {reorderFile && reorderPages.length > 0 && (
            <>
              <div>
                <p className="mb-3 text-sm font-medium text-slate-900">Pages (drag to reorder):</p>
                <div className="space-y-2">
                  {reorderPages.map((page, idx) => (
                    <div
                      key={idx}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(idx)}
                      onDragEnd={() => setDraggedIndex(null)}
                      className={`flex cursor-move items-center justify-between rounded p-3 transition-colors ${
                        draggedIndex === idx
                          ? 'bg-blue-100 opacity-50'
                          : 'bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-sm text-slate-700">
                        Page {idx + 1} (original page {page.originalIndex + 1})
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const newPages = [...reorderPages];
                            if (idx > 0) {
                              [newPages[idx], newPages[idx - 1]] = [newPages[idx - 1], newPages[idx]];
                              setReorderPages(newPages);
                            }
                          }}
                          disabled={idx === 0}
                          className="text-xs text-slate-600 hover:text-slate-900 disabled:opacity-50"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => {
                            const newPages = [...reorderPages];
                            if (idx < newPages.length - 1) {
                              [newPages[idx], newPages[idx + 1]] = [newPages[idx + 1], newPages[idx]];
                              setReorderPages(newPages);
                            }
                          }}
                          disabled={idx === reorderPages.length - 1}
                          className="text-xs text-slate-600 hover:text-slate-900 disabled:opacity-50"
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {reorderError && (
            <div className="rounded bg-red-50 p-3 text-sm text-red-700">{reorderError}</div>
          )}

          <button
            onClick={handleReorderPDF}
            disabled={!reorderFile || reorderPages.length === 0 || reorderLoading}
            className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {reorderLoading ? 'Reordering…' : 'Download reordered PDF'}
          </button>
        </div>
      )}
    </ToolShell>
  );
}
