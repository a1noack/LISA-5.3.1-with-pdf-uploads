/**
  Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.

  Licensed under the Apache License, Version 2.0 (the "License").
  You may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
*/

import { FileTypes } from '../../types';

async function extractPdfText (file: File): Promise<string> {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.mjs',
        import.meta.url,
    ).toString();

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
            .filter((item): item is { str: string } => 'str' in item)
            .map((item) => item.str)
            .join(' ');
        pages.push(text);
    }

    return pages.join('\n\n');
}

async function extractDocxText (file: File): Promise<string> {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
}

async function extractXlsxText (file: File): Promise<string> {
    const XLSX = await import('xlsx');
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheets: string[] = [];

    for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        if (workbook.SheetNames.length > 1) {
            sheets.push(`--- Sheet: ${sheetName} ---\n${csv}`);
        } else {
            sheets.push(csv);
        }
    }

    return sheets.join('\n\n');
}

export async function extractDocumentText (file: File): Promise<string> {
    switch (file.type) {
    case FileTypes.PDF:
        return extractPdfText(file);
    case FileTypes.DOCX:
        return extractDocxText(file);
    case FileTypes.XLSX:
        return extractXlsxText(file);
    case FileTypes.TEXT:
        return file.text();
    default:
        return file.text();
    }
}
