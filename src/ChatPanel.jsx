import { useEffect, useRef, useState } from "react";
import "./ChatPanel.css";
import { extractFileText, exportAllData, streamReply } from "./chatExtras.js";
import { exportMemory, parseMemoryImport } from "./memoryTransfer.js";

const API_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/$/, "");

const MAX_MESSAGES = 60;
const MEMORY_KEY = "eidion.memory.v1";
const MAX_MESSAGE_CHARS = 4000;
const HISTORY_SEND_LIMIT = 20;
const WELCOME_MESSAGE = {
  role: "assistant",
  content:
    "I am EIDION, your intelligent digital assistant. How can I help you today?",
};

function capMessages(list) {
  return (Array.isArray(list) ? list : [])
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string",
    )
    .map((message) => ({
      role: message.role,
      content: message.content.slice(0, MAX_MESSAGE_CHARS),
    }))
    .slice(-MAX_MESSAGES);
}

function loadMemory() {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (!raw) return { messages: [WELCOME_MESSAGE], conversationId: null };
    const parsed = JSON.parse(raw);
    const stored = Array.isArray(parsed) ? parsed : parsed.messages;
    const messages = capMessages(stored);
    return {
      messages: messages.length ? messages : [WELCOME_MESSAGE],
      conversationId:
        !Array.isArray(parsed) && typeof parsed.conversationId === "string"
          ? parsed.conversationId
          : null,
    };
  } catch {
    return { messages: [WELCOME_MESSAGE], conversationId: null };
  }
}

