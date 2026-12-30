
import { useState, useEffect, useRef } from "react";

type Message = {
  sender: "user" | "ai";
  text: string;
};

export default function GeminiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
  const openChat = () => setIsOpen(true);

  window.addEventListener("open-medrelief-chat", openChat);

  return () => {
    window.removeEventListener("open-medrelief-chat", openChat);
  };
}, []);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");

  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "ai",
      text: "Hi! 👋 Welcome to MedRelief. How can I help you today?",
    },
  ]);

  const socketRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = new WebSocket(
      "wss://medrelief-production.up.railway.app/gemini-live"
    );

    socketRef.current = socket;

    socket.onopen = () => setConnected(true);

    socket.onclose = () => {
      setConnected(false);
    };

    socket.onerror = () => setConnected(false);

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "response") {
        setMessages((previous) => {
          const updated = [...previous];
          const last = updated[updated.length - 1];

          if (last?.sender === "ai") {
            updated[updated.length - 1] = {
              ...last,
              text: last.text + data.text,
            };
          }

          return updated;
        });
      }

      if (data.type === "done") {
        setLoading(false);
      }

      if (data.type === "error") {
        setMessages((previous) => {
          const updated = [...previous];
          const last = updated[updated.length - 1];

          if (last?.sender === "ai" && !last.text) {
            updated[updated.length - 1] = {
              ...last,
              text: data.text,
            };
          }

          return updated;
        });

        setLoading(false);
      }
    };

    return () => socket.close();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();
    const socket = socketRef.current;

    if (
      !text ||
      !socket ||
      socket.readyState !== WebSocket.OPEN ||
      loading
    ) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      { sender: "user", text },
      { sender: "ai", text: "" },
    ]);

    setLoading(true);
    setInput("");

    socket.send(
      JSON.stringify({
        type: "text",
        text,
      })
    );
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 9999,
        fontFamily: "Arial, sans-serif",
      }}
    >
      {isOpen && (
        <div
          style={{
            width: "min(370px, calc(100vw - 32px))",
            height: "min(520px, calc(100vh - 110px))",
            background: "#ffffff",
            borderRadius: "18px",
            boxShadow: "0 8px 35px rgba(0,0,0,0.2)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginBottom: "14px",
            border: "1px solid #e5e7eb",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "#2563eb",
              color: "white",
              padding: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <strong style={{ fontSize: "16px" }}>
                🤖 MedRelief AI
              </strong>

              <div style={{ fontSize: "12px", marginTop: "5px" }}>
                {connected ? "● Online" : "● Connecting..."}
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: "transparent",
                color: "white",
                border: "none",
                fontSize: "24px",
                cursor: "pointer",
              }}
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              padding: "15px",
              overflowY: "auto",
              background: "#fcf8fc",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {messages.map((message, index) => (
              <div
                key={index}
                style={{
                  alignSelf:
                    message.sender === "user"
                      ? "flex-end"
                      : "flex-start",
                  maxWidth: "85%",
                  padding: "11px 14px",
                  borderRadius: "14px",
                  background:
                    message.sender === "user"
                      ? "#2563eb"
                      : "#e5e7eb",
                  color:
                    message.sender === "user"
                      ? "white"
                      : "#111827",
                  fontSize: "14px",
                  lineHeight: "1.5",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {message.text ||
                  (loading && message.sender === "ai"
                    ? "Typing..."
                    : "")}
              </div>
            ))}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div
            style={{
              display: "flex",
              padding: "12px",
              gap: "8px",
              borderTop: "1px solid #e5e7eb",
              background: "white",
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Type your message..."
              disabled={!connected || loading}
              style={{
                flex: 1,
                minWidth: 0,
                padding: "12px",
                border: "1px solid #d1d5db",
                borderRadius: "22px",
                outline: "none",
                fontSize: "14px",
              }}
            />

            <button
              onClick={sendMessage}
              disabled={!connected || loading || !input.trim()}
              style={{
                background: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "42px",
                height: "42px",
                cursor: "pointer",
                fontSize: "18px",
              }}
            >
              ➤
            </button>
          </div>
        </div>
      )}

      {/* Floating Robot Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open MedRelief AI chat"
        style={{
          width: "60px",
          height: "60px",
          borderRadius: "50%",
          background: "#2563eb",
          color: "white",
          border: "none",
          boxShadow: "0 4px 15px rgba(37,99,235,0.4)",
          fontSize: "28px",
          cursor: "pointer",
          float: "right",
        }}
      >
        {isOpen ? "×" : "🤖"}
      </button>
    </div>
  );
}
