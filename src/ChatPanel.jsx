import { useEffect, useState } from "react";
import "./ChatPanel.css";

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

    const message = input.trim();

    if (!message || loading) return;

    if (connection !== "online") {
      setMessages((previous) => [
        ...previous,
        { role: "user", content: message },
        {
          role: "assistant",
          content:
            "EIDION is currently offline. Please check the backend connection.",
        },
      ]);
      setInput("");
      return;
    }

    const nextMessages = capMessages([
      ...messages,
      { role: "user", content: message.slice(0, MAX_MESSAGE_CHARS) },
    ]);
    setMessages(nextMessages);

    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          conversation_id: conversationId,
          history: nextMessages.slice(-HISTORY_SEND_LIMIT),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "AI request failed");
      }

      setConversationId(data.conversation_id);
      setProvider(data.provider || provider);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: String(data.reply || "").slice(0, MAX_MESSAGE_CHARS),
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `Connection error: ${error.message}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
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
        </div>
      </div>
      <p className="memory-note">
        Memory is stored only on this device (browser local storage).
        Clear memory removes it.
      </p>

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