const Document = require('../models/Document');
const Template = require('../models/Template');
const { populateTemplate, generatePDF } = require('../utils/pdfGenerator');
const path = require('path');
const fs = require('fs');

exports.getTemplates = async (req, res) => {
  try {
    const { category } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    const templates = await Template.find(filter).select('-htmlTemplate');
    res.status(200).json({ success: true, templates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTemplateById = async (req, res) => {
  try {
    const template = await Template.findById(req.params.id);
    if (!template || !template.isActive) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }
    res.status(200).json({ success: true, template });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.generateDocument = async (req, res) => {
  try {
    const { templateId, formData } = req.body;
    const template = await Template.findById(templateId);
    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const htmlContent = populateTemplate(template.htmlTemplate, formData);

    const doc = await Document.create({
      userId: req.user.id,
      templateId,
      title: `${template.name} - ${new Date().toLocaleDateString('en-IN')}`,
      formData,
      htmlContent,
      status: 'preview',
    });

    res.status(201).json({
      success: true,
      document: {
        id: doc._id,
        title: doc.title,
        status: doc.status,
        htmlContent,
        price: template.price,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('templateId', 'name category price')
      .populate('lawyerAssigned', 'name email');

    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    if (doc.userId.toString() !== req.user.id && req.user.role === 'user') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUserDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ userId: req.user.id })
      .populate('templateId', 'name category icon')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, documents: docs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.downloadPDF = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    if (doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (doc.status !== 'paid') {
      return res.status(402).json({ success: false, message: 'Payment required to download PDF.' });
    }

    let pdfUrl = doc.pdfUrl;
    if (!pdfUrl) {
      pdfUrl = await generatePDF(doc.htmlContent, doc._id.toString());
      doc.pdfUrl = pdfUrl;
      await doc.save();
    }

    res.status(200).json({ success: true, pdfUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateDocument = async (req, res) => {
  try {
    const { formData } = req.body;
    const doc = await Document.findById(req.params.id).populate('templateId');
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    if (doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // Save version history
    doc.versionHistory.push({ version: doc.version, formData: doc.formData });
    doc.version += 1;
    doc.formData = formData;
    doc.htmlContent = populateTemplate(doc.templateId.htmlTemplate, formData);
    doc.pdfUrl = null;
    doc.status = 'preview';
    await doc.save();

    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    if (doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    // Remove PDF file if exists
    if (doc.pdfUrl) {
      const filePath = path.join(__dirname, '..', doc.pdfUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await doc.deleteOne();
    res.status(200).json({ success: true, message: 'Document deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.requestLawyerReview = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found.' });
    if (doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    doc.status = 'lawyer_review';
    await doc.save();
    res.status(200).json({ success: true, message: 'Lawyer review requested.', document: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
