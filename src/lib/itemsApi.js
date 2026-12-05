import { supabase } from './supabase.js'

const BUCKET = 'item-photos'

export function extractStoragePath(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return null
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const idx = publicUrl.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(publicUrl.slice(idx + marker.length))
}

export async function removeStorageFiles(paths) {
  if (!supabase || !paths?.length) return
  const cleanPaths = paths.filter(Boolean)
  if (!cleanPaths.length) return
  await supabase.storage.from(BUCKET).remove(cleanPaths)
}

export async function uploadItemPhotos({ userId, itemId, photos }) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const uploadedPaths = []
  const finalUrls = []

  try {
    for (const photo of photos) {
      if (photo.isExisting) {
        finalUrls.push(photo.previewUrl)
        continue
      }

      const ext = photo.file?.type === 'image/jpeg' ? 'jpg' : 'webp'
      const path = `${userId}/${itemId}/${crypto.randomUUID()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, photo.file, {
          contentType: photo.file?.type || 'image/webp',
          cacheControl: '31536000',
          upsert: false,
        })

      if (uploadError) {
        throw new Error(uploadError.message || 'Could not upload one of the photos.')
      }

      uploadedPaths.push(path)
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
      finalUrls.push(data.publicUrl)
    }

    return { finalUrls, uploadedPaths }
  } catch (err) {
    await removeStorageFiles(uploadedPaths)
    throw err
  }
}

export async function publishItem({ userId, payload }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet. Add keys in .env first.')
  }

  const itemId = crypto.randomUUID()
  const { finalUrls, uploadedPaths } = await uploadItemPhotos({
    userId,
    itemId,
    photos: payload.photos,
  })

  const { data, error } = await supabase
    .from('items')
    .insert({
      id: itemId,
      owner_id: userId,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      listing_type: payload.listing_type,
      price: payload.price,
      swap_wanted: payload.swap_wanted,
      condition: payload.condition,
      meetup_point: payload.meetup_point,
      photos: finalUrls,
      status: 'available',
    })
    .select()
    .single()

  if (error) {
    await removeStorageFiles(uploadedPaths)
    if (error.message?.toLowerCase().includes('limit')) {
      throw new Error(
        'You already have 10 active listings. Hide, delete, or mark one as taken first.',
      )
    }
    throw new Error(error.message || 'Could not publish listing.')
  }

  return data
}
