/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { FileText, Search, Edit2, Check, Clock, Layers, Sparkles } from 'lucide-react';
import { ExtractedPDF, PageData } from '../types';

interface DocumentReaderProps {
  extracted: ExtractedPDF | null;
  onTextChange: (pageNumber: number, newText: string) => void;
  activePage: number;
  setActivePage: (page: number) => void;
  currentCharIndex: number;
  isSpeaking: boolean;
}

export default function DocumentReader({
  extracted,
  onTextChange,
  activePage,
  setActivePage,
  currentCharIndex,
  isSpeaking,
}: DocumentReaderProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Safely find current active page content
  const activePageData = useMemo(() => {
    if (!extracted) return null;
    return extracted.pages.find((p) => p.pageNumber === activePage) || extracted.pages[0];
  }, [extracted, activePage]);

  // Statistics
  const stats = useMemo(() => {
    if (!extracted) return { words: 0, characters: 0, timeMin: 0 };
    
    let totalWords = 0;
    let totalChars = 0;
    
    extracted.pages.forEach((p) => {
      totalChars += p.text.length;
      totalWords += p.text.split(/\s+/).filter(Boolean).length;
    });

    // Avg speed: 130 words per minute for combined English & Telugu
    const timeMin = Math.ceil(totalWords / 130);

    return {
      words: totalWords,
      characters: totalChars,
      timeMin,
    };
  }, [extracted]);

  const handleTextEdit = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (activePageData) {
      onTextChange(activePageData.pageNumber, e.target.value);
    }
  };

  // Highlighting algorithm for live readable text
  const renderedText = useMemo(() => {
    if (!activePageData) return null;
    const text = activePageData.text;

    // If not reading or no character indexes, just return standard layout
    if (!isSpeaking || currentCharIndex < 0 || currentCharIndex >= text.length) {
      return <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{text}</p>;
    }

    // Split text into three blocks: completed, active-word, pending
    // We search the word boundary around the current character index.
    let wordStart = currentCharIndex;
    while (wordStart > 0 && !/\s/.test(text[wordStart - 1])) {
      wordStart--;
    }

    let wordEnd = currentCharIndex;
    while (wordEnd < text.length && !/\s/.test(text[wordEnd])) {
      wordEnd++;
    }

    const before = text.substring(0, wordStart);
    const activeWord = text.substring(wordStart, wordEnd);
    const after = text.substring(wordEnd);

    return (
      <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
        <span>{before}</span>
        <span className="bg-blue-105 text-slate-950 border-b-2 border-blue-600 font-semibold px-0.5 rounded transition-colors duration-155 relative">
          {activeWord}
          <span className="absolute left-1/2 -bottom-5.5 transform -translate-x-1/2 text-[9px] bg-blue-600 text-white font-semibold font-sans px-1 py-0.2 rounded shadow pointer-events-none tracking-wider select-none whitespace-nowrap">
            READING
          </span>
        </span>
        <span>{after}</span>
      </p>
    );
  }, [activePageData, currentCharIndex, isSpeaking]);

  if (!extracted || !activePageData) {
    return (
      <div id="no-document-placeholder" className="h-full min-h-[300px] flex flex-col items-center justify-center p-12 border border-dashed border-slate-200 rounded-[22px] bg-white text-center shadow-sm">
        <FileText className="w-10 h-10 text-slate-300 mb-3" />
        <p className="text-sm font-semibold text-slate-500 font-display">No active document</p>
        <p className="text-xs text-slate-400 mt-1 max-w-xs leading-normal">Upload a PDF file using the dropzone on the left to activate the dynamic reader and play high-quality TTS audio</p>
      </div>
    );
  }

  return (
    <div id="document-reader-details" className="bg-white border border-slate-200 rounded-[22px] p-6 shadow-sm flex flex-col gap-5 h-full">
      {/* Search and Editing Toolbar */}
      <div id="toolbar-container" className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-500 shrink-0" />
          <h3 className="font-display font-bold text-slate-800 text-base max-w-[200px] sm:max-w-[300px] truncate" title={extracted.name}>
            {extracted.name}
          </h3>
        </div>

        {/* Stats Grid elements */}
        <div id="page-metadata-stats" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            {extracted.pageSize} Pages
          </span>
          <span className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
            <Sparkles className="w-3.5 h-3.5 text-slate-400" />
            {stats.words.toLocaleString()} Words
          </span>
          <span className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            ~{stats.timeMin} Mins Audio
          </span>
        </div>
      </div>

      {/* Editor/Viewer Area */}
      <div id="editor-viewer-canvas" className="relative flex-1 flex flex-col min-h-[280px]">
        
        {/* Toggle View mode */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold text-slate-400 px-1">
            <span>PAGE {activePage} OF {extracted.pageSize}</span>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all cursor-pointer"
          >
            {isEditing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <Edit2 className="w-3.5 h-3.5" />
                <span>Modify Extracted Text</span>
              </>
            )}
          </button>
        </div>

        {/* Dynamic Display */}
        <div className="flex-1 bg-slate-50/60 rounded-[18px] border border-slate-150 p-5 overflow-y-auto max-h-[380px] relative">
          {isEditing ? (
            <textarea
              value={activePageData.text}
              onChange={handleTextEdit}
              className="w-full h-full min-h-[220px] bg-white border border-slate-200 rounded-xl p-3.5 text-sm text-slate-705 leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-blue-105 shadow-inner"
              placeholder="Blank page content. You can write your own custom notes here..."
              disabled={isSpeaking}
            />
          ) : (
            <div className="text-sm">
              {activePageData.text.trim() === '' ? (
                <p className="text-slate-400 italic text-center py-10 font-sans">
                  No text parsed from this page. This might be a scanned image-based PDF page.
                </p>
              ) : (
                renderedText
              )}
            </div>
          )}
        </div>
      </div>

      {/* Slide Navigation Pagination */}
      <div id="pages-paginator" className="flex justify-between items-center pt-3 border-t border-slate-100 flex-wrap gap-2">
        <button
          onClick={() => setActivePage(Math.max(1, activePage - 1))}
          disabled={activePage === 1}
          className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
        >
          &larr; Prev Page
        </button>

        <div className="flex gap-1.5 overflow-x-auto max-w-[180px] sm:max-w-xs py-1 px-1 scrollbar-thin">
          {extracted.pages.map((p) => (
            <button
              key={p.pageNumber}
              onClick={() => setActivePage(p.pageNumber)}
              className={`w-8 h-8 flex items-center justify-center text-xs font-semibold rounded-xl transition-all shrink-0 cursor-pointer ${
                activePage === p.pageNumber
                  ? 'bg-slate-900 text-white shadow-sm ring-4 ring-slate-100'
                  : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-white hover:text-slate-800'
              }`}
            >
              {p.pageNumber}
            </button>
          ))}
        </div>

        <button
          onClick={() => setActivePage(Math.min(extracted.pageSize, activePage + 1))}
          disabled={activePage === extracted.pageSize}
          className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
        >
          Next Page &rarr;
        </button>
      </div>
    </div>
  );
}
