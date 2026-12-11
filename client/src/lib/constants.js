// Keep in sync with server/src/services/prompts.js and server/src/services/github.js.
export const DOC_TYPES = [
  { id: 'readme', label: 'README', filename: 'README.md' },
  { id: 'api_reference', label: 'API Reference', filename: 'API_REFERENCE.md' },
  { id: 'setup_guide', label: 'Setup Guide', filename: 'SETUP.md' },
  { id: 'architecture', label: 'Architecture', filename: 'ARCHITECTURE.md' },
];

export const docType = (id) => DOC_TYPES.find((t) => t.id === id);

export const DETAIL_LEVELS = [
  { id: 'brief', label: 'Brief' },
  { id: 'standard', label: 'Standard' },
  { id: 'comprehensive', label: 'Comprehensive' },
];

export const AUDIENCES = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'experienced', label: 'Experienced' },
];

export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'go', label: 'Go' },
  { id: 'ruby', label: 'Ruby' },
  { id: 'php', label: 'PHP' },
  { id: 'csharp', label: 'C#' },
  { id: 'rust', label: 'Rust' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'swift', label: 'Swift' },
  { id: 'sql', label: 'SQL' },
  { id: 'shell', label: 'Shell' },
];

export const LIMITS = { maxFiles: 80, maxTotalBytes: 230 * 1024 };

export const formatKB = (bytes) => `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;

export function timeAgo(date) {
  const seconds = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value} ${unit}${value > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}
