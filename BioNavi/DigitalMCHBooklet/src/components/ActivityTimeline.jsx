import { useState } from 'react'
import { Calendar, ChevronDown, ChevronUp, Activity, Heart, Syringe } from 'lucide-react'

export default function ActivityTimeline({ activities = [] }) {
  const [expandedItems, setExpandedItems] = useState({})

  const toggleExpand = (index) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const getIcon = (type) => {
    switch (type) {
      case 'visit':
        return <Activity className="text-teal-600" size={16} />
      case 'vital':
        return <Heart className="text-pink-600" size={16} />
      case 'immunization':
        return <Syringe className="text-blue-600" size={16} />
      default:
        return <Calendar className="text-gray-600" size={16} />
    }
  }

  if (!activities || activities.length === 0) {
    return (
      <div className="soft-card p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Recent Activity</h3>
        <p className="text-sm text-gray-500 text-center py-4">No recent activity to display</p>
      </div>
    )
  }

  return (
    <div className="soft-card p-6">
      <h3 className="font-semibold text-gray-800 mb-4">Recent Activity Timeline</h3>
      <div className="space-y-4">
        {activities.slice(0, 5).map((activity, index) => (
          <div key={index} className="border-l-2 border-teal-200 pl-4 pb-4 last:pb-0">
            <div className="flex items-start gap-3">
              <div className="mt-1">{getIcon(activity.type)}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{activity.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{activity.date}</p>
                  </div>
                  {activity.details && (
                    <button
                      onClick={() => toggleExpand(index)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {expandedItems[index] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  )}
                </div>
                {activity.summary && (
                  <p className="text-xs text-gray-600 mt-1">{activity.summary}</p>
                )}
                {expandedItems[index] && activity.details && (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <div className="text-xs text-gray-700 space-y-1">
                      {typeof activity.details === 'string' ? (
                        <p>{activity.details}</p>
                      ) : (
                        Object.entries(activity.details).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="font-medium">{key}:</span>
                            <span>{value}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

