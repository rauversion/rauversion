export const megabyte = 1024 * 1024
export const maxSize = category => category === "dj_set" ? 700 : 400
export const titleFromFile = file => file.name.replace(/\.[^/.]+$/, "")

export function selectMedia(selection, limit) {
  const media = selection.filter(file => file.type.startsWith("audio/") || file.type.startsWith("video/"))
  const valid = media.filter(file => file.size <= limit * megabyte)
  return { valid, invalidType: media.length !== selection.length, oversized: valid.length !== media.length }
}

// Keep successful blobs when one file fails, so a retry only transfers missing files.
export async function uploadBatch(entries, transfer, update) {
  const missing = entries.filter(entry => !entry.blobId)
  const results = await Promise.all(missing.map(async ({ id, file }) => {
    update(id, { error: false, progress: 0 })
    try {
      const blobId = await transfer(file, progress => update(id, { progress }))
      update(id, { blobId, progress: 100 })
      return true
    } catch {
      update(id, { error: true, progress: 0 })
      return false
    }
  }))
  return results.every(Boolean)
}
