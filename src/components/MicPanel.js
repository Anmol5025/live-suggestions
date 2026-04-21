import { useState, useEffect, useRef } from "react";

export default function MicPanel({ isRecording, setIsRecording, apiKey, settings, transcriptChunks, setTranscriptChunks }) {
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const transcriptEndRef = useRef(null);

  // Auto-scroll to bottom of transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcriptChunks]);

  const toggleRecording = async () => {
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  };

  const recordingIntervalRef = useRef(null);

  const startRecording = async () => {
    if (!apiKey) {
      alert("Please configure your Groq API Key in settings first.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      startSlice();
      setIsRecording(true);
      
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access denied or error occurred.");
    }
  };

  const startSlice = () => {
    if (!streamRef.current) return;
    
    // Create a fresh recorder for each slice to ensure valid headers are present in the Blob
    const mediaRecorder = new MediaRecorder(streamRef.current, { mimeType: 'audio/webm' });
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = async (e) => {
      if (e.data.size > 0) {
        handleAudioChunk(e.data);
      }
    };

    mediaRecorder.start();

    // Stop and swap to a new recorder every 10 seconds
    recordingIntervalRef.current = setTimeout(() => {
      if (mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
        // Immediately start the next chunk
        startSlice(); 
      }
    }, 10000);
  };

  const stopRecording = () => {
    if (recordingIntervalRef.current) clearTimeout(recordingIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
  };

  const handleAudioChunk = async (blob) => {
    if (!apiKey) return;
    
    const formData = new FormData();
    formData.append("file", blob, "audio.webm");
    formData.append("model", settings.whisperModel);

    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: {
          "x-api-key": apiKey
        },
        body: formData
      });

      if (!response.ok) throw new Error("Transcription failed");
      
      const data = await response.json();
      
      if (data.text && data.text.trim().length > 0) {
        setTranscriptChunks(prev => [...prev, {
          id: Date.now().toString(),
          timestamp: new Date().toLocaleTimeString(),
          text: data.text
        }]);
      }
    } catch (err) {
      console.error("Transcription error:", err);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <span>1. MIC & TRANSCRIPT</span>
        <span>{isRecording ? "RECORDING" : "IDLE"}</span>
      </div>
      <div className="panel-content">
        <div className="mic-control-card">
          <button 
            className={`mic-button ${isRecording ? 'recording' : ''}`}
            onClick={toggleRecording}
            title={isRecording ? "Stop Recording" : "Start Recording"}
          >
            <div className="mic-icon-inner"></div>
          </button>
          <div className="mic-status-text">
            {isRecording ? "Recording... (auto-transcribing)" : "Click mic to start. Transcript appends every ~30s."}
          </div>
        </div>

        <div className="info-box">
          The transcript scrolls and appends new chunks every ~30 seconds while
          recording. Use the mic button to start/stop. Include an export button (not
          shown) so we can pull the full session.
        </div>

        <div className="transcript-area" style={{ textAlign: transcriptChunks.length === 0 ? 'center' : 'left', alignContent: transcriptChunks.length === 0 ? 'center' : 'flex-start' }}>
          {transcriptChunks.length === 0 ? (
            <div className="text-muted" style={{ marginTop: 'auto', marginBottom: 'auto' }}>
              No transcript yet — start the mic.
            </div>
          ) : (
            transcriptChunks.map((chunk) => (
              <div key={chunk.id} className="transcript-message">
                <span className="transcript-time">{chunk.timestamp}</span>
                <span className="transcript-content">{chunk.text}</span>
              </div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>
      </div>
    </div>
  );
}
