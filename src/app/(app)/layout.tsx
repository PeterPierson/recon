import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-6 pb-24 pt-12 md:px-8">
        {children}
      </main>
      <Footer />
    </>
  )
}
