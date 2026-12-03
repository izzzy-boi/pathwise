async function callModel({ system, user, maxTokens = 500 }) {
  const key = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!key || !model) throw new Error('LLM is not configured.');

  const requestOnce = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: maxTokens, temperature: 0.2 },
        }),
        signal: controller.signal,
        },
      );
      if (!response.ok) throw new Error(`Gemini request failed with status ${response.status}.`);
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.thought ? '' : part.text)
        .filter((part) => typeof part === 'string')
        .join('');
      if (!text) throw new Error('Gemini returned no text.');
      return text;
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    return await requestOnce();
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) return await requestOnce();
    throw error;
  }
}

module.exports = { callModel };
