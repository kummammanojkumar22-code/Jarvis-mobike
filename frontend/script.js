
// ======================================
// J.A.R.V.I.S - MOBILE EDITION
// ======================================


// ===== 1. API KEY (FIRST TIME ONLY) =====

let API_KEY = localStorage.getItem("jarvis_key");

if (!API_KEY) {

    API_KEY = prompt("J.A.R.V.I.S: Enter your Gemini API Key:");

    if (API_KEY && API_KEY.trim()) {

        API_KEY = API_KEY.trim();

        localStorage.setItem("jarvis_key", API_KEY);

    } else {

        API_KEY = "";

        alert("Gemini API Key is required to activate J.A.R.V.I.S.");
    }
}


// ===== 2. SMART GEMINI MODELS =====

const MODELS = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite"
];


// ===== 3. HTML ELEMENTS =====

const chat = document.getElementById("chat");
const input = document.getElementById("msg");

const sendBtn = document.getElementById("send");
const micBtn = document.getElementById("mic-btn");

const networkStatus =
    document.getElementById("network-status");

const voiceStatus =
    document.getElementById("voice-status");


// ===== 4. CONVERSATION HISTORY =====

const conversation = [];


// ======================================
// 5. GEMINI AI CONNECTION
// ======================================

async function callGemini(promptText) {

    if (!API_KEY) {
        throw new Error("API key missing. Refresh and enter your API key.");
    }

    let lastErr;

    for (const model of MODELS) {

        try {

            const res = await fetch(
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

                        contents: [
                            ...conversation,
                            {
                                role: "user",
                                parts: [{ text: promptText }]
                            }
                        ],

                        generationConfig: {
                            temperature: 0.7,
                            maxOutputTokens: 2048
                        }
                    })
                }
            );

            const data = await res.json();

            // CHECK API ERRORS

            if (!res.ok || data.error) {

                lastErr = new Error(
                    data.error?.message ||
                    `HTTP Error ${res.status}`
                );

                // AUTO FALLBACK FOR TEMPORARY ERRORS

                if (/high demand|temporar|quota|rate|unavailable|no longer available|deprecated/i.test(lastErr.message)) {
                    continue;
                }

                throw lastErr;
            }

            // EXTRACT AI RESPONSE

            const reply =
                data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("");

            if (!reply) {

                throw new Error(
                    "Gemini returned an empty response."
                );
            }

            // NETWORK ONLINE

            networkStatus.innerText = "● ONLINE";
            networkStatus.className = "on";

            return reply;

        } catch (error) {

            lastErr = error;

            console.error(
                "Gemini Model Error:",
                model,
                error
            );
        }
    }

    networkStatus.innerText = "○ OFFLINE";
    networkStatus.className = "off";

    throw lastErr || new Error("All Gemini models failed.");
}


// ======================================
// 6. ASK J.A.R.V.I.S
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

        // SAVE CONVERSATION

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

        // KEEP LAST 10 EXCHANGES

        if (conversation.length > 20) {
            conversation.splice(0, 2);
        }

        // AI VOICE RESPONSE

        speak(reply);

    } catch (error) {

        message.innerText =
            "J.A.R.V.I.S: ERROR - " + error.message;

        console.error("AI Error:", error);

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
            "Speech Recognition Error:",
            event.error
        );

        micBtn.innerText = "MIC";
        micBtn.disabled = false;
    };

    rec.onend = () => {

        micBtn.innerText = "MIC";

        if (!sendBtn.disabled) {
            micBtn.disabled = false;
        }
    };

    micBtn.onclick = () => {

        try {

            rec.start();

            micBtn.innerText = "LISTENING...";

        } catch (error) {

            console.error("Microphone Error:", error);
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

    if ("speechSynthesis" in window) {
        voices = speechSynthesis.getVoices();
    }
}

if ("speechSynthesis" in window) {

    loadVoices();

    speechSynthesis.onvoiceschanged =
        loadVoices;
}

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
// 9. SEND TEXT MESSAGE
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


// ===== ENTER KEY SUPPORT =====

input.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        sendMessage();
    }
});


// ======================================
// 10. ADD CHAT MESSAGE
// ======================================

function add(text, type) {

    const div = document.createElement("div");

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
console.log("Gemini connection ready.");
console.log("Voice system ready.");
