const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const enquiryController = require('../controllers/enquiryController');
const settingsController = require('../controllers/settingsController');
const siteContentController = require('../controllers/siteContentController');
const upload = require('../middleware/upload');

// Business Settings & WhatsApp Profile
router.get('/settings', settingsController.getPublicSettings);
router.get('/public/settings', settingsController.getPublicSettings);

// Editable website content (Home page, footer call-to-action)
router.get('/content/:key', siteContentController.getPublicContent);

// Categories
router.get('/categories', categoryController.getPublicCategories);
router.get('/categories/:slug', categoryController.getCategoryBySlug);

// Enquiry submission (WhatsApp direct link generation & PostgreSQL persistence)
router.post('/enquiries/submit', enquiryController.submitPublicEnquiry);
router.post('/contact', enquiryController.submitContactMessage);
router.get('/enquiries/track/:enquiryNumber', enquiryController.getPublicEnquiryByNumber);

// Upload endpoint for reference artwork & design assets
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  return res.json({
    success: true,
    fileUrl,
    filename: req.file.originalname,
    size: req.file.size
  });
});

module.exports = router;
