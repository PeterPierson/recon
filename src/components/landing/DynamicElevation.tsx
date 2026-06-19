'use client'
import dynamic from 'next/dynamic'
import { StaticElevation } from './StaticElevation'

const ElevationCanvas = dynamic(() => import('./ElevationCanvas'), {
  ssr: false,
  loading: () => <StaticElevation className="h-full" />,
})

export function DynamicElevation() {
  return <ElevationCanvas />
}
