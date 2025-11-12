import { useState, useRef, useEffect } from 'react'
import { User, CalendarHeart, Baby, HeartHandshake, GraduationCap, BarChart3, Brain, Bell, Menu, X, Target, MapPin, MessageSquare, Trophy } from 'lucide-react'

export default function SidebarMother({ active = 'Mother Profile', onItemClick }) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const scrollContainerRef = useRef(null)
  const activeItemRef = useRef(null)

  // Merged tabs including all ANC improvement strategies
  const items = [
    { id: 'Mother Profile', label: 'Mother Profile', icon: User},
    { id: 'Antenatal Care (ANC)', label: 'Antenatal Care (ANC)', icon: CalendarHeart},
    { id: 'ANC Tracker', label: 'ANC Tracker', icon: Target},
    { id: 'Delivery & Birth Details', label: 'Delivery & Birth Details', icon: Baby},
    { id: 'Postnatal & Family Planning', label: 'Postnatal & Family Planning', icon: HeartHandshake},
    { id: 'Education & Immunization', label: 'Education & Immunization', icon: GraduationCap},
    { id: 'Reports & Alerts', label: 'Reports & Alerts', icon: BarChart3 },
    { id: 'Mama AI', label: 'Mama AI', icon: Brain },
    { id: 'Facilities', label: 'Nearby Facilities', icon: MapPin },
    { id: 'Coordination', label: 'Facility Coordination', icon: MessageSquare },
    { id: 'Badges', label: 'Achievement Badges', icon: Trophy },
  ]

  const handleItemClick = (itemId) => {
    if (onItemClick) {
      onItemClick(itemId)
    }
  }

  // Scroll active item into view when it changes (only if not fully visible)
  useEffect(() => {
    if (activeItemRef.current && scrollContainerRef.current && !isCollapsed) {
      const container = scrollContainerRef.current
      const item = activeItemRef.current
      const containerRect = container.getBoundingClientRect()
      const itemRect = item.getBoundingClientRect()
      
      // Check if item is not fully visible
      if (itemRect.top < containerRect.top || itemRect.bottom > containerRect.bottom) {
        item.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    }
  }, [active, isCollapsed])

  return (
    <aside className={`bg-gradient-to-br from-[#0891B2]/10 via-[#EC4899]/10 to-[#0891B2]/5 dark:from-[#0891B2]/20 dark:via-[#EC4899]/20 dark:to-[#0891B2]/10 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'} fixed left-0 top-0 h-screen z-40 md:z-auto md:relative md:h-full md:max-h-full overflow-hidden`}>
      <div className="flex items-center justify-between p-4 border-b border-gray-200/50 dark:border-gray-700/50 flex-shrink-0 md:min-h-[64px] min-h-[56px] bg-white/50 dark:bg-surface-dark/50 backdrop-blur-sm">
        {!isCollapsed && (
          <div className="flex-1"></div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-white/60 dark:hover:bg-gray-700/60 active:bg-white/80 dark:active:bg-gray-600/80 transition-colors text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden min-h-0"
        style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}
      >
        <ul className="space-y-3 p-4">
          {items.map(({ id, label, icon: Icon, description }) => (
            <li key={id}>
              <button
                ref={active === id ? activeItemRef : null}
                onClick={() => handleItemClick(id)}
                className={`w-full px-4 py-4 rounded-lg flex items-start gap-3 transition-all active:scale-95 ${
                  active === id
                    ? 'bg-[#0891B2] text-white shadow-md'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600'
                } ${isCollapsed ? 'justify-center items-center' : ''}`}
                title={isCollapsed ? label : undefined}
              >
                <Icon size={20} className="flex-shrink-0 mt-0.5" />
                {!isCollapsed && (
                  <span className="text-sm font-heading font-medium leading-tight break-words text-left">{label}</span>
                )}
              </button>
          </li>
        ))}
      </ul>
      </div>
    </aside>
  )
}
