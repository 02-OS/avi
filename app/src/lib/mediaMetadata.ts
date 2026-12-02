export interface MediaMetadataResult {
  durationSeconds: number | null
  width: number | null
  height: number | null
}

export const detectMediaMetadata = (
  file: Blob,
  fileType: 'video' | 'audio' | 'image'
): Promise<MediaMetadataResult> =>
  new Promise<MediaMetadataResult>((resolve) => {
    const TIMEOUT_MS = 15_000
    let settled = false
    const objectUrl = URL.createObjectURL(file)

    const cleanup = () => {
      clearTimeout(timeoutId)
      URL.revokeObjectURL(objectUrl)
    }

    const finish = (value: MediaMetadataResult) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(value)
    }

    const timeoutId = setTimeout(() => {
      finish({ durationSeconds: null, width: null, height: null })
    }, TIMEOUT_MS)

    if (fileType === 'image') {
      const image = new Image()

      image.onload = () => {
        finish({
          durationSeconds: null,
          width: image.naturalWidth || null,
          height: image.naturalHeight || null,
        })
      }

      image.onerror = () => {
        finish({ durationSeconds: null, width: null, height: null })
      }

      image.src = objectUrl
      return
    }

    const media = document.createElement(fileType === 'audio' ? 'audio' : 'video')

    media.preload = 'metadata'
    media.onloadedmetadata = () => {
      const durationSeconds = Number.isFinite(media.duration) ? media.duration : null
      finish({
        durationSeconds,
        width:
          fileType === 'video' && Number.isFinite((media as HTMLVideoElement).videoWidth)
            ? (media as HTMLVideoElement).videoWidth
            : null,
        height:
          fileType === 'video' && Number.isFinite((media as HTMLVideoElement).videoHeight)
            ? (media as HTMLVideoElement).videoHeight
            : null,
      })
    }

    media.onerror = () => {
      finish({ durationSeconds: null, width: null, height: null })
    }

    media.src = objectUrl
  })
