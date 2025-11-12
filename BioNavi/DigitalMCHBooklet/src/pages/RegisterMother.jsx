import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Toast from '../components/Toast'
import PregnantIcon from '../components/PregnantIcon'
import { useMockAuth } from '../context/MockAuthContext'
import { useUser } from '../context/UserContext'
import { motion } from 'framer-motion'
import { User, Phone, Calendar, Lock, Trash2, ArrowLeft, HeartPulse, ClipboardList } from 'lucide-react'

export default function RegisterMother() {
  const navigate = useNavigate()
  const { registerMother } = useMockAuth()
  const { role, currentDoctor } = useUser()
  const [showToast, setShowToast] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [formData, setFormData] = useState({
    // Personal Information
    fullName: '',
    nationalId: '',
    age: '',
    maritalStatus: '',
    address: '',
    phoneNumber: '',
    educationLevel: '',
    occupation: '',
    // Next of Kin
    nextOfKinName: '',
    nextOfKinRelationship: '',
    nextOfKinPhone: '',
    // Medical & Pregnancy Details
    gravida: '',
    parity: '',
    lmp: '',
    edd: '',
    height: '',
    weight: '',
    medicalConditions: [],
    allergies: '',
    // Account Credentials
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [medicalConditionInput, setMedicalConditionInput] = useState('')
  const inputClass =
    'w-full rounded-lg border border-teal-100 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-200 transition-shadow'
  const labelClass = 'block text-sm font-semibold text-gray-700 mb-1'
  const errorClass = 'mt-1 text-xs text-red-600'
  const helperClass = 'mt-1 text-xs text-gray-500'
  const sectionDivider = 'col-span-full h-px bg-pink-100 my-2'

  useEffect(() => {
    if (role !== 'doctor' || !currentDoctor) {
      navigate('/doctor-authentication', {
        replace: true,
        state: { from: '/register-mother' },
      })
    }
  }, [role, currentDoctor, navigate])

  // Calculate EDD from LMP (LMP + 280 days)
  const calculateEDD = (lmp) => {
    if (!lmp) return ''
    const date = new Date(lmp)
    date.setDate(date.getDate() + 280)
    return date.toISOString().split('T')[0]
  }

  // Handle LMP change and auto-calculate EDD
  const handleLMPChange = (e) => {
    const lmp = e.target.value
    setFormData((prev) => ({
      ...prev,
      lmp,
      edd: calculateEDD(lmp),
    }))
    if (errors.lmp) {
      setErrors((prev) => ({ ...prev, lmp: null }))
    }
  }

  // Add medical condition
  const addMedicalCondition = () => {
    if (medicalConditionInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        medicalConditions: [...prev.medicalConditions, medicalConditionInput.trim()],
      }))
      setMedicalConditionInput('')
    }
  }

  // Remove medical condition
  const removeMedicalCondition = (index) => {
    setFormData((prev) => ({
      ...prev,
      medicalConditions: prev.medicalConditions.filter((_, i) => i !== index),
    }))
  }

  // Validation
  const validate = () => {
    const newErrors = {}
    
    // Personal Information
    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required'
    if (!formData.age.trim()) newErrors.age = 'Age is required'
    else if (isNaN(formData.age) || formData.age < 14 || formData.age > 60) {
      newErrors.age = 'Please enter a valid age (14-60)'
    }
    if (!formData.address.trim()) newErrors.address = 'Address is required'
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required'
    else if (!/^\+?[\d\s-()]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid phone number'
    }
    
    // Next of Kin
    if (!formData.nextOfKinName.trim()) newErrors.nextOfKinName = 'Next of kin name is required'
    if (!formData.nextOfKinPhone.trim()) newErrors.nextOfKinPhone = 'Next of kin phone is required'
    else if (!/^\+?[\d\s-()]+$/.test(formData.nextOfKinPhone)) {
      newErrors.nextOfKinPhone = 'Please enter a valid phone number'
    }
    
    // Medical & Pregnancy Details
    if (!formData.lmp.trim()) newErrors.lmp = 'Last Menstrual Period is required'
    
    // Account Credentials
    if (!formData.email.trim()) newErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }
    if (!formData.password.trim()) newErrors.password = 'Password is required'
    else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    
    setIsSubmitting(true)
    setErrorMessage('')
    
    try {
      // Prepare mother profile data
      const motherId = `MTH-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`
      
      const motherData = {
        name: formData.fullName,
        id: motherId,
        email: formData.email,
        phone: formData.phoneNumber,
        address: formData.address,
        age: parseInt(formData.age) || 0,
        nationalId: formData.nationalId,
        maritalStatus: formData.maritalStatus,
        educationLevel: formData.educationLevel,
        occupation: formData.occupation,
        lmp: formData.lmp,
        edd: formData.edd,
        gravida: parseInt(formData.gravida) || 0,
        para: parseInt(formData.parity) || 0,
        height: parseFloat(formData.height) || null,
        nextOfKin: {
          name: formData.nextOfKinName,
          relationship: formData.nextOfKinRelationship,
          phone: formData.nextOfKinPhone,
        },
        medicalConditions: formData.medicalConditions,
        allergies: formData.allergies || 'None',
        // Initialize empty arrays for related data
        vitals: {
          bp: null,
          weightKg: parseFloat(formData.weight) || null,
          previousBp: null,
          previousWeightKg: null,
          weightHistory: formData.weight ? [parseFloat(formData.weight)] : [],
        },
        reminders: {
          nextANC: null,
          tips: [],
        },
        ancVisits: [],
        labTests: [],
        medications: [],
        birthPlan: {},
        delivery: {},
        postnatalVisits: [],
        familyPlanning: {},
        maternalImmunization: [],
        healthEducation: [],
        alerts: [],
        activities: [],
      }

      // Register with Firebase Auth and save to Firestore
      await registerMother(formData.email, formData.password, motherData)
      
      setShowToast(true)
      
      // Redirect to doctor authentication after 2 seconds
      setTimeout(() => {
        navigate('/doctor-authentication', { state: { from: '/mother' } })
      }, 2000)
    } catch (error) {
      console.error('Registration error:', error)
      let errorMsg = 'Registration failed. Please try again.'
      
      if (error.code === 'auth/email-already-in-use') {
        errorMsg = 'This email is already registered. Please login instead or use a different email.'
      } else if (error.code === 'auth/weak-password') {
        errorMsg = 'Password is too weak. Please use at least 6 characters.'
      } else if (error.code === 'auth/invalid-email') {
        errorMsg = 'Invalid email address. Please check and try again.'
      } else if (error.code === 'auth/network-request-failed') {
        errorMsg = 'Network error. Please check your internet connection and try again.'
      } else if (error.message) {
        errorMsg = error.message
      }
      
      setErrorMessage(errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Clear form
  const handleClear = () => {
    setFormData({
      fullName: '',
      nationalId: '',
      age: '',
      maritalStatus: '',
      address: '',
      phoneNumber: '',
      educationLevel: '',
      occupation: '',
      nextOfKinName: '',
      nextOfKinRelationship: '',
      nextOfKinPhone: '',
      gravida: '',
      parity: '',
      lmp: '',
      edd: '',
      height: '',
      weight: '',
      medicalConditions: [],
      allergies: '',
      email: '',
      password: '',
      confirmPassword: '',
    })
    setErrors({})
    setMedicalConditionInput('')
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-teal-50">
      <Header />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {role === 'doctor' && currentDoctor && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <div className="rounded-xl border border-pink-100 bg-white p-8 shadow-lg">
              <div className="mb-8 flex flex-col items-center gap-2 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-pink-400 shadow-lg">
                  <PregnantIcon className="text-white" size={28} strokeWidth={2} />
                </div>
                <h1 className="text-3xl font-bold text-gray-800">Mother Registration</h1>
                <p className="text-sm text-gray-500">
                  Capture the complete maternal profile to begin digital ANC tracking. Fields marked{' '}
                  <span className="text-red-500">*</span> are required.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="col-span-full mt-2 flex items-center gap-2 rounded-lg border border-teal-100 bg-teal-50/70 px-4 py-3 text-teal-700">
                  <HeartPulse size={18} />
                  <div>
                    <h3 className="text-sm font-semibold leading-tight">Personal Information</h3>
                    <p className="text-xs text-teal-600">
                      Provide the mother’s demographic and contact details for follow-up and reminders.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputClass}
                    value={formData.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    placeholder="Enter full name"
                  />
                  {errors.fullName && <p className={errorClass}>{errors.fullName}</p>}
                </div>

                <div>
                  <label className={labelClass}>National ID / Passport</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={formData.nationalId}
                    onChange={(e) => handleChange('nationalId', e.target.value)}
                    placeholder="Enter ID or passport number"
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    className={inputClass}
                    value={formData.age}
                    onChange={(e) => handleChange('age', e.target.value)}
                    placeholder="Enter age"
                    min="14"
                    max="60"
                  />
                  {errors.age && <p className={errorClass}>{errors.age}</p>}
                </div>

                <div>
                  <label className={labelClass}>Marital Status</label>
                  <select
                    className={inputClass}
                    value={formData.maritalStatus}
                    onChange={(e) => handleChange('maritalStatus', e.target.value)}
                  >
                    <option value="">Select marital status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="widowed">Widowed</option>
                    <option value="divorced">Divorced</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    className={inputClass}
                    value={formData.phoneNumber}
                    onChange={(e) => handleChange('phoneNumber', e.target.value)}
                    placeholder="e.g. +254712345678"
                  />
                  {errors.phoneNumber && <p className={errorClass}>{errors.phoneNumber}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>
                    Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputClass}
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    placeholder="Enter full address"
                  />
                  {errors.address && <p className={errorClass}>{errors.address}</p>}
                </div>

                <div>
                  <label className={labelClass}>Education Level</label>
                  <select
                    className={inputClass}
                    value={formData.educationLevel}
                    onChange={(e) => handleChange('educationLevel', e.target.value)}
                  >
                    <option value="">Select education level</option>
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="college">College</option>
                    <option value="university">University</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Occupation</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={formData.occupation}
                    onChange={(e) => handleChange('occupation', e.target.value)}
                    placeholder="Enter occupation"
                  />
                </div>

                <div className={sectionDivider} />

                <div className="col-span-full flex items-start gap-2 rounded-lg border border-pink-100 bg-pink-50 px-4 py-3 text-pink-700">
                  <Phone size={18} className="mt-1" />
                  <div>
                    <h3 className="text-sm font-semibold leading-tight">Next of Kin Details</h3>
                    <p className="text-xs text-pink-600">
                      Capture emergency contact information to reach the family when necessary.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>
                    Next of Kin Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputClass}
                    value={formData.nextOfKinName}
                    onChange={(e) => handleChange('nextOfKinName', e.target.value)}
                    placeholder="Enter next of kin name"
                  />
                  {errors.nextOfKinName && <p className={errorClass}>{errors.nextOfKinName}</p>}
                </div>

                <div>
                  <label className={labelClass}>Relationship</label>
                  <select
                    className={inputClass}
                    value={formData.nextOfKinRelationship}
                    onChange={(e) => handleChange('nextOfKinRelationship', e.target.value)}
                  >
                    <option value="">Select relationship</option>
                    <option value="husband">Husband</option>
                    <option value="parent">Parent</option>
                    <option value="guardian">Guardian</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Next of Kin Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    className={inputClass}
                    value={formData.nextOfKinPhone}
                    onChange={(e) => handleChange('nextOfKinPhone', e.target.value)}
                    placeholder="e.g. +254712345678"
                  />
                  {errors.nextOfKinPhone && <p className={errorClass}>{errors.nextOfKinPhone}</p>}
                </div>

                <div className={sectionDivider} />

                <div className="col-span-full flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50 px-4 py-3 text-teal-700">
                  <ClipboardList size={18} className="mt-1" />
                  <div>
                    <h3 className="text-sm font-semibold leading-tight">Medical & Pregnancy Details</h3>
                    <p className="text-xs text-teal-600">
                      Track pregnancy history and risk factors to personalise ANC plans.
                    </p>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Gravida (Number of pregnancies)</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={formData.gravida}
                    onChange={(e) => handleChange('gravida', e.target.value)}
                    placeholder="Enter number"
                    min="0"
                  />
                </div>

                <div>
                  <label className={labelClass}>Parity (Number of live births)</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={formData.parity}
                    onChange={(e) => handleChange('parity', e.target.value)}
                    placeholder="Enter number"
                    min="0"
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Last Menstrual Period (LMP) <span className="text-red-500">*</span>
                  </label>
                  <input type="date" className={inputClass} value={formData.lmp} onChange={handleLMPChange} />
                  {errors.lmp && <p className={errorClass}>{errors.lmp}</p>}
                </div>

                <div>
                  <label className={labelClass}>Expected Delivery Date (EDD)</label>
                  <input type="date" className={`${inputClass} bg-gray-100`} value={formData.edd} disabled readOnly />
                  {formData.edd && <p className={helperClass}>Auto-calculated from LMP (+280 days)</p>}
                </div>

                <div>
                  <label className={labelClass}>Height (cm)</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={formData.height}
                    onChange={(e) => handleChange('height', e.target.value)}
                    placeholder="Enter height in cm"
                    min="0"
                  />
                </div>

                <div>
                  <label className={labelClass}>Weight (kg)</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={formData.weight}
                    onChange={(e) => handleChange('weight', e.target.value)}
                    placeholder="Enter weight in kg"
                    min="0"
                    step="0.1"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Known Medical Conditions</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className={`${inputClass} flex-1`}
                      value={medicalConditionInput}
                      onChange={(e) => setMedicalConditionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addMedicalCondition()
                        }
                      }}
                      placeholder="Type a condition and press Enter"
                    />
                    <button
                      type="button"
                      onClick={addMedicalCondition}
                      className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-600"
                    >
                      Add
                    </button>
                  </div>
                  {formData.medicalConditions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {formData.medicalConditions.map((condition, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3 py-1 text-xs font-medium text-rose-700"
                        >
                          {condition}
                          <button onClick={() => removeMedicalCondition(index)} type="button" className="text-rose-500">
                            <Trash2 size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Allergies</label>
                  <textarea
                    className={`${inputClass} min-h-[96px]`}
                    value={formData.allergies}
                    onChange={(e) => handleChange('allergies', e.target.value)}
                    placeholder="List any known allergies"
                  />
                </div>

                <div className={sectionDivider} />

                <div className="col-span-full flex items-start gap-2 rounded-lg border border-pink-100 bg-pink-50 px-4 py-3 text-pink-700">
                  <Lock size={18} className="mt-1" />
                  <div>
                    <h3 className="text-sm font-semibold leading-tight">Account Credentials</h3>
                    <p className="text-xs text-pink-600">
                      Create login details for the mother to access her digital ANC records securely.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    className={inputClass}
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="e.g. jane@example.com"
                  />
                  {errors.email && <p className={errorClass}>{errors.email}</p>}
                </div>

                <div>
                  <label className={labelClass}>
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    className={inputClass}
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    placeholder="Enter password (min 6 characters)"
                  />
                  {errors.password && <p className={errorClass}>{errors.password}</p>}
                </div>

                <div>
                  <label className={labelClass}>
                    Confirm Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    className={inputClass}
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    placeholder="Confirm your password"
                  />
                  {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword}</p>}
                </div>

                {errorMessage && (
                  <div className="col-span-full rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                    <p>{errorMessage}</p>
                    {errorMessage.includes('already registered') && (
                      <Link to="/login?tab=mother" className="mt-2 inline-block text-xs font-semibold text-rose-700 underline">
                        Go to Login Page →
                      </Link>
                    )}
                  </div>
                )}

                <div className="col-span-full mt-2 flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700">
                    <ArrowLeft size={16} />
                    Back to Login
                  </Link>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleClear}
                      className="w-full rounded-lg border border-teal-200 bg-white px-5 py-2 text-sm font-semibold text-teal-600 transition hover:bg-teal-50 sm:w-auto"
                    >
                      Clear Form
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full rounded-lg bg-pink-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {isSubmitting ? 'Saving...' : 'Save Record'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </main>
      <Footer />

      {showToast && (
        <Toast
          message="Registration Successful! Redirecting to Doctor Authentication..."
          type="success"
          visible={showToast}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  )
}

