import { Routes, Route, Navigate } from 'react-router-dom'
import { UserProvider } from './context/UserContext'
import { MockAuthProvider } from './context/MockAuthContext'
import MainLayout from './pages/MainLayout'
import Home from './pages/Home'
import Login from './pages/Login'
import RegisterMother from './pages/RegisterMother'
import RegisterChild from './pages/RegisterChild'
import DoctorAuthentication from './pages/DoctorAuthentication'
import MotherDashboard from './pages/MotherDashboard'
import ChildDashboard from './pages/ChildDashboard'
import ChildProfile from './pages/ChildProfile'
import MaternalImmunization from './pages/MaternalImmunization'
import RecordGrowthMeasurements from './pages/RecordGrowthMeasurements'
import VerifyChildMother from './pages/VerifyChildMother'
import RoleSwitcher from './components/RoleSwitcher'
import './index.css'

export default function App() {
  return (
    <UserProvider>
      <MockAuthProvider>
        <div className="min-h-screen bg-background dark:bg-background-dark">
          <Routes>
            {/* Main Layout - Handles role-based rendering */}
            <Route path="/" element={<MainLayout />} />
            
            {/* Public Routes */}
            <Route path="/home" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register-mother" element={<RegisterMother />} />
            <Route path="/register-child" element={<RegisterChild />} />
            
            {/* Doctor Authentication */}
            <Route path="/doctor-authentication" element={<DoctorAuthentication />} />
            
            {/* Dashboard Routes */}
            <Route path="/mother" element={<MotherDashboard />} />
            <Route path="/child" element={<ChildDashboard />} />
            <Route path="/child-dashboard/:childId" element={<ChildDashboard />} />
            <Route path="/child/:childId" element={<ChildProfile />} />
            <Route path="/child/:childId/growth" element={<RecordGrowthMeasurements />} />
            <Route path="/maternal-immunization" element={<MaternalImmunization />} />
            
            {/* Verification Route */}
            <Route path="/verify-child/:childId" element={<VerifyChildMother />} />
            <Route path="/verify-child" element={<VerifyChildMother />} />
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          
          {/* Development Role Switcher - Remove in production */}
          {(import.meta.env.DEV || process.env.NODE_ENV === 'development') && <RoleSwitcher />}
        </div>
      </MockAuthProvider>
    </UserProvider>
  )
}


