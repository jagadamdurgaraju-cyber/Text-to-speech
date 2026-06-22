/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

// Split text into chunks safe for the Google Translate TTS API (max 180 chars)
function splitTextIntoChunks(text: string, maxLength: number = 180): string[] {
  // Match sentences or clauses cleanly
  const sentences = text.match(/[^.!?\n]+[.!?]*|.+/g) || [text];
  const chunks: string[] = [];
  let currentChunk = '';

  for (let sentence of sentences) {
    sentence = sentence.trim();
    if (!sentence) continue;

    if (sentence.length > maxLength) {
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = '';
      }
      
      const words = sentence.split(/\s+/);
      for (const word of words) {
        if ((currentChunk + ' ' + word).length > maxLength) {
          if (currentChunk) chunks.push(currentChunk.trim());
          currentChunk = word;
        } else {
          currentChunk += (currentChunk ? ' ' : '') + word;
        }
      }
    } else {
      if ((currentChunk + ' ' + sentence).length > maxLength) {
        if (currentChunk) chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      }
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser
  app.use(express.json({ limit: '50mb' }));

  // API endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  /**
   * PDF to Audio MP3 Generation Endpoint
   * Takes text and language, chunks it, fetches gTTS mp3 slices, and compiles them.
   */
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, lang } = req.body;
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Text content is required' });
        return;
      }

      const langCode = lang === 'te' ? 'te' : 'en';
      const cleanText = text.replace(/[\s\r\n]+/g, ' ').trim();
      
      if (!cleanText) {
        res.status(400).json({ error: 'No readable text content' });
        return;
      }

      const chunks = splitTextIntoChunks(cleanText, 170);
      
      if (chunks.length === 0) {
        res.status(400).json({ error: 'Text extraction resulted in empty segments' });
        return;
      }

      console.log(`Processing TTS for ${chunks.length} chunks in language "${langCode}"`);

      const audioBuffers: Buffer[] = [];

      // Fetch speech segments sequentially to avoid rate-limiting limits
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          }
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch chunk ${i + 1}/${chunks.length} from speech synthesis API`);
        }

        const arrayBuffer = await response.arrayBuffer();
        audioBuffers.push(Buffer.from(arrayBuffer));
      }

      // Concatenate all buffers into a single MP3 file
      const finalAudio = Buffer.concat(audioBuffers);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', 'attachment; filename="converted-audio.mp3"');
      res.setHeader('Content-Length', finalAudio.length);
      res.send(finalAudio);
    } catch (error: any) {
      console.error('Error generating audio:', error);
      res.status(500).json({ error: `Audio generation failed: ${error.message || error}` });
    }
  });

  // Vite development middleware vs Static Production files
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
