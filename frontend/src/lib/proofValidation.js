import { httpLink } from './links.js';

export function validateProof(type, proof, mode) {
  const value = typeof proof === 'string' ? proof.trim() : '';
  let error = '';
  if (!value) error = 'Add your proof before submitting.';
  else if (value.length > 2000) error = 'Use 2,000 characters or fewer.';
  else if ((type === 'PROJECT' || (type === 'TASK' && mode === 'link')) && !httpLink(value)) {
    error = 'Enter a valid http:// or https:// URL.';
  } else if (type === 'TASK' && mode !== 'link' && (mode === 'note' || !httpLink(value)) && value.length < 30) {
    error = 'Write at least 30 characters.';
  } else if ((type === 'VIDEO' || type === 'ARTICLE') && value.length < 20) {
    error = 'Write at least 20 characters.';
  }
  return { valid: !error, error };
}
