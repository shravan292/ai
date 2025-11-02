import React, { useState, useRef } from 'react';

export default function HandsTogetherAssistant({ apiBase = 'http://localhost:8000/api/assistant', token }) {
  const [messages, setMessages] = useState([
    { from: 'assistant', text: 'Hi — I am HandsTogether Assistant. Ask me about posts, events, hotels, listings or community FAQs.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  const sendQuery = async () => {
    if (!input.trim()) return;
    const userText = input.trim();
    setMessages((m) => [...m, { from: 'user', text: userText }]);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch(apiBase, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ query: userText })
      });
      const data = await resp.json();
      if (data.reply) {
        // assistant reply with optional results
        setMessages((m) => [...m, { from: 'assistant', text: data.reply, results: data.results }]);
      } else if (data.error) {
        setMessages((m) => [...m, { from: 'assistant', text: 'Error: ' + data.error }]);
      } else {
        setMessages((m) => [...m, { from: 'assistant', text: 'Sorry, something unexpected happened.' }]);
      }
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (err) {
      console.error(err);
      setMessages((m) => [...m, { from: 'assistant', text: 'Network error.' }]);
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuery();
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>HandsTogether Assistant</div>
      <div style={styles.chatWindow}>
        {messages.map((m, i) => (
          <div key={i} style={m.from === 'user' ? styles.userBubble : styles.assistantBubble}>
            <div style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{m.text}</div>
            {m.results && Array.isArray(m.results) && (
              <div style={{ marginTop: 8 }}>
                {m.results.map((r, idx) => (
                  <div key={idx} style={styles.resultCard}>
                    {Object.entries(r).map(([k, v]) => (
                      <div key={k}><strong>{k}:</strong> {typeof v === 'object' ? JSON.stringify(v) : String(v)}</div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={styles.assistantBubble}>
            <div style={{ fontSize: 14, fontStyle: 'italic' }}>Thinking...</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={styles.inputArea}>
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about posts, events, hotels, listings, or FAQs..."
          style={styles.textarea}
          disabled={loading}
        />
        <button onClick={sendQuery} style={styles.button} disabled={loading}>
          {loading ? 'Thinking...' : 'Send'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: 420,
    maxWidth: '100%',
    border: '1px solid #e0e0e0',
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Inter, Arial, sans-serif',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  header: {
    padding: 12,
    borderBottom: '1px solid #eee',
    fontWeight: 700,
    background: '#f8f9fa'
  },
  chatWindow: {
    minHeight: 240,
    maxHeight: 420,
    overflowY: 'auto',
    padding: 12,
    background: '#fafafa'
  },
  userBubble: {
    alignSelf: 'flex-end',
    background: '#d1e7ff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    maxWidth: '95%',
    marginLeft: 'auto'
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    background: '#fff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
    maxWidth: '95%'
  },
  inputArea: {
    display: 'flex',
    gap: 8,
    padding: 12,
    borderTop: '1px solid #eee'
  },
  textarea: {
    flex: 1,
    resize: 'none',
    padding: 8,
    borderRadius: 6,
    border: '1px solid #ddd'
  },
  button: {
    padding: '8px 12px',
    borderRadius: 6,
    background: '#1976d2',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    minWidth: 70
  },
  resultCard: {
    padding: 8,
    border: '1px solid #eee',
    borderRadius: 6,
    marginBottom: 6,
    background: '#fff'
  }
};

