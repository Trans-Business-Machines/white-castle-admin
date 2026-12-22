/**
 * Browser-side image preparation for uploads.
 *
 * Phone camera photos are often 12–48 MP and several megabytes, while the
 * admin only needs enough resolution to read documents or show room photos.
 * Resizing and re-encoding in the browser makes mobile uploads dramatically
 * faster and strips bulky EXIF metadata before the file leaves the device.
 * PDFs and other non-image files pass through untouched.
 */

export interface UploadImageProfile {
  /** Longest side of the resized image, in pixels. */
  maxDimension: number
  /** JPEG quality passed to canvas.toBlob (0–1). */
  quality: number
  /** Files at or below this size are already fast and sent untouched. */
  skipUnderBytes?: number
  /** Try lower JPEG qualities until the result is at or below this size. */
  maxBytes?: number
}

export const UPLOAD_IMAGE_PROFILES = {
  /** ID scans: keep text legible while cutting multi-megabyte camera photos. */
  guestId: {
    maxDimension: 2400,
    quality: 0.86,
    skipUnderBytes: 400 * 1024,
    maxBytes: 2 * 1024 * 1024,
  },
  /** Receipts/screenshots/bank slips: sharp text, much smaller file. */
  paymentProof: {
    maxDimension: 2400,
    quality: 0.86,
    skipUnderBytes: 350 * 1024,
    maxBytes: 2 * 1024 * 1024,
  },
  /** Room/housekeeping photos: plenty of detail for cards at a fraction of the size. */
  photo: {
    maxDimension: 1600,
    quality: 0.8,
    skipUnderBytes: 250 * 1024,
    maxBytes: 900 * 1024,
  },
} as const satisfies Record<string, UploadImageProfile>

const COMPRESSIBLE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
])

interface LoadedImage {
  source: CanvasImageSource
  width: number
  height: number
  close: () => void
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      }
    } catch {
      // Fall through to <img> for browsers with partial support.
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error("Could not read image"))
      element.src = url
    })
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

function encodeJpeg(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality)
  })
}

/** Resize/re-encode one image; falls back to the original on any failure. */
export async function prepareImageForUpload(
  file: File,
  profile: UploadImageProfile
): Promise<File> {
  if (!COMPRESSIBLE_IMAGE_TYPES.has(file.type.toLowerCase())) return file
  if (profile.skipUnderBytes != null && file.size <= profile.skipUnderBytes) {
    return file
  }

  let image: LoadedImage | null = null
  try {
    image = await loadImage(file)
    if (!image.width || !image.height) return file

    const scale = Math.min(
      1,
      profile.maxDimension / Math.max(image.width, image.height)
    )
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) return file

    // Flatten transparent PNGs onto white so JPEG doesn't turn them black.
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = "high"
    context.drawImage(image.source, 0, 0, width, height)

    let blob = await encodeJpeg(canvas, profile.quality)
    if (!blob) return file

    if (profile.maxBytes != null && blob.size > profile.maxBytes) {
      for (const quality of [0.78, 0.68, 0.58]) {
        if (blob.size <= profile.maxBytes) break
        if (quality >= profile.quality) continue
        const next = await encodeJpeg(canvas, quality)
        if (!next) break
        if (next.size < blob.size) blob = next
      }
    }

    // Never make an upload larger than the file the user picked.
    if (blob.size >= file.size) return file

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image"
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    })
  } catch {
    // Compression is an optimisation: a failure should not block the upload.
    return file
  } finally {
    image?.close()
  }
}

/** Prepare a list sequentially to keep memory use predictable on phones. */
export async function prepareImagesForUpload(
  files: File[],
  profile: UploadImageProfile
): Promise<File[]> {
  const prepared: File[] = []
  for (const file of files) {
    prepared.push(await prepareImageForUpload(file, profile))
  }
  return prepared
}

/** Axios upload-progress config; undefined when no callback was supplied. */
export function uploadProgressConfig(
  onProgress?: (percent: number) => void
) {
  if (!onProgress) return undefined
  return {
    onUploadProgress: (event: { loaded: number; total?: number }) => {
      if (!event.total) return
      onProgress(
        Math.min(99, Math.round((event.loaded / event.total) * 100))
      )
    },
  }
}
