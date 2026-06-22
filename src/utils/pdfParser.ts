/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExtractedPDF, PageData } from '../types';

/**
 * Parses a PDF file page-by-page from an ArrayBuffer in the browser.
 * Uses the cdn-loaded window.pdfjsLib.
 */
export async function parsePDF(
  file: File,
  onProgress?: (processed: number, total: number) => void
): Promise<ExtractedPDF> {
  const pdfjsLib = (window as any).pdfjsLib;
  if (!pdfjsLib) {
    throw new Error('PDF parsing library is still loading. Please check your network connection.');
  }

  const arrayBuffer = await file.arrayBuffer();
  
  // Load document
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;
  const pages: PageData[] = [];
  let fullText = '';

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    
    // Group items into lines or paragraphs based on their positions
    // Real layouts have items with different y coordinates
    let lastY = -1;
    let pageText = '';
    
    for (const item of textContent.items) {
      if ('str' in item) {
        // Simple line heuristic: if vertical coordinate deviates much, start a new line
        const currentY = item.transform[5];
        if (lastY !== -1 && Math.abs(currentY - lastY) > 5) {
          pageText += '\n' + item.str;
        } else {
          pageText += (pageText === '' || pageText.endsWith('\n') ? '' : ' ') + item.str;
        }
        lastY = currentY;
      }
    }
    
    pages.push({
      pageNumber: i,
      text: pageText.trim(),
    });
    
    fullText += pageText.trim() + '\n\n';
    
    if (onProgress) {
      onProgress(i, numPages);
    }
  }

  return {
    name: file.name,
    size: file.size,
    pageSize: numPages,
    pages,
    fullText: fullText.trim(),
  };
}
