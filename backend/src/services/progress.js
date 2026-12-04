const WEIGHTS = Object.freeze({
  VIDEO: 1,
  ARTICLE: 1,
  TASK: 2,
  PROJECT: 5,
});

function calculateProgress(resources, completedIds) {
  const active = (resources || []).filter((resource) => resource.isActive !== false);
  const completed = new Set((completedIds || []).map(String));
  const activeIds = new Set(active.map((resource) => String(resource.id)));

  let completedWeight = 0;
  let totalWeight = 0;
  let completedCount = 0;

  for (const resource of active) {
    const weight = Number.isInteger(resource.weight) && resource.weight >= 0
      ? resource.weight
      : WEIGHTS[resource.type];
    totalWeight += weight || 0;

    if (completed.has(String(resource.id)) && activeIds.has(String(resource.id))) {
      completedWeight += weight || 0;
      completedCount += 1;
    }
  }

  if (totalWeight === 0) {
    return { completedWeight: 0, totalWeight: 0, percent: 0, completedCount: 0, totalCount: active.length };
  }

  const rawPercent = completedWeight / totalWeight * 100;
  // Floor incomplete tracks so rounding never shows 100% unless the work is truly complete.
  let percent = completedWeight < totalWeight ? Math.floor(rawPercent) : Math.round(rawPercent);
  percent = Math.max(0, Math.min(100, percent));

  return {
    completedWeight,
    totalWeight,
    percent,
    completedCount,
    totalCount: active.length,
  };
}

function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateProof(type, proof) {
  if (typeof proof !== 'string') {
    return { valid: false, error: 'Proof must be text.' };
  }

  const trimmed = proof.trim();
  if (!trimmed) return { valid: false, error: 'Proof is required.' };
  if (trimmed.length > 2000) return { valid: false, error: 'Proof must be 2000 characters or fewer.' };

  if (type === 'VIDEO' || type === 'ARTICLE') {
    if (trimmed.length < 20) {
      return { valid: false, error: 'Please write at least 20 characters describing what you learned.' };
    }
  } else if (type === 'TASK') {
    if (!isHttpUrl(trimmed) && trimmed.length < 30) {
      return { valid: false, error: 'Add a valid http(s) link or a note of at least 30 characters.' };
    }
  } else if (type === 'PROJECT') {
    if (!isHttpUrl(trimmed)) {
      return { valid: false, error: 'Project proof must be a valid http:// or https:// URL.' };
    }
  } else {
    return { valid: false, error: 'This step has an unsupported resource type.' };
  }

  return { valid: true, proof: trimmed };
}

module.exports = { WEIGHTS, calculateProgress, isHttpUrl, validateProof };
