
const chat = document.getElementById('chat');
const input = document.getElementById('msg');

const MODEL = "gemini-3.8-flash";

const API_URL =
`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Load saved API key
let API_KEY = localStorage.getItem("jarvis_api_key") || "";

// Ask for key only if not already saved
if (!API_KEY) {
    API_KEY = prompt("Enter your Gemini API Key:");

    if (API_KEY && API_KEY.trim()) {
        API_KEY = API_KEY.trim();
        localStorage.setItem("jarvis_api_key", API_KEY);
    } else {
        API_KEY = "";
    }
}

document.getElementById('send').onclick = async () => {

    const t = input.value.trim();

    if (!t) return;

    if (!API_KEY) {
        add("J.A.R.V.I.S: API key missing. Reload the page to enter it.", "ai");
        return;
    }

    add('YOU: ' + t, 'user');

    input.value = '';

    const loading = add('J.A.R.V.I.S: Processing...', 'ai');

    try {

        const res = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": API_KEY
            },

            body: JSON.stringify({
                contents: [{
                    parts: [{ text: t }]
                }]
            })

        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(
                data.error?.message || "API Error: " + res.status
            );
        }

        const answer = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("")
            .trim();

        if (!answer) {
            throw new Error("No response received from Gemini.");
        }

        loading.innerText = 'J.A.R.V.I.S: ' + answer;

    } catch (error) {

        loading.innerText =
            'J.A.R.V.I.S: ERROR - ' + error.message;

    }

};

function add(text, who) {

    const d = document.createElement('div');

    d.className = 'msg ' + who;

    d.innerText = text;

    chat.appendChild(d);

    chat.scrollTop = chat.scrollHeight;

    return d;
}
