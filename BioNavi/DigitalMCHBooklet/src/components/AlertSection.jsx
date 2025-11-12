import { Calendar, AlertTriangle, FileText, Syringe, CheckCircle } from 'lucide-react'

export default function AlertSection({ alerts = [], type = 'mother' }) {
  if (!alerts || alerts.length === 0) {
    return (
      <div className="soft-card p-4 bg-green-50 border-green-200">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle size={18} />
          <span className="text-sm font-medium">All good! No alerts at this time.</span>
        </div>
      </div>
    )
  }

  const getIcon = (alertType) => {
    switch (alertType) {
      case 'appointment':
        return <Calendar size={18} className="text-teal-600" />
      case 'vaccination':
        return <Syringe size={18} className="text-pink-600" />
      case 'test':
        return <FileText size={18} className="text-amber-600" />
      case 'critical':
        return <AlertTriangle size={18} className="text-red-600" />
      default:
        return <AlertTriangle size={18} className="text-gray-600" />
    }
  }

  const getBgColor = (alertType, priority) => {
    if (priority === 'critical') return 'bg-red-50 border-red-200'
    if (priority === 'high') return 'bg-amber-50 border-amber-200'
    return 'bg-blue-50 border-blue-200'
  }

  return (
    <div className="soft-card p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="text-amber-600" size={20} />
        <h3 className="font-semibold text-gray-800">Alerts & Notifications</h3>
      </div>
      <div className="space-y-2">
        {alerts.map((alert, index) => (
          <div
            key={index}
            className={`p-3 rounded-lg border ${getBgColor(alert.type, alert.priority)}`}
          >
            <div className="flex items-start gap-3">
              {getIcon(alert.type)}
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">{alert.title}</p>
                <p className="text-xs text-gray-600 mt-1">{alert.message}</p>
                {alert.date && (
                  <p className="text-xs text-gray-500 mt-1">Due: {alert.date}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

