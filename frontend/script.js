
// ======================================
// J.A.R.V.I.S - MOBILE EDITION
// ======================================


// ===== 1. API KEY & SMART MODELS =====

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

const MODELS = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite"
];


// ===== 2. MEMORY SYSTEM =====

let MEMORY = JSON.parse(
    localStorage.getItem("jarvis_memory") || "[]"
);

function saveMemory() {
    localStorage.setItem(
        "jarvis_memory",
        JSON.stringify(MEMORY)
    );
}


// ===== 3. HTML ELEMENTS =====

const chat = document.getElementById("chat");
const input = document.getElementById("msg");
const micBtn = document.getElementById("mic-btn");
const clearBtn = document.getElementById("clear-btn");
const camBtn = document.getElementById("cam-btn");
const imgInput = document.getElementById("img-input");


// ===== 4. LOAD PREVIOUS MEMORY =====

MEMORY.forEach(m => {
    add(
        (m.role === "user" ? "YOU: " : "J.A.R.V.I.S: ") + m.text,
        m.role === "user" ? "user" : "ai"
    );
});


// ===== 5. GEMINI BRAIN =====

async function callGemini(promptText) {

    const contents = MEMORY.slice(-12).map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
    }));

    contents.push({
        role: "user",
        parts: [{ text: promptText }]
    });

    let lastErr;

    for (const model of MODELS) {

        try {

            const url =
                "https://generativelanguage.googleapis.com/v1beta/models/" +
                model +
                ":generateContent?key=" +
                API_KEY;

            const res = await fetch(url, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    contents: contents
                })
            });

            const data = await res.json();

            if (data.error) {

                lastErr = new Error(data.error.message);

                if (
                    /high demand|temporar|quota|rate|unavailable|deprecated|no longer available/i
                    .test(data.error.message)
                ) {
                    continue;
                }

                throw lastErr;
            }

            const reply =
                data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!reply) {
                throw new Error("Gemini returned an empty response.");
            }

            return reply;

        } catch (error) {

            lastErr = error;
        }
    }

    throw lastErr || new Error("All Gemini models failed.");
}


// ===== 6. ASK GEMINI =====

async function askGemini(promptText) {

    add("J.A.R.V.I.S: Thinking...", "ai");

    try {

        const reply = await callGemini(promptText);

        MEMORY.push({
            role: "user",
            text: promptText
        });

        MEMORY.push({
            role: "model",
            text: reply
        });

        saveMemory();

        chat.lastChild.innerText = "J.A.R.V.I.S: " + reply;

        speak(reply);

    } catch (error) {

        chat.lastChild.innerText =
            "J.A.R.V.I.S: ERROR - " + error.message;
    }
}


// ===== 7. VISION ENGINE =====

if (camBtn && imgInput) {

    camBtn.onclick = () => {
        imgInput.click();
    };

    imgInput.onchange = () => {

        const file = imgInput.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = () => {

            const base64 = reader.result.split(",")[1];

            const question =
                input.value.trim() || "What do you see? Describe briefly.";

            add("YOU: [IMAGE] " + question, "user");

            input.value = "";

            askVision(base64, file.type, question);
        };

        reader.readAsDataURL(file);
    };
}


// ===== 8. IMAGE ANALYSIS =====

async function askVision(base64, mime, question) {

    add("J.A.R.V.I.S: Analyzing image...", "ai");

    let lastErr;

    for (const model of MODELS) {

        try {

            const url =
                "https://generativelanguage.googleapis.com/v1beta/models/" +
                model +
                ":generateContent?key=" +
                API_KEY;

            const res = await fetch(url, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    contents: [{
                        role: "user",

                        parts: [
                            { text: question },

                            {
                                inline_data: {
                                    mime_type: mime,
                                    data: base64
                                }
                            }
                        ]
                    }]
                })
            });

            const data = await res.json();

            if (data.error) {

                lastErr = new Error(data.error.message);

                if (
                    /high demand|temporar|quota|rate|unavailable|deprecated|no longer available/i
                    .test(data.error.message)
                ) {
                    continue;
                }

                throw lastErr;
            }

            const reply =
                data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!reply) {
                throw new Error("Image analysis returned an empty response.");
            }

            chat.lastChild.innerText = "J.A.R.V.I.S: " + reply;

            speak(reply);

            return;

        } catch (error) {

            lastErr = error;
        }
    }

    chat.lastChild.innerText =
        "J.A.R.V.I.S: ERROR - " +
        (lastErr?.message || "Image analysis failed.");
}


// ===== 9. VOICE RECOGNITION =====

const SR =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SR && micBtn) {

    const rec = new SR();

    rec.lang = "en-US";

    rec.onresult = (event) => {

        const text = event.results[0][0].transcript;

        add("YOU: " + text, "user");

        askGemini(text);
    };

    rec.onerror = (event) => {

        add("VOICE ERROR: " + event.error, "ai");
    };

    micBtn.onclick = () => {

        rec.start();

        micBtn.innerText = "LISTENING...";
    };

    rec.onend = () => {

        micBtn.innerText = "MIC";
    };
}


// ===== 10. TEXT TO SPEECH =====

let voices = [];

function loadVoices() {

    voices = speechSynthesis.getVoices();
}

loadVoices();

speechSynthesis.onvoiceschanged = loadVoices;


function speak(text) {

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


// ===== 11. SEND MESSAGE =====

document.getElementById("send").onclick = () => {

    const text = input.value.trim();

    if (!text) return;

    add("YOU: " + text, "user");

    input.value = "";

    askGemini(text);
};


// ===== 12. ENTER KEY SUPPORT =====

input.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        document.getElementById("send").click();
    }
});


// ===== 13. CLEAR MEMORY =====

if (clearBtn) {

    clearBtn.onclick = () => {

        MEMORY = [];

        saveMemory();

        chat.innerHTML = "";

        add("SYSTEM: Memory cleared.", "ai");
    };
}


// ===== 14. CHAT MESSAGE FUNCTION =====

function add(text, type) {

    const div = document.createElement("div");

    div.className = "msg " + type;

    div.innerText = text;

    chat.appendChild(div);

    chat.scrollTop = chat.scrollHeight;
}
