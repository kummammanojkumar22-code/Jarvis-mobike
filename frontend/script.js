
const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const sendButton = document.getElementById('send');

async function sendMessage() {
    const t = input.value.trim();

    if (!t) return;

    add('YOU: ' + t, 'user');
    input.value = '';

    const loadingMessage = add('J.A.R.V.I.S: Thinking...', 'ai');

    sendButton.disabled = true;

    try {
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'qwen2.5:0.5b',
                messages: [
                    {
                        role: 'system',
                        content: 'You are J.A.R.V.I.S, a helpful AI assistant. Address the user as Boss. Give clear and useful answers.'
                    },
                    {
                        role: 'user',
                        content: t
                    }
                ],
                stream: false
            })
        });

        if (!response.ok) {
            throw new Error('Ollama API error: ' + response.status);
        }

        const data = await response.json();

        loadingMessage.innerText =
            'J.A.R.V.I.S: ' + data.message.content;

    } catch (error) {
        loadingMessage.innerText =
            'J.A.R.V.I.S: Unable to connect to local AI. Make sure Ollama is running.';
        console.error(error);
    }

    sendButton.disabled = false;
}

function add(text, who) {
    const d = document.createElement('div');
    d.className = 'msg ' + who;
    d.innerText = text;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
}

sendButton.onclick = sendMessage;

input.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
});
