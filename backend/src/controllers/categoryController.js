const prisma = require('../config/db');

// Helper to format slug from name
const generateSlug = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

// PUBLIC: GET /api/categories (Active and not deleted)
exports.getPublicCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        isDeleted: false
      },
      orderBy: { sortOrder: 'asc' },
      include: {
        images: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' }
        },
        formFields: {
          where: { isActive: true, isDeleted: false },
          orderBy: { sortOrder: 'asc' }
        }
      }
    });
    return res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching public categories:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

// PUBLIC: GET /api/categories/:slug
exports.getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const category = await prisma.category.findFirst({
      where: {
        slug,
        isActive: true,
        isDeleted: false
      },
      include: {
        images: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' }
        },
        formFields: {
          where: { isActive: true, isDeleted: false },
          orderBy: { sortOrder: 'asc' }
        }
      }
    });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found or inactive' });
    }
    return res.json({ success: true, data: category });
  } catch (error) {
    console.error('Error fetching category by slug:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch category details' });
  }
};

// ADMIN: GET /api/admin/categories
// Supports: search, status filter (all, active, inactive), sortOrder, pagination
exports.getAdminCategories = async (req, res) => {
  try {
    const { search, status, sortBy = 'sortOrder', sortDir = 'asc', page = 1, limit = 100 } = req.query;

    const where = {
      isDeleted: false
    };

    if (status === 'ACTIVE') {
      where.isActive = true;
    } else if (status === 'INACTIVE') {
      where.isActive = false;
    }

    if (search && search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { slug: { contains: search.trim(), mode: 'insensitive' } },
        { tagline: { contains: search.trim(), mode: 'insensitive' } },
        { description: { contains: search.trim(), mode: 'insensitive' } }
      ];
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 100;
    const skip = (pageNum - 1) * limitNum;

    const [total, categories] = await Promise.all([
      prisma.category.count({ where }),
      prisma.category.findMany({
        where,
        orderBy: {
          [sortBy]: sortDir.toLowerCase() === 'desc' ? 'desc' : 'asc'
        },
        skip,
        take: limitNum,
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          formFields: { orderBy: { sortOrder: 'asc' } },
          _count: { select: { enquiryItems: true } }
        }
      })
    ]);

    return res.json({
      success: true,
      data: categories,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching admin categories:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch admin categories' });
  }
};

// ADMIN: GET /api/admin/categories/:id
exports.getAdminCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        formFields: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { enquiryItems: true } }
      }
    });

    if (!category || category.isDeleted) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.json({ success: true, data: category });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch category' });
  }
};

// ADMIN: POST /api/admin/categories/validate-slug
exports.validateSlug = async (req, res) => {
  try {
    const { slug, categoryId } = req.body;
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Slug is required' });
    }

    const normalizedSlug = generateSlug(slug);
    const existing = await prisma.category.findFirst({
      where: {
        slug: normalizedSlug,
        isDeleted: false,
        id: categoryId ? { not: categoryId } : undefined
      }
    });

    return res.json({
      success: true,
      isAvailable: !existing,
      normalizedSlug
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Slug validation failed' });
  }
};

// ADMIN: POST /api/admin/categories
exports.createCategory = async (req, res) => {
  try {
    const {
      name,
      slug,
      tagline,
      description,
      icon,
      coverImage,
      badge,
      metaTitle,
      metaDescription,
      sortOrder,
      isActive
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const calculatedSlug = generateSlug(slug || name);

    // Duplicate slug check (business rule 1 & 10)
    const existing = await prisma.category.findFirst({
      where: {
        slug: calculatedSlug,
        isDeleted: false
      }
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Category slug "${calculatedSlug}" already exists. Please provide a unique slug.`
      });
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        slug: calculatedSlug,
        tagline: tagline ? tagline.trim() : null,
        description: description ? description.trim() : null,
        icon: icon || 'Package',
        coverImage: coverImage || null,
        badge: badge || null,
        metaTitle: metaTitle || `${name.trim()} Printing & Packaging | SCAUP LINE`,
        metaDescription: metaDescription || tagline || null,
        sortOrder: sortOrder !== undefined ? parseInt(sortOrder) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });

    return res.status(201).json({
      success: true,
      data: category,
      message: 'Category created successfully'
    });
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

// ADMIN: PUT /api/admin/categories/:id
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      tagline,
      description,
      icon,
      coverImage,
      badge,
      metaTitle,
      metaDescription,
      sortOrder,
      isActive
    } = req.body;

    const existingCat = await prisma.category.findUnique({ where: { id } });
    if (!existingCat || existingCat.isDeleted) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    let calculatedSlug = existingCat.slug;
    if (slug && slug !== existingCat.slug) {
      calculatedSlug = generateSlug(slug);
      // Verify slug uniqueness against other categories
      const duplicate = await prisma.category.findFirst({
        where: {
          slug: calculatedSlug,
          isDeleted: false,
          id: { not: id }
        }
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Category slug "${calculatedSlug}" is already taken by another category.`
        });
      }
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        slug: calculatedSlug,
        tagline: tagline !== undefined ? tagline : undefined,
        description: description !== undefined ? description : undefined,
        icon: icon !== undefined ? icon : undefined,
        coverImage: coverImage !== undefined ? coverImage : undefined,
        badge: badge !== undefined ? badge : undefined,
        metaTitle: metaTitle !== undefined ? metaTitle : undefined,
        metaDescription: metaDescription !== undefined ? metaDescription : undefined,
        sortOrder: sortOrder !== undefined ? parseInt(sortOrder) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });

    return res.json({
      success: true,
      data: updated,
      message: 'Category updated successfully'
    });
  } catch (error) {
    console.error('Error updating category:', error);
    return res.status(500).json({ success: false, message: 'Failed to update category' });
  }
};

