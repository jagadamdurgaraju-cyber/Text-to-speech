/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { PlaybackStatus } from '../types';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  status: PlaybackStatus;
  progress: { current: number; total: number };
  error: string | null;
}

export default function UploadZone({ onFileSelected, status, progress, error }: UploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        onFileSelected(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelected(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div id="upload-zone-container" className="w-full relative group">
      {/* Absolute blurry gradient backdrop matching the template */}
      <div className="absolute -inset-1 bg-gradient-to-r from-blue-100 to-indigo-150 rounded-[24px] blur opacity-35 group-hover:opacity-50 transition duration-300"></div>
      
      <div
        id="drag-drop-area"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={status === 'idle' || status === 'ready' || status === 'done' || status === 'error' ? triggerFileInput : undefined}
        className={`relative overflow-hidden rounded-[22px] border-2 border-dashed p-14 text-center transition-all duration-300 ${
          isDragActive
            ? 'border-blue-500 bg-blue-50/30 scale-[1.01]'
            : 'border-slate-200 bg-white hover:border-slate-300'
        } ${status !== 'idle' && status !== 'ready' && status !== 'done' && status !== 'error' ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="hidden"
          disabled={status === 'extracting'}
        />

        {/* Decorative ambient ring waves during active drag */}
        {isDragActive && (
          <div className="absolute inset-0 -z-10 pointer-events-none flex items-center justify-center">
            <div className="absolute w-64 h-64 border border-blue-200 rounded-full animate-ping opacity-25"></div>
            <div className="absolute w-44 h-44 border border-blue-100 rounded-full animate-ping opacity-45"></div>
          </div>
        )}

        {status === 'idle' && (
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100 shadow-sm">
              <Upload className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <p className="text-lg font-medium text-slate-700">
                Drop your PDF here
              </p>
              <p className="text-sm text-slate-400 mt-1">
                or <span className="text-blue-600 font-semibold cursor-pointer hover:underline">browse files</span> from your computer
              </p>
            </div>
          </div>
        )}

        {status === 'extracting' && (
          <div className="flex flex-col items-center justify-center space-y-4 py-3">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-14 h-14 text-blue-600 animate-spin" />
              <FileText className="w-5 h-5 text-blue-500 absolute" />
            </div>
            <div className="w-full max-w-xs">
              <div className="flex justify-between text-xs text-slate-500 font-medium mb-1">
                <span className="uppercase tracking-wider">Reading pages...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-150 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-300 rounded-full"
                  style={{ width: `${(progress.current / (progress.total || 1)) * 100}%` }}
                />
              </div>
            </div>
            <p className="font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
              Extracting Page {progress.current} of {progress.total}
            </p>
          </div>
        )}

        {(status === 'ready' || status === 'playing' || status === 'paused' || status === 'done') && (
          <div className="flex flex-col items-center justify-center space-y-4 py-2">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center border border-emerald-100">
              <CheckCircle className="w-7 h-7" />
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-800">PDF successfully loaded!</p>
              <p className="text-sm text-slate-400 mt-1">Ready for high-quality audio playback</p>
            </div>
            {status === 'done' && (
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">
                Listening completed
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                triggerFileInput();
              }}
              className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-slate-50 hover:bg-slate-100 px-4 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer"
            >
              Select another PDF
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center justify-center space-y-4 py-2">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center border border-rose-100">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-800">Parsing failed</p>
              <p className="text-sm text-slate-400 mt-1">{error || 'An error occurred while loading the PDF file'}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                triggerFileInput();
              }}
              className="mt-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-4 py-1.5 rounded-xl border border-rose-200 transition-all cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
