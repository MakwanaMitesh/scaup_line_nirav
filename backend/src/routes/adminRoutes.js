const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const categoryController = require('../controllers/categoryController');
const enquiryController = require('../controllers/enquiryController');
const customerController = require('../controllers/customerController');
const quotationController = require('../controllers/quotationController');
const designController = require('../controllers/designController');
const productionController = require('../controllers/productionController');
const logisticsController = require('../controllers/logisticsController');
const operationController = require('../controllers/operationController');
const dashboardController = require('../controllers/dashboardController');
const imageController = require('../controllers/imageController');
const formBuilderController = require('../controllers/formBuilderController');
const settingsController = require('../controllers/settingsController');
const siteContentController = require('../controllers/siteContentController');
const reportController = require('../controllers/reportController');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Admin Auth
router.post('/auth/login', authController.login);
router.get('/auth/me', requireAdmin, authController.getMe);

// Dashboard Analytics API
router.get('/dashboard/stats', requireAdmin, dashboardController.getDashboardStats);

// Executive Reports & Analytics (Step 16)
router.get('/reports/executive', requireAdmin, reportController.getExecutiveReport);
router.get('/reports/monthly', requireAdmin, reportController.getMonthlyReport);

// Category Management
router.get('/categories', requireAdmin, categoryController.getAdminCategories);
router.get('/categories/:id', requireAdmin, categoryController.getAdminCategoryById);
router.post('/categories', requireAdmin, categoryController.createCategory);
router.post('/categories/validate-slug', requireAdmin, categoryController.validateSlug);
router.put('/categories/:id', requireAdmin, categoryController.updateCategory);
router.patch('/categories/:id/status', requireAdmin, categoryController.toggleCategoryStatus);
router.delete('/categories/:id', requireAdmin, categoryController.deleteCategory);
router.post('/categories/:id/fields', requireAdmin, categoryController.saveCategoryFields);

// Dynamic Form Builder (Step 08)
router.get('/form-builder/categories', requireAdmin, formBuilderController.getCategoriesWithFormStats);
router.get('/form-builder/categories/:categoryId/fields', requireAdmin, formBuilderController.getCategoryFields);
router.post('/form-builder/categories/:categoryId/fields', requireAdmin, formBuilderController.createField);
router.put('/form-builder/fields/:fieldId', requireAdmin, formBuilderController.updateField);
router.post('/form-builder/fields/:fieldId/duplicate', requireAdmin, formBuilderController.duplicateField);
router.patch('/form-builder/fields/:fieldId/toggle-status', requireAdmin, formBuilderController.toggleFieldStatus);
router.delete('/form-builder/fields/:fieldId', requireAdmin, formBuilderController.deleteField);
router.post('/form-builder/categories/:categoryId/reorder', requireAdmin, formBuilderController.reorderFields);
router.post('/form-builder/categories/:categoryId/preset', requireAdmin, formBuilderController.applyPreset);

// Category Image Gallery Management (Step 07)
router.get('/categories/:id/images', requireAdmin, imageController.getCategoryImages);
router.post('/categories/:id/images/upload', requireAdmin, upload.array('images', 10), imageController.uploadCategoryImages);
router.post('/categories/:id/images/reorder', requireAdmin, imageController.reorderCategoryImages);
router.put('/categories/images/:imageId', requireAdmin, imageController.updateCategoryImage);
router.post('/categories/images/:imageId/replace', requireAdmin, upload.single('image'), imageController.replaceCategoryImage);
router.delete('/categories/images/:imageId', requireAdmin, imageController.deleteCategoryImage);

// Customer Management (Step 11)
router.get('/customers', requireAdmin, customerController.getAdminCustomers);
router.get('/customers/:id', requireAdmin, customerController.getAdminCustomerById);
router.put('/customers/:id', requireAdmin, customerController.updateCustomer);
router.post('/customers/:id/notes', requireAdmin, customerController.addCustomerCommunicationNote);

// Enquiry & Order Management (Step 11)
router.get('/enquiries', requireAdmin, enquiryController.getAdminEnquiries);
router.get('/enquiries/:id', requireAdmin, enquiryController.getAdminEnquiryById);
router.patch('/enquiries/:id/status', requireAdmin, enquiryController.updateEnquiryStatus);
router.post('/enquiries/:id/notes', requireAdmin, enquiryController.addEnquiryInternalNote);

