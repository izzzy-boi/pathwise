export const careerTracks = [
  { id: 'frontend', name: 'Frontend', color: '#FF6F59' },
  { id: 'backend', name: 'Backend', color: '#35D0C0' },
  { id: 'mobile', name: 'Mobile', color: '#9B8CFF' },
  { id: 'qa', name: 'QA', color: '#FFB020' },
  { id: 'devops', name: 'DevOps', color: '#4DA3FF' },
  { id: 'machine', name: 'Machine', color: '#B56EFF' },
  { id: 'generative', name: 'Generative', color: '#F06292' },
  { id: 'data', name: 'Data', color: '#29B6F6' },
  { id: 'cybersecurity', name: 'Cybersecurity', color: '#EF5350' },
  { id: 'system', name: 'System', color: '#26A69A' },
  { id: 'ui/ux', name: 'UI/UX', color: '#AB47BC' },
  { id: 'game', name: 'Game', color: '#66BB6A' },
  { id: 'embedded', name: 'Embedded', color: '#78909C' },
  { id: 'blockchain', name: 'Blockchain', color: '#FFA726' },
  { id: 'full-stack', name: 'Full-Stack', color: '#5C6BC0' },
  { id: 'site', name: 'Site', color: '#26C6DA' },
];

const fallbackTrackStyle = { id: 'other', name: 'Other', color: '#64748B' };

export function getTrackStyle(name) {
  if (typeof name !== 'string' || !name.trim()) return fallbackTrackStyle;
  const firstWord = name.trim().toLowerCase().split(/\s+/)[0];
  return careerTracks.find((track) => track.id === firstWord) || fallbackTrackStyle;
}
