import mongoose from 'mongoose';

/** A student's request to join live Online Classes (submitted from the website form). */
const onlineClassRegistrationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    accountEmail: { type: String, default: '', trim: true },
    fullName: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true, index: true },
    email: { type: String, default: '', trim: true, index: true },
    city: { type: String, default: '', trim: true },
    preferredProgram: { type: String, default: '', trim: true },
    netAttempt: { type: String, default: '', trim: true },
    subjects: { type: [String], default: [] },
    fscGroup: { type: String, enum: ['pre-engineering', 'pre-medical'], required: true },
    fscPart: { type: String, enum: ['part-1', 'part-2'], required: true },
    appearedInNetBefore: { type: Boolean, default: false },
    previousNet: { type: String, default: '', trim: true },
    previousNetYear: { type: String, default: '', trim: true },
    previousNetScore: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['new', 'contacted', 'enrolled', 'not_interested'],
      default: 'new',
      index: true,
    },
    adminNote: { type: String, default: '', trim: true },
    source: { type: String, default: 'web' },
    adminEmailsSent: { type: Number, default: 0 },
    studentEmailSent: { type: Boolean, default: false },
  },
  { timestamps: true },
);

onlineClassRegistrationSchema.index({ createdAt: -1 });

export const OnlineClassRegistrationModel =
  mongoose.models.OnlineClassRegistration
  || mongoose.model('OnlineClassRegistration', onlineClassRegistrationSchema);
