const prisma = require('../config/db');

// Service layer for categories
class CategoryService {
  async getActiveCategories() {
    return await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        formFields: { orderBy: { sortOrder: 'asc' } }
      }
    });
  }

  async getCategoryBySlug(slug) {
    return await prisma.category.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        formFields: { orderBy: { sortOrder: 'asc' } }
      }
    });
  }

  async getAllAdminCategories() {
    return await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        formFields: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { enquiryItems: true } }
      }
    });
  }

  async createCategory(data) {
    const calculatedSlug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    return await prisma.category.create({
      data: {
        ...data,
        slug: calculatedSlug
      }
    });
  }
}

module.exports = new CategoryService();
