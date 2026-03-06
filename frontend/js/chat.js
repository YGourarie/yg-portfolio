// ============================================================
// Chat UI — streaming responses from the portfolio API
// ============================================================

const CHAT_API = 'http://localhost:8000/chat';

const chatForm     = document.getElementById('chatForm');
const chatInput    = document.getElementById('chatInput');
const chatSend     = document.getElementById('chatSend');
const chatMessages = document.getElementById('chatMessages');
const chatStatus   = document.getElementById('chatStatus');
const suggestionBtns = document.querySelectorAll('.chat__suggestion');

if (!chatForm) throw new Error('Chat form not found');

// Conversation history kept in-memory
const history = [];

// Prevent concurrent submissions
let isStreaming = false;
let abortController = null;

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
  return { msgEl: msg, textNode: p };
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

function setUIDisabled(disabled) {
  if (chatInput) chatInput.disabled = disabled;
  if (chatSend)  chatSend.disabled  = disabled;
  suggestionBtns.forEach(btn => {
    btn.style.pointerEvents = disabled ? 'none' : '';
    btn.style.opacity       = disabled ? '0.4'  : '';
  });
}

// ---- send message ----

async function sendMessage(userText) {
  const text = userText.trim();
  if (!text || isStreaming) return;

  isStreaming = true;
  setStatus('');
  setUIDisabled(true);

  // Add user message to UI
  const { msgEl: userMsgEl } = appendMessage('user', text);

  // Show typing indicator
  showTypingIndicator();

  abortController = new AbortController();

  let succeeded = false;

  try {
    const response = await fetch(CHAT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: abortController.signal,
      body: JSON.stringify({
        message: text,
        history: [...history], // snapshot of history before this message
      }),
    });

    removeTypingIndicator();

    if (response.status === 429) {
      userMsgEl.remove();
      setStatus('Rate limit reached. Please wait a moment before trying again.');
      return;
    }

    if (!response.ok) {
      userMsgEl.remove();
      setStatus('Something went wrong. Please try again.');
      return;
    }

    // Now we know it succeeded — commit user message to history
    history.push({ role: 'user', content: text });

    // Create assistant bubble for streaming content
    const { textNode } = appendMessage('assistant', '');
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

    // Flush remaining bytes
    fullText += decoder.decode();
    textNode.textContent = fullText;
    scrollToBottom();

    // Save assistant reply to history
    history.push({ role: 'assistant', content: fullText });
    succeeded = true;

  } catch (err) {
    removeTypingIndicator();
    if (err.name === 'AbortError') {
      setStatus('Request cancelled.');
    } else {
      userMsgEl.remove();
      setStatus('Could not reach the server. Is the backend running?');
    }
  } finally {
    isStreaming = false;
    abortController = null;
    setUIDisabled(false);
    if (chatInput) chatInput.focus();
  }
}

// ---- form submit ----

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text || isStreaming) return;
  chatInput.value = '';
  sendMessage(text);
});

// ---- suggestion chips ----

suggestionBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    if (isStreaming) return;
    const msg = btn.dataset.msg;
    if (msg && chatInput) {
      chatInput.value = msg;
      chatInput.focus();
    }
  });
});
