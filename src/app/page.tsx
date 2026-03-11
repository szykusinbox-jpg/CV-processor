"use client";

import { useState } from "react";
import CVTemplate from "../components/CVTemplate";

export default function Home() {
  const [sourceCV, setSourceCV] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [cvData, setCvData] = useState<any>(null); // To be replaced with actual generated data structure
  const [matchWarning, setMatchWarning] = useState("");

  const handleGenerate = async () => {
    const defaultCV = process.env.NEXT_PUBLIC_DEFAULT_CV_URL || "";
    const activeSourceCV = sourceCV.trim() || defaultCV;

    if (!activeSourceCV || !jobDescription) {
      alert("Please provide both Source CV and Job Description. You can configure a default Source CV in .env.local.");
      return;
    }
    
    setIsLoading(true);
    try {
      let finalSourceCV = activeSourceCV;
      let finalJobDesc = jobDescription;

      // 1. Resolve Source CV: If it's a Google Doc URL, fetch and cache it
      if (finalSourceCV.includes("docs.google.com/document/d/")) {
        const docRes = await fetch("/api/fetch-gdoc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: finalSourceCV })
        });

        if (!docRes.ok) {
          const errData = await docRes.json();
          throw new Error(errData.error || "Failed to fetch Source CV from Google Docs.");
        }

        const docData = await docRes.json();
        finalSourceCV = docData.text; // Use the fetched raw text
      }

      // Simple heuristic to check if jobDescription is a URL
      if (jobDescription.trim().startsWith("http://") || jobDescription.trim().startsWith("https://")) {
        const parseRes = await fetch("/api/parse-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: jobDescription.trim() })
        });
        
        if (!parseRes.ok) {
          const errData = await parseRes.json();
          throw new Error(errData.error || "Failed to parse job description URL.");
        }
        
        const parseData = await parseRes.json();
        finalJobDesc = parseData.text;
      }

      const genRes = await fetch("/api/generate-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceCV: finalSourceCV, jobDescription: finalJobDesc })
      });

      if (!genRes.ok) {
        const errData = await genRes.json();
        throw new Error(errData.error || "Failed to generate tailored CV.");
      }

      const genData = await genRes.json();
      
      if (genData.data && genData.data.poorMatch) {
        setMatchWarning(genData.data.reason || "The AI determined this CV is not a good fit for the job description.");
        setCvData(null);
      } else {
        setMatchWarning("");
        setCvData(genData.data);
      }

    } catch (error: any) {
      console.error(error);
      alert("Error generating CV: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="layout">
      {/* EDITOR PANE */}
      <section className="editor-pane">
        <div className="editor-header">
          <h1>CV Processor</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            Tailor your CV perfectly to any job description.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="sourceCv">Source CV (Paste text OR Google Doc URL)</label>
          <textarea
            id="sourceCv"
            className="textarea"
            placeholder="Paste your CV here, or leave empty to use the default Source CV defined in your .env.local file..."
            value={sourceCV}
            onChange={(e) => setSourceCV(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jobDesc">Target Job Description (Text or URL)</label>
          <textarea
            id="jobDesc"
            className="textarea"
            placeholder="Paste the job description text or a URL to the posting..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        </div>

        <button 
          className="btn" 
          onClick={handleGenerate}
          disabled={isLoading || (!sourceCV && !process.env.NEXT_PUBLIC_DEFAULT_CV_URL) || !jobDescription}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin" viewBox="0 0 24 24" fill="none" width="16" height="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1s linear infinite" }}>
                <line x1="12" y1="2" x2="12" y2="6"></line>
                <line x1="12" y1="18" x2="12" y2="22"></line>
                <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
                <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
                <line x1="2" y1="12" x2="6" y2="12"></line>
                <line x1="18" y1="12" x2="22" y2="12"></line>
                <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
                <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
              </svg>
              Generating Match...
            </>
          ) : "Generate Tailored CV"}
        </button>
      </section>

      {/* PREVIEW PANE */}
      <section className="preview-pane">
        <div className="preview-toolbar">
          <button 
            className="btn-secondary" 
            onClick={handlePrint}
            disabled={!cvData}
          >
            Export to PDF
          </button>
        </div>
        
        <div className="preview-content">
          {matchWarning ? (
            <div className="empty-state" style={{ color: "#ef4444", opacity: 0.9 }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "1rem" }}>
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <h2>Poor Match Detected</h2>
              <p style={{ maxWidth: "400px", marginTop: "1rem", lineHeight: "1.5" }}>{matchWarning}</p>
            </div>
          ) : cvData ? (
             <CVTemplate data={cvData} />
          ) : (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "1rem" }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              <h2>No CV Generated Yet</h2>
              <p>Fill out the forms on the left and hit generate.</p>
            </div>
          )}
        </div>
      </section>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}} />
    </main>
  );
}
