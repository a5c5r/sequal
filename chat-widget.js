(function() {
  if (document.getElementById('ai-chat-widget')) return;

  var chatHistory = [];

  var html = `
  <div id="ai-chat-widget">
    <div id="ai-chat-btn">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        <line x1="12" y1="8" x2="12" y2="14"/>
        <line x1="9" y1="11" x2="15" y2="11"/>
      </svg>
    </div>
    <div id="ai-chat-dialog">
      <div id="ai-chat-header">
        <span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin-left:6px;">
            <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          مساعد Sequal
        </span>
        <button id="ai-chat-close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <div id="ai-chat-messages">
        <div class="ai-msg ai-msg-bot">
          <div class="ai-msg-avatar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div class="ai-msg-content">
            <p>👋 مرحباً! أنا مساعد <b>Sequal</b> الذكي. كيف يمكنني مساعدتك؟</p>
            <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:6px;">يمكنك سؤالي عن المنتجات، أو تقديم اقتراح، أو التواصل مع المالك.</p>
          </div>
        </div>
      </div>
      <div id="ai-chat-input-area">
        <input type="text" id="ai-chat-input" placeholder="اكتب رسالتك هنا..." dir="auto">
        <button id="ai-chat-send">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
  `;

  var style = `
  #ai-chat-widget { position:fixed;bottom:20px;left:20px;z-index:999999;font-family:'Segoe UI',Tahoma,sans-serif;direction:rtl; }
  #ai-chat-btn {
    width:56px;height:56px;border-radius:50%;background:#4f6ef7;color:#fff;
    display:flex;align-items:center;justify-content:center;cursor:pointer;
    box-shadow:0 4px 20px rgba(79,110,247,0.4);transition:all 0.3s ease;border:none;
  }
  #ai-chat-btn:hover { transform:scale(1.1);box-shadow:0 6px 25px rgba(79,110,247,0.6); }
  #ai-chat-btn:active { transform:scale(0.95); }
  #ai-chat-dialog {
    position:absolute;bottom:70px;left:0;width:360px;max-height:520px;
    background:var(--card-bg,#fff);border-radius:16px;
    box-shadow:0 10px 40px rgba(0,0,0,0.2);border:1px solid var(--border-color,#e0e4e8);
    display:none;flex-direction:column;overflow:hidden;
    animation:aiSlideUp 0.3s ease;
  }
  #ai-chat-dialog.open { display:flex; }
  @keyframes aiSlideUp { from { opacity:0;transform:translateY(20px); } to { opacity:1;transform:translateY(0); } }
  #ai-chat-header {
    display:flex;justify-content:space-between;align-items:center;
    padding:14px 16px;background:#4f6ef7;color:#fff;font-weight:600;font-size:0.95rem;
  }
  #ai-chat-close { background:none;border:none;color:#fff;cursor:pointer;padding:4px;border-radius:6px;transition:background 0.2s; }
  #ai-chat-close:hover { background:rgba(255,255,255,0.2); }
  #ai-chat-messages {
    flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;
    max-height:340px;background:var(--bg-secondary,#f4f6f9);
  }
  #ai-chat-messages::-webkit-scrollbar { width:4px; }
  #ai-chat-messages::-webkit-scrollbar-thumb { background:#ccc;border-radius:4px; }
  .ai-msg { display:flex;gap:8px;max-width:90%;animation:aiFadeIn 0.3s ease; }
  @keyframes aiFadeIn { from { opacity:0;transform:translateY(10px); } to { opacity:1;transform:translateY(0); } }
  .ai-msg.ai-msg-user { align-self:flex-start;flex-direction:row-reverse; }
  .ai-msg.ai-msg-bot { align-self:flex-end; }
  .ai-msg-avatar {
    width:32px;height:32px;border-radius:50%;background:#4f6ef7;color:#fff;
    display:flex;align-items:center;justify-content:center;flex-shrink:0;
  }
  .ai-msg.ai-msg-user .ai-msg-avatar { background:#2ecc71; }
  .ai-msg-content {
    padding:10px 14px;border-radius:14px;font-size:0.88rem;line-height:1.6;
    background:var(--card-bg,#fff);color:var(--text-primary,#1a1a2e);
    box-shadow:0 1px 4px rgba(0,0,0,0.06);
  }
  .ai-msg.ai-msg-user .ai-msg-content {
    background:#4f6ef7;color:#fff;border-bottom-left-radius:4px;
  }
  .ai-msg.ai-msg-bot .ai-msg-content {
    border-bottom-right-radius:4px;
  }
  .ai-msg-content p { margin:0; }
  .ai-msg-content p + p { margin-top:6px; }
  .ai-msg-time { font-size:0.65rem;color:var(--text-secondary,#999);margin-top:4px;text-align:left; }
  .ai-msg.ai-msg-user .ai-msg-time { color:rgba(255,255,255,0.7); }
  #ai-chat-input-area {
    display:flex;gap:8px;padding:10px 14px;
    border-top:1px solid var(--border-color,#e0e4e8);background:var(--card-bg,#fff);
  }
  #ai-chat-input {
    flex:1;padding:10px 14px;border:1.5px solid var(--border-color,#e0e4e8);
    border-radius:10px;font-size:0.88rem;font-family:inherit;
    background:var(--bg-secondary,#f4f6f9);color:var(--text-primary,#1a1a2e);
    outline:none;transition:border-color 0.2s;
  }
  #ai-chat-input:focus { border-color:#4f6ef7; }
  #ai-chat-send {
    width:42px;height:42px;border-radius:10px;border:none;
    background:#4f6ef7;color:#fff;cursor:pointer;display:flex;
    align-items:center;justify-content:center;transition:all 0.2s;flex-shrink:0;
  }
  #ai-chat-send:hover { background:#3d5ce5;transform:scale(1.05); }
  #ai-chat-send:active { transform:scale(0.95); }
  #ai-chat-send.loading { opacity:0.6;pointer-events:none; }
  .ai-typing { display:flex;gap:4px;padding:14px 18px; }
  .ai-typing span { width:8px;height:8px;border-radius:50%;background:#4f6ef7;animation:aiBounce 1.4s ease infinite; }
  .ai-typing span:nth-child(2) { animation-delay:0.2s; }
  .ai-typing span:nth-child(3) { animation-delay:0.4s; }
  @keyframes aiBounce { 0%,80%,100% { transform:scale(0.6); } 40% { transform:scale(1); } }
  @media (max-width:480px) {
    #ai-chat-dialog { width:calc(100vw - 20px);left:-10px;bottom:65px;max-height:70vh; }
  }
  `;

  var styleEl = document.createElement('style');
  styleEl.textContent = style;
  document.head.appendChild(styleEl);

  var container = document.createElement('div');
  container.innerHTML = html;
  document.body.appendChild(container.firstElementChild);

  var btn = document.getElementById('ai-chat-btn');
  var dialog = document.getElementById('ai-chat-dialog');
  var closeBtn = document.getElementById('ai-chat-close');
  var input = document.getElementById('ai-chat-input');
  var sendBtn = document.getElementById('ai-chat-send');
  var messagesEl = document.getElementById('ai-chat-messages');

  function isOpen() { return dialog.classList.contains('open'); }

  btn.addEventListener('click', function() {
    if (isOpen()) { dialog.classList.remove('open'); }
    else { dialog.classList.add('open'); input.focus(); scrollToBottom(); }
  });

  closeBtn.addEventListener('click', function() { dialog.classList.remove('open'); });

  function scrollToBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }

  function addMessage(role, text) {
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-' + role;

    var avatar = document.createElement('div');
    avatar.className = 'ai-msg-avatar';
    avatar.innerHTML = role === 'user'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    div.appendChild(avatar);

    var content = document.createElement('div');
    content.className = 'ai-msg-content';
    content.innerHTML = '<p>' + text.replace(/\n/g, '<br>') + '</p>';

    var time = document.createElement('div');
    time.className = 'ai-msg-time';
    time.textContent = new Date().toLocaleTimeString('ar', { hour:'2-digit', minute:'2-digit' });
    content.appendChild(time);

    div.appendChild(content);
    messagesEl.appendChild(div);
    scrollToBottom();
  }

  function addTyping() {
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-bot';
    div.id = 'ai-typing-msg';
    var avatar = document.createElement('div');
    avatar.className = 'ai-msg-avatar';
    avatar.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    div.appendChild(avatar);
    var content = document.createElement('div');
    content.className = 'ai-msg-content';
    content.innerHTML = '<div class="ai-typing"><span></span><span></span><span></span></div>';
    div.appendChild(content);
    messagesEl.appendChild(div);
    scrollToBottom();
  }

  function removeTyping() {
    var el = document.getElementById('ai-typing-msg');
    if (el) el.remove();
  }

  async function sendMessage() {
    var text = input.value.trim();
    if (!text) return;

    input.value = '';
    addMessage('user', text);
    chatHistory.push({ role: 'user', content: text });

    sendBtn.classList.add('loading');
    addTyping();

    try {
      var res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: chatHistory.slice(-10) })
      });

      removeTyping();

      if (!res.ok) {
        var err = await res.json();
        addMessage('bot', 'عذراً، حدث خطأ: ' + (err.error || 'يرجى المحاولة لاحقاً'));
        return;
      }

      var data = await res.json();
      addMessage('bot', data.reply);
      chatHistory.push({ role: 'assistant', content: data.reply });
    } catch (e) {
      removeTyping();
      addMessage('bot', 'عذراً، تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.');
    } finally {
      sendBtn.classList.remove('loading');
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', function(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
})();
