import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Toast from '../components/Toast'
import { useUser } from '../context/UserContext'
import { motion } from 'framer-motion'
import { User, Building, ArrowRight, Stethoscope, Lock } from 'lucide-react'

export default function DoctorAuthentication() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setCurrentDoctor, setRole } = useUser()
  const [showToast, setShowToast] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    hospital: '',
    password: ''
  })
  const [errors, setErrors] = useState({})

  const validate = () => {
    const newErrors = {}
    if (!formData.name.trim()) {
      newErrors.name = 'Doctor name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Please enter a valid name'
    }
    if (!formData.hospital.trim()) {
      newErrors.hospital = 'Hospital name is required'
    } else if (formData.hospital.trim().length < 2) {
      newErrors.hospital = 'Please enter a valid hospital name'
    }
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (validate()) {
      // Set doctor info in UserContext
      const doctorInfo = {
        name: formData.name.trim(),
        hospital: formData.hospital.trim(),
        authenticatedAt: new Date().toISOString()
      }
      setCurrentDoctor(doctorInfo)
      setRole('doctor')
      localStorage.setItem('userRole', 'doctor')
      
      // Clear temporary mother login credentials
      localStorage.removeItem('motherLoginCredentials')
      
      setShowToast(true)
      
      const redirectPath = location.state?.from || '/'

      // Redirect after 1.5 seconds
      setTimeout(() => {
        navigate(redirectPath, { replace: true })
      }, 1500)
    }
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background dark:bg-background-dark">
      <Header />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full"
        >
          <div className="soft-card-lg p-6 sm:p-8 shadow-xl">
            <div className="text-center mb-6 sm:mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#0891B2] to-[#EC4899] shadow-lg mb-4">
                <Stethoscope className="text-white" size={32} />
              </div>
              <h2 className="heading-section mb-2">Doctor Authentication</h2>
              <p className="subtext text-sm sm:text-base">
                Please enter your details to access the patient dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
              <div>
                <label className="label">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-text-tertiary" />
                    <span>Doctor Name</span>
                  </div>
                </label>
                <input
                  type="text"
                  className={`input-field ${errors.name ? 'input-error' : ''}`}
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Dr. John Mwaura"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="label">
                  <div className="flex items-center gap-2">
                    <Building size={16} className="text-text-tertiary" />
                    <span>Hospital/Clinic Name</span>
                  </div>
                </label>
                <input
                  type="text"
                  className={`input-field ${errors.hospital ? 'input-error' : ''}`}
                  value={formData.hospital}
                  onChange={(e) => handleChange('hospital', e.target.value)}
                  placeholder="e.g. Nairobi Hospital"
                />
                {errors.hospital && (
                  <p className="mt-1 text-sm text-red-600">{errors.hospital}</p>
                )}
              </div>

              <div>
                <label className="label">
                  <div className="flex items-center gap-2">
                    <Lock size={16} className="text-text-tertiary" />
                    <span>Password</span>
                  </div>
                </label>
                <input
                  type="password"
                  className={`input-field ${errors.password ? 'input-error' : ''}`}
                  value={formData.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="Enter your password"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base sm:text-lg rounded-xl mt-6"
              >
                Authenticate & Continue
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </motion.div>
      </main>
      <Footer />

      {/* Toast Notification */}
      {showToast && (
        <Toast
          message="Authentication successful! Redirecting to dashboard..."
          type="success"
          visible={showToast}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  )
}

