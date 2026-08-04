import { HfInference } from '@huggingface/inference';

// Initialize the Hugging Face Inference client with the token from Vite environment variables
const hf = new HfInference(import.meta.env.VITE_HF_TOKEN);

/**
 * Gets the semantic embedding vector for a given string of text.
 * Uses the sentence-transformers/all-MiniLM-L6-v2 model on Hugging Face.
 *
 * @param {string} text - The input string to embed.
 * @returns {Promise<number[]>} The resulting 1D vector array.
 */
export async function getEmbedding(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Input text must be a string');
  }

  const response = await hf.featureExtraction({
    model: 'sentence-transformers/all-MiniLM-L6-v2',
    inputs: text,
  });

  // Automatically flatten nested array shapes (e.g., [[...] or [[[...] to a 1D number array)
  let embedding = response;
  while (Array.isArray(embedding) && embedding.length > 0 && Array.isArray(embedding[0])) {
    embedding = embedding[0];
  }

  // Ensure we have a valid flat array of numbers
  if (!Array.isArray(embedding) || embedding.some(val => typeof val !== 'number')) {
    throw new Error('Hugging Face feature extraction did not return a valid 1D vector of numbers.');
  }

  return embedding;
}

/**
 * Computes the cosine similarity score (between 0 and 1) between two vector arrays.
 * Clamps negative similarity scores to 0 to satisfy the [0, 1] range constraint.
 *
 * @param {number[]} vecA - The first vector.
 * @param {number[]} vecB - The second vector.
 * @returns {number} The cosine similarity score clamped between 0 and 1.
 */
export function calculateCosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB)) {
    throw new TypeError('Both arguments must be arrays of numbers');
  }

  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const valA = vecA[i];
    const valB = vecB[i];
    
    dotProduct += valA * valB;
    normA += valA * valA;
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) {
    return 0; // Division-by-zero protection for zero-magnitude vectors
  }

  const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));

  // Clamp the similarity to be strictly between 0 and 1 as requested
  return Math.max(0, Math.min(1, similarity));
}

/**
 * Calculates 3D coordinates for shabad text based on semantic similarity across multiple dimensions.
 * Compares shabad text against meaning, emotion, and topic anchors to create a multi-dimensional score.
 *
 * @param {string[]} shabadLinesArray - Array of shabad lines to analyze.
 * @param {string} comparativeText - The reference text to compare meaning against.
 * @returns {Promise<{x: number, y: number, z: number}>} 3D coordinate object with similarity scores.
 */
export async function calculateShabad3DCoordinates(shabadLinesArray, comparativeText) {
  // Join shabad lines into a single string
  const shabadText = shabadLinesArray.join(' ');
  
  // Define internal anchor constants for emotion and topic dimensions
  const emotionAnchor = 'intense divine love, emotional longing, deep tranquility, spiritual surrender';
  const topicAnchor = 'cosmic creation, daily mindfulness, detachment from illusion, eternal truth';

  // Generate embeddings for all four items
  const [shabadEmbedding, comparativeEmbedding, emotionEmbedding, topicEmbedding] = await Promise.all([
    getEmbedding(shabadText),
    getEmbedding(comparativeText),
    getEmbedding(emotionAnchor),
    getEmbedding(topicAnchor)
  ]);

  // Calculate three separate similarity scores
  const meaningScore = calculateCosineSimilarity(shabadEmbedding, comparativeEmbedding);
  const emotionScore = calculateCosineSimilarity(shabadEmbedding, emotionEmbedding);
  const topicScore = calculateCosineSimilarity(shabadEmbedding, topicEmbedding);

  // Return unified object for 3D coordinate plane
  return { x: meaningScore, y: emotionScore, z: topicScore };
}
