import { supabase } from './supabase.js'

const BUCKET = 'item-photos'
export const PAGE_SIZE = 20

function sortRowsClientSide(rows, sort) {
  if (sort !== 'price_asc' && sort !== 'price_desc') return rows
  return [...rows].sort((a, b) => {
    const aPrice = a.price ?? (sort === 'price_asc' ? Number.MAX_SAFE_INTEGER : -1)
    const bPrice = b.price ?? (sort === 'price_asc' ? Number.MAX_SAFE_INTEGER : -1)
    if (aPrice !== bPrice) {
      return sort === 'price_asc' ? aPrice - bPrice : bPrice - aPrice
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })
}

export async function fetchListings({
  isAuthenticated = false,
  search = '',
  category = 'All',
  listingType = 'all',
  minPrice = '',
  maxPrice = '',
  condition = 'All',
  sort = 'newest',
  offset = 0,
  limit = PAGE_SIZE,
} = {}) {
  if (!supabase) {
    return { items: [], hasMore: false, totalCount: 0, unconfigured: true }
  }

  if (!isAuthenticated) {
    const rpcArgs = {
      p_search: search.trim(),
      p_category: category || 'All',
      p_listing_type: listingType || 'all',
      p_min_price:
        minPrice !== '' && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : null,
      p_max_price:
        maxPrice !== '' && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : null,
      p_condition: condition || 'All',
      p_offset: offset,
      p_limit: limit + 1,
    }

    let usedFallback = false
    let { data, error } = await supabase.rpc('get_public_listings', {
      ...rpcArgs,
      p_sort: sort || 'newest',
    })

    // Fall back gracefully if migration 0015 has not been applied yet.
    if (error && (error.code === 'PGRST202' || /p_sort|function/i.test(error.message || ''))) {
      usedFallback = true
      const fallback = await supabase.rpc('get_public_listings', rpcArgs)
      data = fallback.data
      error = fallback.error
    }

    if (error) {
      throw new Error(error.message || 'Could not load listings.')
    }

    const rawRows = data || []
    const hasMore = rawRows.length > limit
    const sliced = hasMore ? rawRows.slice(0, limit) : rawRows
    const items = usedFallback ? sortRowsClientSide(sliced, sort) : sliced
    const totalCount =
      rawRows[0]?.total_count != null
        ? Number(rawRows[0].total_count)
        : offset + items.length + (hasMore ? 1 : 0)

    return {
      items,
      hasMore,
      totalCount,
      unconfigured: false,
    }
  }

  let query = supabase
    .from('items')
    .select(
      'id, owner_id, title, category, listing_type, price, swap_wanted, condition, photos, status, created_at, owner:profiles!items_owner_id_fkey(year)',
      { count: 'exact' },
    )
    .in('status', ['available', 'reserved'])

  if (sort === 'price_asc') {
    query = query
      .order('price', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
  } else if (sort === 'price_desc') {
    query = query
      .order('price', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  query = query.range(offset, offset + limit)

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

  const { data, count, error } = await query
  if (error) {
    throw new Error(error.message || 'Could not load listings.')
  }

  const rows = data || []
  const hasMore = rows.length > limit
  const items = hasMore ? rows.slice(0, limit) : rows
  return {
    items,
    hasMore,
    totalCount: count ?? offset + items.length,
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

export async function fetchItemById(itemId) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data: item, error: itemError } = await supabase
    .from('items')
    .select('*')
    .eq('id', itemId)
    .maybeSingle()

  if (itemError) {
    throw new Error(itemError.message || 'Could not load this item.')
  }
  if (!item) return null

  const { data: owner, error: ownerError } = await supabase
    .from('profiles')
    .select('id, full_name, year, department, residence, rating_avg, rating_count')
    .eq('id', item.owner_id)
    .maybeSingle()

  if (ownerError) {
    throw new Error(ownerError.message || 'Could not load seller details.')
  }

  return { item, owner }
}

export async function updateItemListing({ userId, itemId, payload, previousPhotos = [] }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { finalUrls, uploadedPaths } = await uploadItemPhotos({
    userId,
    itemId,
    photos: payload.photos,
  })

  const { data, error } = await supabase
    .from('items')
    .update({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      listing_type: payload.listing_type,
      price: payload.price,
      swap_wanted: payload.swap_wanted,
      condition: payload.condition,
      meetup_point: payload.meetup_point,
      photos: finalUrls,
    })
    .eq('id', itemId)
    .eq('owner_id', userId)
    .select()
    .single()

  if (error) {
    await removeStorageFiles(uploadedPaths)
    throw new Error(error.message || 'Could not save changes.')
  }

  const removedUrls = previousPhotos.filter((url) => !finalUrls.includes(url))
  const removedPaths = removedUrls.map(extractStoragePath).filter(Boolean)
  await removeStorageFiles(removedPaths)

  return data
}

export async function setItemVisibility({ userId, itemId, nextStatus }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data, error } = await supabase
    .from('items')
    .update({ status: nextStatus })
    .eq('id', itemId)
    .eq('owner_id', userId)
    .select()
    .single()

  if (error) {
    throw new Error(error.message || 'Could not update listing status.')
  }

  return data
}

export async function deleteItemListing({ userId, item }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { error } = await supabase
    .from('items')
    .delete()
    .eq('id', item.id)
    .eq('owner_id', userId)

  if (error) {
    throw new Error(error.message || 'Could not delete listing.')
  }

  const paths = (item.photos || []).map(extractStoragePath).filter(Boolean)
  await removeStorageFiles(paths)
}
