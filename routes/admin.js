const express = require('express');
const router = express.Router();
const {
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getAllTemplates,
  getAllUsers,
  updateUserRole,
  getDashboardStats,
  getAllPayments,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/adminAuth');

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/templates', getAllTemplates);
router.post('/templates', createTemplate);
router.put('/templates/:id', updateTemplate);
router.delete('/templates/:id', deleteTemplate);
router.get('/users', getAllUsers);
router.put('/users/:id', updateUserRole);
router.get('/payments', getAllPayments);

module.exports = router;
