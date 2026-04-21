"use client";

import { useState, useRef, useEffect } from "react";
import SettingsModal from "@/components/SettingsModal";
import MicPanel from "@/components/MicPanel";
import SuggestionsPanel from "@/components/SuggestionsPanel";
import ChatPanel from "@/components/ChatPanel";

export default function Home() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptChunks, setTranscriptChunks] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState("");
  
  // Settings parameters
  const [settings, setSettings] = useState({
    apiEndpoint: "https://api.groq.com/openai/v1/chat/completions",
    audioEndpoint: "https://api.groq.com/openai/v1/audio/transcriptions",
    model: "llama-3.3-70b-versatile", // Reverted to valid Groq identifier
    whisperModel: "whisper-large-v3",
    suggestionPrompt: "Analyze the recent transcript and generate exactly 3 highly technical, advanced, and complex suggestions for the user as they converse. The suggestions MUST NOT be simple; they should be deeply analytical, insightful, and thought-provoking. Output strictly minified JSON with an array of objects having keys: 'type' (Question | Talking Point | Answer | Fact-Check), 'text' (a brief catchy preview). No other text.",
    chatPrompt: "You are an intelligent assistant in a live conversation. Keep all responses highly compact, concise, and strictly to the point. Do not use unnecessary fluff.",
    detailedAnswerPrompt: "You are an expert AI. Provide a quick, short, and to-the-point response to the user's selected suggestion using the transcript context. You MUST start your response by confirming what you are answering (e.g., 'Detailed answer to: [Selected Suggestion]'). Then, provide a concise and highly informative answer.",
    suggestionContextSize: 2000,
    chatContextSize: 4000,
    version: "v6" // Version bump to force valid model update
  });

  // Load from local storage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem("groqApiKey");
    if (savedKey) setApiKey(savedKey);
    else setShowSettings(true); // Force show settings if no key

    const savedSettings = localStorage.getItem("twinmindSettings");
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        if (parsed.version !== "v6") {
          // Force update to v6 valid model settings
          localStorage.setItem("twinmindSettings", JSON.stringify(settings));
        } else {
          setSettings({ ...settings, ...parsed });
        }
      } catch (e) {}
    } else {
      localStorage.setItem("twinmindSettings", JSON.stringify(settings));
    }
  }, []);

  const handleSaveSettings = (newKey, newSettings) => {
    setApiKey(newKey);
    localStorage.setItem("groqApiKey", newKey);
    setSettings(newSettings);
    localStorage.setItem("twinmindSettings", JSON.stringify(newSettings));
    setShowSettings(false);
  };

  const exportSession = () => {
    const sessionData = {
      transcriptChunks,
      suggestions,
      chatMessages,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(sessionData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `twinmind-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="app-header">
        <div className="brand-title">TwinMind — Live Suggestions Web App (Reference Mockup)</div>
        <div className="header-links">
          <span className="header-meta">3-column layout • Transcript • Live Suggestions • Chat</span>
          <button className="header-action-btn" onClick={exportSession} disabled={transcriptChunks.length === 0} title="Export Profile">
            Export
          </button>
          <button className="header-action-btn" onClick={() => setShowSettings(true)} title="Settings">
            Settings
          </button>
        </div>
      </header>

      <main className="main-layout">
        <MicPanel 
          isRecording={isRecording} 
          setIsRecording={setIsRecording}
          apiKey={apiKey}
          settings={settings}
          transcriptChunks={transcriptChunks}
          setTranscriptChunks={setTranscriptChunks}
        />
        
        <SuggestionsPanel 
          isRecording={isRecording}
          apiKey={apiKey}
          settings={settings}
          transcriptChunks={transcriptChunks}
          suggestions={suggestions}
          setSuggestions={setSuggestions}
          onSuggestionClick={(suggestion) => {
            // Logic to send suggestion to chat panel
            const userMsg = { role: "user", content: suggestion.text, isSuggestion: true };
            setChatMessages(prev => [...prev, userMsg]);
            // This will also trigger the chat completion in the ChatPanel
          }}
        />

        <ChatPanel 
          apiKey={apiKey}
          settings={settings}
          messages={chatMessages}
          setMessages={setChatMessages}
          transcriptChunks={transcriptChunks}
        />
      </main>

      {showSettings && (
        <SettingsModal 
          currentKey={apiKey} 
          currentSettings={settings}
          onSave={handleSaveSettings} 
          onClose={() => setShowSettings(false)} 
        />
      )}
    </>
  );
}
