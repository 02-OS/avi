import assert from 'node:assert/strict'
import test from 'node:test'
import type { Track } from '../store/useEditorStore'
import { restoreLocalMediaUrls, sanitizeCompositionForExternal } from './compositionSanitize.ts'

test('sanitizeCompositionForExternal strips assetUrl and previewUrl while preserving assetId', () => {
  const tracks: Track[] = [
    {
      id: 'track-video',
      name: 'Video 1',
      type: 'video',
      muted: false,
      clips: [
        {
          id: 'clip-1',
          trackId: 'track-video',
          label: 'Intro.mp4',
          startFrame: 0,
          endFrame: 89,
          color: '#1a6cf0',
          mediaType: 'video',
          assetId: 'asset-123',
          assetUrl: 'http://127.0.0.1:49152/media?path=%2Fhome%2Fuser%2Fsecret.mp4&token=deadbeef',
          previewUrl: 'http://127.0.0.1:49152/media?path=%2Fhome%2Fuser%2F.cache%2Fproxy.mp4&token=deadbeef',
          mediaStart: 0,
          mediaEnd: 89,
          mediaDurationFrames: 120,
        },
      ],
    },
  ]

  const sanitized = sanitizeCompositionForExternal(tracks)
  const serialized = JSON.stringify(sanitized)

  assert.equal(sanitized[0].clips[0].assetId, 'asset-123')
  assert.equal(sanitized[0].clips[0].assetUrl, undefined)
  assert.equal(sanitized[0].clips[0].previewUrl, undefined)
  assert.equal('assetUrl' in sanitized[0].clips[0], false)
  assert.equal('previewUrl' in sanitized[0].clips[0], false)
  assert.equal(serialized.includes('deadbeef'), false)
  assert.equal(serialized.includes('/home/user'), false)
  // Original input is not mutated.
  assert.ok(tracks[0].clips[0].assetUrl?.includes('deadbeef'))
})

test('restoreLocalMediaUrls restores assetUrl and previewUrl for kept and split clips', () => {
  const currentTracks: Track[] = [
    {
      id: 'track-video',
      name: 'Video 1',
      type: 'video',
      muted: false,
      clips: [
        {
          id: 'clip-1',
          trackId: 'track-video',
          label: 'Intro.mp4',
          startFrame: 0,
          endFrame: 89,
          color: '#1a6cf0',
          mediaType: 'video',
          assetId: 'asset-123',
          assetUrl: 'http://127.0.0.1:49152/media?path=%2Fclip.mp4&token=tok1',
          previewUrl: 'http://127.0.0.1:49152/media?path=%2Fproxy.mp4&token=tok1',
          mediaStart: 0,
          mediaEnd: 89,
        },
      ],
    },
  ]

  const returnedTracks: Track[] = [
    {
      id: 'track-video',
      name: 'Video 1',
      type: 'video',
      muted: false,
      clips: [
        {
          id: 'clip-1',
          trackId: 'track-video',
          label: 'Intro.mp4',
          startFrame: 0,
          endFrame: 44,
          color: '#1a6cf0',
          mediaType: 'video',
          assetId: 'asset-123',
          mediaStart: 0,
          mediaEnd: 44,
        },
        {
          id: 'clip-1-b',
          trackId: 'track-video',
          label: 'Intro.mp4',
          startFrame: 45,
          endFrame: 89,
          color: '#1a6cf0',
          mediaType: 'video',
          assetId: 'asset-123',
          mediaStart: 45,
          mediaEnd: 89,
        },
      ],
    },
  ]

  const restored = restoreLocalMediaUrls(returnedTracks, currentTracks)
  assert.equal(restored[0].clips[0].assetUrl, currentTracks[0].clips[0].assetUrl)
  assert.equal(restored[0].clips[0].previewUrl, currentTracks[0].clips[0].previewUrl)
  assert.equal(restored[0].clips[1].assetUrl, currentTracks[0].clips[0].assetUrl)
  assert.equal(restored[0].clips[1].previewUrl, currentTracks[0].clips[0].previewUrl)
})
