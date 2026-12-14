const prisma = require('../config/db');
const mediaService = require('../services/mediaService');

// Keep exactly one featured image per category and mirror it in Category.coverImage.
// If no image is featured, the first one (by sortOrder) becomes the cover; with no
// images left, the cover is cleared.
async function ensureCover(categoryId) {
  const featured = await prisma.categoryImage.findFirst({ where: { categoryId, isFeatured: true } });
  if (featured) return;
  const first = await prisma.categoryImage.findFirst({ where: { categoryId }, orderBy: { sortOrder: 'asc' } });
  if (first) {
    await prisma.categoryImage.update({ where: { id: first.id }, data: { isFeatured: true } });
  }
  await prisma.category.update({ where: { id: categoryId }, data: { coverImage: first ? first.imageUrl : null } });
}

// ADMIN: GET /api/admin/categories/:id/images
exports.getCategoryImages = async (req, res) => {
  try {
    const { id } = req.params;
    const images = await prisma.categoryImage.findMany({
      where: { categoryId: id },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({ success: true, data: images });
  } catch (error) {
    console.error('Error fetching category images:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch category images' });
  }
};

// ADMIN: POST /api/admin/categories/:id/images/upload (Supports Single & Multiple Files)
exports.uploadCategoryImages = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, caption } = req.body;

    const files = req.files || (req.file ? [req.file] : []);
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'No image files provided for upload' });
    }

    // Get current max sortOrder
    const latestImage = await prisma.categoryImage.findFirst({
      where: { categoryId: id },
      orderBy: { sortOrder: 'desc' }
    });
    let nextSortOrder = (latestImage?.sortOrder || 0) + 1;

    const uploadedRecords = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const uploadResult = await mediaService.uploadImage(file.path, `nirav/categories/${id}`);

      const record = await prisma.categoryImage.create({
        data: {
          categoryId: id,
          imageUrl: uploadResult.imageUrl,
          publicId: uploadResult.publicId,
          title: title || file.originalname.split('.')[0],
          caption: caption || null,
          sortOrder: nextSortOrder++,
          isFeatured: false,
          isActive: true
        }
      });
      uploadedRecords.push(record);
    }

    await ensureCover(id);

    return res.status(201).json({
      success: true,
      data: uploadedRecords,
      message: `${uploadedRecords.length} image(s) uploaded successfully`
    });
  } catch (error) {
    console.error('Error uploading category images:', error);
    return res.status(500).json({ success: false, message: error.message || 'Image upload failed' });
  }
};

// ADMIN: PUT /api/admin/categories/images/:imageId (Edit Title, Caption, Featured)
exports.updateCategoryImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    const { title, caption, isFeatured, isActive } = req.body;

    const existing = await prisma.categoryImage.findUnique({ where: { id: imageId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // If setting as featured, remove featured flag from other images of this category
    if (isFeatured) {
      await prisma.categoryImage.updateMany({
        where: { categoryId: existing.categoryId },
        data: { isFeatured: false }
      });
      // Also update Category coverImage
      await prisma.category.update({
        where: { id: existing.categoryId },
        data: { coverImage: existing.imageUrl }
      });
    }

    const updated = await prisma.categoryImage.update({
      where: { id: imageId },
      data: {
        title: title !== undefined ? title : undefined,
        caption: caption !== undefined ? caption : undefined,
        isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });

    return res.json({
      success: true,
      data: updated,
      message: 'Image details updated successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update image' });
  }
};

// ADMIN: POST /api/admin/categories/images/:imageId/replace (Replace existing file)
exports.replaceCategoryImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No replacement file uploaded' });
    }

    const existing = await prisma.categoryImage.findUnique({ where: { id: imageId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Clean up old Cloudinary / local file
    if (existing.publicId) {
      await mediaService.deleteImage(existing.publicId);
    }

    // Upload new image
    const uploadResult = await mediaService.uploadImage(req.file.path, `nirav/categories/${existing.categoryId}`);

    const updated = await prisma.categoryImage.update({
      where: { id: imageId },
      data: {
        imageUrl: uploadResult.imageUrl,
        publicId: uploadResult.publicId
      }
    });

    // If this image was featured, also update category coverImage
    if (existing.isFeatured) {
      await prisma.category.update({
        where: { id: existing.categoryId },
        data: { coverImage: uploadResult.imageUrl }
      });
    }

    return res.json({
      success: true,
      data: updated,
      message: 'Image replaced successfully'
    });
  } catch (error) {
    console.error('Error replacing image:', error);
    return res.status(500).json({ success: false, message: 'Failed to replace image' });
  }
};

// ADMIN: POST /api/admin/categories/:id/images/reorder (Drag & Drop sorting)
exports.reorderCategoryImages = async (req, res) => {
  try {
    const { id } = req.params;
    const { imageIds } = req.body; // Array of image IDs in new order

    if (!Array.isArray(imageIds)) {
      return res.status(400).json({ success: false, message: 'imageIds must be an array' });
    }

    await prisma.$transaction(
      imageIds.map((imgId, index) =>
        prisma.categoryImage.update({
          where: { id: imgId },
          data: { sortOrder: index + 1 }
        })
      )
    );

    const reorderedImages = await prisma.categoryImage.findMany({
      where: { categoryId: id },
      orderBy: { sortOrder: 'asc' }
    });

    return res.json({
      success: true,
      data: reorderedImages,
      message: 'Images display order updated'
    });
  } catch (error) {
    console.error('Error reordering images:', error);
    return res.status(500).json({ success: false, message: 'Failed to reorder images' });
  }
};

// ADMIN: DELETE /api/admin/categories/images/:imageId
exports.deleteCategoryImage = async (req, res) => {
  try {
    const { imageId } = req.params;

    const existing = await prisma.categoryImage.findUnique({ where: { id: imageId } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    // Clean up file storage
    if (existing.publicId) {
      await mediaService.deleteImage(existing.publicId);
    }

    await prisma.categoryImage.delete({ where: { id: imageId } });
    if (existing.isFeatured) await ensureCover(existing.categoryId);

    return res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete image' });
  }
};
