const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Template',
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    formData: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    pdfUrl: {
      type: String,
      default: null,
    },
    htmlContent: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['draft', 'preview', 'paid', 'lawyer_review', 'approved', 'rejected'],
      default: 'draft',
    },
    lawyerAssigned: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lawyerNotes: {
      type: String,
      default: null,
    },
    version: {
      type: Number,
      default: 1,
    },
    versionHistory: [
      {
        version: Number,
        formData: mongoose.Schema.Types.Mixed,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
