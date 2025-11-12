import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function EnhancedDataCard({ 
  title, 
  value, 
  previousValue, 
  unit = '', 
  status = 'normal',
  sparklineData = [],
  bgColor = 'bg-white'
}) {
  const getTrend = () => {
    if (!previousValue || !value) return null
    const current = parseFloat(value) || 0
    const previous = parseFloat(previousValue) || 0
    const diff = current - previous
    if (diff > 0) return { icon: TrendingUp, color: 'text-green-600', text: `+${diff.toFixed(1)}${unit}` }
    if (diff < 0) return { icon: TrendingDown, color: 'text-red-600', text: `${diff.toFixed(1)}${unit}` }
    return { icon: Minus, color: 'text-gray-500', text: 'No change' }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'healthy':
        return 'border-green-300 bg-green-50'
      case 'caution':
        return 'border-yellow-300 bg-yellow-50'
      case 'concern':
        return 'border-red-300 bg-red-50'
      default:
        return 'border-gray-200'
    }
  }

  const trend = getTrend()
  const SparklineIcon = trend?.icon

  // Simple sparkline visualization
  const renderSparkline = () => {
    if (!sparklineData || sparklineData.length === 0) return null
    const max = Math.max(...sparklineData)
    const min = Math.min(...sparklineData)
    const range = max - min || 1
    
    return (
      <div className="h-8 w-20 flex items-end gap-0.5 mt-2">
        {sparklineData.map((point, idx) => {
          const height = ((point - min) / range) * 100
          return (
            <div
              key={idx}
              className="flex-1 bg-teal-400 rounded-t"
              style={{ height: `${Math.max(20, height)}%` }}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div className={`soft-card p-4 ${bgColor} border-2 ${getStatusColor()}`}>
      <h3 className="text-sm text-gray-500 mb-1">{title}</h3>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-2xl font-bold text-gray-800">
            {value}
            {unit && <span className="text-lg text-gray-600 ml-1">{unit}</span>}
          </p>
          {trend && (
            <div className={`flex items-center gap-1 mt-1 ${trend.color}`}>
              <SparklineIcon size={14} />
              <span className="text-xs font-medium">{trend.text}</span>
            </div>
          )}
        </div>
        {renderSparkline()}
      </div>
      {previousValue && (
        <p className="text-xs text-gray-500 mt-2">
          Previous: {previousValue}{unit}
        </p>
      )}
    </div>
  )
}

