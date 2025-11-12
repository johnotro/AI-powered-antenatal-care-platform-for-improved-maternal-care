import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useUser } from '../context/UserContext'
import { useMockAuth } from '../context/MockAuthContext'
import { Stethoscope, User, LogOut, Settings } from 'lucide-react'

export default function RoleSwitcher() {
  const userContext = useUser()
  if (!userContext) {
    if (import.meta.env.DEV || process.env.NODE_ENV === 'development') {
      console.warn('RoleSwitcher rendered outside of UserProvider. Component will not render.')
    }
    return null
  }

  const { role, currentDoctor, motherProfile, loginAsMother, loginAsDoctor, logout: logoutUser } = userContext
  const { logout: logoutMockAuth } = useMockAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [clickedButton, setClickedButton] = useState(null)
  const [isExpanded, setIsExpanded] = useState(false)

  // Check if we're on the login page
  const isLoginPage = location.pathname === '/login'

  // If on login page, show full component. Otherwise, show FAB that expands on click
  if (isLoginPage) {
    // On login page - show expanded view (original behavior)
    return (
      <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-surface-dark rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 min-w-[200px]">
        <div className="space-y-3">
          <div className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-2">
            Role Switcher (Dev)
          </div>
          
          <div className="text-sm font-medium text-gray-800 dark:text-gray-100 mb-2">
            Current: <span className="text-primary">{role}</span>
          </div>

          {role === 'doctor' && currentDoctor && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              Dr. {currentDoctor.name}<br />
              {currentDoctor.hospital}
            </div>
          )}

          {role === 'mother' && motherProfile && (
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              {motherProfile.name}<br />
              {motherProfile.patientId}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={() => {
                setClickedButton('doctor')
                // Navigate to login with doctor flow indicator
                navigate('/login', { state: { flow: 'doctor' } })
                // Reset clicked state after a short delay
                setTimeout(() => setClickedButton(null), 300)
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                clickedButton === 'doctor'
                  ? 'bg-primary text-white scale-95 shadow-lg ring-2 ring-primary/50'
                  : role === 'doctor'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <Stethoscope size={16} />
              Doctor
              {clickedButton === 'doctor' && (
                <span className="ml-auto text-xs opacity-75">→</span>
              )}
            </button>

            <button
              onClick={() => {
                setClickedButton('mother')
                // Navigate to login with mother flow indicator
                navigate('/login', { state: { flow: 'mother' } })
                // Reset clicked state after a short delay
                setTimeout(() => setClickedButton(null), 300)
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                clickedButton === 'mother'
                  ? 'bg-secondary text-white scale-95 shadow-lg ring-2 ring-secondary/50'
                  : role === 'mother'
                  ? 'bg-secondary text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <User size={16} />
              Mother
              {clickedButton === 'mother' && (
                <span className="ml-auto text-xs opacity-75">→</span>
              )}
            </button>

            <button
              onClick={() => {
                logoutMockAuth()
                logoutUser()
                navigate('/login')
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </div>
    )
  }

  // After login - show as FAB
  return (
    <div className="fixed bottom-4 right-4 z-50">
      {isExpanded ? (
        // Expanded view
        <div className="bg-white dark:bg-surface-dark rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 min-w-[200px] fade-in">
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                Role Switcher (Dev)
              </div>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            
            <div className="text-sm font-medium text-gray-800 dark:text-gray-100 mb-2">
              Current: <span className="text-primary">{role}</span>
            </div>

            {role === 'doctor' && currentDoctor && (
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                Dr. {currentDoctor.name}<br />
                {currentDoctor.hospital}
              </div>
            )}

            {role === 'mother' && motherProfile && (
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                {motherProfile.name}<br />
                {motherProfile.patientId}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  setClickedButton('doctor')
                  navigate('/login', { state: { flow: 'doctor' } })
                  setTimeout(() => setClickedButton(null), 300)
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                  clickedButton === 'doctor'
                    ? 'bg-primary text-white scale-95 shadow-lg ring-2 ring-primary/50'
                    : role === 'doctor'
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <Stethoscope size={16} />
                Doctor
                {clickedButton === 'doctor' && (
                  <span className="ml-auto text-xs opacity-75">→</span>
                )}
              </button>

              <button
                onClick={() => {
                  setClickedButton('mother')
                  navigate('/login', { state: { flow: 'mother' } })
                  setTimeout(() => setClickedButton(null), 300)
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                  clickedButton === 'mother'
                    ? 'bg-secondary text-white scale-95 shadow-lg ring-2 ring-secondary/50'
                    : role === 'mother'
                    ? 'bg-secondary text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <User size={16} />
                Mother
                {clickedButton === 'mother' && (
                  <span className="ml-auto text-xs opacity-75">→</span>
                )}
              </button>

              <button
                onClick={() => {
                  logoutMockAuth()
                  logoutUser()
                  navigate('/login')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Floating Action Button
        <button
          onClick={() => setIsExpanded(true)}
          className="w-14 h-14 rounded-full bg-primary text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center hover:scale-110 active:scale-95"
          aria-label="Open Role Switcher"
        >
          <Settings size={24} />
        </button>
      )}
    </div>
  )
}


