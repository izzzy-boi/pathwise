const shapes = {
  VIDEO: 'm9 5 11 7-11 7z',
  ARTICLE: 'M5 4h6a3 3 0 0 1 3 3v13a4 4 0 0 0-4-3H5zm14 0h-2a3 3 0 0 0-3 3m0 13a4 4 0 0 1 4-3h1z',
  TASK: 'M9 5H5v16h14V5h-4 M9 3h6v4H9z m0 11 2 2 4-4',
  PROJECT: 'M8 4h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8',
  CHECK: 'm5 12 4 4 10-10',
  FLAME: 'M12 22c-4 0-7-3-7-7 0-3 2-5 4-7 0 3 2 3 2 3 2-3 3-6 2-9 4 3 6 7 6 12 0 5-3 8-7 8z',
  MAP: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15',
  USER: 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21a7 7 0 0 1 14 0',
  HOME: 'm3 11 9-8 9 8v10h-6v-6H9v6H3z',
  SEARCH: 'M15 15l5 5m-3-9a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
  STAR: 'm12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
};
export default function LearningIcon({ type, size = 24, ...props }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d={shapes[type] || shapes.MAP} />
    </svg>
  );
}
