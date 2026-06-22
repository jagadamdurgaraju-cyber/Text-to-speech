/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Volume2, Languages, HelpCircle, Info } from 'lucide-react';
import { VoiceOption } from '../types';

interface VoiceSelectorProps {
  selectedLanguage: 'en' | 'te';
  selectedVoiceURI: string;
  onLanguageChange: (lang: 'en' | 'te') => void;
  onVoiceChange: (voiceURI: string) => void;
}

export default function VoiceSelector({
  selectedLanguage,
  selectedVoiceURI,
  onLanguageChange,
  onVoiceChange,
}: VoiceSelectorProps) {
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [hasTeluguVoice, setHasTeluguVoice] = useState(false);

  useEffect(() => {
    const updateVoices = () => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      
      const rawVoices = window.speechSynthesis.getVoices();
      
      const mapped: VoiceOption[] = rawVoices.map((v) => ({
        name: v.name,
        lang: v.lang,
        voiceURI: v.voiceURI,
        localService: v.localService,
        default: v.default,
      }));

      setVoices(mapped);

      // Check if Telugu voice is loaded
      const hasTe = mapped.some(
        (v) => v.lang.toLowerCase().startsWith('te') || v.name.toLowerCase().includes('telugu')
      );
      setHasTeluguVoice(hasTe);
    };

    updateVoices();

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // Filter voices based on selected standard code
  const filteredVoices = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    const n = v.name.toLowerCase();
    
    if (selectedLanguage === 'en') {
      return l.startsWith('en') || n.includes('english') || l.startsWith('en-us') || l.startsWith('en-gb');
    } else {
      return l.startsWith('te') || n.includes('telugu') || l.startsWith('te-in');
    }
  });

  return (
    <div id="voice-selector-container" className="flex flex-col gap-5 p-6 rounded-[22px] bg-white border border-slate-200 shadow-sm relative overflow-hidden">
      <div id="language-and-voice-inputs" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Language Selection */}
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-slate-400 px-1">
            <Languages className="w-3.5 h-3.5 text-slate-400" />
            Output Language
          </label>
          <div className="grid grid-cols-2 gap-2.5 mt-1">
            <button
              onClick={() => onLanguageChange('en')}
              className={`py-2.5 px-4 rounded-xl font-display font-semibold text-sm border transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                selectedLanguage === 'en'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm ring-4 ring-slate-100'
                  : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <span>🇺🇸 English</span>
            </button>
            <button
              onClick={() => onLanguageChange('te')}
              className={`py-2.5 px-4 rounded-xl font-display font-semibold text-sm border transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                selectedLanguage === 'te'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm ring-4 ring-slate-100'
                  : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <span>తెలుగు (Te)</span>
            </button>
          </div>
        </div>

        {/* Voice Selection */}
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-slate-400 px-1">
            <Volume2 className="w-3.5 h-3.5 text-slate-400" />
            Synthetic Speech Voice
          </label>
          <div className="relative mt-1">
            <select
              value={selectedVoiceURI}
              onChange={(e) => onVoiceChange(e.target.value)}
              className="w-full py-3 px-4 bg-slate-50 border border-slate-100 rounded-xl font-sans text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer appearance-none pr-10"
            >
              <option value="">-- Active System Default Voice --</option>
              {filteredVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang}) {voice.localService ? '• Local' : '• Web'}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg className="w-4 h-4 fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Language Help & Fallback Guidance Box */}
      {selectedLanguage === 'te' && !hasTeluguVoice && (
        <div id="telugu-accessibility-help" className="mt-1 flex gap-3 p-3.5 bg-amber-50/70 border border-amber-100 rounded-xl text-xs text-amber-800 leading-normal">
          <div className="text-amber-500 shrink-0">
            <HelpCircle className="w-4.5 h-4.5" />
          </div>
          <div>
            <span className="font-semibold block mb-0.5">Note: Telugu voice not found in browser speech engines!</span>
            To get top-quality local Telugu readout, install Telugu Speech Services in your system settings.
            <span className="block mt-1 font-medium text-amber-900">
              ⚡ Recommendation: Use our Express-powered MP3 Generator tool below! It fetches authentic gTTS Telugu audio and lets you save the full PDF as a high-quality playable MP3!
            </span>
          </div>
        </div>
      )}

      {selectedLanguage === 'te' && hasTeluguVoice && (
        <div id="telugu-active-info" className="mt-1 flex gap-2.5 p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-xl text-xs text-emerald-800">
          <div className="text-emerald-500 shrink-0">
            <Info className="w-4 h-4 mt-0.5" />
          </div>
          <p>
            Excellent! Native Telugu speaker voices were detected. You will enjoy smooth local system reading. Scroll down to also download your audio as MP3!
          </p>
        </div>
      )}
    </div>
  );
}
