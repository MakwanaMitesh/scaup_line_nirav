const prisma = require('../config/db');

// Helper to sanitize machine field key
function sanitizeFieldKey(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^_+|_+$)/g, '');
}

// 1. GET /api/admin/form-builder/categories
// Returns all active categories with field counts
exports.getCategoriesWithFormStats = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isDeleted: false },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        tagline: true,
        coverImage: true,
        isActive: true,
        _count: {
          select: {
            formFields: {
              where: { isDeleted: false }
            }
          }
        }
      }
    });

    // Also get active field count per category
    const activeFieldCounts = await prisma.categoryFormField.groupBy({
      by: ['categoryId'],
      where: {
        isDeleted: false,
        isActive: true
      },
      _count: { id: true }
    });

    const activeMap = {};
    activeFieldCounts.forEach(item => {
      activeMap[item.categoryId] = item._count.id;
    });

    const enriched = categories.map(cat => ({
      ...cat,
      totalFields: cat._count.formFields,
      activeFields: activeMap[cat.id] || 0
    }));

    return res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('Error fetching form builder categories:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

// 2. GET /api/admin/form-builder/categories/:categoryId/fields
// Returns all non-deleted fields for a category
exports.getCategoryFields = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, name: true, slug: true, tagline: true, coverImage: true, isActive: true }
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const fields = await prisma.categoryFormField.findMany({
      where: {
        categoryId,
        isDeleted: false
      },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({
      success: true,
      category,
      data: fields
    });
  } catch (error) {
    console.error('Error fetching category fields:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch fields' });
  }
};

