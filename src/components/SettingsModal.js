import { useState, useEffect } from "react";

export default function SettingsModal({ currentKey, currentSettings, onSave, onClose }) {
  const [apiKey, setApiKey] = useState(currentKey || "");
  const [settings, setSettings] = useState(currentSettings);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(apiKey, settings);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          Settings
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close settings">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Groq API Key</label>
            <input 
              type="password" 
              className="form-input" 
              value={apiKey} 
              onChange={e => setApiKey(e.target.value)}
              placeholder="gsk_..."
              required
            />
          </div>
          <div className="form-group">
            <label>Model</label>
            <input 
              type="text" 
              className="form-input" 
              value={settings.model} 
              onChange={e => setSettings({...settings, model: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Live Suggestion Prompt</label>
            <textarea 
              className="form-input" 
              rows="6"
              value={settings.suggestionPrompt} 
              onChange={e => setSettings({...settings, suggestionPrompt: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Chat Prompt</label>
            <textarea 
              className="form-input" 
              rows="4"
              value={settings.chatPrompt} 
              onChange={e => setSettings({...settings, chatPrompt: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Detailed Answer Prompt</label>
            <textarea 
              className="form-input" 
              rows="6"
              value={settings.detailedAnswerPrompt || ""} 
              onChange={e => setSettings({...settings, detailedAnswerPrompt: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label>Suggestion Context Size (chars)</label>
            <input 
              type="number" 
              className="form-input" 
              value={settings.suggestionContextSize || 2000} 
              onChange={e => setSettings({...settings, suggestionContextSize: parseInt(e.target.value) || 2000})}
              required
            />
          </div>
          <div className="form-group">
            <label>Chat Context Size (chars)</label>
            <input 
              type="number" 
              className="form-input" 
              value={settings.chatContextSize || 4000} 
              onChange={e => setSettings({...settings, chatContextSize: parseInt(e.target.value) || 4000})}
              required
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>Cancel / Exit</button>
            <button type="submit" className="primary">Save Configuration</button>
          </div>
        </form>
      </div>
    </div>
  );
}
