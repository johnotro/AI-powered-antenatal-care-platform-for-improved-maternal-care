import { useEffect } from 'react'
import { CheckCircle, X } from 'lucide-react'

export default function Toast({ message, type = 'success', onClose, visible = true }) {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onClose?.()
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [visible, onClose])

  if (!visible) return null

  return (
    <div className="fixed top-4 right-4 z-50 animate-slide-in">
      <div className={`soft-card p-4 flex items-center gap-3 min-w-[300px] shadow-lg ${
        type === 'success' ? 'bg-green-50 border-green-200' : 
        type === 'error' ? 'bg-red-50 border-red-200' : 
        'bg-blue-50 border-blue-200'
      }`}>
        <CheckCircle className={`flex-shrink-0 ${
          type === 'success' ? 'text-green-600' : 
          type === 'error' ? 'text-red-600' : 
          'text-blue-600'
        }`} size={20} />
        <span className={`flex-1 text-sm font-medium ${
          type === 'success' ? 'text-green-800' : 
          type === 'error' ? 'text-red-800' : 
          'text-blue-800'
        }`}>
          {message}
        </span>
        <button
          onClick={onClose}
          className={`flex-shrink-0 hover:opacity-70 transition-opacity ${
            type === 'success' ? 'text-green-600' : 
            type === 'error' ? 'text-red-600' : 
            'text-blue-600'
          }`}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  )
}

