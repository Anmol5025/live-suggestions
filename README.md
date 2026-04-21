# TwinMind Live Suggestions

TwinMind is a state-of-the-art Next.js web application designed to act as an intelligent co-pilot during real-time conversations. It seamlessly captures microphone audio, transcribes it, and periodically generates highly relevant, context-aware conversational suggestions—all while providing a detailed chat interface to drill down into those insights.

##  Features & Functionalities

### 1. Real-Time Mic & Transcription
- **Live Audio Capture**: Securely records microphone input right from the browser.
- **Accurate Transcriptions**: Uses the ultra-fast Groq API (powered by `whisper-large-v3`) to process audio intervals without overwriting previous context.
- **Auto-Scrolling**: Keeps you focused on the latest words spoken.

### 2. Live Context-Aware Suggestions
- **Smart Refresh**: Evaluates recent conversational context to automatically generate exactly 3 highly relevant suggestions every 30 seconds.
- **Diverse Insights**: Suggestions are categorized visually by type: *Questions to ask, Talking points, Direct Answers, or Fact-Checks.*
- **Non-Generic**: Powered by `gpt-oss-120b`, ensuring useful, deep insights rather than shallow repetitions.

### 3. Integrated Actionable Chat
- **Suggestion Expansion**: Clicking a live suggestion instantly passes it to the chat interface, which queries the AI using a dedicated "Detailed answer prompt" to expand deeply on the topic.
- **Manual Q&A**: You can natively converse with the AI using normal typed inputs, seamlessly inheriting context from your live transcription.

### 4. Advanced Settings & Configurations
- **Bring Your Own Key**: Securely supply your Groq API Key via the UI (stored strictly locally).
- **Prompt Engineering**: Fully editable generation prompts for both the live suggestions and the expanded chat responses.
- **Tunable Context Windows**: Adjust the exact semantic window size (in characters) sent to both the suggestion engine and the chat module to balance cost vs. quality.

### 5. Session Exporting
- Export your complete session—including your entire conversation transcript, generated suggestions history, and detailed chat logs—as structured JSON data for offline analysis.

---

##  Tech Stack

- **Framework**: Next.js (App Router, Edge API Routes)
- **Frontend**: React, Vanilla CSS
- **AI / LLM Integration**: [Groq API](https://groq.com/)
  - **Speech-to-Text**: `whisper-large-v3`
  - **Generative AI**: `gpt-oss-120b` (Default configurable)

---

##  Getting Started

### Prerequisites
- Node.js (v18+)
- A [Groq API Key](https://console.groq.com/keys).

### Installation

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```
2. **Run the development server:**
   ```bash
   npm run dev
   ```
3. **Open the browser:**
   Navigate to [http://localhost:3000](http://localhost:3000).

4. **Add your API Key:**
   When the app loads, click **Settings** in the top right to input your Groq API Key. Your keys will be saved locally to your browser and never sent to our servers.

##  Architecture & Tradeoffs

- **Edge APIs**: Designed around Vercel's Edge runtime (`export const runtime = 'edge'`) for lower latency in streaming responses via Groq.
- **Local State Management**: Given the privacy-focused nature of conversational data, all transcripts, chats, and configurations are deliberately kept purely inside client-side state/localStorage, discarding the need for heavy database backend persistence.
- **Context Handling**: To avoid exploding token limits during long discussions, the application implements precise substring slicing on the transcription buffer. This is dynamically controllable by the user within the Settings menu.
