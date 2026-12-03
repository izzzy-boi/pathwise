export const careerTracks = [
  { id: 'frontend', name: 'Frontend', color: '#FF6F59' },
  { id: 'backend', name: 'Backend', color: '#35D0C0' },
  { id: 'mobile', name: 'Mobile', color: '#9B8CFF' },
  { id: 'qa', name: 'QA', color: '#FFB020' },
  { id: 'devops', name: 'DevOps', color: '#4DA3FF' },
];

export function getTrackStyle(name) {
  const firstWord = name.trim().toLowerCase().split(/\s+/)[0];
  return careerTracks.find((track) => track.id === firstWord);
}