// ADMIN: PATCH /api/admin/categories/:id/status (Toggle Active / Inactive)
exports.toggleCategoryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category || category.isDeleted) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const newStatus = isActive !== undefined ? Boolean(isActive) : !category.isActive;
    const updated = await prisma.category.update({
      where: { id },
      data: { isActive: newStatus }
    });

    return res.json({
      success: true,
      data: updated,
      message: `Category marked as ${newStatus ? 'Active' : 'Inactive'}`
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to toggle category status' });
  }
};

// ADMIN: DELETE /api/admin/categories/:id (Soft Deletion with Historical Integrity Check)
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { enquiryItems: true } }
      }
    });

    if (!category || category.isDeleted) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    // Business rule: Deletion must not destroy historical enquiry & order records.
    // Soft-delete the category so enquiryItems remain linked safely in the database.
    const deleted = await prisma.category.update({
      where: { id },
      data: {
        isDeleted: true,
        isActive: false,
        deletedAt: new Date(),
        slug: `${category.slug}-deleted-${Date.now()}` // free up slug
      }
    });

    return res.json({
      success: true,
      message: category._count.enquiryItems > 0
        ? `Category "${category.name}" has ${category._count.enquiryItems} historical enquiries and was safely archived without data loss.`
        : `Category "${category.name}" was successfully removed.`
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete category' });
  }
};

// ADMIN: POST /api/admin/categories/:id/fields (Dynamic Form Field Builder)
exports.saveCategoryFields = async (req, res) => {
  try {
    const { id } = req.params;
    const { fields } = req.body;

    if (!Array.isArray(fields)) {
      return res.status(400).json({ success: false, message: 'Fields must be an array' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.categoryFormField.deleteMany({ where: { categoryId: id } });
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        await tx.categoryFormField.create({
          data: {
            categoryId: id,
            fieldName: f.fieldName || f.label.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
            label: f.label,
            fieldType: f.fieldType || 'SELECT',
            placeholder: f.placeholder || null,
            options: f.options || null,
            isRequired: Boolean(f.isRequired),
            helpText: f.helpText || null,
            sortOrder: i + 1
          }
        });
      }
    });

    const updatedFields = await prisma.categoryFormField.findMany({
      where: { categoryId: id },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({ success: true, data: updatedFields, message: 'Dynamic form fields saved successfully' });
  } catch (error) {
    console.error('Error saving dynamic form fields:', error);
    return res.status(500).json({ success: false, message: 'Failed to save form fields' });
  }
};

// ADMIN: POST /api/admin/categories/:id/images
exports.addCategoryImage = async (req, res) => {
  try {
    const { id } = req.params;
    const { imageUrl, caption, sortOrder } = req.body;

    const image = await prisma.categoryImage.create({
      data: {
        categoryId: id,
        imageUrl,
        caption,
        sortOrder: sortOrder || 0
      }
    });

    return res.status(201).json({ success: true, data: image });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to add image' });
  }
};

// ADMIN: DELETE /api/admin/categories/images/:imageId
exports.deleteCategoryImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    await prisma.categoryImage.delete({ where: { id: imageId } });
    return res.json({ success: true, message: 'Image deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete image' });
  }
};