// Quotation Management (Step 12)
router.get('/quotations', requireAdmin, quotationController.getQuotations);
router.get('/quotations/:id', requireAdmin, quotationController.getQuotationById);
router.post('/quotations', requireAdmin, quotationController.createQuotation);
router.put('/quotations/:id', requireAdmin, quotationController.updateQuotation);
router.patch('/quotations/:id/status', requireAdmin, quotationController.updateQuotationStatus);
router.post('/quotations/:id/convert-to-order', requireAdmin, quotationController.convertQuotationToOrder);
router.get('/quotations/:id/pdf', requireAdmin, quotationController.downloadQuotationPDF);

// Design Management & Artwork Approval (Step 13)
router.get('/designs', requireAdmin, designController.getOrdersRequiringDesign);
router.get('/designs/:enquiryId', requireAdmin, designController.getEnquiryDesignHistory);
router.post('/designs/:enquiryId/revisions', requireAdmin, designController.uploadDesignRevision);
router.post('/designs/:revisionId/share-whatsapp', requireAdmin, designController.shareDesignWhatsApp);
router.post('/designs/:revisionId/feedback', requireAdmin, designController.recordCustomerFeedback);
router.post('/designs/:revisionId/approve', requireAdmin, designController.recordDesignApproval);
router.post('/designs/:revisionId/reject', requireAdmin, designController.recordDesignRejection);

// Production Printing & Quality Check (Step 14)
router.get('/production/printing', requireAdmin, productionController.getPrintingJobs);
router.get('/production/printing/:enquiryId', requireAdmin, productionController.getPrintJobById);
router.put('/production/printing/:enquiryId/assign', requireAdmin, productionController.assignPrintJob);
router.patch('/production/printing/:enquiryId/status', requireAdmin, productionController.updatePrintStatus);
router.get('/production/quality', requireAdmin, productionController.getQualityChecks);
router.post('/production/quality/:enquiryId/inspect', requireAdmin, productionController.recordQualityInspection);

// Packaging & Courier Logistics (Step 15)
router.get('/logistics/packaging', requireAdmin, logisticsController.getPackagingOrders);
router.get('/logistics/packaging/:enquiryId', requireAdmin, logisticsController.getPackagingById);
router.post('/logistics/packaging/:enquiryId/start', requireAdmin, logisticsController.startPackaging);
router.post('/logistics/packaging/:enquiryId/complete', requireAdmin, logisticsController.completePackaging);
router.post('/logistics/packaging/:enquiryId/photos', requireAdmin, logisticsController.uploadPackagingPhotos);

router.get('/logistics/courier', requireAdmin, logisticsController.getCourierShipments);
router.get('/logistics/courier/:enquiryId', requireAdmin, logisticsController.getCourierById);
router.post('/logistics/courier/:enquiryId/book', requireAdmin, logisticsController.bookShipment);
router.patch('/logistics/courier/:enquiryId/status', requireAdmin, logisticsController.updateShipmentStatus);
router.post('/logistics/courier/:enquiryId/confirm-delivery', requireAdmin, logisticsController.confirmDelivery);
router.get('/logistics/courier/:enquiryId/whatsapp/:templateType', requireAdmin, logisticsController.getWhatsAppMessage);

// Operations: Revisions, Printing, QC, Packaging, Courier
router.post('/payments', requireAdmin, operationController.recordPayment);
router.post('/revisions', requireAdmin, operationController.addDesignRevision);
router.patch('/revisions/:revisionId/approve', requireAdmin, operationController.approveDesignRevision);
router.put('/printing/:enquiryId', requireAdmin, operationController.updatePrintJob);
router.put('/qc/:enquiryId', requireAdmin, operationController.recordQualityCheck);
router.put('/packaging/:enquiryId', requireAdmin, operationController.updatePackaging);
router.put('/courier/:enquiryId', requireAdmin, operationController.updateCourierDelivery);

// Settings Management (Step 10: WhatsApp & Business Profile)
router.get('/settings', requireAdmin, settingsController.getSettings);
router.put('/settings', requireAdmin, settingsController.updateSettings);

// Website content (CMS)
router.get('/content/:key', requireAdmin, siteContentController.getContent);
router.put('/content/:key', requireAdmin, siteContentController.updateContent);

// Admin file upload
router.post('/upload', requireAdmin, upload.single('file'), (req, res) => {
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