export default function ChatPanel() {
  const [initialMemory] = useState(loadMemory);
  const [messages, setMessages] = useState(initialMemory.messages);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [connection, setConnection] = useState("checking");
  const [conversationId, setConversationId] = useState(
    initialMemory.conversationId,
  );
  const [provider, setProvider] = useState("openai");
const [attachment, setAttachment] = useState(null); const [fileBusy, setFileBusy] = useState(false);
  const [memoryStatus, setMemoryStatus] = useState("");
  const importInputRef = useRef(null);
  useEffect(() => { const m=document.querySelector(".chat-messages"); if(m) m.scrollTop=m.scrollHeight; if(loading===false) document.querySelector(".chat-input")?.focus({preventScroll:true}); }, [messages, loading]);

  useEffect(() => {
    async function checkConnection() {
      try {
        const response = await fetch(`${API_URL}/api/health`);

        if (!response.ok) {
          throw new Error("Backend unavailable");
        }

        const data = await response.json();

        setConnection("online");
        setProvider(data.provider || "openai");
      } catch (error) {
        console.error("EIDION connection error:", error);
        setConnection("offline");
      }
    }

    checkConnection();
  }, []);

  useEffect(() => {
    try {
      if (messages.length <= 1 && !conversationId) {
        localStorage.removeItem(MEMORY_KEY);
        return;
      }
      localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify({
          version: 1,
          conversationId,
          messages: capMessages(messages),
        }),
      );
    } catch {
      // Memory is best-effort; chat still works without storage.
    }
  }, [messages, conversationId]);

  async function sendMessage(event) {
    event.preventDefault();
    const att = attachment;
    const trimmed = input.trim() || (att ? "Summarize this file and list the key points." : "");
    if (!trimmed || loading) return;
    const userMessage = { role: "user", content: trimmed + (att ? "\n[Attached: " + att.name + "]" : "") };
    const nextMessages = capMessages([...messages, userMessage]);
    setMessages(nextMessages); setInput(""); setAttachment(null); setLoading(true); setMemoryStatus("");
    const history = messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));
    const message = att ? trimmed + "\n\n[Attached file: " + att.name + "]\n" + att.text : trimmed;
    const payload = JSON.stringify({ message, history, conversation_id: conversationId });
    try {
      let streamed = "";
      try { const out = await streamReply(API_URL, payload, (partial) => setMessages([...nextMessages, { role: "assistant", content: partial }])); streamed = out.reply || ""; if (out.provider) setProvider(out.provider); } catch (e) { streamed = ""; }
      if (streamed.trim()) { setMessages(capMessages([...nextMessages, { role: "assistant", content: streamed.trim() }])); return; }
      const response = await fetch(API_URL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "EIDION could not reply.");
      if (data.provider) setProvider(data.provider);
      setMessages(capMessages([...nextMessages, { role: "assistant", content: String(data.reply || "").trim() || "EIDION returned an empty reply." }]));
    } catch (err) { setMemoryStatus(err.message || "EIDION could not reply."); setMessages(capMessages([...nextMessages, { role: "assistant", content: "I could not reach the EIDION engine just now. Please try again." }])); } finally { setLoading(false); }
  }
  async function handleFile(event) {
    const file = event.target.files && event.target.files[0]; event.target.value = "";
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { setMemoryStatus("File is too large. Maximum 8 MB."); return; }
    setFileBusy(true); setMemoryStatus("");
    try { const text = await extractFileText(file); setAttachment({ name: file.name, text }); } catch (err) { setMemoryStatus(err.message || "Could not read that file."); } finally { setFileBusy(false); }
  }
  function clearMemory() {
    if (loading) return;
    try {
      localStorage.removeItem(MEMORY_KEY);
    } catch {
      // Ignore storage errors; state below still resets the chat.
    }
    setConversationId(null);
    setMessages([WELCOME_MESSAGE]);
    setInput("");
  }

  function handleExportMemory() {
    try {
      const blob = new Blob(
        [exportMemory({ messages, conversationId })],
        { type: "application/json" },
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `eidion-memory-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMemoryStatus("Memory exported. Keep the file safe — it is your copy.");
    } catch {
      setMemoryStatus("Export failed in this browser.");
    }
  }

  async function handleImportMemory(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || loading) return;
    try {
      const result = parseMemoryImport(await file.text());
      if (!result.ok) {
        setMemoryStatus(`Import failed: ${result.error}`);
        return;
      }
      setConversationId(result.conversationId);
      setMessages(result.messages);
      setInput("");
      setMemoryStatus(
        `Memory imported: ${result.messages.length} messages restored.`,
      );
    } catch {
      setMemoryStatus("Import failed: could not read that file.");
    }
  }

  function newConversation() {
    if (loading) return;

    setConversationId(null);
    setMessages([
      {
        role: "assistant",
        content:
          "A new EIDION conversation has started. What shall we explore?",
      },
    ]);
  }

  return (
    <section className="command-centre">
      <div className="command-heading">
        <div>
          <span className="eyebrow">EIDION INTELLIGENCE</span>
          <h2>Command Centre</h2>
          <p>Talk to your intelligence engine.</p>
        </div>

        <div className="chat-actions">
          <button
            className="new-chat-button"
          onClick={newConversation}
          disabled={loading}
        >
            + New chat
          </button>
          <button
            className="new-chat-button clear-memory-button"
            onClick={clearMemory}
            disabled={loading}
          >
            Clear memory
          </button>
          <button
            className="new-chat-button"
            onClick={handleExportMemory}
            disabled={loading}
          >
            Export memory
          </button>
          <button
            className="new-chat-button"
            onClick={() => importInputRef.current?.click()}
            disabled={loading}
          >
            Import memory
          </button>
          <button type="button" className="new-chat-button" onClick={exportAllData}>Export all data</button><label className="new-chat-button chat-file-label">{fileBusy ? "Reading file..." : "Attach file"}<input type="file" accept=".pdf,.txt,.csv,.md,.json" onChange={handleFile} hidden /></label><span className="chat-stream-badge">{loading ? "Streaming..." : "Streaming on"}</span>
          
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportMemory}
            hidden
            aria-label="Import EIDION memory file"
          />
        </div>
      </div>
      <p className="memory-note">
        Memory is stored only on this device (browser local storage).
        Clear memory removes it. Export saves your own backup file;
        Import restores one, replacing the current memory.
      </p>
      {memoryStatus && (
        <p className="memory-note" role="status">
          {memoryStatus}
        </p>
      )}

      <div className="chat-status">
        <span className={`status-dot ${connection}`} />

        {connection === "online"
          ? `ENGINE ONLINE · ${provider.toUpperCase()}`
          : connection === "checking"
            ? "CONNECTING TO EIDION..."
            : "ENGINE OFFLINE"}
      </div>

      <div className="chat-window">
        <div className="chat-messages">
          {messages.map((item, index) => (
            <div
              key={index}
              className={`message ${item.role}`}
            >
              <div className="message-avatar">
                {item.role === "assistant" ? "E" : "YOU"}
              </div>

              <div className="message-content">
                {item.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="message assistant">
              <div className="message-avatar">E</div>

              <div className="message-content typing">
                EIDION is thinking...
              </div>
            </div>
          )}
        </div>

        {attachment && (<div className="chat-attach-chip">📎 {attachment.name} · {attachment.text.length} chars <button type="button" onClick={() => setAttachment(null)}>Remove</button></div>)}
      <form className="chat-input-area" onSubmit={sendMessage}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask EIDION anything..."
            disabled={loading}
            aria-label="Message EIDION"
            maxLength={4000}
          />

          <button
            type="submit"
            disabled={!input.trim() || loading || connection !== "online"}
          >
            {loading ? "..." : "Send"}
          </button>
        </form>
      </div>

      <p className="chat-disclaimer">
        AI-generated responses may contain mistakes. Verify important
        information.
      </p>
    </section>
  );
}