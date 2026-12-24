/**
 * Shared local browser camera helper used by FuelScan scanners.
 * Always tries rear camera first on mobile and falls back to any available
 * camera on laptops/desktops.
 */
export async function openCameraStream(): Promise<MediaStream> {
  if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') {
    throw new Error('INSECURE_CONTEXT')
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('UNAVAILABLE')
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    })
  } catch (err) {
    const domErr = err as DOMException
    // Do not retry if the user explicitly denied permission
    if (
      domErr?.name === 'NotAllowedError' ||
      domErr?.name === 'PermissionDeniedError'
    ) {
      throw err
    }
    // Fallback for desktop webcams or strict constraint errors
    return navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    })
  }
}

export async function attachStreamToVideo(
  video: HTMLVideoElement,
  stream: MediaStream
): Promise<void> {
  if (video.srcObject !== stream) {
    video.srcObject = stream
  }
  video.muted = true
  video.playsInline = true

  if (video.readyState < 1) {
    await new Promise<void>((resolve) => {
      const done = () => {
        video.removeEventListener('loadedmetadata', done)
        resolve()
      }
      video.addEventListener('loadedmetadata', done, { once: true })
      window.setTimeout(done, 1200)
    })
  }

  try {
    await video.play()
  } catch {
    // Some WebViews/headless test environments auto-play or disallow programmatic play()
  }
}

export function formatCameraErrorMessage(
  err: unknown,
  fallbackInstruction: string
): string {
  if (err instanceof Error && err.message === 'INSECURE_CONTEXT') {
    return `Camera access requires HTTPS or localhost. ${fallbackInstruction}`
  }
  if (err instanceof Error && err.message === 'UNAVAILABLE') {
    return `Camera capture is unavailable in this browser. ${fallbackInstruction}`
  }
  const domErr = err as DOMException
  if (
    domErr?.name === 'NotAllowedError' ||
    domErr?.name === 'PermissionDeniedError'
  ) {
    return `Camera permission was denied. Allow camera access in browser/app settings, or ${fallbackInstruction}`
  }
  if (domErr?.name === 'NotFoundError' || domErr?.name === 'DevicesNotFoundError') {
    return `No camera device was detected on this device. ${fallbackInstruction}`
  }
  if (domErr?.name === 'NotReadableError' || domErr?.name === 'TrackStartError') {
    return `Camera is currently in use by another app or tab. Close it and retry, or ${fallbackInstruction}`
  }
  return `Could not start camera. ${fallbackInstruction}`
}
