import { useState, useEffect, useRef } from "react";

export default function ChatPanel({ apiKey, settings, messages, setMessages, transcriptChunks }) {
  const [inputStr, setInputStr] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // When parent adds a user message (from suggestion), trigger AI response automatically
  useEffect(() => {
    if (messages.length > 0 && messages[messages.length - 1].role === "user" && !messages[messages.length - 1].processed) {
      // Mark as processed immediately to avoid double calls
      const lastMsg = messages[messages.length - 1];
      const updatedMessages = [...messages];
      updatedMessages[updatedMessages.length - 1] = { ...lastMsg, processed: true };
      setMessages(updatedMessages);

      fetchAssistantResponse(updatedMessages);
    }
  }, [messages]);

  const handleSend = () => {
    if (!inputStr.trim() || !apiKey) return;
    
    const newUserMsg = { role: "user", content: inputStr, processed: true };
    const updatedMessages = [...messages, newUserMsg];
    
    setMessages(updatedMessages);
    setInputStr("");
    
    fetchAssistantResponse(updatedMessages);
  };

  const fetchAssistantResponse = async (currentMessages) => {
    setIsTyping(true);
    
    // Create an empty assistant message to hold stream
    setMessages(prev => [...prev, { role: "assistant", content: "" }]);

    try {
      const fullTranscript = transcriptChunks.map(c => c.text).join(" ");
      const context = fullTranscript.slice(-(settings.chatContextSize || 4000)); // More context for chat

      // Determine correct prompt based on whether it was a suggestion click
      const userMsg = currentMessages[currentMessages.length - 1];
      const activePrompt = userMsg?.isSuggestion ? (settings.detailedAnswerPrompt || settings.chatPrompt) : settings.chatPrompt;

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey
        },
        body: JSON.stringify({
          messages: currentMessages.map(m => ({ role: m.role, content: m.content })),
          context,
          model: settings.model,
          prompt: activePrompt
        })
      });

      if (!response.ok) throw new Error("Chat fetch failed");

      // Simple streaming reader
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let streamedText = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value, { stream: true });
        streamedText += chunkValue;

        setMessages(prev => {
          const newMsg = [...prev];
          newMsg[newMsg.length - 1].content = streamedText;
          return newMsg;
        });
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages(prev => {
        const newMsg = [...prev];
        newMsg[newMsg.length - 1].content = "Error: Failed to fetch response. Check API Key.";
        return newMsg;
      });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <span>3. CHAT (DETAILED ANSWERS)</span>
        <span>SESSION-ONLY</span>
      </div>
      <div className="panel-content">
        <div className="info-box" style={{textAlign: 'left'}}>
          Clicking a suggestion adds it to this chat and streams a detailed answer
          (separate prompt, more context). User can also type questions directly. One
          continuous chat per session — no login, no persistence.
        </div>

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="text-center text-muted p-4 flex-1 flex flex-col items-center justify-center">
              Click a suggestion or type a question below.
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className="chat-card">
                <div className="chat-card-header">
                  {msg.role === "user" ? "YOU - QUESTION TO ASK" : "ASSISTANT"}
                </div>
                <div className="chat-card-content">
                  {msg.content || (msg.role === 'assistant' && isTyping && i === messages.length - 1 ? <span className="text-muted">...</span> : "")}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-area">
          <input 
            type="text" 
            className="chat-input" 
            placeholder="Ask anything..." 
            value={inputStr}
            onChange={e => setInputStr(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={isTyping}
          />
          <button className="primary" onClick={handleSend} disabled={isTyping || !apiKey}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
