import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import PregnantIcon from '../components/PregnantIcon'
import { useMockAuth } from '../context/MockAuthContext'
import { useUser } from '../context/UserContext'
import { motion } from 'framer-motion'
import { Baby, User, Lock, ArrowRight } from 'lucide-react'

function useQuery() {
  const { search } = useLocation()
  return useMemo(() => new URLSearchParams(search), [search])
}

export default function Login() {
  const q = useQuery()
  const location = useLocation()
  const [tab, setTab] = useState(q.get('tab') === 'child' ? 'child' : 'mother')
  const [mother, setMother] = useState({ identifier: '', password: '' })
  const [child, setChild] = useState({ id: '' })
  const [errors, setErrors] = useState({})
  const navigate = useNavigate()
  const { loginMother, loginChild } = useMockAuth()
  const { setRole, setMotherProfile, setChildProfile } = useUser()
  
  // Get the intended flow from location state (doctor or mother)
  const intendedFlow = location.state?.flow || null

  useEffect(() => {
    const t = q.get('tab')
    if (t === 'mother' || t === 'child') setTab(t)
  }, [q])

  const validateMother = () => {
    const newErrors = {}
    if (!mother.identifier.trim()) {
      newErrors.identifier = 'Email or phone is required'
    }
    if (!mother.password.trim()) {
      newErrors.password = 'Password is required'
    } else if (mother.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateChild = () => {
    const newErrors = {}
    if (!child.id.trim()) {
      newErrors.id = 'Child record number is required'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const submitMother = async (e) => {
    e.preventDefault()
    if (!validateMother()) return
    
    try {
      const success = await loginMother(mother.identifier, mother.password)
      if (success) {
      // Check if this is doctor flow or mother flow
      if (intendedFlow === 'doctor') {
        // Doctor flow: Mother login → Doctor authentication
        // Store mother credentials temporarily for doctor auth
        localStorage.setItem('motherLoginCredentials', JSON.stringify({
          identifier: mother.identifier,
          password: mother.password
        }))
        navigate('/doctor-authentication', { state: { from: '/' } })
      } else {
        // Mother flow: Mother login → Dashboard
        setRole('mother')
        localStorage.setItem('userRole', 'mother')
        navigate('/mother')
      }
      } else {
      setErrors({ submit: 'Invalid credentials. Please try again.' })
      }
    } catch (error) {
      console.error('Login error:', error)
      setErrors({ submit: error.message || 'Login failed. Please try again.' })
    }
  }

  const submitChild = async (e) => {
    e.preventDefault()
    if (!validateChild()) return
    
    try {
      const result = await loginChild(child.id)
      if (result.success) {
        setRole('child')
        localStorage.setItem('userRole', 'child')
        if (result.profile?.profile) {
          setChildProfile(result.profile.profile)
        }
        setErrors({})
        const targetId = child.id.trim()
        setChild({ id: '' })
        navigate(`/child-dashboard/${targetId}`)
      } else {
        setErrors({ submit: result.error || 'Invalid record number or PIN.' })
      }
    } catch (error) {
      console.error('Login error:', error)
      setErrors({ submit: error.message || 'Login failed. Please try again.' })
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background dark:bg-background-dark">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="soft-card-lg p-6 sm:p-8 shadow-xl">
            {/* Tabbed Interface */}
            <div className="flex gap-2 mb-6 sm:mb-8 bg-gray-100 dark:bg-surface-dark p-1 rounded-xl">
              <button
                onClick={() => {
                  setTab('mother')
                  setErrors({})
                }}
                className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-medium uppercase tracking-wide transition-all duration-300 ${
                  tab === 'mother'
                    ? 'bg-primary text-white shadow-primary'
                    : 'text-text-secondary hover:bg-surface dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2">
                  <PregnantIcon size={16} strokeWidth={2} />
                  <span className="hidden sm:inline">Mother Login</span>
                  <span className="sm:hidden">Mother</span>
                </div>
              </button>
              <button
                onClick={() => {
                  setTab('child')
                  setErrors({})
                }}
                className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-medium uppercase tracking-wide transition-all duration-300 ${
                  tab === 'child'
                    ? 'bg-secondary text-white shadow-secondary'
                    : 'text-text-secondary hover:bg-surface dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-center gap-1 sm:gap-2">
                  <Baby size={16} className="sm:w-[18px] sm:h-[18px]" />
                  <span className="hidden sm:inline">Child Login</span>
                  <span className="sm:hidden">Child</span>
                </div>
              </button>
            </div>

            {/* Mother Login Form */}
            {tab === 'mother' ? (
              <motion.form
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                onSubmit={submitMother}
                className="space-y-5"
              >
                <div className="text-center mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary shadow-primary mb-4">
                    <PregnantIcon className="text-white" size={32} strokeWidth={2} />
                  </div>
                  <h2 className="heading-section mb-2">Mother Login</h2>
                  <p className="subtext text-sm">Access your maternal health records</p>
                </div>

                <div>
                  <label className="label">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-text-tertiary" />
                      <span>Email or Phone</span>
                    </div>
                  </label>
                  <input
                    type="text"
                    className={`input-field ${errors.identifier ? 'input-error' : ''}`}
                    value={mother.identifier}
                    onChange={(e) => {
                      setMother((v) => ({ ...v, identifier: e.target.value }))
                      if (errors.identifier) {
                        setErrors((prev) => ({ ...prev, identifier: null }))
                      }
                    }}
                    placeholder="e.g. jane@example.com or +254..."
                  />
                  {errors.identifier && (
                    <p className="mt-1 text-sm text-red-600">{errors.identifier}</p>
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
                    value={mother.password}
                    onChange={(e) => {
                      setMother((v) => ({ ...v, password: e.target.value }))
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: null }))
                      }
                    }}
                    placeholder="Enter your password"
                  />
                  {errors.password && (
                    <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                  )}
                </div>

                {errors.submit && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{errors.submit}</p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-sm">
                  <Link to="/register-mother" className="text-primary hover:text-primary-600 font-medium transition-colors text-center sm:text-left">
                    Register New Mother
                  </Link>
                  <a className="text-text-secondary hover:text-primary transition-colors text-center sm:text-right" href="#">
                    Forgot Password?
                  </a>
                </div>

                <button
                  type="submit"
                  className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base sm:text-lg rounded-xl"
                >
                  Login
                  <ArrowRight size={18} />
                </button>
              </motion.form>
            ) : (
              /* Child Login Form */
              <motion.form
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                onSubmit={submitChild}
                className="space-y-5"
              >
                <div className="text-center mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary shadow-secondary mb-4">
                    <Baby className="text-white" size={32} />
                  </div>
                  <h2 className="heading-section mb-2">Child Login</h2>
                  <p className="subtext text-sm">Access your child's health records</p>
                </div>

                <div>
                  <label className="label">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-text-tertiary" />
                      <span>Child Record Number</span>
                    </div>
                  </label>
                  <input
                    type="text"
                    className={`input-field ${errors.id ? 'input-error' : ''}`}
                    value={child.id}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase()
                      setChild((v) => ({ ...v, id: value }))
                      if (errors.id) {
                        setErrors((prev) => ({ ...prev, id: null }))
                      }
                    }}
                    placeholder="e.g. CH-2025-0001"
                  />
                  {errors.id && (
                    <p className="mt-1 text-sm text-red-600">{errors.id}</p>
                  )}
                </div>

                {errors.submit && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{errors.submit}</p>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <Link to="/register-child" className="text-secondary hover:text-secondary-600 font-medium transition-colors">
                    Register New Child
                  </Link>
                  <a className="text-text-secondary hover:text-secondary transition-colors" href="#">
                    Forgot Password?
                  </a>
                </div>

                <button
                  type="submit"
                  className="btn-secondary w-full flex items-center justify-center gap-2"
                >
                  Login
                  <ArrowRight size={18} />
                </button>
              </motion.form>
            )}
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}
