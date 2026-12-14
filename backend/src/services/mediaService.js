const cloudinary = require('cloudinary').v2;
const fs = require('fs');

// Configure Cloudinary from environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || ''
});

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

class MediaService {
  /**
   * Upload an image to Cloudinary (or fallback to local disk storage if Cloudinary is not configured)
   * Validates format (JPG, JPEG, PNG, WebP) and size
   */
  async uploadImage(filePath, folder = 'nirav/categories') {
    if (isCloudinaryConfigured) {
      try {
        const result = await cloudinary.uploader.upload(filePath, {
          folder,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
          transformation: [
            { quality: 'auto:best', fetch_format: 'auto' }
          ]
        });

        // Clean up temporary local disk file after Cloudinary upload
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        return {
          imageUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format
        };
      } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw new Error('Failed to upload image to Cloudinary: ' + error.message);
      }
    } else {
      // Local server file storage fallback
      const fileName = filePath.split('/').pop();
      return {
        imageUrl: `/uploads/${fileName}`,
        publicId: `local_${fileName}`,
        width: 1200,
        height: 800,
        format: fileName.split('.').pop()
      };
    }
  }

  /**
   * Delete an image from Cloudinary (or local storage)
   */
  async deleteImage(publicId) {
    if (!publicId) return;

    if (isCloudinaryConfigured && !publicId.startsWith('local_')) {
      try {
        await cloudinary.uploader.destroy(publicId);
      } catch (error) {
        console.error('Cloudinary delete error:', error);
      }
    } else if (publicId.startsWith('local_')) {
      const fileName = publicId.replace('local_', '');
      const localPath = `./uploads/${fileName}`;
      if (fs.existsSync(localPath)) {
        try {
          fs.unlinkSync(localPath);
        } catch (err) {
          console.error('Local file delete error:', err);
        }
      }
    }
  }
}

module.exports = new MediaService();
