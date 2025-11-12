export default function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="soft-card w-full max-w-lg p-4 fade-in">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        <div className="text-sm text-gray-700">
          {children}
        </div>
      </div>
    </div>
  )
}


