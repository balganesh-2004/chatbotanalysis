import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Conversation from '../src/models/Conversation.js';
import { shingle, minhashSignature } from '../src/services/nlp.js';

dotenv.config();

async function run() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chatbotAnalysisDB';
  await mongoose.connect(mongoUri, { dbName: 'chatbotAnalysisDB' });
  console.log('Connected to MongoDB for backfill');

  const cursor = Conversation.find({
    $or: [
      { similarityHash: { $exists: false } },
      { similarityHash: { $size: 0 } },
      { similarityHash: null }
    ]
  }).cursor();

  let updated = 0;
  for await (const doc of cursor) {
    const sig = minhashSignature(shingle(doc.userQuery || '', 3));
    doc.similarityHash = sig;
    await doc.save();
    updated++;
    if (updated % 50 === 0) console.log(`Backfilled ${updated} docs...`);
  }

  console.log(`Backfill complete: ${updated} documents updated`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('Backfill error:', err);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
