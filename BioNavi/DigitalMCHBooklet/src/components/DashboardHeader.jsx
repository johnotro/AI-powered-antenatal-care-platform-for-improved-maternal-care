import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Bell, User, LogOut, Clock, X, AlertCircle, Info, Calendar, Heart, Baby } from 'lucide-react'
import { useMockAuth } from '../context/MockAuthContext'
import { useUser } from '../context/UserContext'
import ThemeToggle from './ThemeToggle'

const notificationIconMap = {
  appointment: Calendar,
  reminder: Heart,
  alert: AlertCircle,
  info: Info,
  child: Baby,
}

const statusBadgeClass = {
  appointment: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
  reminder: 'text-green-600 bg-green-50 dark:bg-green-900/20',
  alert: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20',
  info: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20',
  child: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
  }

export default function DashboardHeader({
  title,
  notifications: incomingNotifications = [],
  onRefresh,
  loading = false,
  onNotificationsChange,
}) {
  const { logout: logoutMockAuth, user: mockAuthUser } = useMockAuth()
  const { currentDoctor, role, motherProfile, logout: logoutUser } = useUser()
  const navigate = useNavigate()
  const [currentTime, setCurrentTime] = useState(
    new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  )
  const [notifications, setNotifications] = useState(
    incomingNotifications.map((notification, index) => ({
      read: false,
      id: notification.id ?? index,
      ...notification,
    }))
  )
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const notificationsRef = useRef(null)
  
  // Get mother name from logged-in user data first, then fallback to UserContext
  const motherName = mockAuthUser?.profile?.name || motherProfile?.name || mockAuthUser?.name
  const displayName = currentDoctor?.name || motherName || 'Guest'
  const displayRole = currentDoctor ? 'Doctor' : role === 'mother' ? 'Mother (Read-Only)' : 'Guest'

  useEffect(() => {
    setNotifications((prev) => {
      const prevMap = new Map(prev.map((item) => [item.id, item]))
      const next = incomingNotifications.map((notification, index) => {
        const id = notification.id ?? index
        const previous = prevMap.get(id)
        return {
          read: previous?.read ?? false,
          id,
          ...notification,
        }
      })

      const hasChanged =
        next.length !== prev.length ||
        next.some((item, index) => {
          const prevItem = prev[index]
          if (!prevItem) return true
          const { read: prevRead, id: prevId, ...prevRest } = prevItem
          const { read: nextRead, id: nextId, ...nextRest } = item
          return (
            prevId !== nextId ||
            prevRead !== nextRead ||
            Object.keys(nextRest).length !== Object.keys(prevRest).length ||
            Object.entries(nextRest).some(([key, value]) => prevRest[key] !== value)
          )
        })

      return hasChanged ? next : prev
    })
  }, [incomingNotifications])

  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      )
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false)
      }
    }

    if (isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isNotificationsOpen])

  const markAsRead = (id) => {
    setNotifications((prev) => {
      // Remove notification completely instead of marking as read
      const updated = prev.filter((n) => n.id !== id)
      onNotificationsChange?.(updated)
      return updated
    })
  }

  const markAllAsRead = () => {
    setNotifications((prev) => {
      // Remove all read notifications, keep only unread ones
      const updated = prev.filter((n) => !n.read)
      onNotificationsChange?.(updated)
      return updated
    })
  }

  const deleteNotification = (id) => {
    setNotifications((prev) => {
      const updated = prev.filter((n) => n.id !== id)
      onNotificationsChange?.(updated)
      return updated
    })
  }

  const handleLogout = () => {
    logoutMockAuth()
    logoutUser()
    navigate('/login')
  }

  const handleRefreshClick = () => {
    onRefresh?.()
  }

  return (
    <header className="bg-surface border-b border-border px-4 sm:px-6 py-3 sm:py-4 dark:bg-surface-dark dark:border-border-dark relative">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
        {/* Left Side - Branding and Info */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary flex items-center justify-center shadow-primary">
              <span className="text-white font-bold text-lg sm:text-xl">MCH</span>
            </div>
          </div>
          
          <div className="border-l border-border dark:border-border-dark pl-2 sm:pl-4">
            <h1 className="text-lg sm:text-2xl font-semibold text-gray-800 dark:text-gray-100">{title}</h1>
          </div>
        </div>

        {/* Right Side - User Info and Controls */}
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <div className="hidden lg:flex items-center gap-2 text-xs sm:text-sm text-text-secondary">
            <Clock size={14} />
            <span>Last updated: {currentTime}</span>
          </div>
          
          <button
            onClick={handleRefreshClick}
            disabled={!onRefresh}
            className={`p-2 rounded-xl transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center ${
              onRefresh
                ? 'hover:bg-gray-100 dark:hover:bg-surface-dark active:bg-gray-200 dark:active:bg-gray-700'
                : 'opacity-50 cursor-not-allowed'
            }`}
            title="Refresh"
          >
            <RefreshCw
              size={18}
              className={`text-text-secondary ${loading ? 'animate-spin' : ''}`}
            />
          </button>
          
          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button 
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-surface-dark active:bg-gray-200 dark:active:bg-gray-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center" 
              title="Notifications"
            >
              <Bell size={18} className="text-text-secondary" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-secondary rounded-full flex items-center justify-center text-xs text-white font-semibold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-[400px] bg-white dark:bg-surface-dark rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-50 max-h-[500px] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100 text-lg">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 bg-secondary text-white text-xs rounded-full font-medium">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-primary hover:underline px-2 py-1"
                        title="Mark all as read"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      onClick={() => setIsNotificationsOpen(false)}
                      className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      title="Close"
                    >
                      <X size={16} className="text-gray-600 dark:text-gray-300" />
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="overflow-y-auto flex-1">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <Bell size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                      <p className="text-gray-500 dark:text-gray-400 text-sm">No notifications</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {notifications.map((notification) => {
                        const Icon =
                          notification.icon ||
                          notificationIconMap[notification.type] ||
                          Bell
                        const badgeClass =
                          notification.color ||
                          statusBadgeClass[notification.type] ||
                          'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                        return (
                          <div
                            key={notification.id}
                            className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                              !notification.read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-lg flex-shrink-0 ${badgeClass}`}>
                                <Icon size={18} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <h4 className={`font-semibold text-sm ${
                                    !notification.read 
                                      ? 'text-gray-900 dark:text-gray-100' 
                                      : 'text-gray-700 dark:text-gray-300'
                                  }`}>
                                    {notification.title}
                                  </h4>
                                  {!notification.read && (
                                    <div className="w-2 h-2 bg-secondary rounded-full flex-shrink-0 mt-1.5"></div>
                                  )}
                                </div>
                                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                                  {notification.message}
                                </p>
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-gray-500 dark:text-gray-500">
                                    {notification.time || ''}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {!notification.read && (
                                      <button
                                        onClick={() => markAsRead(notification.id)}
                                        className="text-xs text-primary hover:underline px-2 py-1"
                                        title="Mark as read"
                                      >
                                        Mark read
                                      </button>
                                    )}
                                    <button
                                      onClick={() => deleteNotification(notification.id)}
                                      className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                                      title="Delete"
                                    >
                                      <X size={14} className="text-gray-400 hover:text-red-500" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="p-3 border-t border-gray-200 dark:border-gray-700 text-center">
                    <button className="text-xs text-primary hover:underline font-medium">
                      View all notifications
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggle />
          
          <div className="flex items-center gap-2 pl-2 border-l border-border dark:border-border-dark">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#0891B2] to-[#EC4899] dark:from-[#0891B2]/80 dark:to-[#EC4899]/80 flex items-center justify-center shadow-md">
              <User size={16} className="text-white" />
            </div>
            <div className="hidden sm:block text-xs sm:text-sm">
              <p className="font-medium text-text-primary">{displayName}</p>
              <p className="text-xs text-text-tertiary">{displayRole}</p>
              {currentDoctor?.hospital && (
                <p className="text-xs text-text-tertiary italic">{currentDoctor.hospital}</p>
              )}
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-surface-dark active:bg-gray-200 dark:active:bg-gray-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            title="Logout"
          >
            <LogOut size={18} className="text-text-secondary" />
          </button>
        </div>
      </div>
    </header>
  )
}
