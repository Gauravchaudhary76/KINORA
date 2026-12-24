import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MapTileConfig } from '../../types/run'

interface LatLng {
  lat: number
  lng: number
}

interface RunMapCanvasProps {
  points: LatLng[]
  currentPosition?: LatLng | null
  mapConfig: MapTileConfig
  heightClass?: string
  interactiveRouteDraw?: boolean
  onAddRoutePoint?: (pt: LatLng) => void
  label?: string
}

function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

export function RunMapCanvas({
  points,
  currentPosition,
  mapConfig,
  heightClass = 'h-72',
  interactiveRouteDraw = false,
  onAddRoutePoint,
  label = 'GPS Route Map',
}: RunMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const onAddRef = useRef(onAddRoutePoint)
  useEffect(() => {
    onAddRef.current = onAddRoutePoint
  }, [onAddRoutePoint])

  const initialPosRef = useRef(currentPosition)
  const initialPtsRef = useRef(points)

  const [mapReady, setMapReady] = useState(false)
  const webglOk = useMemo(() => isWebGLSupported(), [])

  // Build MapLibre raster style from configurable tile provider
  const rasterStyle = useMemo<maplibregl.StyleSpecification>(
    () => ({
      version: 8,
      sources: {
        'custom-raster-tiles': {
          type: 'raster',
          tiles: [mapConfig.tileUrlTemplate],
          tileSize: 256,
          attribution: mapConfig.attribution,
          maxzoom: mapConfig.maxZoom,
        },
      },
      layers: [
        {
          id: 'dark-backdrop',
          type: 'background',
          paint: {
            'background-color': '#0b1017',
          },
        },
        {
          id: 'custom-raster-layer',
          type: 'raster',
          source: 'custom-raster-tiles',
          paint: {
            'raster-brightness-max': 0.85,
            'raster-contrast': 0.12,
            'raster-saturation': -0.35,
          },
        },
      ],
    }),
    [mapConfig]
  )

  useEffect(() => {
    if (!webglOk || !containerRef.current) return

    const initPos = initialPosRef.current
    const initPts = initialPtsRef.current
    const initialCenter: [number, number] = initPos
      ? [initPos.lng, initPos.lat]
      : initPts.length > 0
        ? [initPts[0].lng, initPts[0].lat]
        : [77.209, 28.6139]

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: rasterStyle,
      center: initialCenter,
      zoom: initPts.length > 0 || initPos ? 14 : 11,
      attributionControl: { compact: true },
    })

    map.addControl(new maplibregl.NavigationControl(), 'top-right')

    map.on('error', () => {
      // Prevent noisy console exceptions when external tile providers are offline/restricted
    })

    map.on('load', () => {
      map.addSource('run-route-source', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: initialPtsRef.current.map((p) => [p.lng, p.lat]),
          },
        },
      })

      map.addLayer({
        id: 'run-route-glow',
        type: 'line',
        source: 'run-route-source',
        paint: {
          'line-color': '#a3e635',
          'line-width': 8,
          'line-opacity': 0.28,
        },
      })

      map.addLayer({
        id: 'run-route-line',
        type: 'line',
        source: 'run-route-source',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#a3e635',
          'line-width': 4,
        },
      })

      setMapReady(true)
    })

    if (interactiveRouteDraw) {
      map.on('click', (e: maplibregl.MapMouseEvent) => {
        onAddRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })
      })
    }

    mapRef.current = map
    return () => {
      markerRef.current?.remove()
      markerRef.current = null
      map.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [webglOk, rasterStyle, interactiveRouteDraw])

  // Update route GeoJSON & current location marker dynamically
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const src = map.getSource('run-route-source') as
      | maplibregl.GeoJSONSource
      | undefined
    if (src) {
      src.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: points.map((p) => [p.lng, p.lat]),
        },
      })
    }

    if (currentPosition) {
      if (!markerRef.current) {
        const el = document.createElement('div')
        el.className =
          'w-4 h-4 rounded-full bg-lime-400 border-2 border-black shadow-[0_0_16px_rgba(163,230,53,0.9)]'
        markerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([currentPosition.lng, currentPosition.lat])
          .addTo(map)
      } else {
        markerRef.current.setLngLat([currentPosition.lng, currentPosition.lat])
      }
      map.easeTo({
        center: [currentPosition.lng, currentPosition.lat],
        duration: 500,
      })
    } else if (points.length >= 2) {
      const bounds = new maplibregl.LngLatBounds()
      points.forEach((p) => bounds.extend([p.lng, p.lat]))
      map.fitBounds(bounds, { padding: 42, maxZoom: 16, duration: 400 })
    }
  }, [points, currentPosition, mapReady])

  // Clean fallback when WebGL is unavailable (e.g. headless test runner)
  if (!webglOk) {
    const minLat = points.length ? Math.min(...points.map((p) => p.lat)) : 0
    const maxLat = points.length ? Math.max(...points.map((p) => p.lat)) : 1
    const minLng = points.length ? Math.min(...points.map((p) => p.lng)) : 0
    const maxLng = points.length ? Math.max(...points.map((p) => p.lng)) : 1
    const spanLat = Math.max(0.0001, maxLat - minLat)
    const spanLng = Math.max(0.0001, maxLng - minLng)

    const polyPoints = points
      .map((p) => {
        const x = 20 + ((p.lng - minLng) / spanLng) * 180
        const y = 110 - ((p.lat - minLat) / spanLat) * 85
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

    return (
      <div
        className={`relative w-full ${heightClass} rounded-2xl bg-black/50 border border-[var(--ff-border)] overflow-hidden flex items-center justify-center`}
        aria-label={label}
      >
        {points.length >= 2 ? (
          <svg viewBox="0 0 220 130" className="w-full h-full max-w-[320px]">
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#a3e635"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <div className="text-center px-4">
            <div className="text-xs font-semibold text-lime-400">
              {mapConfig.providerName}
            </div>
            <div className="text-[11px] text-[var(--ff-muted)] mt-1">
              {interactiveRouteDraw
                ? 'Route map ready (WebGL required for live tiles).'
                : 'Awaiting recorded GPS coordinates.'}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[var(--ff-border)] bg-black/40`}
    >
      <div ref={containerRef} className="w-full h-full" aria-label={label} />
      <div className="pointer-events-none absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-[10px] text-[var(--ff-muted)]">
        {mapConfig.providerName}
      </div>
    </div>
  )
}
