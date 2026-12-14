// GEMINI MODEL
const MODEL = "gemini-3.8-flash";

async function ask() {

    const API_KEY = document.getElementById("apiKey").value.trim();

    const prompt = document.getElementById("prompt").value;

    const reply = document.getElementById("reply");

    const status = document.getElementById("status");


    // CHECK API KEY

    if (!API_KEY) {
        reply.innerText = "ERROR: Please enter your Gemini API key.";
        return;
    }

    if (!prompt.trim()) {
        reply.innerText = "ERROR: Please enter a message.";
        return;
    }


    reply.innerText = "PROCESSING...";

    status.innerText = "CONNECTING...";


    try {

        const res = await fetch(

            `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,

            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": API_KEY
                },

                body: JSON.stringify({

                    contents: [
                        {
                            parts: [
                                {
                                    text: prompt
                                }
                            ]
                        }
                    ]

                })

            }

        );


        const data = await res.json();


        // CHECK RESPONSE

        if (!res.ok) {

            throw new Error(
                data.error?.message || "API Error: " + res.status
            );

        }


        if (data.candidates && data.candidates[0]) {

            reply.innerText =
                data.candidates[0].content.parts
                .map(part => part.text || "")
                .join("");

            status.innerText = "✓ BRAIN ONLINE";

            status.style.color = "#0f0";

        } else {

            reply.innerText = "ERROR: No response received.";

        }


    } catch (e) {

        reply.innerText = "NETWORK ERROR: " + e.message;

        status.innerText = "CONNECTION FAILED";

        status.style.color = "#f00";

    }

}
