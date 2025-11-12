import { useEffect } from 'react'
import { useUser } from '../context/UserContext'
import DoctorAuthentication from './DoctorAuthentication'
import MotherDashboard from './MotherDashboard'
import ChildDashboard from './ChildDashboard'
import Home from './Home'

export default function MainLayout() {
  const { role, currentDoctor, loginAsMother, loginAsDoctor, loginAsChild } = useUser()

  // Auto-load role from localStorage on mount (only once)
  useEffect(() => {
    const storedRole = localStorage.getItem('userRole')

    if (storedRole === 'doctor') {
      const storedDoctor = localStorage.getItem('currentDoctor')
      if (storedDoctor) {
        loginAsDoctor()
        return
      }
    }

    if (storedRole === 'mother') {
      const storedMotherProfile = localStorage.getItem('motherProfile')
      if (storedMotherProfile) {
        loginAsMother()
        return
      }
    }

    if (storedRole === 'child') {
      const storedChildProfile = localStorage.getItem('childProfile')
      if (storedChildProfile) {
        loginAsChild()
      }
    }
  }, [loginAsDoctor, loginAsMother, loginAsChild])

  // Determine what to render based on role
  if (role === 'guest') {
    // Show home page for guests
    return <Home />
  }

  if (role === 'doctor' && !currentDoctor) {
    // Doctor role but no doctor info - show authentication
    return <DoctorAuthentication />
  }

  if (role === 'doctor' && currentDoctor) {
    // Doctor authenticated - show mother dashboard in edit mode
    return <MotherDashboard />
  }

  if (role === 'mother') {
    // Mother logged in - show read-only dashboard
    return <MotherDashboard />
  }

  if (role === 'child') {
    return <ChildDashboard />
  }

  // Default fallback to home
  return <Home />
}

