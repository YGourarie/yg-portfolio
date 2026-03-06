// ============================================================
// Chat UI — streaming responses from the portfolio API
// ============================================================

const CHAT_API = 'http://localhost:8000/chat';

const chatForm     = document.getElementById('chatForm');
const chatInput    = document.getElementById('chatInput');
const chatSend     = document.getElementById('chatSend');
const chatMessages = document.getElementById('chatMessages');
const chatStatus   = document.getElementById('chatStatus');

if (!chatForm) throw new Error('Chat form not found'); // guard

// Conversation history kept in-memory
const history = [];

// ---- DOM helpers ----

function scrollToBottom() {
  if (chatMessages) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

function appendMessage(role, text) {
  const msg = document.createElement('div');
  msg.className = `chat-msg chat-msg--${role}`;

  const bubble = document.createElement('div');
  bubble.className = 'chat-msg__bubble';

  const p = document.createElement('p');
  p.className = 'chat-msg__text';
  p.textContent = text;

  bubble.appendChild(p);
  msg.appendChild(bubble);
  chatMessages.appendChild(msg);
  scrollToBottom();
  return p; // return the text node for streaming updates
}

function showTypingIndicator() {
  const indicator = document.createElement('div');
  indicator.className = 'chat-msg chat-msg--assistant';
  indicator.id = 'typingIndicator';

  const inner = document.createElement('div');
  inner.className = 'chat__typing';
  inner.setAttribute('aria-label', 'Assistant is typing');

  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('span');
    dot.className = 'chat__typing-dot';
    inner.appendChild(dot);
  }

  indicator.appendChild(inner);
  chatMessages.appendChild(indicator);
  scrollToBottom();
  return indicator;
}

function removeTypingIndicator() {
  const indicator = document.getElementById('typingIndicator');
  if (indicator) indicator.remove();
}

function setStatus(message) {
  if (chatStatus) chatStatus.textContent = message;
}

function setInputDisabled(disabled) {
  if (chatInput) chatInput.disabled = disabled;
  if (chatSend)  chatSend.disabled  = disabled;
}

// ---- send message ----

async function sendMessage(userText) {
  if (!userText.trim()) return;

  setStatus('');
  setInputDisabled(true);

  // Append user message to UI
  appendMessage('user', userText);

  // Append to history before sending
  history.push({ role: 'user', content: userText });

  // Show typing indicator
  const typingEl = showTypingIndicator();

  let textNode = null;

  try {
    const response = await fetch(CHAT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        history: history.slice(0, -1), // all messages before the current one
      }),
    });

    removeTypingIndicator();

    if (response.status === 429) {
      setStatus('Rate limit reached. Please wait a moment before asking again.');
      history.pop(); // remove the message we just added since it wasn't sent
      return;
    }

    if (!response.ok) {
      setStatus('Something went wrong. Please try again.');
      history.pop();
      return;
    }

    // Create assistant bubble for streaming content
    textNode = appendMessage('assistant', '');
    let fullText = '';

    // Stream the response
    const reader  = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fullText += decoder.decode(value, { stream: true });
      textNode.textContent = fullText;
      scrollToBottom();
    }

    // Flush any remaining bytes
    fullText += decoder.decode();
    if (textNode) textNode.textContent = fullText;

    // Save assistant reply to history
    history.push({ role: 'assistant', content: fullText });

  } catch {
    removeTypingIndicator();
    setStatus('Could not reach the server. Is the backend running?');
    history.pop();
  } finally {
    setInputDisabled(false);
    if (chatInput) chatInput.focus();
  }
}

// ---- form submit ----

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';
  sendMessage(text);
});

// ---- suggestion chips ----

document.querySelectorAll('.chat__suggestion').forEach(btn => {
  btn.addEventListener('click', () => {
    const msg = btn.dataset.msg;
    if (msg && chatInput) {
      chatInput.value = msg;
      chatInput.focus();
    }
  });
});
