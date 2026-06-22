/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, Pause, Square, Sliders, VolumeX, Download, Loader2, Music, Check, Headphones } from 'lucide-react';
import { PlaybackStatus } from '../types';

interface PlaybackControlsProps {
  status: PlaybackStatus;
  rate: number;
  pitch: number;
  onRateChange: (rate: number) => void;
  onPitchChange: (pitch: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  fullText: string;
  language: 'en' | 'te';
}

export default function PlaybackControls({
  status,
  rate,
  pitch,
  onRateChange,
  onPitchChange,
  onPlay,
  onPause,
  onStop,
  fullText,
  language,
}: PlaybackControlsProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadMP3 = async () => {
    if (!fullText || fullText.trim() === '') return;
    
    setDownloading(true);
    setDownloadSuccess(false);
    setDownloadError(null);

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: fullText,
          lang: language,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server returned an error generating MP3');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${language === 'te' ? 'telugu' : 'english'}-pdf-tts.mp3`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      setDownloadError(err.message || 'Unable to download MP3 at this moment');
    } finally {
      setDownloading(false);
    }
  };

  const isEnabled = status === 'ready' || status === 'playing' || status === 'paused' || status === 'done';

  return (
    <div id="playback-controls-panel" className="bg-white border border-slate-200 rounded-[22px] p-6 shadow-sm flex flex-col gap-6">
      {/* Playback Settings (Sliders) */}
      <div id="sliders-container" className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
        {/* Speed Option */}
        <div className="flex flex-col gap-2.5">
          <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-slate-400 px-1">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-blue-500" />
              Reading Speed
            </span>
            <span className="font-mono text-slate-600 bg-slate-100 rounded-md px-2 py-0.5 text-[10px] font-bold">
              {rate.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={rate}
            onChange={(e) => onRateChange(parseFloat(e.target.value))}
            disabled={!isEnabled}
            className="w-full h-1 bg-slate-150 rounded-lg appearance-none cursor-pointer accent-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-[9px] text-slate-400 uppercase tracking-widest font-bold px-0.5">
            <span>Slow (0.5x)</span>
            <span>Normal (1.0x)</span>
            <span>Fast (2.0x)</span>
          </div>
        </div>

        {/* Pitch Option */}
        <div className="flex flex-col gap-2.5">
          <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-slate-400 px-1">
            <span className="flex items-center gap-1.5">
              <VolumeX className="w-3.5 h-3.5 text-blue-500" />
              Voice Tone / Pitch
            </span>
            <span className="font-mono text-slate-600 bg-slate-100 rounded-md px-2 py-0.5 text-[10px] font-bold">
              {pitch.toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1.5"
            step="0.1"
            value={pitch}
            onChange={(e) => onPitchChange(parseFloat(e.target.value))}
            disabled={!isEnabled}
            className="w-full h-1 bg-slate-150 rounded-lg appearance-none cursor-pointer accent-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-[9px] text-slate-400 uppercase tracking-widest font-bold px-0.5">
            <span>Low Bass</span>
            <span>Default</span>
            <span>High Treble</span>
          </div>
        </div>
      </div>

      {/* Main Controls Deck */}
      <div id="deck-wrapper" className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 pt-5 border-t border-slate-100">
        
        {/* Play/Pause/Stop triggers */}
        <div id="deck-actions" className="flex items-center gap-3">
          {status === 'playing' ? (
            <button
              onClick={onPause}
              disabled={!isEnabled}
              className="px-5 py-3 bg-slate-900 hover:bg-black text-white font-display font-semibold rounded-2xl text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm ring-4 ring-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause Reader</span>
            </button>
          ) : (
            <button
              onClick={onPlay}
              disabled={!isEnabled || !fullText.trim()}
              className="px-5 py-3 bg-slate-900 hover:bg-black text-white font-display font-semibold rounded-2xl text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm ring-4 ring-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{status === 'paused' ? 'Resume Reading' : 'Start Reading'}</span>
            </button>
          )}

          <button
            onClick={onStop}
            disabled={!isEnabled || status === 'ready'}
            className="p-3 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-550 hover:text-slate-800 rounded-2xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
            title="Stop audio playback"
          >
            <Square className="w-4 h-4 fill-current text-slate-400" />
          </button>

          {/* Equalizer Wave / Speak Active Indicator */}
          {status === 'playing' && (
            <div id="visualizer-wave" className="flex items-center gap-0.75 h-5 px-3.5 bg-blue-50 border border-blue-105 rounded-full ml-1" title="Equalizer active">
              <span className="w-1 h-3.5 bg-blue-500 rounded-full origin-bottom scale-y-20 animate-eq-1" />
              <span className="w-1 h-3.5 bg-blue-600 rounded-full origin-bottom scale-y-20 animate-eq-2" />
              <span className="w-1 h-3.5 bg-blue-500 rounded-full origin-bottom scale-y-20 animate-eq-3" />
              <span className="w-1 h-3.5 bg-indigo-400 rounded-full origin-bottom scale-y-20 animate-eq-4" />
              <span className="w-1 h-3.5 bg-blue-600 rounded-full origin-bottom scale-y-20 animate-eq-5" />
            </div>
          )}
        </div>

        {/* Free Cloud gTTS MP3 Downloader */}
        <div id="download-trigger-action">
          <button
            onClick={handleDownloadMP3}
            disabled={downloading || !isEnabled || !fullText.trim()}
            className={`w-full sm:w-auto px-5 py-3 rounded-2xl text-sm font-display font-semibold border transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              downloadSuccess
                ? 'bg-emerald-50 border-emerald-250 text-emerald-800 shadow-inner'
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-900 hover:bg-slate-50 shadow-sm'
            }`}
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                <span>Compiling {language === 'te' ? 'Telugu' : 'English'} MP3...</span>
              </>
            ) : downloadSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span>Audio File Saved!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-slate-500" />
                <span>Save Full PDF as MP3</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Download Error Alert Box */}
      {downloadError && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-800 leading-normal">
          <span className="font-semibold block mb-0.5">MP3 synthesis failed:</span>
          {downloadError}. You can still read the document and enjoy high-speed, live listening.
        </div>
      )}
    </div>
  );
}
