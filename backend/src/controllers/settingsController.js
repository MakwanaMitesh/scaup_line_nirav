const whatsAppService = require('../services/whatsAppService');

// ADMIN: GET /api/admin/settings
exports.getSettings = async (req, res) => {
  try {
    const settings = await whatsAppService.getSettings();
    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
};

// ADMIN: PUT /api/admin/settings
exports.updateSettings = async (req, res) => {
  try {
    const {
      businessName,
      businessLogo,
      businessAddress,
      contactNumber,
      whatsappNumber,
      businessEmail,
      businessWebsite,
      gstNumber,
      legalEntityName,
      defaultGstPercent,
      socialLinks,
      defaultQuotationTerms,
      currency,
      currencySymbol,
      timezone,
      defaultGreeting,
      enquiryTemplate,
      closingNote,
      whatsappTemplates,
      enableCloudApi,
      cloudApiToken,
      cloudApiPhoneNumberId
    } = req.body;

    if (!businessName || !businessName.trim()) {
      return res.status(400).json({ success: false, message: 'Business Name is required' });
    }

    if (!whatsappNumber || !whatsappNumber.trim()) {
      return res.status(400).json({ success: false, message: 'WhatsApp Business Number is required' });
    }

    const updated = await whatsAppService.updateSettings({
      businessName: businessName.trim(),
      businessLogo,
      businessAddress,
      contactNumber,
      whatsappNumber: whatsappNumber.trim(),
      businessEmail,
      businessWebsite,
      gstNumber,
      legalEntityName,
      defaultGstPercent,
      socialLinks,
      defaultQuotationTerms,
      currency,
      currencySymbol,
      timezone,
      defaultGreeting: defaultGreeting ? defaultGreeting.trim() : 'Hello, I would like to enquire about your Designing and Printing Services.',
      enquiryTemplate,
      closingNote: closingNote ? closingNote.trim() : 'Please share the quotation and further process.',
      whatsappTemplates,
      enableCloudApi,
      cloudApiToken,
      cloudApiPhoneNumberId
    });

    return res.json({
      success: true,
      message: 'Business & WhatsApp settings updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    return res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
};

// PUBLIC: GET /api/public/settings
// Publicly exposes business profile & contact numbers without sensitive API tokens
exports.getPublicSettings = async (req, res) => {
  try {
    const settings = await whatsAppService.getSettings();
    return res.json({
      success: true,
      data: {
        businessName: settings.businessName,
        businessLogo: settings.businessLogo,
        businessAddress: settings.businessAddress,
        contactNumber: settings.contactNumber,
        whatsappNumber: settings.whatsappNumber,
        businessEmail: settings.businessEmail,
        businessWebsite: settings.businessWebsite,
        gstNumber: settings.gstNumber,
        legalEntityName: settings.legalEntityName,
        defaultGstPercent: settings.defaultGstPercent,
        socialLinks: settings.socialLinks,
        defaultQuotationTerms: settings.defaultQuotationTerms,
        currency: settings.currency || 'INR',
        currencySymbol: settings.currencySymbol || '₹',
        timezone: settings.timezone || 'Asia/Kolkata',
        defaultGreeting: settings.defaultGreeting,
        closingNote: settings.closingNote
      }
    });
  } catch (error) {
    console.error('Error fetching public settings:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch public settings' });
  }
};
