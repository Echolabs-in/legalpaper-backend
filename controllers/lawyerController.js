const Document = require('../models/Document');

exports.getPendingReviews = async (req, res) => {
  try {
    const docs = await Document.find({ status: 'lawyer_review' })
      .populate('userId', 'name email')
      .populate('templateId', 'name category')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, documents: docs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAssignedDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ lawyerAssigned: req.user.id })
      .populate('userId', 'name email')
      .populate('templateId', 'name category')
      .sort({ updatedAt: -1 });
    res.status(200).json({ success: true, documents: docs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.assignDocument = async (req, res) => {
  try {
    const doc = await Document.findByIdAndUpdate(
      req.params.id,
      { lawyerAssigned: req.user.id, status: 'lawyer_review' },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.reviewDocument = async (req, res) => {
  try {
    const { status, lawyerNotes } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }
    const doc = await Document.findByIdAndUpdate(
      req.params.id,
      { status, lawyerNotes, lawyerAssigned: req.user.id },
      { new: true }
    ).populate('userId', 'name email');
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
