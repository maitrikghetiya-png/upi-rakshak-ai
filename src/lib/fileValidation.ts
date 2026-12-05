export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
])

const ALLOWED_EXTENSIONS = /\.(png|jpe?g)$/i

export function validateImageFile(file: File): void {
  const mime = file.type.toLowerCase()
  const validMime = ALLOWED_IMAGE_MIME_TYPES.has(mime)
  const validExt = ALLOWED_EXTENSIONS.test(file.name)

  if (!validMime && !validExt) {
    throw new Error(
      `Unsupported file type (${file.type || file.name}). Please upload a PNG, JPG, or JPEG image.`,
    )
  }

  if (file.size === 0) {
    throw new Error('The selected image file is empty.')
  }

  if (file.size > MAX_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
    throw new Error(
      `Image is too large (${sizeMb} MB). Maximum allowed file size is 5 MB.`,
    )
  }
}
