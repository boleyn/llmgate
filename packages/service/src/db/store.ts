import { hasMongo, mongoStore } from './mongo';
import { memoryStore } from './memory';
import type { Store } from './types';

export const getStore = (): Store => {
  if (process.env.NODE_ENV === 'test') return memoryStore;
  if (hasMongo()) return mongoStore;
  throw new Error('MONGODB_URI is required. API Key data must be stored in MongoDB.');
};
