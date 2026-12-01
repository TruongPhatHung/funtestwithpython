import { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import './ChatBox.css';

const QUICK_PHRASES = [
  'Chào bạn!',
  'Nước đi hay!',
  'Chúc may mắn!',
  'Cảm ơn!',
  'Hòa nhé?',
  'GGWP!',
];

export default function ChatBox({ messages, onSendMessage, currentPlayer }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text.trim());
    setText('');
  };

  return (
    <div className="chat-panel modern-card">
      <div className="panel-header">
        <MessageSquare size={18} className="text-primary" />
        <span>Trò chuyện phòng</span>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">Chưa có tin nhắn. Hãy gửi lời chào!</div>
        ) : (
          messages.map((msg, idx) => {
            const isSystem = msg.type === 'SYSTEM';
            const isMine = msg.sender === currentPlayer;
            return (
              <div
                key={idx}
                className={`chat-item ${isSystem ? 'chat-system' : isMine ? 'chat-mine' : 'chat-other'}`}
              >
                {!isSystem && (
                  <div className="chat-meta">
                    <span className="chat-sender">{msg.sender}</span>
                    <span className="chat-time">{msg.timestamp}</span>
                  </div>
                )}
                <div className="chat-bubble">{msg.content}</div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="quick-phrases">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            className="phrase-btn"
            onClick={() => onSendMessage(phrase)}
          >
            {phrase}
          </button>
        ))}
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Nhập tin nhắn..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
        />
        <button type="submit" className="chat-send-btn" aria-label="Gửi tin nhắn">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
