import { useRef, useState } from "react";
import "./VoicePanel.css";
import { logAudit } from "./audit";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function VoicePanel() {
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState("Voice ready. Tap the microphone and speak, or type below.");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const recognitionRef = useRef(null);
  const Recognition = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  function speak(text) {
    if (!canSpeak || !text) { setStatus("Speech output is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 600));
    utterance.lang = "en-US"; utterance.rate = 1; utterance.pitch = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }
  async function askEidion(text) {
    const clean = text.trim(); if (!clean) return;
    logAudit("voice", "Voice ask: " + clean.slice(0, 120)); setStatus("Asking EIDION…"); setReply("");
    try {
      const response = await fetch(API_URL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: clean, history: [] }) });
      const data = await response.json().catch(() => ({}));
      const answer = data.reply || data.message || data.response || "EIDION did not return a reply.";
      setReply(answer); setStatus("EIDION replied.");
      if (autoSpeak) speak(answer);
    } catch { setStatus("Could not reach the EIDION engine. Check connection and try again."); }
  }
  function toggleListening() {
    if (listening && recognitionRef.current) { recognitionRef.current.stop(); return; }
    if (!Recognition) { setStatus("Voice input is not supported in this browser. Type below instead."); return; }
    const recognition = new Recognition();
    recognition.lang = "en-US"; recognition.interimResults = true; recognition.continuous = false;
    recognition.onstart = () => { setListening(true); setStatus("Listening… speak now."); };
    recognition.onresult = (event) => {
      let text = "";
      for (const result of event.results) text += result[0].transcript;
      setTranscript(text);
      if (event.results[event.results.length - 1].isFinal) askEidion(text);
    };
    recognition.onerror = (event) => { setListening(false); setStatus("Microphone error: " + event.error + ". Allow microphone permission and try again."); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  }
  return (
    <section className="voice-panel" aria-label="EIDION voice">
      <p className="voice-kicker">EIDION VOICE</p>
      <h2>Voice</h2>
      <p>Talk to EIDION hands-free. Voice uses your browser speech recognition and speech output; replies come from the EIDION engine. No keys in the frontend.</p>
      <div className="voice-controls">
        <button type="button" className={listening ? "voice-mic listening" : "voice-mic"} onClick={toggleListening} aria-label={listening ? "Stop listening" : "Start voice input"}>{listening ? "■ Stop" : "🎙 Speak"}</button>
        <button type="button" onClick={() => speak(reply || transcript)} disabled={!reply && !transcript}>{speaking ? "Speaking…" : "🔊 Speak reply"}</button>
        <button type="button" onClick={() => { if (canSpeak) window.speechSynthesis.cancel(); setSpeaking(false); }}>Stop voice</button>
        <label><input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} /> Auto-speak replies</label>
      </div>
      <form className="voice-form" onSubmit={(e) => { e.preventDefault(); askEidion(transcript); }}>
        <input aria-label="Voice transcript" value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="Your speech appears here — or type and send" />
        <button type="submit" disabled={!transcript.trim()}>Ask EIDION</button>
      </form>
      <p role="status">{status}</p>
      {!Recognition ? <p>Voice input unsupported here; typing and speech output still work where available.</p> : null}
      {reply ? <p className="voice-reply">{reply}</p> : null}
    </section>
  );
}
