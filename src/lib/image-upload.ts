// Image upload utility for handling file uploads
export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

// Convert file to base64 for local storage (for demo purposes)
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert file to base64'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// Validate image file
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Please upload a valid image file (JPEG, PNG, or WebP)'
    };
  }
  
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'Image size must be less than 5MB'
    };
  }
  
  return { valid: true };
}

// Upload image to local storage (for demo - in production, use cloud storage)
export async function uploadImage(file: File): Promise<UploadResult> {
  try {
    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error
      };
    }
    
    // Convert to base64 for local storage
    const base64 = await fileToBase64(file);
    
    // In a real application, you would upload to a cloud service like:
    // - AWS S3
    // - Cloudinary
    // - Firebase Storage
    // - Supabase Storage
    
    // For demo purposes, we'll store the base64 data
    // In production, replace this with actual cloud storage upload
    const imageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Store in localStorage for demo (replace with cloud storage in production)
    const existingImages = JSON.parse(localStorage.getItem('uploaded_images') || '{}');
    existingImages[imageId] = {
      url: base64,
      filename: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString()
    };
    localStorage.setItem('uploaded_images', JSON.stringify(existingImages));
    
    return {
      success: true,
      url: base64 // In production, return the cloud storage URL
    };
  } catch (error) {
    console.error('Error uploading image:', error);
    return {
      success: false,
      error: 'Failed to upload image. Please try again.'
    };
  }
}

// Get uploaded image by ID
export function getUploadedImage(imageId: string): string | null {
  try {
    const existingImages = JSON.parse(localStorage.getItem('uploaded_images') || '{}');
    return existingImages[imageId]?.url || null;
  } catch (error) {
    console.error('Error getting uploaded image:', error);
    return null;
  }
}

// Delete uploaded image
export function deleteUploadedImage(imageId: string): boolean {
  try {
    const existingImages = JSON.parse(localStorage.getItem('uploaded_images') || '{}');
    delete existingImages[imageId];
    localStorage.setItem('uploaded_images', JSON.stringify(existingImages));
    return true;
  } catch (error) {
    console.error('Error deleting uploaded image:', error);
    return false;
  }
}

// Resize image for optimal display
export function resizeImage(file: File, maxWidth: number = 400, maxHeight: number = 400): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img;
      
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      // Draw and resize
      ctx?.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const resizedFile = new File([blob], file.name, {
            type: file.type,
            lastModified: Date.now()
          });
          resolve(resizedFile);
        } else {
          reject(new Error('Failed to resize image'));
        }
      }, file.type, 0.8); // 0.8 quality
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

// Generate image preview URL
export function createImagePreview(file: File): string {
  return URL.createObjectURL(file);
}

// Clean up preview URL
export function revokeImagePreview(url: string): void {
  URL.revokeObjectURL(url);
}

