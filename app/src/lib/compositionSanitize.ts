import type { Track } from '../store/useEditorStore'

/**
 * Strip volatile/sensitive local playback URLs (loopback MediaServer token URLs,
 * blob URLs, and local proxy URLs) before persisting to localStorage/Supabase
 * or sending composition context to /api/prompt.
 */
export function sanitizeCompositionForExternal(tracks: Track[]): Track[] {
  return tracks.map((track) => ({
    ...track,
    clips: track.clips.map((clip) => {
      const sanitized = { ...clip }
      delete sanitized.assetUrl
      delete sanitized.previewUrl
      return sanitized
    }),
  }))
}

/**
 * Re-attach local playback assetUrl and previewUrl from the current editor
 * tracks onto tracks returned by /api/prompt or local prompt editing.
 */
export function restoreLocalMediaUrls(nextTracks: Track[], currentTracks: Track[]): Track[] {
  const assetUrlsByAssetId = new Map<string, string>()
  const previewUrlsByAssetId = new Map<string, string>()
  const assetUrlsByClipId = new Map<string, string>()
  const previewUrlsByClipId = new Map<string, string>()

  for (const track of currentTracks) {
    for (const clip of track.clips) {
      if (clip.assetId && clip.assetUrl) {
        assetUrlsByAssetId.set(clip.assetId, clip.assetUrl)
      }
      if (clip.assetId && clip.previewUrl) {
        previewUrlsByAssetId.set(clip.assetId, clip.previewUrl)
      }
      if (clip.assetUrl) {
        assetUrlsByClipId.set(clip.id, clip.assetUrl)
      }
      if (clip.previewUrl) {
        previewUrlsByClipId.set(clip.id, clip.previewUrl)
      }
    }
  }

  return nextTracks.map((track) => ({
    ...track,
    clips: track.clips.map((clip) => {
      const restoredAssetUrl =
        clip.assetUrl ??
        (clip.assetId ? assetUrlsByAssetId.get(clip.assetId) : undefined) ??
        assetUrlsByClipId.get(clip.id)
      const restoredPreviewUrl =
        clip.previewUrl ??
        (clip.assetId ? previewUrlsByAssetId.get(clip.assetId) : undefined) ??
        previewUrlsByClipId.get(clip.id)

      return {
        ...clip,
        ...(restoredAssetUrl !== undefined ? { assetUrl: restoredAssetUrl } : {}),
        ...(restoredPreviewUrl !== undefined ? { previewUrl: restoredPreviewUrl } : {}),
      }
    }),
  }))
}
