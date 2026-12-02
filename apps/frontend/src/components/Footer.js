import Image from 'next/image'
import { Phone, Mail, Globe } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-[#d5e2ee] py-6 mt-8" style={{ background: 'var(--qs-bg)' }}>
      <div className="max-w-[1400px] mx-auto px-4 text-center space-y-2">
        <div className="flex justify-center">
          <Image src="/logo-qualisoft.svg" alt="Qualisoft" width={150} height={42} />
        </div>
        <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-1 text-sm font-medium text-[var(--qs-navy)]">
          <span className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-[var(--qs-green)]" /> +221 77 441 09 02</span>
          <span className="flex items-center gap-1.5"><Mail className="h-4 w-4 text-[var(--qs-green)]" /> abdoulayethiongane@gmail.com</span>
          <span className="flex items-center gap-1.5"><Globe className="h-4 w-4 text-[var(--qs-green)]" /> qualisoft.sn</span>
        </div>
        <p className="text-xs text-gray-500">Dakar, Sénégal — Zone UEMOA</p>
      </div>
    </footer>
  )
}
