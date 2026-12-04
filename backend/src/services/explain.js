const { callModel } = require('./llm');

function fallbackReason(track, keywords) {
  return `You mentioned ${keywords.join(' and ')}, which fit ${track.name}.`;
}

async function explainRecommendations(recommendations, experienceLevel, modelCall = callModel) {
  const system = 'Return strict JSON only. Explain each recommendation in 1 or 2 sentences of at most 40 words. Use only the supplied matched keywords. Speak to the student as "You". Do not include links or mention salary, pay, or job outcomes.';
  const tracks = recommendations.map(({ id, name, description, matchedKeywords }) => ({ id, name, description, matchedKeywords }));
  const user = JSON.stringify({ experienceLevel, tracks });
  const properties = Object.fromEntries(tracks.map(({ id }) => [id, { type: 'string' }]));
  let reasons = {};

  try {
    const text = await modelCall({ system, user, maxTokens: 1024,
      jsonSchema: { type: 'object', properties, required: Object.keys(properties) } });
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    reasons = JSON.parse(cleaned) || {};
  } catch {
    reasons = {};
  }

  return recommendations.map((item) => {
    const sentence = typeof reasons[String(item.id)] === 'string' ? reasons[String(item.id)].trim() : '';
    const wordCount = sentence ? sentence.split(/\s+/).length : 999;
    const sentenceCount = sentence ? sentence.split(/[.!?]+/).filter(Boolean).length : 0;
    const containsMatchedKeyword = item.matchedKeywords.some((keyword) =>
      sentence.toLowerCase().includes(keyword.toLowerCase()),
    );
    const hasDisallowedContent = /https?:\/\/|www\.|\b(salar(?:y|ies)|pay|jobs?|employment|guarantee|promise)\b/i.test(sentence);
    const valid = sentence && wordCount <= 40 && sentenceCount <= 2 &&
      sentenceCount >= 1 && /^You\b/i.test(sentence) && containsMatchedKeyword && !hasDisallowedContent;
    return { ...item, reason: valid ? sentence : fallbackReason(item, item.matchedKeywords) };
  });
}

module.exports = { explainRecommendations, fallbackReason };
