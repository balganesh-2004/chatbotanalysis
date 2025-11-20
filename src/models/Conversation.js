import mongoose from 'mongoose';

const ConversationSchema = new mongoose.Schema({
  sessionId: { type: String, index: true },
  userId: { type: String, index: true },
  userQuery: { type: String, required: true },
  botResponse: { type: String, required: true },
  intent: { type: String, index: true },
  intentConfidence: { type: Number, default: null },
  tags: [{ type: String, index: true }],
  errorType: { type: String, default: null },
  language: { type: String, default: 'en' },
  latencyMs: { type: Number, default: null },
  rating: { type: Number, min: 1, max: 5 },
  meta: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now, index: true },
  similarityHash: { type: [Number], index: false },
  similarityClusterId: { type: String, index: true },
  taxonomyPath: { type: [String], index: true }
}, { versionKey: false });

export default mongoose.model('Conversation', ConversationSchema);
