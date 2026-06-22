/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Headphones, Sparkles, BookOpen, Volume2, Shield, Info, HelpCircle } from 'lucide-react';
import UploadZone from './components/UploadZone.tsx';
import VoiceSelector from './components/VoiceSelector.tsx';
import PlaybackControls from './components/PlaybackControls.tsx';
import DocumentReader from './components/DocumentReader.tsx';
import { parsePDF } from './utils/pdfParser.ts';
import { ExtractedPDF, PlaybackStatus, TTSConfig } from './types';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ExtractedPDF | null>(null);
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>('idle');
  const [progress, setProgress] = useState({ current: 0, total: 100 });
  const [currentCharIndex, setCurrentCharIndex] = useState(-1);
  const [activePage, setActivePage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);

  // Configuration State
  const [config, setConfig] = useState<TTSConfig>({
    language: 'en',
    voiceURI: '',
    rate: 1.0,
    pitch: 1.0,
  });

  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Cancel any speech synthesis on component unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Update voice choices when language changes
  useEffect(() => {
    // Reset voice URI when switching languages to use system defaults first
    setConfig((prev) => ({ ...prev, voiceURI: '' }));
    
    // If speaking, restart in new language
    if (playbackStatus === 'playing') {
      stopSpeaking();
      setTimeout(() => {
        startSpeaking();
      }, 150);
    }
  }, [config.language]);

  // Main speaker engine
  const startSpeaking = () => {
    if (!parsedData) return;
    
    // Find active page content
    const activePageData = parsedData.pages.find((p) => p.pageNumber === activePage) || parsedData.pages[0];
    if (!activePageData || !activePageData.text.trim()) {
      setPlaybackStatus('ready');
      return;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert('Your browser does not support Speech Synthesis API.');
      return;
    }

    // Cancel any active utterance
    window.speechSynthesis.cancel();

    // Create a new utterance
    const utterance = new SpeechSynthesisUtterance(activePageData.text);
    utterRef.current = utterance;

    // Apply pitch and rate configuration
    utterance.rate = config.rate;
    utterance.pitch = config.pitch;

    // Apply voice if selected
    if (config.voiceURI) {
      const voices = window.speechSynthesis.getVoices();
      const selectedVoice = voices.find((v) => v.voiceURI === config.voiceURI);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
    }

    // Set correct language parameters
    utterance.lang = config.language === 'te' ? 'te-IN' : 'en-US';

    // Track speaking word indices in real-time
    utterance.onboundary = (e) => {
      if (e.name === 'word') {
        setCurrentCharIndex(e.charIndex);
      }
    };

    // Synthesizer complete hook
    utterance.onend = () => {
      setCurrentCharIndex(-1);
      
      // Auto advance to next page if enabled
      if (autoAdvance && activePage < parsedData.pageSize) {
        const nextPage = activePage + 1;
        setActivePage(nextPage);
        // Start playing the next page
        setTimeout(() => {
          setPlaybackStatus('playing');
        }, 300);
      } else {
        setPlaybackStatus('done');
      }
    };

    utterance.onerror = (e) => {
      console.error('Synthesis Speech Utterance Error:', e);
      // Ignore boundary errors and just fall back to normal
      if (e.error !== 'interrupted') {
        setPlaybackStatus('ready');
        setCurrentCharIndex(-1);
      }
    };

    setPlaybackStatus('playing');
    window.speechSynthesis.speak(utterance);
  };

  const pauseSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.pause();
      setPlaybackStatus('paused');
    }
  };

  const resumeSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.resume();
      setPlaybackStatus('playing');
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setPlaybackStatus('ready');
      setCurrentCharIndex(-1);
    }
  };

  // Keep synthesizer refreshed on page shifts
  useEffect(() => {
    if (playbackStatus === 'playing') {
      startSpeaking();
    } else if (playbackStatus === 'paused') {
      stopSpeaking();
    }
  }, [activePage]);

  // Handle drag and dropped pdf
  const handleFileSelected = async (selectedFile: File) => {
    setFile(selectedFile);
    setPlaybackStatus('extracting');
    setProgress({ current: 0, total: 100 });
    setError(null);

    try {
      const data = await parsePDF(selectedFile, (current, total) => {
        setProgress({ current, total });
      });
      
      // Check if text exists
      const totalText = data.pages.reduce((acc, curr) => acc + curr.text.trim(), '');
      if (!totalText) {
        throw new Error('This PDF contains no readable text content (it might be a file made of image scans). Try uploading a standard text-based PDF or add your own text in the page changes!');
      }

      setParsedData(data);
      setActivePage(1);
      setPlaybackStatus('ready');
    } catch (err: any) {
      console.error('PDF Read Error:', err);
      setError(err.message || 'An error occurred while parsing the document');
      setPlaybackStatus('error');
    }
  };

  // Change single page text manually in state so user can fix edits before synthesis
  const handleTextChange = (pageNumber: number, newText: string) => {
    if (!parsedData) return;

    const updatedPages = parsedData.pages.map((p) => {
      if (p.pageNumber === pageNumber) {
        return { ...p, text: newText };
      }
      return p;
    });

    const fullText = updatedPages.map((p) => p.text).join('\n\n');

    setParsedData({
      ...parsedData,
      pages: updatedPages,
      fullText,
    });

    // If current active page is edited while playing, refresh voice track
    if (pageNumber === activePage && playbackStatus === 'playing') {
      stopSpeaking();
      setTimeout(() => {
        startSpeaking();
      }, 150);
    }
  };

  const handleRateChange = (newRate: number) => {
    setConfig((prev) => ({ ...prev, rate: newRate }));
    // Re-adjust player speed instantly
    if (playbackStatus === 'playing') {
      stopSpeaking();
      setTimeout(() => {
        // Start talking with updated properties
        const activePageData = parsedData?.pages.find((p) => p.pageNumber === activePage) || parsedData?.pages[0];
        if (activePageData) {
          const utterance = new SpeechSynthesisUtterance(activePageData.text);
          utterRef.current = utterance;
          utterance.rate = newRate;
          utterance.pitch = config.pitch;
          if (config.voiceURI) {
            const v = window.speechSynthesis.getVoices().find(t => t.voiceURI === config.voiceURI);
            if (v) utterance.voice = v;
          }
          utterance.lang = config.language === 'te' ? 'te-IN' : 'en-US';
          utterance.onboundary = (e) => {
            if (e.name === 'word') setCurrentCharIndex(e.charIndex);
          };
          utterance.onend = () => {
            setCurrentCharIndex(-1);
            if (autoAdvance && activePage < (parsedData?.pageSize || 0)) {
              setActivePage((k) => k + 1);
            } else {
              setPlaybackStatus('done');
            }
          };
          window.speechSynthesis.speak(utterance);
        }
      }, 150);
    }
  };

  const handlePitchChange = (newPitch: number) => {
    setConfig((prev) => ({ ...prev, pitch: newPitch }));
  };

  const handleVoiceChange = (voiceURI: string) => {
    setConfig((prev) => ({ ...prev, voiceURI }));
    if (playbackStatus === 'playing') {
      stopSpeaking();
      setTimeout(() => {
        startSpeaking();
      }, 150);
    }
  };

  const handleLanguageChange = (language: 'en' | 'te') => {
    setConfig((prev) => ({ ...prev, language }));
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] px-4 py-8 sm:px-6 md:px-10 md:py-12 font-sans antialiased text-slate-800 selection:bg-blue-100 selection:text-blue-900 flex flex-col items-center justify-start gap-8">
      
      {/* Clean Minimalism Navigation Bar */}
      <nav id="app-nav" className="w-full max-w-7xl flex flex-col md:flex-row justify-between items-center bg-white border border-slate-200/80 rounded-[28px] px-8 py-5 shadow-sm gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-9 h-9 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black font-sans tracking-tight text-lg shadow-sm select-none">E</div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-slate-900 leading-tight">EchoPDF</span>
            <span className="text-[10px] uppercase tracking-widest font-extrabold text-slate-400">Bilingual TTS Engine</span>
          </div>
        </div>
        <div className="flex space-x-8 text-sm font-semibold text-slate-500">
          <button className="hover:text-slate-900 transition-colors cursor-pointer">History</button>
          <button className="hover:text-slate-900 transition-colors cursor-pointer">Presets</button>
          <button className="hover:text-slate-900 transition-colors cursor-pointer">Settings</button>
          <button className="text-slate-900 border-b-2 border-slate-950 pb-0.5 font-bold cursor-pointer">Converter</button>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[10px] tracking-widest font-bold text-slate-400 font-mono uppercase">Workspace Active</span>
        </div>
      </nav>

      {/* Main Container */}
      <div className="w-full max-w-7xl flex flex-col gap-8">
        
        {/* Dashboard Grid Workspace */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Controlling column (Left, span 5) */}
          <section id="controlling-column" className="lg:col-span-5 flex flex-col gap-6">
            
            {/* 1. PDF File Upload Component */}
            <div className="flex flex-col gap-2">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-2">
                Step 1: Upload Document
              </h2>
              <UploadZone
                onFileSelected={handleFileSelected}
                status={playbackStatus}
                progress={progress}
                error={error}
              />
            </div>

            {/* 2. Voice and Language choosing panel */}
            <div className="flex flex-col gap-2 animate-fade-in-up">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-2">
                Step 2: Customize Voice Settings
              </h2>
              <VoiceSelector
                selectedLanguage={config.language}
                selectedVoiceURI={config.voiceURI}
                onLanguageChange={handleLanguageChange}
                onVoiceChange={handleVoiceChange}
              />
            </div>

            {/* 3. Audio synthesising sliders and triggers */}
            <div className="flex flex-col gap-2">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-2">
                Step 3: Play & Export Audio
              </h2>
              <PlaybackControls
                status={playbackStatus}
                rate={config.rate}
                pitch={config.pitch}
                onRateChange={handleRateChange}
                onPitchChange={handlePitchChange}
                onPlay={playbackStatus === 'paused' ? resumeSpeaking : startSpeaking}
                onPause={pauseSpeaking}
                onStop={stopSpeaking}
                fullText={parsedData?.fullText || ''}
                language={config.language}
              />
            </div>

            {/* Continuous playback configuration */}
            {parsedData && (
              <div className="bg-white border border-slate-200 rounded-[22px] p-5.5 flex items-center justify-between shadow-sm">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-500" />
                    Auto-play Continuous Pages
                  </span>
                  <span className="text-xs text-slate-400 leading-normal max-w-[280px]">
                    Playback automatically progresses to the next page when finished
                  </span>
                </div>
                <button
                  onClick={() => setAutoAdvance(!autoAdvance)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-250 focus:outline-none cursor-pointer ${
                    autoAdvance ? 'bg-slate-900' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-250 ${
                      autoAdvance ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}
          </section>

          {/* Reader stage column (Right, span 7) */}
          <section id="reader-column" className="lg:col-span-7 h-full">
            <div className="flex flex-col gap-2 h-full">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pl-2">
                Step 4: Interactive Text E-Reader
              </h2>
              <DocumentReader
                extracted={parsedData}
                onTextChange={handleTextChange}
                activePage={activePage}
                setActivePage={setActivePage}
                currentCharIndex={currentCharIndex}
                isSpeaking={playbackStatus === 'playing'}
              />
            </div>
          </section>
        </main>

        {/* Feature Bento Showcase Grid */}
        <section id="features-showcase" className="mt-4 p-8 bg-white border border-slate-205 rounded-[28px] shadow-sm grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex gap-4">
            <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-600 rounded-xl shrink-0 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <h4 className="font-sans font-bold text-slate-800 text-sm mb-1.5">
                Real-Time Word Highlighting
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Our responsive reader tracks vocal boundaries to isolate the precise word being spoken. Ideal for proofreading, learning, and document focus.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-600 rounded-xl shrink-0 flex items-center justify-center">
              <Volume2 className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <h4 className="font-sans font-bold text-slate-800 text-sm mb-1.5">
                Dual Language Capability
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Enjoy optimized local synthesizer matching for English documents or native Telugu (తెలుగు) scripts. Includes help text for setting default engines.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-600 rounded-xl shrink-0 flex items-center justify-center">
              <Shield className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <h4 className="font-sans font-bold text-slate-800 text-sm mb-1.5">
                Offline Local & MP3 Downloads
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Synthesize and preserve entire multi-page PDF files as offline MP3 tracks using our high-speed system proxy powered by Express gTTS.
              </p>
            </div>
          </div>
        </section>

        {/* Dynamic Status Footer */}
        <footer id="credits-faq" className="w-full flex flex-col sm:flex-row justify-between items-center text-[10px] uppercase tracking-widest font-bold text-slate-400 px-6 mt-4 gap-3 select-none">
          <div className="flex items-center space-x-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span>System Status: Core Operational</span>
          </div>
          <div className="flex space-x-6">
            <span>Client Version v2.5.0</span>
            <span>Local speech synthesis engine active</span>
          </div>
        </footer>

      </div>
    </div>
  );
}
