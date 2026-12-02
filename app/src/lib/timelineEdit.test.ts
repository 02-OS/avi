import assert from 'node:assert/strict'
import test from 'node:test'
import type { Clip } from '../store/useEditorStore'
import { movedClipRange, resolveTrimmedClip, rippleDelete, snapStart } from './timelineEdit.ts'

const clip = (id: string, startFrame: number, endFrame: number): Clip => ({
  id,
  trackId: 'track-1',
  startFrame,
  endFrame,
  label: id,
  color: '#fff',
})

test('movedClipRange keeps the clip duration', () => {
  assert.deepEqual(movedClipRange(10, 19, 40), { startFrame: 40, endFrame: 49 })
  assert.deepEqual(movedClipRange(10, 19, -4), { startFrame: 0, endFrame: 9 })
})

test('snapStart pulls the nearest edge inside the threshold', () => {
  assert.equal(snapStart(12, 10, [0, 10, 100], 8), 10)
  assert.equal(snapStart(92, 10, [100], 8), 90)
  assert.equal(snapStart(40, 10, [0], 8), 40)
})

test('rippleDelete closes the gap after the removed clip', () => {
  const clips = [clip('a', 0, 9), clip('b', 10, 19), clip('c', 30, 34)]
  const next = rippleDelete(clips, 'b')
  assert.deepEqual(
    next.map((item) => [item.id, item.startFrame, item.endFrame]),
    [
      ['a', 0, 9],
      ['c', 20, 24],
    ]
  )
})

test('resolveTrimmedClip clamps right-edge drag without moving startFrame backward', () => {
  const mediaClip: Clip = {
    id: 'm1',
    trackId: 'track-1',
    startFrame: 20,
    endFrame: 49,
    label: 'Media',
    color: '#e94560',
    mediaType: 'video',
    mediaStart: 10,
    mediaEnd: 39,
    mediaDurationFrames: 60,
  }

  // Dragging right edge left past startFrame must clamp endFrame to startFrame, not drag startFrame left.
  const clampedLeft = resolveTrimmedClip(mediaClip, 20, 5, 'right')
  assert.equal(clampedLeft.startFrame, 20)
  assert.equal(clampedLeft.endFrame, 20)
  assert.equal(clampedLeft.mediaStart, 10)
  assert.equal(clampedLeft.mediaEnd, 10)

  // Dragging right edge past current endFrame extends within mediaDurationFrames.
  const extendedRight = resolveTrimmedClip(mediaClip, 20, 90, 'right')
  assert.equal(extendedRight.startFrame, 20)
  assert.equal(extendedRight.endFrame, 69)
  assert.equal(extendedRight.mediaEnd, 59)
})

test('resolveTrimmedClip allows extending and trimming still image clips freely', () => {
  const imageClip: Clip = {
    id: 'img-1',
    trackId: 'track-1',
    startFrame: 10,
    endFrame: 99,
    label: 'Title Card.png',
    color: '#059669',
    mediaType: 'image',
    mediaStart: 0,
    mediaEnd: 89,
    mediaDurationFrames: 90,
  }

  // Extending past the initial 90-frame duration must not be clamped.
  const extended = resolveTrimmedClip(imageClip, 10, 249, 'right')
  assert.equal(extended.startFrame, 10)
  assert.equal(extended.endFrame, 249)
  assert.equal(extended.mediaStart, 0)
  assert.equal(extended.mediaEnd, 239)
  assert.equal(extended.mediaDurationFrames, undefined)

  // Trimming the left edge earlier than original startFrame must also work.
  const extendedLeft = resolveTrimmedClip(imageClip, 0, 99, 'left')
  assert.equal(extendedLeft.startFrame, 0)
  assert.equal(extendedLeft.endFrame, 99)
  assert.equal(extendedLeft.mediaStart, 0)
  assert.equal(extendedLeft.mediaEnd, 99)
  assert.equal(extendedLeft.mediaDurationFrames, undefined)
})
