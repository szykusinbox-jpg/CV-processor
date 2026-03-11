import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    try {
      new URL(url); // basic validation
    } catch {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
    }

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    });

    if (!response.ok) {
      return NextResponse.json({ error: `Failed to fetch URL: ${response.statusText}` }, { status: response.status });
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove scripts, styles, noscript, and other non-content tags
    $('script, style, noscript, nav, footer, iframe, svg, img').remove();

    // Try to get main content, fallback to body
    let mainContent = $('main').text();
    if (!mainContent || mainContent.trim().length < 100) {
      mainContent = $('body').text();
    }

    // Clean up text: remove extra whitespace and newlines
    const cleanText = mainContent
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, '\n')
      .trim();

    // Safety truncate if somehow it's massive to avoid breaking LLM
    const truncatedText = cleanText.substring(0, 15000); 

    return NextResponse.json({ text: truncatedText });
  } catch (error: any) {
    console.error('URL parse error:', error);
    return NextResponse.json({ error: error.message || 'Failed to parse URL' }, { status: 500 });
  }
}
