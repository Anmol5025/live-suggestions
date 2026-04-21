import { useState, useEffect, useRef } from "react";

export default function SuggestionsPanel({ isRecording, apiKey, settings, transcriptChunks, suggestions, setSuggestions, onSuggestionClick }) {
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);

  // Countdown timer for auto-refresh
  useEffect(() => {
    let timer;
    if (isRecording) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            handleReload();
            return 30; // reset to 30
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCountdown(30); // reset if not recording
    }

    return () => clearInterval(timer);
  }, [isRecording, transcriptChunks]); // Re-bind if deps change

  const handleReload = async () => {
    if (!apiKey) return;

    setLoading(true);
    setCountdown(30); // reset visually

    // Only send the last ~1000 characters to keep context relevant and fast
    const fullTranscript = transcriptChunks.map(c => c.text).join(" ");
    const recentContext = fullTranscript.slice(-(settings.suggestionContextSize || 2000));

    try {
      const response = await fetch("/api/suggest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey
        },
        body: JSON.stringify({
          context: recentContext,
          model: settings.model,
          prompt: settings.suggestionPrompt
        })
      });

      if (!response.ok) throw new Error("Suggestion failed");
      
      const newSuggestions = await response.json();
      
      // Prepend to suggestions to show newest at top with a separator below it if needed
      if (Array.isArray(newSuggestions) && newSuggestions.length > 0) {
        setSuggestions(prev => {
          if (prev.length === 0) return [...newSuggestions];
          const batchNum = Math.floor(prev.length / 4) + 1; // Approx previous batch num
          const separator = { isSeparator: true, text: `-- BATCH ${batchNum} - ${new Date().toLocaleTimeString()} --` };
          return [...newSuggestions, separator, ...prev];
        });
      }
    } catch (err) {
      console.error("Suggestion error:", err);
    } finally {
      setLoading(false);
    }
  };

  const getCardTypeClass = (type) => {
    const t = type.toLowerCase();
    if (t.includes("question")) return "type-question";
    if (t.includes("talking")) return "type-talking";
    if (t.includes("answer")) return "type-answer";
    if (t.includes("fact")) return "type-fact";
    return "type-question"; // default
  };

  return (
    <div className="panel" style={{ flex: 1.2 }}>
      <div className="panel-header">
        <span>2. LIVE SUGGESTIONS</span>
        <span>{Math.floor(suggestions.length / 3)} BATCH</span>
      </div>
      <div className="panel-content">
        <div className="suggestion-controls">
          <button onClick={handleReload} disabled={loading || !apiKey} style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
            ↻ Reload suggestions
            {loading && <div className="spinner" style={{ width: '12px', height: '12px', borderWidth: '1.5px', marginLeft: '4px' }}></div>}
          </button>
          {isRecording && (
            <span className="text-xs text-muted">auto-refresh in {countdown}s</span>
          )}
        </div>

        <div className="info-box">
          On reload (or auto every ~30s), generate <strong>3 fresh suggestions</strong> from recent transcript context. New batch appears at the top; older batches push down (faded). Each is a tappable card: a <span style={{color:'var(--category-question-text)'}}>question to ask</span>, a <span style={{color:'var(--category-talking-text)'}}>talking point</span>, an <span style={{color:'var(--category-answer-text)'}}>answer</span>, or a <span style={{color:'var(--category-fact-text)'}}>fact-check</span>. The preview alone should already be useful.
        </div>

        <div className="suggestions-list">
          {suggestions.length === 0 ? (
             <div className="text-muted" style={{ marginTop: 'auto', marginBottom: 'auto', textAlign: 'center', paddingTop: '40px' }}>
              Suggestions appear here once recording starts.
            </div>
          ) : (
            suggestions.map((sugg, i) => {
              if (sugg.isSeparator) {
                return (
                  <div key={i} className="batch-separator">
                    {sugg.text}
                  </div>
                );
              }
              return (
              <div 
                key={i} 
                className={`suggestion-card ${getCardTypeClass(sugg.type)}`}
                onClick={() => onSuggestionClick(sugg)}
              >
                <div className="suggestion-label">{sugg.type}</div>
                <div className="suggestion-text">{sugg.text}</div>
              </div>
            )})
          )}
        </div>
      </div>
    </div>
  );
}
