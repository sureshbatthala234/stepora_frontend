import React, { useState, useRef, useEffect } from 'react';
import api from '../api/axios';

const QUICK_PROMPTS = [
  'Best running shoes?',
  'Nike shoes in stock?',
  'Available UK sizes?',
];

export default function ChatBox() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(() => {
    try {
      const saved = localStorage.getItem('stepora_chat_fab_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return parsed;
        }
      }
    } catch {}
    return null;
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState(null); // null | true | false
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am Stepora AI 👟 Ask me about our shoes, prices, stock, or UK sizes!',
    },
  ]);

  const messagesEndRef = useRef(null);
  const chatboxRef = useRef(null);
  const fabRef = useRef(null);
  const dragStateRef = useRef(null);
  const suppressClickRef = useRef(false);
  const latestPosRef = useRef(position);

  useEffect(() => {
    latestPosRef.current = position;
  }, [position]);

  useEffect(() => {
    const handleCloseOverlays = (e) => {
      if (e.detail?.source !== 'chatbox') {
        setIsOpen(false);
      }
    };
    window.addEventListener('stepora:close-overlays', handleCloseOverlays);
    return () => window.removeEventListener('stepora:close-overlays', handleCloseOverlays);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (e) => {
      if (chatboxRef.current && chatboxRef.current.contains(e.target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, sending]);

  // Keep dragged position clamped inside viewport on window resize
  useEffect(() => {
    const clampToViewport = () => {
      if (!latestPosRef.current || !fabRef.current) return;
      const rect = fabRef.current.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      setPosition((prev) => {
        if (!prev) return prev;
        const next = {
          x: Math.min(Math.max(8, prev.x), maxX),
          y: Math.min(Math.max(8, prev.y), maxY),
        };
        if (next.x === prev.x && next.y === prev.y) return prev;
        return next;
      });
    };

    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, []);

  const handleFabPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!fabRef.current) return;

    const rect = fabRef.current.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      fabWidth: rect.width,
      fabHeight: rect.height,
      moved: false,
    };
    setIsDragging(true);

    const handlePointerMove = (moveEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const dx = moveEvent.clientX - ds.startX;
      const dy = moveEvent.clientY - ds.startY;
      if (!ds.moved && Math.hypot(dx, dy) > 5) {
        ds.moved = true;
      }
      if (ds.moved) {
        const maxX = Math.max(8, window.innerWidth - ds.fabWidth - 8);
        const maxY = Math.max(8, window.innerHeight - ds.fabHeight - 8);
        const nextX = Math.min(Math.max(8, ds.originX + dx), maxX);
        const nextY = Math.min(Math.max(8, ds.originY + dy), maxY);
        setPosition({ x: nextX, y: nextY });
      }
    };

    const handlePointerUp = () => {
      const ds = dragStateRef.current;
      if (ds?.moved) {
        suppressClickRef.current = true;
        if (latestPosRef.current) {
          try {
            localStorage.setItem('stepora_chat_fab_pos', JSON.stringify(latestPosRef.current));
          } catch {}
        }
      }
      dragStateRef.current = null;
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const toggleChatbox = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        window.dispatchEvent(
          new CustomEvent('stepora:close-overlays', { detail: { source: 'chatbox' } })
        );
      }
      return next;
    });
  };

  const sendMessage = async (text) => {
    const trimmed = (text ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = { role: 'user', content: trimmed };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setSending(true);

    try {
      const historyPayload = updatedMessages
        .slice(1, -1) // skip initial greeting & current message
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await api.post('/api/chat', {
        message: trimmed,
        history: historyPayload,
      });

      setOllamaStatus(res.data.ollamaConnected);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.reply || 'Sorry, I could not generate a response.',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Unable to reach Stepora AI server. Please make sure the backend is running.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleClear = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          'Chat cleared! Ask me anything about Stepora shoes, sizes, or pricing.',
      },
    ]);
  };

  const containerStyle = position
    ? {
        left: `${position.x}px`,
        top: `${position.y}px`,
        right: 'auto',
        bottom: 'auto',
      }
    : undefined;

  const getWindowStyle = () => {
    if (!position) return undefined;
    const fabW = fabRef.current?.offsetWidth || 140;
    const fabH = fabRef.current?.offsetHeight || 48;
    const winW = Math.min(360, window.innerWidth - 32);
    const winH = Math.min(480, window.innerHeight - 110);
    const left = Math.min(Math.max(12, position.x + fabW - winW), window.innerWidth - winW - 12);
    const fitsAbove = position.y - 12 >= winH;
    const top = fitsAbove
      ? position.y - winH - 12
      : Math.min(Math.max(12, position.y + fabH + 12), window.innerHeight - winH - 12);

    return {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      zIndex: 1100,
    };
  };

  return (
    <div className="chatbox-container" ref={chatboxRef} style={containerStyle}>
      {isOpen && (
        <div className="chatbox-window" style={getWindowStyle()}>
          <div className="chatbox-header">
            <div className="chatbox-header-info">
              <span className="chatbox-avatar">🤖</span>
              <div>
                <div className="chatbox-title">Stepora AI Assistant</div>
                <div className="chatbox-status">
                  {ollamaStatus === true
                    ? '● Ollama Connected'
                    : ollamaStatus === false
                    ? '○ Catalog Mode (Ollama offline)'
                    : '● Powered by Ollama'}
                </div>
              </div>
            </div>
            <div className="chatbox-header-actions">
              <button
                type="button"
                className="chatbox-icon-btn"
                onClick={handleClear}
                title="Clear chat"
              >
                🗑️
              </button>
              <button
                type="button"
                className="chatbox-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="chatbox-messages">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`chat-bubble-row ${
                  msg.role === 'user' ? 'user' : 'assistant'
                }`}
              >
                <div className={`chat-bubble ${msg.role}`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {sending && (
              <div className="chat-bubble-row assistant">
                <div className="chat-bubble assistant typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chatbox-quick-prompts">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="quick-prompt-chip"
                disabled={sending}
                onClick={() => sendMessage(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className="chatbox-input-form" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ask about shoes, brands, prices..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              className="chatbox-send-btn"
              disabled={sending || !input.trim()}
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        ref={fabRef}
        type="button"
        className={`chatbox-fab ${isDragging ? 'dragging' : ''}`}
        onPointerDown={handleFabPointerDown}
        onClick={toggleChatbox}
        title="Drag to move or click to chat with Stepora AI"
      >
        <span>{isOpen ? '✕' : '💬'}</span>
        {!isOpen && <span className="chatbox-fab-label">Stepora AI</span>}
      </button>
    </div>
  );
}
