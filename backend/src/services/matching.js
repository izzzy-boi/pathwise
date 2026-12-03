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
  if (positive.length < 2) return [];
  return positive;
}

module.exports = { scoreTracks, pickRecommendations };
