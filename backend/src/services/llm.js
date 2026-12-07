async function callModel({ system, user, maxTokens = 500, jsonSchema }) {
  const key = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim().replace(/^models\//, '') || 'gemini-3.5-flash-lite';
  if (!key) throw new Error('LLM is not configured.');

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
            generationConfig: {
              maxOutputTokens: maxTokens,
              temperature: 0.2,
              ...(jsonSchema && { responseMimeType: 'application/json', responseJsonSchema: jsonSchema }),
            },
          }),
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        const error = new Error(`Gemini request failed with status ${response.status}.`);
        error.status = response.status;
        throw error;
      }
      const data = await response.json();
      const candidate = data?.candidates?.[0];
      if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
        throw new Error(`Gemini did not finish: ${candidate.finishReason}.`);
      }
      const text = candidate?.content?.parts
        ?.map((part) => part.thought ? '' : part.text)
        .filter((part) => typeof part === 'string')
        .join('');
      if (!text) throw new Error('Gemini returned no text.');
      return text;
    } finally {
      clearTimeout(timeout);
    }
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await requestOnce();
    } catch (error) {
      const retryable = error.name === 'AbortError' || error instanceof TypeError ||
        (error.status >= 500 && error.status <= 599);
      if (!retryable || attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
    }
  }
}

module.exports = { callModel };
