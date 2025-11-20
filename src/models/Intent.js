import mongoose from 'mongoose';

const IntentSchema = new mongoose.Schema({
  name: { type: String, unique: true, index: true },
  description: String,
  examples: [String],
  taxonomyPath: [String],
  lastSeenAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false });

export default mongoose.model('Intent', IntentSchema);
