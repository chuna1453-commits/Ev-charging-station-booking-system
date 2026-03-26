function createBackendChatbot() {
    if (document.querySelector('.chatbot-toggle')) return;

    const style = document.createElement('style');
    style.textContent = `
        .chatbot-toggle { position: fixed; right: 20px; bottom: 20px; width: 56px; height: 56px; border-radius: 50%; border: none; background: linear-gradient(to right, #0ea5e9, #06b6d4); color: #fff; font-weight: 700; cursor: pointer; z-index: 4000; box-shadow: 0 12px 25px rgba(14,165,233,0.35); }
        .chatbot-panel { position: fixed; right: 20px; bottom: 88px; width: 340px; max-height: 500px; display: none; flex-direction: column; background: #0b1220; border: 1px solid rgba(14,165,233,0.35); border-radius: 14px; overflow: hidden; z-index: 4001; box-shadow: 0 18px 40px rgba(0,0,0,0.35); }
        .chatbot-panel.open { display: flex; }
        .chatbot-header { padding: 12px 14px; background: linear-gradient(to right, #0ea5e9, #06b6d4); font-weight: 700; }
        .chatbot-messages { padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; min-height: 220px; max-height: 320px; }
        .chat-msg { padding: 9px 11px; border-radius: 10px; font-size: 13px; line-height: 1.4; max-width: 88%; color: #fff; }
        .chat-msg.bot { background: #1e293b; align-self: flex-start; }
        .chat-msg.user { background: #0ea5e9; align-self: flex-end; }
        .chatbot-form { display: flex; gap: 8px; padding: 10px 12px 12px 12px; border-top: 1px solid rgba(148,163,184,0.2); }
        .chatbot-form input { margin: 0; flex: 1; padding: 10px; border-radius: 8px; border: 1px solid rgba(14,165,233,0.35); background: #111827; color: #fff; }
        .chatbot-form button { margin: 0; padding: 0 14px; border: none; border-radius: 8px; background: linear-gradient(to right, #0ea5e9, #06b6d4); color: #fff; cursor: pointer; }
        @media (max-width: 768px) { .chatbot-panel { width: calc(100% - 24px); right: 12px; } .chatbot-toggle { right: 12px; } }
    `;
    document.head.appendChild(style);

    const toggle = document.createElement('button');
    toggle.className = 'chatbot-toggle';
    toggle.type = 'button';
    toggle.textContent = 'AI';

    const panel = document.createElement('div');
    panel.className = 'chatbot-panel';
    panel.innerHTML = `
        <div class="chatbot-header">EV AI Assistant</div>
        <div class="chatbot-messages" id="backendChatMessages">
            <div class="chat-msg bot">Hi. Ask me about booking, charging types, payment, or support.</div>
        </div>
        <form class="chatbot-form" id="backendChatForm">
            <input id="backendChatInput" type="text" placeholder="Ask about EV charging..." required>
            <button type="submit">Send</button>
        </form>
    `;

    document.body.appendChild(toggle);
    document.body.appendChild(panel);

    const messages = panel.querySelector('#backendChatMessages');
    const form = panel.querySelector('#backendChatForm');
    const input = panel.querySelector('#backendChatInput');

    const append = (text, role) => {
        const el = document.createElement('div');
        el.className = `chat-msg ${role}`;
        el.textContent = text;
        messages.appendChild(el);
        messages.scrollTop = messages.scrollHeight;
        return el;
    };

    const ask = async (text) => {
        append(text, 'user');
        const typing = append('Typing...', 'bot');
        try {
            const res = await fetch('/api/chatbot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await res.json();
            typing.textContent = data.reply || 'I could not process that request right now.';
        } catch (err) {
            typing.textContent = 'Server unavailable. Please try again.';
        }
    };

    toggle.addEventListener('click', () => panel.classList.toggle('open'));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        ask(text);
        input.value = '';
    });
}

document.addEventListener('DOMContentLoaded', createBackendChatbot);
