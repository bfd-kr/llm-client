const API_URL = 'http://localhost:3000';
const messagesContainer = document.getElementById('messages');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const apiKeyInput = document.getElementById('api-key');
const saveKeyBtn = document.getElementById('save-key');

// Conversation history
let messages = [];

// Load saved API key
apiKeyInput.value = localStorage.getItem('apiKey') || '';

// Save API key
saveKeyBtn.addEventListener('click', () => {
  localStorage.setItem('apiKey', apiKeyInput.value);
  alert('API key saved!');
});

// Handle form submission
chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const content = userInput.value.trim();
  if (!content) return;

  const apiKey = apiKeyInput.value;
  if (!apiKey) {
    addMessage('error', 'Please enter an API key first!');
    return;
  }

  // Add user message
  messages.push({ role: 'user', content });
  addMessage('user', content);

  // Clear input
  userInput.value = '';
  sendBtn.disabled = true;

  // Create assistant message element for streaming
  const assistantEl = addMessage('assistant', '');
  assistantEl.classList.add('typing-indicator');

  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({ messages }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Request failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let assistantContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);

          if (data === '[DONE]') {
            break;
          }

          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              assistantContent += parsed.content;
              assistantEl.textContent = assistantContent;
              assistantEl.classList.add('typing-indicator');
            }
            if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch (parseError) {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    }

    // Remove typing indicator
    assistantEl.classList.remove('typing-indicator');

    // Add to conversation history
    if (assistantContent) {
      messages.push({ role: 'assistant', content: assistantContent });
    }

  } catch (error) {
    assistantEl.remove();
    addMessage('error', `Error: ${error.message}`);
    // Remove the failed user message from history
    messages.pop();
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
});

// Handle Enter key (Shift+Enter for newline)
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.dispatchEvent(new Event('submit'));
  }
});

function addMessage(role, content) {
  const div = document.createElement('div');
  div.className = `message ${role}`;
  div.textContent = content;
  messagesContainer.appendChild(div);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  return div;
}
