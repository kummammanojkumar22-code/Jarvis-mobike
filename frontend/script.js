
const chat = document.getElementById("chat");
const input = document.getElementById("msg");
const sendButton = document.getElementById("send");

async function sendMessage() {
    const message = input.value.trim();

    if (message === "") return;

    addMessage("YOU: " + message, "user");
    input.value = "";

    const replyElement = addMessage(
        "J.A.R.V.I.S: Thinking...",
        "ai"
    );

    sendButton.disabled = true;

    try {
        const response = await fetch(
            "http://127.0.0.1:11434/api/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "qwen2.5:0.5b",
                    messages: [
                        {
                            role: "system",
                            content: "You are J.A.R.V.I.S, a helpful personal AI assistant. Address the user as Boss. Give clear and accurate answers."
                        },
                        {
                            role: "user",
                            content: message
                        }
                    ],
                    stream: false
                })
            }
        );

        if (!response.ok) {
            throw new Error(
                "HTTP Error: " + response.status
            );
        }

        const data = await response.json();

        if (!data.message || !data.message.content) {
            throw new Error("Empty response from Ollama.");
        }

        replyElement.innerText =
            "J.A.R.V.I.S: " + data.message.content;

    } catch (error) {

        console.error("JARVIS Error:", error);

        replyElement.innerText =
            "J.A.R.V.I.S: Connection failed - " + error.message;

    } finally {
        sendButton.disabled = false;
        chat.scrollTop = chat.scrollHeight;
    }
}

function addMessage(text, type) {
    const div = document.createElement("div");

    div.className = "msg " + type;
    div.innerText = text;

    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;

    return div;
}

sendButton.addEventListener("click", sendMessage);

input.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});
