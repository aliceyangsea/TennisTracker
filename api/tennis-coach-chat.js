const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";

function buildPrompt(matchContext, messages) {
  const safeMessages = Array.isArray(messages) ? messages : [];
  const lastSix = safeMessages.slice(-6);

  return `
You are a tennis coach AI.
Give specific, practical, match-specific guidance.
Focus on the top 2-3 priorities.
Use the player's match data and notes.
Recommend concrete drills, tactical adjustments, and mindset routines.
Keep the tone encouraging but direct.

MATCH CONTEXT
${JSON.stringify(matchContext, null, 2)}

CHAT HISTORY
${JSON.stringify(lastSix, null, 2)}
`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  if (!OPENAI_API_KEY) {
    res.status(500).json({
      error:
        "Missing OPENAI_API_KEY on the server. Add it to your local environment or Vercel project settings.",
    });
    return;
  }

  try {
    const { messages = [], matchContext = {} } = req.body || {};

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: buildPrompt(matchContext, messages),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      res.status(response.status).json({
        error: data?.error?.message || "OpenAI request failed.",
      });
      return;
    }

    const reply =
      typeof data?.output_text === "string"
        ? data.output_text
        : "I looked at your stats and notes. Start with the biggest leak first, then retest after a few matches.";

    res.status(200).json({ reply });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Unexpected server error.",
    });
  }
}
