// Asks Cloudinary for a resized, compressed copy instead of the full original.
export function sizedImage(url, width) {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/v")) return url
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto:best,c_limit,w_${width}/`)
}

const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024 // Vercel rejects requests over 4.5MB
const MAX_SIDE = 2560
const MAX_LOGO_SIDE = 800
const UPLOADABLE = ["image/jpeg", "image/png", "image/gif"]

// Shrinks big photos in the browser so they can be uploaded at all.
// Small ones are sent untouched. Logos become PNGs to keep their transparency.
export async function prepareForUpload(file, { isLogo = false } = {}) {
  if (file.size <= MAX_UPLOAD_BYTES && UPLOADABLE.includes(file.type)) return file

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(`"${file.name}" can't be read as an image. Please use a JPG or PNG.`)
  }

  const scale = Math.min(1, (isLogo ? MAX_LOGO_SIDE : MAX_SIDE) / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  if (isLogo) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"))
    if (blob) return new File([blob], "logo.png", { type: "image/png" })
  }

  for (const quality of [0.92, 0.85, 0.75, 0.6]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" })
    }
  }
  throw new Error(`"${file.name}" is too large to upload.`)
}
