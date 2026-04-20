const express = require('express');
const router = express.Router();
const {
  getTemplates,
  getTemplateById,
  generateDocument,
  getDocument,
  getUserDocuments,
  downloadPDF,
  updateDocument,
  deleteDocument,
  requestLawyerReview,
} = require('../controllers/documentController');
const { protect } = require('../middleware/auth');

router.get('/templates', getTemplates);
router.get('/templates/:id', getTemplateById);

router.use(protect);
router.post('/generate', generateDocument);
router.get('/my', getUserDocuments);
router.get('/:id', getDocument);
router.put('/:id', updateDocument);
router.delete('/:id', deleteDocument);
router.get('/:id/download', downloadPDF);
router.post('/:id/lawyer-review', requestLawyerReview);

module.exports = router;
