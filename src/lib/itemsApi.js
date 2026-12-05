import { supabase } from './supabase.js'

const BUCKET = 'item-photos'
export const PAGE_SIZE = 20

export async function fetchListings({
  isAuthenticated = false,
  search = '',
  category = 'All',
  listingType = 'all',
  minPrice = '',
  maxPrice = '',
  condition = 'All',
  offset = 0,
  limit = PAGE_SIZE,
} = {}) {
  if (!supabase) {
    return { items: [], hasMore: false, unconfigured: true }
  }

  const source = isAuthenticated ? 'items' : 'public_listings'
  const columns = isAuthenticated
    ? 'id, owner_id, title, category, listing_type, price, swap_wanted, condition, photos, status, created_at'
    : 'id, title, category, listing_type, price, swap_wanted, condition, photos, status, created_at'

  let query = supabase
    .from(source)
    .select(columns)
    .in('status', ['available', 'reserved'])
    .order('created_at', { ascending: false })
    .range(offset, offset + limit)

  const trimmedSearch = search.trim().replace(/[%_]/g, '')
  if (trimmedSearch) {
    query = query.ilike('title', `%${trimmedSearch}%`)
  }
  if (category && category !== 'All') {
    query = query.eq('category', category)
  }
  if (listingType && listingType !== 'all') {
    query = query.eq('listing_type', listingType)
  }
  if (condition && condition !== 'All') {
    query = query.eq('condition', condition)
  }
  if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    query = query.gte('price', Number(minPrice))
  }
  if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    query = query.lte('price', Number(maxPrice))
  }

  const { data, error } = await query
  if (error) {
    throw new Error(error.message || 'Could not load listings.')
  }

  const rows = data || []
  const hasMore = rows.length > limit
  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    hasMore,
    unconfigured: false,
  }
}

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
