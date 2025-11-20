// src/services/nlp.js
import crypto from 'crypto';

export function normalize(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ngrams(tokens, k) {
  const grams = [];
  for (let i = 0; i <= tokens.length - k; i++) {
    grams.push(tokens.slice(i, i + k).join(' '));
  }
  return grams;
}

// Slightly smarter shingles: bigrams for very short inputs
export function shingle(text, k = 3) {
  const tokens = normalize(text).split(' ').filter(Boolean);
  const dynK = tokens.length < 5 ? 2 : k;
  if (tokens.length < dynK) return [tokens.join(' ')].filter(Boolean);
  return ngrams(tokens, dynK);
}

export function minhashSignature(shingles, numHashes = 64) {
  if (!shingles || !shingles.length) {
    return Array(numHashes).fill(Number.MAX_SAFE_INTEGER);
  }
  const hashes = [];
  for (let i = 0; i < numHashes; i++) {
    const seed = `seed_${i}`;
    let min = Number.MAX_SAFE_INTEGER;
    for (const s of shingles) {
      const h = crypto.createHash('sha256').update(seed + s).digest('hex');
      const val = parseInt(h.slice(0, 8), 16);
      if (val < min) min = val;
    }
    hashes.push(min);
  }
  return hashes;
}
