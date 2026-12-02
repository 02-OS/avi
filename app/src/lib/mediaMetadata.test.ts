import assert from 'node:assert/strict'
import test from 'node:test'
import { detectMediaMetadata } from './mediaMetadata.ts'

test('detectMediaMetadata resolves image dimensions and revokes objectUrl on onload', async () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL
  const originalImage = globalThis.Image

  const createdUrls: string[] = []
  const revokedUrls: string[] = []

  URL.createObjectURL = () => {
    const nextUrl = `blob:test-image-${createdUrls.length + 1}`
    createdUrls.push(nextUrl)
    return nextUrl
  }
  URL.revokeObjectURL = (url: string) => {
    revokedUrls.push(url)
  }

  const assignedSrcs: string[] = []

  class MockLoadedImage {
    naturalWidth = 1920
    naturalHeight = 1080
    onload: (() => void) | null = null
    onerror: (() => void) | null = null

    set src(value: string) {
      assignedSrcs.push(value)
      queueMicrotask(() => {
        this.onload?.()
      })
    }
  }

  Object.defineProperty(globalThis, 'Image', {
    configurable: true,
    writable: true,
    value: MockLoadedImage,
  })

  try {
    const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })
    const result = await detectMediaMetadata(blob, 'image')

    assert.deepEqual(result, {
      durationSeconds: null,
      width: 1920,
      height: 1080,
    })
    assert.equal(createdUrls.length, 1)
    assert.deepEqual(assignedSrcs, createdUrls)
    assert.deepEqual(revokedUrls, createdUrls)
  } finally {
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: originalImage,
    })
  }
})

test('detectMediaMetadata resolves null dimensions and revokes objectUrl on image onerror', async () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL
  const originalImage = globalThis.Image

  const createdUrls: string[] = []
  const revokedUrls: string[] = []

  URL.createObjectURL = () => {
    const nextUrl = `blob:test-broken-image-${createdUrls.length + 1}`
    createdUrls.push(nextUrl)
    return nextUrl
  }
  URL.revokeObjectURL = (url: string) => {
    revokedUrls.push(url)
  }

  const assignedSrcs: string[] = []

  class MockBrokenImage {
    naturalWidth = 0
    naturalHeight = 0
    onload: (() => void) | null = null
    onerror: (() => void) | null = null

    set src(value: string) {
      assignedSrcs.push(value)
      queueMicrotask(() => {
        this.onerror?.()
      })
    }
  }

  Object.defineProperty(globalThis, 'Image', {
    configurable: true,
    writable: true,
    value: MockBrokenImage,
  })

  try {
    const blob = new Blob(['not-an-image'], { type: 'image/png' })
    const result = await detectMediaMetadata(blob, 'image')

    assert.deepEqual(result, {
      durationSeconds: null,
      width: null,
      height: null,
    })
    assert.equal(createdUrls.length, 1)
    assert.deepEqual(assignedSrcs, createdUrls)
    assert.deepEqual(revokedUrls, createdUrls)
  } finally {
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: originalImage,
    })
  }
})
