'use client'
import { useRef, useEffect } from 'react'
import { StaticElevation } from './StaticElevation'

// Normalized elevation profile [x(0–1), y(0–1)] — y: 0=bottom, 1=top
const POINTS: [number, number][] = [
  [0.000, 0.13], [0.050, 0.11], [0.100, 0.14], [0.150, 0.22],
  [0.200, 0.38], [0.250, 0.53], [0.300, 0.66], [0.350, 0.73],
  [0.388, 0.76], [0.413, 0.71], [0.463, 0.76], [0.500, 0.81],
  [0.538, 0.84], [0.575, 0.86], [0.613, 0.80], [0.638, 0.73],
  [0.663, 0.78], [0.700, 0.70], [0.738, 0.63], [0.775, 0.67],
  [0.813, 0.57], [0.850, 0.49], [0.888, 0.42], [0.925, 0.35],
  [0.963, 0.25], [1.000, 0.15],
]

// Peak is index 15 (y=0.86)
const PEAK_IDX = POINTS.reduce((max, [, y], i) => (y > POINTS[max][1] ? i : max), 0)

export default function ElevationCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Skip on mobile or reduced-motion — static SVG is already rendered
    if (
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    let isCancelled = false
    let rafId = 0
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let disposeAll: (() => void) | null = null
    let observerRef: IntersectionObserver | null = null

    import('three').then((THREE) => {
      if (isCancelled || !container) return

      const width = container.clientWidth
      const height = container.clientHeight

      // Scene
      const scene = new THREE.Scene()
      scene.background = new THREE.Color('#0a0a0a')

      // OrthographicCamera: (0,0)=bottom-left, (width,height)=top-right
      const camera = new THREE.OrthographicCamera(0, width, height, 0, -10, 10)

      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true })
      } catch {
        return // WebGL unavailable — static SVG stays
      }
      renderer.setSize(width, height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

      // Replace static SVG with the Three.js canvas
      container.innerHTML = ''
      container.appendChild(renderer.domElement)

      // Map normalized points → pixel space
      const padX = 24
      const padYBottom = 44 // space for axis labels
      const padYTop = 16
      const drawW = width - padX * 2
      const drawH = height - padYBottom - padYTop

      const vectors = POINTS.map(
        ([nx, ny]) =>
          new THREE.Vector3(
            padX + nx * drawW,
            padYBottom + ny * drawH,
            0,
          ),
      )

      // Elevation line
      const geo = new THREE.BufferGeometry().setFromPoints(vectors)
      geo.setDrawRange(0, 0)
      const mat = new THREE.LineBasicMaterial({ color: '#ff7a45' })
      scene.add(new THREE.Line(geo, mat))

      // Summit dot
      const peak = vectors[PEAK_IDX]
      const dotGeo = new THREE.CircleGeometry(3, 16)
      const dotMat = new THREE.MeshBasicMaterial({ color: '#ff7a45' })
      const dot = new THREE.Mesh(dotGeo, dotMat)
      dot.position.set(peak.x, peak.y, 0)
      dot.visible = false
      scene.add(dot)

      renderer.render(scene, camera)

      // Draw-in animation
      let progress = 0
      const totalPts = vectors.length

      const animate = () => {
        progress = Math.min(progress + 0.022, 1)
        geo.setDrawRange(0, Math.max(2, Math.floor(progress * totalPts)))
        if (progress >= PEAK_IDX / totalPts) dot.visible = true
        renderer.render(scene, camera)
        if (progress < 1) rafId = requestAnimationFrame(animate)
      }

      observerRef = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            animate()
            observerRef?.disconnect()
          }
        },
        { threshold: 0.3 },
      )
      observerRef.observe(container)

      disposeAll = () => {
        renderer.dispose()
        geo.dispose()
        mat.dispose()
        dotGeo.dispose()
        dotMat.dispose()
      }
    })

    return () => {
      isCancelled = true
      cancelAnimationFrame(rafId)
      observerRef?.disconnect()
      disposeAll?.()
    }
  }, [])

  return (
    <div ref={containerRef} className="h-full w-full">
      <StaticElevation className="h-full" />
    </div>
  )
}
