
// ======================================
// J.A.R.V.I.S - GEMINI AI SYSTEM
// ======================================

// 1. API KEY
const API_KEY = "YOUR_GEMINI_API_KEY";

// 2. GEMINI MODELS
const MODELS = [
    "gemini-2.5-flash",
    "gemini-2.0-flash"
];

// 3. HTML ELEMENTS
const chat = document.getElementById("chat");
const input = document.getElementById("msg");

const sendBtn = document.getElementById("send");
const micBtn = document.getElementById("mic-btn");

const networkStatus =
    document.getElementById("network-status");

const voiceStatus =
    document.getElementById("voice-status");

// 4. CONVERSATION HISTORY
const conversation = [];

// ======================================
// 5. GEMINI AI CONNECTION
// ======================================

async function callGemini(promptText) {

    let lastError;

    for (const model of MODELS) {

        try {

            const contents = [
                ...conversation,
                {
                    role: "user",
                    parts: [{ text: promptText }]
                }
            ];

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        systemInstruction: {
                            parts: [{
                                text: "You are J.A.R.V.I.S, an intelligent personal AI assistant. Give clear, helpful and concise answers."
                            }]
                        },
                        contents: contents,
                        generationConfig: {
                            temperature: 0.7,
                            maxOutputTokens: 2048
                        }
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || data.error) {

                throw new Error(
                    data.error?.message ||
                    `HTTP Error ${response.status}`
                );
            }

            const reply =
                data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("");

            if (!reply) {

                throw new Error(
                    "Gemini returned an empty response."
                );
            }

            networkStatus.innerText = "● ONLINE";
            networkStatus.className = "on";

            return reply;

        } catch (error) {

            lastError = error;

            console.error(
                "Model failed:",
                model,
                error
            );

            networkStatus.innerText = "○ RETRYING";
            networkStatus.className = "off";
        }
    }

    networkStatus.innerText = "○ OFFLINE";
    networkStatus.className = "off";

    throw lastError ||
        new Error("All Gemini models failed.");
}

// ======================================
// 6. ASK JARVIS
// ======================================

async function askGemini(promptText) {

    const message = add(
        "J.A.R.V.I.S: Thinking...",
        "ai"
    );

    sendBtn.disabled = true;
    micBtn.disabled = true;

    try {

        const reply = await callGemini(promptText);

        message.innerText =
            "J.A.R.V.I.S: " + reply;

        // Save conversation history
        conversation.push(
            {
                role: "user",
                parts: [{ text: promptText }]
            },
            {
                role: "model",
                parts: [{ text: reply }]
            }
        );

        // Keep history within a reasonable size
        if (conversation.length > 20) {
            conversation.splice(0, 2);
        }

        // Speak AI response
        speak(reply);

    } catch (error) {

        message.innerText =
            "J.A.R.V.I.S: ERROR - " + error.message;

        console.error(error);

    } finally {

        sendBtn.disabled = false;
        micBtn.disabled = false;
    }
}

// ======================================
// 7. SPEECH RECOGNITION
// ======================================

const SR =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let rec = null;

if (SR) {

    rec = new SR();

    rec.lang = "en-US";
    rec.continuous = false;
    rec.interimResults = false;

    voiceStatus.innerText = "● ONLINE";
    voiceStatus.className = "on";

    rec.onresult = (event) => {

        const text =
            event.results[0][0].transcript;

        add("YOU: " + text, "user");

        askGemini(text);
    };

    rec.onerror = (event) => {

        console.error(
            "Voice error:",
            event.error
        );

        micBtn.innerText = "MIC";
    };

    rec.onend = () => {

        micBtn.innerText = "MIC";
        micBtn.disabled = false;
    };

    micBtn.onclick = () => {

        try {

            rec.start();

            micBtn.innerText = "LISTENING...";

        } catch (error) {

            console.error(error);
        }
    };

} else {

    voiceStatus.innerText = "○ UNSUPPORTED";
    voiceStatus.className = "off";

    micBtn.disabled = true;
    micBtn.innerText = "NO VOICE";
}

// ======================================
// 8. TEXT TO SPEECH
// ======================================

let voices = [];

function loadVoices() {

    voices = speechSynthesis.getVoices();
}

loadVoices();

speechSynthesis.onvoiceschanged =
    loadVoices;

function speak(text) {

    if (!("speechSynthesis" in window)) {
        return;
    }

    speechSynthesis.cancel();

    const utterance =
        new SpeechSynthesisUtterance(text);

    utterance.rate = 1.05;
    utterance.pitch = 0.85;
    utterance.volume = 1;

    const voice = voices.find(v =>
        v.lang.startsWith("en")
    );

    if (voice) {
        utterance.voice = voice;
    }

    speechSynthesis.speak(utterance);
}

// ======================================
// 9. SEND MESSAGE
// ======================================

function sendMessage() {

    const text = input.value.trim();

    if (!text || sendBtn.disabled) {
        return;
    }

    add("YOU: " + text, "user");

    input.value = "";

    askGemini(text);
}

sendBtn.onclick = sendMessage;

// ENTER KEY
input.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {

        sendMessage();
    }
});

// ======================================
// 10. ADD CHAT MESSAGE
// ======================================

function add(text, type) {

    const div =
        document.createElement("div");

    div.className = "msg " + type;

    div.innerText = text;

    chat.appendChild(div);

    chat.scrollTop = chat.scrollHeight;

    return div;
}

// ======================================
// 11. INITIALIZATION
// ======================================

console.log("J.A.R.V.I.S initialized.");
console.log("AI core ready.");