// 3. POST /api/admin/form-builder/categories/:categoryId/fields
// Creates a new field
exports.createField = async (req, res) => {
  try {
    const { categoryId } = req.params;
    let {
      label,
      fieldName,
      fieldType = 'TEXT',
      placeholder,
      defaultValue,
      options,
      isRequired = false,
      helpText,
      minVal,
      maxVal,
      minLen,
      maxLen,
      isActive = true
    } = req.body;

    if (!label || !label.trim()) {
      return res.status(400).json({ success: false, message: 'Field label is required' });
    }

    // Generate or clean fieldName
    let baseKey = fieldName && fieldName.trim() ? sanitizeFieldKey(fieldName) : sanitizeFieldKey(label);
    if (!baseKey) baseKey = 'field_' + Date.now().toString(36);

    // Ensure fieldName is unique within this category among non-deleted fields
    let uniqueKey = baseKey;
    let counter = 1;
    while (true) {
      const existing = await prisma.categoryFormField.findFirst({
        where: {
          categoryId,
          fieldName: uniqueKey,
          isDeleted: false
        }
      });
      if (!existing) break;
      uniqueKey = `${baseKey}_${counter}`;
      counter++;
    }

    // Determine highest current sortOrder
    const lastField = await prisma.categoryFormField.findFirst({
      where: { categoryId, isDeleted: false },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true }
    });
    const nextSortOrder = lastField ? lastField.sortOrder + 1 : 1;

    // Normalize options if passed
    let parsedOptions = null;
    if (['SELECT', 'MULTI_SELECT', 'RADIO', 'CHECKBOX'].includes(fieldType)) {
      if (Array.isArray(options)) {
        parsedOptions = options.map(opt => typeof opt === 'string' ? opt.trim() : opt).filter(Boolean);
      } else if (typeof options === 'string') {
        parsedOptions = options.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    const newField = await prisma.categoryFormField.create({
      data: {
        categoryId,
        fieldName: uniqueKey,
        label: label.trim(),
        fieldType,
        placeholder: placeholder ? placeholder.trim() : null,
        defaultValue: defaultValue !== undefined && defaultValue !== null ? String(defaultValue).trim() : null,
        options: parsedOptions,
        isRequired: Boolean(isRequired),
        helpText: helpText ? helpText.trim() : null,
        minVal: minVal !== null && minVal !== undefined && minVal !== '' ? parseFloat(minVal) : null,
        maxVal: maxVal !== null && maxVal !== undefined && maxVal !== '' ? parseFloat(maxVal) : null,
        minLen: minLen !== null && minLen !== undefined && minLen !== '' ? parseInt(minLen, 10) : null,
        maxLen: maxLen !== null && maxLen !== undefined && maxLen !== '' ? parseInt(maxLen, 10) : null,
        sortOrder: nextSortOrder,
        isActive: Boolean(isActive),
        isDeleted: false
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Field created successfully',
      data: newField
    });
  } catch (error) {
    console.error('Error creating field:', error);
    return res.status(500).json({ success: false, message: 'Failed to create field' });
  }
};

// 4. PUT /api/admin/form-builder/fields/:fieldId
// Update an existing field
exports.updateField = async (req, res) => {
  try {
    const { fieldId } = req.params;
    const {
      label,
      fieldName,
      fieldType,
      placeholder,
      defaultValue,
      options,
      isRequired,
      helpText,
      minVal,
      maxVal,
      minLen,
      maxLen,
      isActive,
      sortOrder
    } = req.body;

    const existingField = await prisma.categoryFormField.findUnique({
      where: { id: fieldId }
    });

    if (!existingField) {
      return res.status(404).json({ success: false, message: 'Field not found' });
    }

    // Check unique fieldName if provided and different
    let targetKey = existingField.fieldName;
    if (fieldName && fieldName.trim()) {
      const sanitized = sanitizeFieldKey(fieldName);
      if (sanitized !== existingField.fieldName) {
        const duplicate = await prisma.categoryFormField.findFirst({
          where: {
            categoryId: existingField.categoryId,
            fieldName: sanitized,
            id: { not: fieldId },
            isDeleted: false
          }
        });
        if (duplicate) {
          return res.status(400).json({
            success: false,
            message: `A field with key "${sanitized}" already exists in this category.`
          });
        }
        targetKey = sanitized;
      }
    }

    // Parse options
    let parsedOptions = existingField.options;
    if (options !== undefined) {
      if (Array.isArray(options)) {
        parsedOptions = options.map(opt => typeof opt === 'string' ? opt.trim() : opt).filter(Boolean);
      } else if (typeof options === 'string') {
        parsedOptions = options.split(',').map(s => s.trim()).filter(Boolean);
      } else {
        parsedOptions = null;
      }
    }

    const updatedField = await prisma.categoryFormField.update({
      where: { id: fieldId },
      data: {
        label: label !== undefined ? label.trim() : existingField.label,
        fieldName: targetKey,
        fieldType: fieldType || existingField.fieldType,
        placeholder: placeholder !== undefined ? (placeholder ? placeholder.trim() : null) : existingField.placeholder,
        defaultValue: defaultValue !== undefined ? (defaultValue ? String(defaultValue).trim() : null) : existingField.defaultValue,
        options: parsedOptions,
        isRequired: isRequired !== undefined ? Boolean(isRequired) : existingField.isRequired,
        helpText: helpText !== undefined ? (helpText ? helpText.trim() : null) : existingField.helpText,
        minVal: minVal !== undefined ? (minVal !== null && minVal !== '' ? parseFloat(minVal) : null) : existingField.minVal,
        maxVal: maxVal !== undefined ? (maxVal !== null && maxVal !== '' ? parseFloat(maxVal) : null) : existingField.maxVal,
        minLen: minLen !== undefined ? (minLen !== null && minLen !== '' ? parseInt(minLen, 10) : null) : existingField.minLen,
        maxLen: maxLen !== undefined ? (maxLen !== null && maxLen !== '' ? parseInt(maxLen, 10) : null) : existingField.maxLen,
        sortOrder: sortOrder !== undefined ? parseInt(sortOrder, 10) : existingField.sortOrder,
        isActive: isActive !== undefined ? Boolean(isActive) : existingField.isActive
      }
    });

    return res.json({
      success: true,
      message: 'Field updated successfully',
      data: updatedField
    });
  } catch (error) {
    console.error('Error updating field:', error);
    return res.status(500).json({ success: false, message: 'Failed to update field' });
  }
};

// 5. POST /api/admin/form-builder/fields/:fieldId/duplicate
// Duplicates a field within the same category
exports.duplicateField = async (req, res) => {
  try {
    const { fieldId } = req.params;

    const source = await prisma.categoryFormField.findUnique({
      where: { id: fieldId }
    });

    if (!source) {
      return res.status(404).json({ success: false, message: 'Source field not found' });
    }

    // Generate unique key
    let baseKey = `${source.fieldName}_copy`;
    let uniqueKey = baseKey;
    let counter = 1;
    while (true) {
      const exists = await prisma.categoryFormField.findFirst({
        where: {
          categoryId: source.categoryId,
          fieldName: uniqueKey,
          isDeleted: false
        }
      });
      if (!exists) break;
      uniqueKey = `${baseKey}_${counter}`;
      counter++;
    }

    // Get next sortOrder
    const lastField = await prisma.categoryFormField.findFirst({
      where: { categoryId: source.categoryId, isDeleted: false },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true }
    });
    const nextSortOrder = lastField ? lastField.sortOrder + 1 : 1;

    const cloned = await prisma.categoryFormField.create({
      data: {
        categoryId: source.categoryId,
        fieldName: uniqueKey,
        label: `${source.label} (Copy)`,
        fieldType: source.fieldType,
        placeholder: source.placeholder,
        defaultValue: source.defaultValue,
        options: source.options,
        isRequired: source.isRequired,
        helpText: source.helpText,
        minVal: source.minVal,
        maxVal: source.maxVal,
        minLen: source.minLen,
        maxLen: source.maxLen,
        sortOrder: nextSortOrder,
        isActive: source.isActive,
        isDeleted: false
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Field duplicated successfully',
      data: cloned
    });
  } catch (error) {
    console.error('Error duplicating field:', error);
    return res.status(500).json({ success: false, message: 'Failed to duplicate field' });
  }
};

// 6. PATCH /api/admin/form-builder/fields/:fieldId/toggle-status
// Toggles active status
exports.toggleFieldStatus = async (req, res) => {
  try {
    const { fieldId } = req.params;
    const field = await prisma.categoryFormField.findUnique({ where: { id: fieldId } });
    if (!field) {
      return res.status(404).json({ success: false, message: 'Field not found' });
    }

    const updated = await prisma.categoryFormField.update({
      where: { id: fieldId },
      data: { isActive: !field.isActive }
    });

    return res.json({
      success: true,
      message: `Field is now ${updated.isActive ? 'Active' : 'Inactive'}`,
      data: updated
    });
  } catch (error) {
    console.error('Error toggling field status:', error);
    return res.status(500).json({ success: false, message: 'Failed to toggle status' });
  }
};

// 7. DELETE /api/admin/form-builder/fields/:fieldId
// Soft deletes field to preserve historical enquiries
exports.deleteField = async (req, res) => {
  try {
    const { fieldId } = req.params;
    const field = await prisma.categoryFormField.findUnique({ where: { id: fieldId } });
    if (!field) {
      return res.status(404).json({ success: false, message: 'Field not found' });
    }

    // Soft delete and archive fieldName so the key can be reused if desired
    const archivedKey = `${field.fieldName}_del_${Date.now()}`;
    await prisma.categoryFormField.update({
      where: { id: fieldId },
      data: {
        isDeleted: true,
        isActive: false,
        fieldName: archivedKey
      }
    });

    return res.json({
      success: true,
      message: 'Field deleted successfully (historical answers preserved)'
    });
  } catch (error) {
    console.error('Error deleting field:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete field' });
  }
};

// 8. POST /api/admin/form-builder/categories/:categoryId/reorder
// Reorders fields
exports.reorderFields = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { fieldIds } = req.body;

    if (!Array.isArray(fieldIds) || fieldIds.length === 0) {
      return res.status(400).json({ success: false, message: 'fieldIds array is required' });
    }

    await prisma.$transaction(
      fieldIds.map((id, index) =>
        prisma.categoryFormField.update({
          where: { id },
          data: { sortOrder: index + 1 }
        })
      )
    );

    const reordered = await prisma.categoryFormField.findMany({
      where: { categoryId, isDeleted: false },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({
      success: true,
      message: 'Fields reordered successfully',
      data: reordered
    });
  } catch (error) {
    console.error('Error reordering fields:', error);
    return res.status(500).json({ success: false, message: 'Failed to reorder fields' });
  }
};

// 9. POST /api/admin/form-builder/categories/:categoryId/preset
// Applies recommended industry standard fields for specific category templates
exports.applyPreset = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { presetType, overwrite = false } = req.body;

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const PRESETS = {
      visiting_card: [
        { label: 'Card Type', fieldName: 'card_type', fieldType: 'SELECT', options: ['Standard Business Card', 'Luxury Premium Card', 'Metallic Foil Accent Card', 'Transparent PVC Card', 'Textured Letterpress Card', 'Folded Business Card'], isRequired: true, helpText: 'Select preferred card structure and style' },
        { label: 'Card Size', fieldName: 'card_size', fieldType: 'SELECT', options: ['Standard (3.5 x 2.0 inches)', 'Square (2.5 x 2.5 inches)', 'Slim (3.5 x 1.5 inches)', 'European (85 x 55 mm)', 'Custom Dimensions'], isRequired: true },
        { label: 'Paper Quality', fieldName: 'paper_quality', fieldType: 'SELECT', options: ['350 GSM Art Card', '400 GSM Heavy Card', '450 GSM Velvet Soft Touch', '300 GSM Textured Cotton', 'Eco Recycled Kraft (350 GSM)'], isRequired: true },
        { label: 'Printing Side', fieldName: 'printing_side', fieldType: 'RADIO', options: ['Single Side (Front only)', 'Double Side (Front & Back)'], isRequired: true },
        { label: 'Quantity', fieldName: 'quantity_range', fieldType: 'SELECT', options: ['100 Cards', '250 Cards', '500 Cards', '1,000 Cards', '2,500 Cards', '5,000+ Cards'], isRequired: true },
        { label: 'Finishing', fieldName: 'finishing_options', fieldType: 'MULTI_SELECT', options: ['Matte Lamination', 'Gloss Lamination', 'Velvet Touch', 'Spot UV Varnish', 'Gold Foil Stamping', 'Silver Foil Stamping', 'Embossing', 'Rounded Corners'] },
        { label: 'Target Completion Date', fieldName: 'delivery_deadline', fieldType: 'DATE', helpText: 'When do you need the cards delivered?' }
      ],
      wedding_card: [
        { label: 'Card Style', fieldName: 'card_style', fieldType: 'SELECT', options: ['Royal Box Invitation', 'Scroll Style (Farman)', 'Traditional Folded Card', 'Modern Minimalist Acrylic Card', 'Pocket Fold Invitation', 'Laser Cut Filigree'], isRequired: true },
        { label: 'Language', fieldName: 'languages', fieldType: 'MULTI_SELECT', options: ['English', 'Hindi', 'Gujarati', 'Marathi', 'Sanskrit Shlokas', 'Bilingual (Two Languages)'], isRequired: true },
        { label: 'Quantity', fieldName: 'card_quantity', fieldType: 'SELECT', options: ['150 Sets', '250 Sets', '500 Sets', '750 Sets', '1000 Sets', '1500+ Sets'], isRequired: true },
        { label: 'Number of Inserts', fieldName: 'inserts_count', fieldType: 'SELECT', options: ['1 Insert (Single Event)', '2 Inserts (Engagement + Wedding)', '3 Inserts (Mehendi, Sangeet, Reception)', '4+ Custom Event Inserts', 'Envelope Monogram Card Only'], isRequired: true },
        { label: 'Paper Type', fieldName: 'paper_type', fieldType: 'SELECT', options: ['Imported Metallic Paper', 'Handmade Deckle Edge Paper', 'Velvet Hardboard', 'Frosted Translucent Sheet', 'Golden Pearlized Paper'], isRequired: true },
        { label: 'Finishing & Embellishments', fieldName: 'finishing', fieldType: 'MULTI_SELECT', options: ['Gold Foil Shloka Lettering', 'Wax Seal Stamp & Thread', 'Tassel & Ribbon Tie', 'Laser Cut Border', 'Embossed Monogram', 'Sweet Box Integration'] },
        { label: 'Wedding / Event Date', fieldName: 'event_date', fieldType: 'DATE', isRequired: true, helpText: 'Main ceremony date for timely print dispatch' }
      ],
      banner: [
        { label: 'Banner Width (Feet)', fieldName: 'banner_width', fieldType: 'NUMBER', placeholder: 'e.g. 10', minVal: 1, maxVal: 100, isRequired: true },
        { label: 'Banner Height (Feet)', fieldName: 'banner_height', fieldType: 'NUMBER', placeholder: 'e.g. 4', minVal: 1, maxVal: 50, isRequired: true },
        { label: 'Material & Thickness', fieldName: 'banner_material', fieldType: 'SELECT', options: ['Standard Flex (240 GSM)', 'Star Flex Heavy Duty (320 GSM)', 'Backlit Vinyl (for glow signboards)', 'Cotton Canvas Fabric', 'Blackout Vinyl Banner (Double Side)'], isRequired: true },
        { label: 'Quantity', fieldName: 'banner_quantity', fieldType: 'NUMBER', placeholder: 'Number of prints', minVal: 1, defaultValue: '1', isRequired: true },
        { label: 'Finishing & Hanging Accessories', fieldName: 'banner_finishing', fieldType: 'MULTI_SELECT', options: ['Eyelets / Metal Rings every 2ft', 'Pole Pockets (Top & Bottom)', 'Reinforced Hemmed Edges', 'Wooden Stick Framing', 'Rope Tie Attachment'] }
      ],
      packaging_box: [
        { label: 'Box Style', fieldName: 'box_style', fieldType: 'SELECT', options: ['Rigid Luxury Box (Magnetic Closure)', 'Corrugated Shipping Box (E-commerce)', 'Tuck End Folding Carton', 'Drawer / Matchbox Style', 'Window Die-Cut Box', 'Cylinder Paper Tube'], isRequired: true },
        { label: 'Target Product Dimensions (L x W x H in inches)', fieldName: 'box_dimensions', fieldType: 'TEXT', placeholder: 'e.g. 8 x 6 x 3 inches', isRequired: true },
        { label: 'Board Material & GSM', fieldName: 'board_material', fieldType: 'SELECT', options: ['Duplex Board (350 GSM)', 'Kappa Board (1.5mm Rigid)', 'Kappa Board (2.5mm Ultra Heavy)', 'Kraft Corrugated 3-Ply', 'Kraft Corrugated 5-Ply Heavy'], isRequired: true },
        { label: 'Quantity', fieldName: 'production_quantity', fieldType: 'SELECT', options: ['250 Boxes', '500 Boxes', '1,000 Boxes', '2,500 Boxes', '5,000 Boxes', '10,000+ Units'], isRequired: true },
        { label: 'Finishing & Inserts', fieldName: 'box_finishing', fieldType: 'MULTI_SELECT', options: ['Matte Soft-Touch Finish', 'Gloss Thermal Lamination', 'Metallic Foil Stamped Logo', 'Custom EVA Foam Insert', 'Satin Fabric Lining', 'Clear Plastic Tray Insert'] }
      ]
    };

    const targetPresetKey = presetType || category.slug.replace(/-/g, '_');
    const presetFields = PRESETS[targetPresetKey] || PRESETS.visiting_card;

    if (overwrite) {
      // Soft-delete existing fields
      await prisma.categoryFormField.updateMany({
        where: { categoryId, isDeleted: false },
        data: { isDeleted: true, isActive: false }
      });
    }

    // Determine current sortOrder base
    const lastField = await prisma.categoryFormField.findFirst({
      where: { categoryId, isDeleted: false },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true }
    });
    let currentSort = lastField ? lastField.sortOrder : 0;

    const createdFields = [];
    for (const f of presetFields) {
      currentSort += 1;
      let uniqueKey = f.fieldName;
      let counter = 1;
      while (true) {
        const exists = await prisma.categoryFormField.findFirst({
          where: { categoryId, fieldName: uniqueKey, isDeleted: false }
        });
        if (!exists) break;
        uniqueKey = `${f.fieldName}_${counter}`;
        counter++;
      }

      const created = await prisma.categoryFormField.create({
        data: {
          categoryId,
          fieldName: uniqueKey,
          label: f.label,
          fieldType: f.fieldType,
          placeholder: f.placeholder || null,
          options: f.options || null,
          isRequired: Boolean(f.isRequired),
          helpText: f.helpText || null,
          minVal: f.minVal || null,
          maxVal: f.maxVal || null,
          defaultValue: f.defaultValue || null,
          sortOrder: currentSort,
          isActive: true,
          isDeleted: false
        }
      });
      createdFields.push(created);
    }

    const allFields = await prisma.categoryFormField.findMany({
      where: { categoryId, isDeleted: false },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({
      success: true,
      message: `Applied ${createdFields.length} preset fields successfully`,
      data: allFields
    });
  } catch (error) {
    console.error('Error applying preset:', error);
    return res.status(500).json({ success: false, message: 'Failed to apply preset' });
  }
};
