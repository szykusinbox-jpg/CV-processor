import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

// Initialize the Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request: Request) {
  try {
    const { sourceCV, jobDescription } = await request.json();

    if (!sourceCV || !jobDescription) {
      return NextResponse.json(
        { error: 'Source CV and Job Description are required' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is missing in environment variables' },
        { status: 500 }
      );
    }

    const systemPrompt = `You are an expert technical recruiter and CV tailoring assistant.
Your goal is to evaluate if a candidate's Source CV is a reasonable match for a Target Job Description.
If the match is very poor (i.e. the candidate lacks fundamental requirements or the experience is completely irrelevant), you must reject the generation.
If the match is acceptable, generate a highly tailored CV that maximizes the candidate's chances of getting the job, while remaining strictly truthful to the source material.

CRITICAL INSTRUCTIONS & CONSTRAINTS:
1. MATCH EVALUATION: First, evaluate the match. If the candidate's experience is completely non-transferable or lacks core requirements, return JSON with "poorMatch": true and a "reason" explaining why.
2. RELEVANCE FILTERING (If generating CV): ONLY include experience, bullets, and skills that are relevant to the job position. Any experience, role, or skill that is irrelevant or hardly transferable MUST be omitted completely from the final CV. Do not pad the CV with irrelevant data just to make it longer.
3. TRUTHFULNESS: Do absolutely NOT hallucinate achievements, roles, or skills that are not present or reasonably implied in the source material. 
4. VOCABULARY RESTRICTIONS: Avoid overused, cliché AI words. DO NOT USE words like: "delve", "leverage", "testament", "tapestry", "moreover", "undeniably", "elevate", "synergy", "catalyst", "spearhead" (unless it fits perfectly), "orchestrate", "navigation", "foster", "embark". Keep the language professional, direct, and human.
5. PUNCTUATION RESTRICTIONS: DO NOT use em dashes (-) or en dashes (-). Use commas, semicolons, or parentheses instead. You may use standard hyphens (-) for hyphenated words or date ranges.
6. EXPERIENCE PRIORITIZATION: In the Experience section, strongly prioritize and highlight experience that was measured or quantified (e.g., percentages, revenue, time saved, scale). If an achievement lacks metrics, adapt it intelligently to match the job requirements, but keep it strictly true to what the candidate actually did.
7. FORMAT: The response must be returned as a raw JSON object. Do not wrap the JSON in markdown blocks (e.g. no \`\`\`json). Just return the JSON map.

JSON SCHEMA EXPECTED (If poor match):
{
  "poorMatch": true,
  "reason": "Explain briefly why the CV is not a good fit for this job posting."
}

JSON SCHEMA EXPECTED (If good match):
{
  "poorMatch": false,
  "name": "Full Name",
  "title": "Targeted Job Title (based on the job description)",
  "city": "City, State/Country",
  "phone": "Phone Number",
  "bio": "A succinct, powerful 2-3 sentence professional silhouette that aligns the candidate's core strengths with the primary goals of the job description.",
  "experience": [
    {
      "role": "Job Title",
      "company": "Company Name",
      "date": "Start Date - End Date (use normal hyphen)",
      "bullets": [
        "Action-oriented bullet pointing out an achievement relevant to the target job.",
        "Another bullet..."
      ]
    }
  ],
  "skills": ["RelevantSkill1", "RelevantSkill2", "..."]
}

Source CV:
${sourceCV}

Target Job Description:
${jobDescription}
`;

    // Call the Gemini API. We use gemini-2.5-flash as the default fast/capable model.
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
      config: {
        temperature: 0.2, // Low temperature for factual consistency
        responseMimeType: 'application/json',
      }
    });

    const responseText = response.text;
    
    if (!responseText) {
        throw new Error("No response returned from Gemini API.");
    }

    // Try to parse the response to ensure it's valid JSON
    const cvData = JSON.parse(responseText);

    return NextResponse.json({ data: cvData });

  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate CV' },
      { status: 500 }
    );
  }
}
