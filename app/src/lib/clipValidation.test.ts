import assert from 'node:assert/strict'
import test from 'node:test'
import type { Clip, Track } from '../store/useEditorStore'
import { getSafeMediaTrimProps, normalizeTimeline, repairClip, validateClip } from './clipValidation.ts'

test('getSafeMediaTrimProps uses Remotion 4 exclusive end source coordinates', () => {
  const clip: Clip = {
    id: 'clip-1',
    trackId: 'track-1',
    startFrame: 0,
    endFrame: 39,
    label: 'Clip',
    color: '#e94560',
    mediaType: 'video',
    mediaStart: 100,
    mediaEnd: 139,
    mediaDurationFrames: 150,
  }

  assert.equal(validateClip(clip), true)
  const trim = getSafeMediaTrimProps(clip)
  assert.equal(trim.trimBefore, 100)
  assert.equal(trim.trimAfter, 140)
  assert.ok(trim.trimAfter! > trim.trimBefore!)
})

test('getSafeMediaTrimProps omits trimAfter when tail is untrimmed', () => {
  const clip: Clip = {
    id: 'clip-2',
    trackId: 'track-1',
    startFrame: 0,
    endFrame: 49,
    label: 'Clip 2',
    color: '#e94560',
    mediaType: 'video',
    mediaStart: 100,
    mediaEnd: 149,
    mediaDurationFrames: 150,
  }

  const trim = getSafeMediaTrimProps(clip)
  assert.equal(trim.trimBefore, 100)
  assert.equal(trim.trimAfter, undefined)
})

test('normalizeTimeline preserves intentional intro gaps', () => {
  const tracks: Track[] = [
    {
      id: 'track-1',
      name: 'Video 1',
      type: 'video',
      clips: [
        {
          id: 'clip-1',
          trackId: 'track-1',
          startFrame: 30,
          endFrame: 89,
          label: 'Intro Offset',
          color: '#e94560',
        },
      ],
    },
  ]

  const result = normalizeTimeline(tracks)
  assert.equal(result.offsetFrames, 0)
  assert.equal(result.tracks[0]?.clips[0]?.startFrame, 30)
  assert.equal(result.tracks[0]?.clips[0]?.endFrame, 89)
})

test('validateClip and repairClip keep extended and split still images valid', () => {
  const extendedImage: Clip = {
    id: 'img-1',
    trackId: 'track-1',
    startFrame: 0,
    endFrame: 299,
    label: 'Poster.png',
    color: '#059669',
    mediaType: 'image',
    mediaStart: 0,
    mediaEnd: 299,
    mediaDurationFrames: 90,
  }

  assert.equal(validateClip(extendedImage), true)

  const repaired = repairClip(extendedImage)
  assert.ok(repaired)
  assert.equal(repaired.startFrame, 0)
  assert.equal(repaired.endFrame, 299)
  assert.equal(repaired.mediaStart, 0)
  assert.equal(repaired.mediaEnd, 299)
  assert.equal(repaired.mediaDurationFrames, undefined)

  // Both halves of a split still image stay valid.
  const leftHalf: Clip = {
    ...repaired,
    endFrame: 149,
    mediaStart: 0,
    mediaEnd: 149,
  }
  const rightHalf: Clip = {
    ...repaired,
    id: 'img-1-b',
    startFrame: 150,
    endFrame: 299,
    mediaStart: 0,
    mediaEnd: 149,
  }
  assert.equal(validateClip(leftHalf), true)
  assert.equal(validateClip(rightHalf), true)
})
