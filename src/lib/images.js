import imageCompression from 'browser-image-compression'

export const MAX_PHOTOS = 4
export const MAX_FILE_BYTES = 10 * 1024 * 1024

export function validateImageFile(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return 'Only image files are allowed.'
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Each photo must be under 10 MB before compression.'
  }
  return ''
}

export async function compressListingPhoto(file) {
  const validationError = validateImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const options = {
    maxSizeMB: 0.28,
    maxWidthOrHeight: 1280,
    initialQuality: 0.75,
    useWebWorker: true,
    fileType: 'image/webp',
  }

  let compressed = await imageCompression(file, options)
  if (!compressed.type || compressed.type === 'application/octet-stream') {
    compressed = new File([compressed], 'photo.webp', { type: 'image/webp' })
  }

  return compressed
}
