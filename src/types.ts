/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PageData {
  pageNumber: number;
  text: string;
}

export type PlaybackStatus = 'idle' | 'extracting' | 'ready' | 'playing' | 'paused' | 'done' | 'error';

export interface TTSConfig {
  language: 'en' | 'te';
  voiceURI: string;
  rate: number;
  pitch: number;
}

export interface VoiceOption {
  name: string;
  lang: string;
  voiceURI: string;
  localService: boolean;
  default: boolean;
}

export interface ExtractedPDF {
  name: string;
  size: number;
  pageSize: number;
  pages: PageData[];
  fullText: string;
}
