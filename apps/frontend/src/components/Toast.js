import { useEffect } from 'react'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    if (message) {
      const t = setTimeout(onClose, 3500)
      return () => clearTimeout(t)
    }
  }, [message, onClose])

  if (!message) return null

  const colors = {
    success: 'bg-green-50 border-green-300 text-green-800',
    error: 'bg-red-50 border-red-300 text-red-800',
    info: 'bg-blue-50 border-blue-300 text-blue-800',
  }
  const icons = {
    success: <CheckCircle className="h-5 w-5 text-green-600" />,
    error: <AlertCircle className="h-5 w-5 text-red-600" />,
    info: <Info className="h-5 w-5 text-blue-600" />,
  }

  return (
    <div className="fixed top-20 right-4 z-[100] animate-in fade-in slide-in-from-top-2">
      <div className={`flex items-center gap-3 border rounded-lg px-4 py-3 shadow-lg ${colors[type] || colors.info}`}>
        {icons[type] || icons.info}
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
