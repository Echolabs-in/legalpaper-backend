const express = require('express');
const router = express.Router();
const {
  getPendingReviews,
  getAssignedDocuments,
  assignDocument,
  reviewDocument,
} = require('../controllers/lawyerController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/adminAuth');

router.use(protect, authorize('lawyer', 'admin'));

router.get('/pending', getPendingReviews);
router.get('/assigned', getAssignedDocuments);
router.post('/:id/assign', assignDocument);
router.put('/:id/review', reviewDocument);

module.exports = router;
