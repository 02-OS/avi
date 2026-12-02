import assert from 'node:assert/strict'
import test from 'node:test'
import { readLocalProject, writeLocalProject } from './localProject.ts'

test('local project round-trips through storage', () => {
  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    },
  })

  writeLocalProject({
    tracks: [],
    totalFrames: 150,
    fps: 30,
  })

  assert.deepEqual(readLocalProject(), {
    tracks: [],
    totalFrames: 150,
    fps: 30,
  })
})

test('a corrupt local project reads as empty', () => {
  const memory = new Map<string, string>([['avi.localProject.v1', '{not json']])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    },
  })

  assert.equal(readLocalProject(), null)
})

test('writeLocalProject strips volatile assetUrl and previewUrl before persisting', () => {
  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    },
  })

  writeLocalProject({
    tracks: [
      {
        id: 't1',
        name: 'Video 1',
        type: 'video',
        muted: false,
        clips: [
          {
            id: 'c1',
            trackId: 't1',
            label: 'clip.mp4',
            startFrame: 0,
            endFrame: 59,
            color: '#1a6cf0',
            mediaType: 'video',
            assetId: 'asset-42',
            assetUrl: 'http://127.0.0.1:49000/media?path=%2Ftmp%2Fclip.mp4&token=secret-token',
            previewUrl: 'http://127.0.0.1:49000/media?path=%2Ftmp%2Fproxy.mp4&token=secret-token',
          },
        ],
      },
    ],
    totalFrames: 150,
    fps: 30,
  })

  const raw = memory.get('avi.localProject.v1') ?? ''
  assert.equal(raw.includes('secret-token'), false)
  assert.equal(raw.includes('assetUrl'), false)
  assert.equal(raw.includes('previewUrl'), false)
  const restored = readLocalProject()
  assert.equal(restored?.tracks[0].clips[0].assetId, 'asset-42')
})
