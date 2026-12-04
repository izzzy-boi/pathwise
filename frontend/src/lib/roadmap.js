import { api } from './api';

export const stepLabels = { VIDEO: 'Video', ARTICLE: 'Article', TASK: 'Task', PROJECT: 'Project' };
export const levelLabels = { BEGINNER: 'Beginner', INTERMEDIATE: 'Intermediate', ADVANCED: 'Advanced' };

export function httpLink(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

export function loadRoadmap(id) {
  return api.get(`/tracks/${id}/steps`);
}
export function completeStep(trackId, stepId, proof) {
  return api.post(`/tracks/${trackId}/steps/${stepId}/complete`, { proof });
}

export function applyCompletion(roadmap, result) {
  const { resourceId, proof, completedAt } = result.completion;
  let assigned = false;
  const steps = roadmap.steps.map((step) => {
    if (step.id === resourceId) return { ...step, proof, completedAt, completed: true, isNext: false };
    const isNext = !step.completed && !assigned;
    assigned ||= isNext;
    return { ...step, isNext };
  });
  return { ...roadmap, steps, progress: result.progress };
}

export function studyActivity(steps, now = new Date()) {
  const dates = new Set(steps.filter((step) => step.completedAt).map((step) => {
    const date = new Date(step.completedAt);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  }));
  const day = 86_400_000;
  let cursor = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (!dates.has(cursor)) cursor -= day;
  let streak = 0;
  while (dates.has(cursor)) { streak += 1; cursor -= day; }
  return streak;
}

export const widerRoadmaps = {
  frontend: ['frontend', 'Start with the browser. Move from accessible pages and layout to interactive interfaces and app tooling.'],
  backend: ['backend', 'Learn how requests, data, and services fit together, then add reliability and deployment skills.'],
  mobile: ['react-native', 'Build layouts that work on a phone, then explore navigation, device capabilities, and app delivery.'],
  qa: ['qa', 'Learn to plan tests, investigate failures, and automate the checks a team repeats most often.'],
  devops: ['devops', 'Work from the shell and networking toward automated delivery, monitoring, and reliable infrastructure.'],
  machine: ['ai-data-scientist', 'Build a grounding in data, model evaluation, and putting models to work.'],
  generative: ['ai-engineer', 'Explore how applications use models, retrieve information, and evaluate model outputs.'],
  data: ['data-analyst', 'Collect and clean data, then use analysis and visualizations to answer useful questions.'],
  cybersecurity: ['cyber-security', 'Explore how to protect accounts, networks, and software systems.'],
  system: ['system-design', 'Learn how to make tradeoffs when services need to handle more traffic and data.'],
};
