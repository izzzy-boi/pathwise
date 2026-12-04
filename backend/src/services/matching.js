function scoreTracks(keywords, tracks) {
  const wanted = new Set((keywords || []).map((keyword) => String(keyword).toLowerCase()));
  return tracks
    .map((track) => {
      const tags = Array.isArray(track.tags) ? track.tags : [];
      const tagSet = new Set(tags.map((tag) => String(tag).toLowerCase()));
      const score = [...wanted].filter((keyword) => tagSet.has(keyword)).length;
      const matchedKeywords = [...wanted].filter((keyword) => tagSet.has(keyword));
      return { ...track, score, matchedKeywords };
    })
    .sort((a, b) => b.score - a.score || a.id - b.id);
}

function pickRecommendations(scored) {
  const positive = scored.filter((track) => track.score > 0).slice(0, 3);
  return positive;
}

function findAnswerKeywords(answers, vocabulary) {
  const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const statements = answers.flatMap(({ text }) => text.split(/[!?\n]|\.\s|\bbut\b/i))
    .filter((text) => !/\b(?:not|never|dislike|hate|avoid|don['’]t)\b/i.test(text))
    .map(normalize);
  return vocabulary.filter((keyword) => {
    const term = normalize(keyword);
    return term && statements.some((statement) => ` ${statement} `.includes(` ${term} `));
  });
}

module.exports = { scoreTracks, pickRecommendations, findAnswerKeywords };
