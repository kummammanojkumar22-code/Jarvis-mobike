
// ===== 1. API KEY =====
const API_KEY = "YOUR_GEMINI_API_KEY";

// ===== 2. SMART MODELS =====
const MODELS = [
    "gemini-2.5-flash",
    "gemini-2.0-flash"
];

const chat = document.getElementById("chat");
const input = document.getElementById("msg");
const micBtn = document.getElementById("mic-btn");

// ===== 3. GEMINI BRAIN =====
async function callGemini(promptText) {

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
                        contents: [{
                            parts: [{ text: promptText }]
                        }]
                    })
                }
            );

            const data = await res.json();

            if (!res.ok || data.error) {
                throw new Error(
                    data.error?.message || `HTTP Error ${res.status}`
                );
            }

            const reply =
                data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("");

            if (!reply) {
                throw new Error("Gemini returned an empty response");
            }

            return reply;

        } catch (error) {

            lastErr = error;
            console.error(model, error);

            // Try next model
        }
    }

    throw lastErr || new Error("All Gemini models failed");
}

// ===== 4. ASK GEMINI =====
async function askGemini(promptText) {

    const message = add("J.A.R.V.I.S: Thinking...", "ai");

    try {

        const reply = await callGemini(promptText);

        message.innerText = "J.A.R.V.I.S: " + reply;

        speak(reply);

    } catch (error) {

        message.innerText =
            "J.A.R.V.I.S: ERROR - " + error.message;

        console.error(error);
    }
}

// ===== 5. SPEECH RECOGNITION =====
const SR =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let rec = null;

if (SR) {

    rec = new SR();

    rec.lang = "en-US";
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (e) => {

        const t = e.results[0][0].transcript;

        add("YOU: " + t, "user");

        askGemini(t);
    };

    rec.onerror = (e) => {
        console.error("Voice error:", e.error);
        micBtn.innerText = "MIC";
    };

    rec.onend = () => {
        micBtn.innerText = "MIC";
    };

    micBtn.onclick = () => {

        try {
            rec.start();
            micBtn.innerText = "LISTENING...";
        } catch (e) {
            console.error(e);
        }
    };

} else {

    micBtn.disabled = true;
    micBtn.innerText = "VOICE NOT SUPPORTED";
}

// ===== 6. TEXT TO SPEECH =====
let voices = [];

function loadVoices() {
    voices = speechSynthesis.getVoices();
}

loadVoices();

speechSynthesis.onvoiceschanged = loadVoices;

function speak(text) {

    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = 1.05;
    utterance.pitch = 0.85;

    const voice = voices.find(v =>
        v.lang.startsWith("en")
    );

    if (voice) {
        utterance.voice = voice;
    }

    speechSynthesis.speak(utterance);
}

// ===== 7. TEXT SEND BUTTON =====
document.getElementById("send").onclick = () => {

    const t = input.value.trim();

    if (!t) return;

    add("YOU: " + t, "user");

    input.value = "";

    askGemini(t);
};

// ===== 8. ADD MESSAGE =====
function add(text, type) {

    const div = document.createElement("div");

    div.className = "msg " + type;
    div.innerText = text;

    chat.appendChild(div);

    chat.scrollTop = chat.scrollHeight;

    return div;
}
