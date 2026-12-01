import Image from 'next/image'

export default function Logo({ height = 40, withSlogan = true }) {
  return (
    <div className="flex items-center" style={{ height }}>
      <Image
        src="/logo-qualisoft.svg"
        alt="Qualisoft"
        width={height * 3.6}
        height={height}
        priority
      />
    </div>
  )
}
