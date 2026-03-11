import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import NodeCache from 'node-cache';

// Initialize cache with a standard TTL of 1 hour (3600 seconds)
const gdocCache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'Google Doc URL is required' }, { status: 400 });
    }

    // Attempt to extract Doc ID from various Google Docs URL formats
    let docId = '';
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      docId = match[1];
    } else {
      // Fallback: assume the user just pasted the raw ID if no regex match
      docId = url.trim();
    }

    if (!docId || docId.length < 15) {
      return NextResponse.json({ error: 'Invalid Google Doc URL or ID' }, { status: 400 });
    }

    // Check Cache First
    const cachedText = gdocCache.get(docId);
    if (cachedText) {
      console.log(`[Cache Hit] Returning CV doc: ${docId}`);
      return NextResponse.json({ text: cachedText, cached: true });
    }

    console.log(`[Cache Miss] Fetching CV doc: ${docId}`);

    // Require an API key set in .env.local for public docs
    if (!process.env.GOOGLE_API_KEY) {
       return NextResponse.json({ error: 'GOOGLE_API_KEY is missing in environment variables. Please create an API key in Google Cloud Console with Google Docs API enabled.' }, { status: 500 });
    }

    // Initialize Docs API using simple API Key for public documents
    const docs = google.docs({
      version: 'v1',
      auth: process.env.GOOGLE_API_KEY
    });

    const response = await docs.documents.get({
      documentId: docId,
    });

    const bodyContent = response.data.body?.content;
    if (!bodyContent) {
      throw new Error("Document body is empty or unreadable.");
    }

    let extractedText = '';

    // Walk the Google Doc structure to extract raw text paragraphs
    bodyContent.forEach((element) => {
      if (element.paragraph && element.paragraph.elements) {
        element.paragraph.elements.forEach((pElem) => {
          if (pElem.textRun && pElem.textRun.content) {
            extractedText += pElem.textRun.content;
          }
        });
        // Preserve paragraph breaks
        extractedText += '\n';
      }
    });

    const cleanText = extractedText.trim();
    
    if (!cleanText) {
       throw new Error("No readable text found in the document.");
    }

    // Save to Cache
    gdocCache.set(docId, cleanText);

    return NextResponse.json({ text: cleanText, cached: false });

  } catch (error: any) {
    console.error('Google Docs API Error:', error);
    
    let errorMessage = error.message || 'Failed to fetch Google Doc';
    if (error.code === 403 || error.code === 404) {
      errorMessage = "Cannot access document. Ensure the Google Doc sharing is set to 'Anyone with the link can view' and your GOOGLE_API_KEY has the Google Docs API enabled.";
    }

    return NextResponse.json({ error: errorMessage }, { status: error.code || 500 });
  }
}
