import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Toast from '../components/Toast'
import { motion } from 'framer-motion'
import { Baby, FileText, Activity, Shield, ArrowLeft, Trash2, Heart, RefreshCw } from 'lucide-react'
import { saveChildProfile } from '../services/firebaseService'

export default function RegisterChild() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showToast, setShowToast] = useState(false)
  const [childId, setChildId] = useState('')

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search])
  const motherNameFromQuery = searchParams.get('motherName')
  const motherPatientIdFromQuery = searchParams.get('motherPatientId')
  const motherPhoneFromQuery = searchParams.get('motherPhone')
  const motherFromState = location.state?.mother || location.state?.prefilledMother || null

  const hasAppliedPrefill = useRef(false)
  const [formData, setFormData] = useState({
    // Child Information
    fullName: '',
    dateOfBirth: '',
    sex: '',
    birthWeight: '',
    birthLength: '',
    headCircumference: '',
    gestationAtBirth: '',
    birthOrder: '',
    placeOfBirth: '',
    deliveryType: '',
    congenitalConditions: [],
    // Mother Details
    motherName: '',
    motherRecordId: '',
    motherPhone: '',
    // Civil Registration
    birthNotificationNumber: '',
    birthCertificateNumber: '',
    registrationDate: '',
    county: '',
    subCounty: '',
    ward: '',
    // Health Information
    hivExposureStatus: '',
    immunizationStarted: '',
    vitaminAStatus: '',
    dewormingStatus: '',
    healthFacilityName: '',
    facilityContactNumber: '',
    // Account
    childPIN: '',
    confirmPIN: '',
  })
  const [errors, setErrors] = useState({})
  const [congenitalConditionInput, setCongenitalConditionInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const inputClass =
    'w-full rounded-xl border border-teal-100 bg-white/90 px-4 py-2.5 text-sm text-gray-700 shadow-sm focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-200 transition'
  const labelClass = 'block text-sm font-semibold text-gray-700 mb-1'
  const errorClass = 'mt-1 text-xs text-red-600'
  const helperTextClass = 'mt-1 text-xs text-gray-500'
  const sectionCardClass = 'rounded-2xl border border-teal-100 bg-white shadow-sm overflow-hidden'

  // Auto-generate Child ID on component mount
  useEffect(() => {
    const generatedId = `CH-${Date.now()}`
    setChildId(generatedId)
  }, [])

  useEffect(() => {
    if (hasAppliedPrefill.current) return

    const updates = {}
    if (motherFromState) {
      if (motherFromState.name) updates.motherName = motherFromState.name
      if (motherFromState.patientId || motherFromState.id) {
        updates.motherRecordId = motherFromState.patientId || motherFromState.id
      }
      if (motherFromState.phone || motherFromState.contactNumber) {
        updates.motherPhone = motherFromState.phone || motherFromState.contactNumber
      }
    }

    if (motherNameFromQuery) updates.motherName = motherNameFromQuery
    if (motherPatientIdFromQuery) updates.motherRecordId = motherPatientIdFromQuery
    if (motherPhoneFromQuery) updates.motherPhone = motherPhoneFromQuery

    if (Object.keys(updates).length > 0) {
      setFormData((prev) => ({ ...prev, ...updates }))
      hasAppliedPrefill.current = true
    }
  }, [motherFromState, motherNameFromQuery, motherPatientIdFromQuery, motherPhoneFromQuery])

  const regenerateChildId = () => {
    const regeneratedId = `CH-${Date.now()}`
    setChildId(regeneratedId)
  }

  // Add congenital condition
  const addCongenitalCondition = () => {
    if (congenitalConditionInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        congenitalConditions: [...prev.congenitalConditions, congenitalConditionInput.trim()],
      }))
      setCongenitalConditionInput('')
    }
  }

  // Remove congenital condition
  const removeCongenitalCondition = (index) => {
    setFormData((prev) => ({
      ...prev,
      congenitalConditions: prev.congenitalConditions.filter((_, i) => i !== index),
    }))
  }

  // Validation
  const validate = () => {
    const newErrors = {}

    // Child Information
    if (!formData.fullName.trim()) newErrors.fullName = 'Child\'s full name is required'
    if (!formData.motherName.trim()) newErrors.motherName = 'Mother\'s full name is required'
    if (!formData.motherRecordId.trim()) newErrors.motherRecordId = 'Mother\'s record number is required'
    if (!formData.motherPhone.trim()) {
      newErrors.motherPhone = 'Mother\'s contact number is required'
    }
    if (!formData.dateOfBirth.trim()) newErrors.dateOfBirth = 'Date of birth is required'
    if (!formData.sex.trim()) newErrors.sex = 'Sex is required'

    // Account PIN validation (if provided)
    if (!formData.childPIN.trim()) {
      newErrors.childPIN = 'Child access PIN is required'
    } else if (formData.childPIN.trim().length < 4) {
      newErrors.childPIN = 'PIN must be at least 4 digits'
    }
    if (!formData.confirmPIN.trim()) {
      newErrors.confirmPIN = 'Confirm PIN is required'
    } else if (formData.childPIN.trim() !== formData.confirmPIN.trim()) {
      newErrors.confirmPIN = 'PINs do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Generate mock data for new child
  const generateMockChildData = (childData, childIdentifier) => {
    const dob = new Date(childData.dateOfBirth)
    const birthWeight = parseFloat(childData.birthWeight) || 3.4
    
    // Generate weight records
    const weightRecords = [
      { age: 'Birth', weight: birthWeight, date: childData.dateOfBirth },
      { age: '2 Weeks', weight: (birthWeight + 0.2).toFixed(1), date: new Date(dob.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
      { age: '6 Weeks', weight: (birthWeight + 1.1).toFixed(1), date: new Date(dob.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
      { age: '10 Weeks', weight: (birthWeight + 1.8).toFixed(1), date: new Date(dob.getTime() + 70 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
      { age: '14 Weeks', weight: (birthWeight + 2.4).toFixed(1), date: new Date(dob.getTime() + 98 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    ]

    // Generate immunization records
    const immunizationRecords = [
      { vaccine: 'BCG', date: childData.dateOfBirth, status: 'Given' },
      { vaccine: 'OPV 0', date: childData.dateOfBirth, status: 'Given' },
      { vaccine: 'DTP-HepB-Hib 1', date: new Date(dob.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], status: 'Scheduled' },
      { vaccine: 'Polio 1', date: new Date(dob.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], status: 'Scheduled' },
      { vaccine: 'Pneumococcal 1', date: new Date(dob.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], status: 'Scheduled' }
    ]

    // Generate milestones
    const milestones = [
      { age: '2 Weeks', achieved: ['Responds to sound', 'Moves arms & legs'], pending: [] },
      { age: '6 Weeks', achieved: ['Smiles responsively'], pending: ['Lifts head briefly'] },
      { age: '10 Weeks', achieved: [], pending: ['Follows moving object with eyes'] }
    ]

    return {
      ...childData,
      childId: childIdentifier,
      name: childData.fullName,
      motherId: childData.motherRecordId,
      motherName: childData.motherName,
      motherContact: childData.motherPhone,
      motherRecordId: childData.motherRecordId,
      childPIN: childData.childPIN?.trim() || null,
      dob: childData.dateOfBirth,
      linked: true,
      weightRecords,
      immunizationRecords,
      milestones,
      // Additional growth data for dashboard
      growth: {
        weightKg: weightRecords.map(w => parseFloat(w.weight)),
        lengthCm: childData.birthLength ? [parseFloat(childData.birthLength), parseFloat(childData.birthLength) + 4, parseFloat(childData.birthLength) + 8, parseFloat(childData.birthLength) + 11, parseFloat(childData.birthLength) + 14] : [50, 54, 58, 61, 64],
        months: weightRecords.map(w => w.age)
      },
      createdAt: new Date().toISOString()
    }
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError(null)
    if (!validate()) return

    const generatedIdentifier = childId || `CH-${Date.now()}`
    const childIdentifier = generatedIdentifier.trim().toUpperCase()
    const trimmedPin = formData.childPIN.trim()
    const payloadSource = { ...formData, childPIN: trimmedPin }

    if (childIdentifier !== childId) {
      setChildId(childIdentifier)
    }

    setIsSaving(true)

    try {
      const newChild = generateMockChildData(payloadSource, childIdentifier)

      // Store locally for demo continuity
      localStorage.setItem('childData', JSON.stringify(newChild))
      localStorage.setItem(`child_${childIdentifier}`, JSON.stringify(newChild))

      const childProfile = {
        name: formData.fullName,
        patientId: childIdentifier,
        motherId: formData.motherRecordId,
        motherName: formData.motherName,
        motherPhone: formData.motherPhone
      }
      localStorage.setItem('childProfile', JSON.stringify(childProfile))

      const profilePayload = {
        childId: childIdentifier,
        name: formData.fullName,
        fullName: formData.fullName,
        dob: formData.dateOfBirth,
        sex: formData.sex,
        placeOfBirth: formData.placeOfBirth,
        motherName: formData.motherName,
        motherRecordId: formData.motherRecordId,
        motherPhone: formData.motherPhone,
        childPIN: trimmedPin,
        birthWeight: formData.birthWeight,
        birthLength: formData.birthLength,
        headCircumference: formData.headCircumference,
        gestationAtBirth: formData.gestationAtBirth,
        birthOrder: formData.birthOrder,
        deliveryType: formData.deliveryType,
        congenitalConditions: formData.congenitalConditions
      }

      const birthDetails = {
        birthWeight: formData.birthWeight,
        birthLength: formData.birthLength,
        headCircumference: formData.headCircumference,
        gestationAtBirth: formData.gestationAtBirth,
        birthOrder: formData.birthOrder,
        deliveryMode: formData.deliveryType,
        placeOfBirth: formData.placeOfBirth
      }

      const civilRegistration = {
        birthNotificationNumber: formData.birthNotificationNumber,
        birthCertificateNumber: formData.birthCertificateNumber,
        registrationDate: formData.registrationDate,
        county: formData.county,
        subCounty: formData.subCounty,
        ward: formData.ward
      }

      const healthInformation = {
        hivExposureStatus: formData.hivExposureStatus,
        immunizationStarted: formData.immunizationStarted,
        vitaminAStatus: formData.vitaminAStatus,
        dewormingStatus: formData.dewormingStatus,
        healthFacilityName: formData.healthFacilityName,
        facilityContactNumber: formData.facilityContactNumber
      }

      const saveResult = await saveChildProfile(childIdentifier, {
        childId: childIdentifier,
        profile: profilePayload,
        birthDetails,
        civilRegistration,
        healthInformation,
        weightRecords: newChild.weightRecords,
        immunizationRecords: newChild.immunizationRecords,
        milestones: newChild.milestones,
        growth: newChild.growth,
        linkedMother: {
          name: formData.motherName,
          recordId: formData.motherRecordId,
          phone: formData.motherPhone
        },
        linked: true
      })

      const savedId = saveResult?.id || childIdentifier

      console.info('Child record saved to Firestore:', savedId)
      setShowToast(true)

      setTimeout(() => {
        navigate('/doctor-authentication', { state: { from: `/child-dashboard/${savedId}` } })
      }, 2000)
    } catch (error) {
      console.error('Error saving child record:', error)
      setSubmitError('We were unable to save this child\'s record to the clinic database. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  // Clear form
  const handleClear = () => {
    setFormData({
      fullName: '',
      dateOfBirth: '',
      sex: '',
      birthWeight: '',
      birthLength: '',
      headCircumference: '',
      gestationAtBirth: '',
      birthOrder: '',
      placeOfBirth: '',
      deliveryType: '',
      congenitalConditions: [],
      motherName: '',
      motherRecordId: '',
      motherPhone: '',
      birthNotificationNumber: '',
      birthCertificateNumber: '',
      registrationDate: '',
      county: '',
      subCounty: '',
      ward: '',
      hivExposureStatus: '',
      immunizationStarted: '',
      vitaminAStatus: '',
      dewormingStatus: '',
      healthFacilityName: '',
      facilityContactNumber: '',
      childPIN: '',
      confirmPIN: '',
    })
    setErrors({})
    setCongenitalConditionInput('')
    setSubmitError(null)
  }

  const handleChange = (fieldOrEvent, value) => {
    if (typeof fieldOrEvent === 'string') {
      const field = fieldOrEvent
      setFormData((prev) => ({ ...prev, [field]: value }))
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: null }))
      }
      return
    }

    const { name, value: nextValue } = fieldOrEvent.target
    setFormData((prev) => ({ ...prev, [name]: nextValue }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-pink-50">
      <Header />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="rounded-xl border border-pink-100 bg-white p-8 shadow-lg">
            <div className="mb-8 flex flex-col items-center gap-2 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-teal-400 shadow-lg">
                <Baby className="text-white" size={28} />
              </div>
              <h1 className="text-3xl font-bold text-gray-800">Child Registration</h1>
              <p className="text-sm text-gray-500">
                Link the newborn to an existing maternal profile and capture delivery details. Fields marked{' '}
                <span className="text-red-500">*</span> are required.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-10">
              <section className={sectionCardClass}>
                <div className="flex flex-col gap-4 border-b border-teal-100 bg-gradient-to-r from-pink-50 via-white to-teal-50 px-6 py-6 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-teal-400 shadow-lg">
                      <Baby className="text-white" size={26} />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-800">Child Identification</h2>
                      <p className="text-sm text-gray-500">Capture the newborn&apos;s details using the MCH booklet structure.</p>
                    </div>
                  </div>
                  <div className="rounded-full bg-white/80 px-4 py-2 text-xs font-medium text-teal-700 shadow-sm">
                    Enter the mother&apos;s details manually in the next section.
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-teal-700 mt-4 mb-2 border-b border-gray-200 pb-1">
                      Child Identification
                    </h3>

                    <div className="md:col-span-2">
                      <label className={labelClass}>
                        Child&apos;s Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.fullName}
                        onChange={(e) => handleChange('fullName', e.target.value)}
                        placeholder="e.g. Amina Nyambura"
                      />
                      {errors.fullName && <p className={errorClass}>{errors.fullName}</p>}
                    </div>

                    <div>
                      <label className={labelClass}>Child Record Number</label>
                      <div className="flex gap-3">
                        <input
                          type="text"
                          className={`${inputClass} flex-1`}
                          value={childId}
                          onChange={(e) => setChildId(e.target.value.toUpperCase())}
                          placeholder="Auto-generated ID"
                        />
                        <button
                          type="button"
                          onClick={regenerateChildId}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-pink-200 bg-pink-100 px-3 py-2 text-sm font-semibold text-pink-700 transition hover:bg-pink-200"
                        >
                          <RefreshCw size={16} />
                          Refresh
                        </button>
                      </div>
                      <p className={helperTextClass}>Optional. Override the generated identifier if the booklet has a pre-assigned number.</p>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Date of Birth <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        className={inputClass}
                        value={formData.dateOfBirth}
                        onChange={(e) => handleChange('dateOfBirth', e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                      />
                      {errors.dateOfBirth && <p className={errorClass}>{errors.dateOfBirth}</p>}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Gender <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={inputClass}
                        value={formData.sex}
                        onChange={(e) => handleChange('sex', e.target.value)}
                      >
                        <option value="">Select gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      {errors.sex && <p className={errorClass}>{errors.sex}</p>}
                    </div>

                    <div>
                      <label className={labelClass}>Place of Birth</label>
                      <select
                        className={inputClass}
                        value={formData.placeOfBirth}
                        onChange={(e) => handleChange('placeOfBirth', e.target.value)}
                      >
                        <option value="">Select place of birth</option>
                        <option value="facility">Facility</option>
                        <option value="home">Home</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Birth Weight (kg)</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={formData.birthWeight}
                        onChange={(e) => handleChange('birthWeight', e.target.value)}
                        placeholder="e.g. 3.2"
                        min="0"
                        step="0.1"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Birth Length (cm)</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={formData.birthLength}
                        onChange={(e) => handleChange('birthLength', e.target.value)}
                        placeholder="e.g. 50"
                        min="0"
                      />
                      <p className={helperTextClass}>Optional measurement recorded on delivery.</p>
                    </div>

                    <div>
                      <label className={labelClass}>Head Circumference (cm)</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={formData.headCircumference}
                        onChange={(e) => handleChange('headCircumference', e.target.value)}
                        placeholder="e.g. 34"
                        min="0"
                        step="0.1"
                      />
                      <p className={helperTextClass}>Optional measurement captured during newborn assessment.</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className={sectionCardClass}>
                <div className="flex items-center gap-3 border-b border-rose-100 bg-gradient-to-r from-rose-50 via-white to-teal-50 px-6 py-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-200 text-rose-700">
                    <Heart size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Birth &amp; Delivery Details</h2>
                    <p className="text-sm text-gray-500">Document additional delivery observations for continuity of care.</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-rose-700 mt-4 mb-2 border-b border-rose-100 pb-1">
                      Birth &amp; Delivery Details
                    </h3>

                    <div>
                      <label className={labelClass}>Gestation at Birth (weeks)</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={formData.gestationAtBirth}
                        onChange={(e) => handleChange('gestationAtBirth', e.target.value)}
                        placeholder="e.g. 38"
                        min="20"
                        max="45"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Birth Order</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={formData.birthOrder}
                        onChange={(e) => handleChange('birthOrder', e.target.value)}
                        placeholder="e.g. 1"
                        min="1"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Delivery Type</label>
                      <select
                        className={inputClass}
                        value={formData.deliveryType}
                        onChange={(e) => handleChange('deliveryType', e.target.value)}
                      >
                        <option value="">Select delivery type</option>
                        <option value="normal">Normal</option>
                        <option value="caesarean">Caesarean</option>
                        <option value="assisted">Assisted</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className={labelClass}>Congenital Conditions</label>
                      <div className="flex flex-col gap-3 md:flex-row">
                        <input
                          type="text"
                          className={`${inputClass} flex-1`}
                          value={congenitalConditionInput}
                          onChange={(e) => setCongenitalConditionInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              addCongenitalCondition()
                            }
                          }}
                          placeholder="Type a condition and press Enter"
                        />
                        <button
                          type="button"
                          onClick={addCongenitalCondition}
                          className="inline-flex items-center justify-center rounded-xl bg-teal-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-600"
                        >
                          Add
                        </button>
                      </div>
                      <p className={helperTextClass}>Add each condition separately to mirror the booklet entries.</p>
                      {formData.congenitalConditions.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {formData.congenitalConditions.map((condition, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3 py-1 text-xs font-medium text-rose-700"
                            >
                              {condition}
                              <button onClick={() => removeCongenitalCondition(index)} type="button" className="text-rose-500">
                                <Trash2 size={12} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className={sectionCardClass}>
                <div className="flex items-center gap-3 border-b border-teal-100 bg-gradient-to-r from-teal-50 via-white to-pink-50 px-6 py-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-200 text-teal-700">
                    <Heart size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Mother Details</h2>
                    <p className="text-sm text-gray-500">Transcribe the mother&apos;s details directly from the booklet.</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-teal-700 mt-4 mb-2 border-b border-gray-200 pb-1">
                      Mother Details
                    </h3>

                    <div className="md:col-span-2">
                      <label className="block text-gray-700 text-sm font-medium mb-1">Mother’s Full Name</label>
                      <input
                        type="text"
                        name="motherName"
                        value={formData.motherName}
                        onChange={handleChange}
                        required
                        placeholder="Enter mother's full name"
                        className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-pink-400 focus:outline-none"
                      />
                      {errors.motherName && <p className={errorClass}>{errors.motherName}</p>}
                    </div>

                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">Mother’s ID / Record Number</label>
                      <input
                        type="text"
                        name="motherRecordId"
                        value={formData.motherRecordId}
                        onChange={handleChange}
                        required
                        placeholder="Enter mother’s ID or record number"
                        className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-pink-400 focus:outline-none"
                      />
                      {errors.motherRecordId && <p className={errorClass}>{errors.motherRecordId}</p>}
                    </div>

                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">Mother’s Contact Number</label>
                      <input
                        type="tel"
                        name="motherPhone"
                        value={formData.motherPhone}
                        onChange={handleChange}
                        required
                        placeholder="Enter mother’s contact number"
                        className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-pink-400 focus:outline-none"
                      />
                      {errors.motherPhone && <p className={errorClass}>{errors.motherPhone}</p>}
                    </div>
                  </div>
                </div>
              </section>

              <section className={sectionCardClass}>
                <div className="flex items-center gap-3 border-b border-pink-100 bg-gradient-to-r from-pink-50 via-white to-teal-50 px-6 py-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-200 text-pink-700">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Civil Registration</h2>
                    <p className="text-sm text-gray-500">Transcribe national registration numbers and locality details.</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-pink-700 mt-4 mb-2 border-b border-pink-100 pb-1">
                      Civil Registration
                    </h3>

                    <div>
                      <label className={labelClass}>Birth Notification Number</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.birthNotificationNumber}
                        onChange={(e) => handleChange('birthNotificationNumber', e.target.value)}
                        placeholder="Enter birth notification number"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Birth Certificate Number</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.birthCertificateNumber}
                        onChange={(e) => handleChange('birthCertificateNumber', e.target.value)}
                        placeholder="Enter birth certificate number"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Date of Registration</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={formData.registrationDate}
                        onChange={(e) => handleChange('registrationDate', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>County</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.county}
                        onChange={(e) => handleChange('county', e.target.value)}
                        placeholder="Enter county"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Sub-County</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.subCounty}
                        onChange={(e) => handleChange('subCounty', e.target.value)}
                        placeholder="Enter sub-county"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Ward</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.ward}
                        onChange={(e) => handleChange('ward', e.target.value)}
                        placeholder="Enter ward"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className={sectionCardClass}>
                <div className="flex items-center gap-3 border-b border-teal-100 bg-gradient-to-r from-teal-50 via-white to-pink-50 px-6 py-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-200 text-teal-700">
                    <Activity size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Health Information</h2>
                    <p className="text-sm text-gray-500">Track the preventive interventions initiated at birth.</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-teal-700 mt-4 mb-2 border-b border-teal-100 pb-1">
                      Health Information
                    </h3>

                    <div>
                      <label className={labelClass}>HIV Exposure Status</label>
                      <select
                        className={inputClass}
                        value={formData.hivExposureStatus}
                        onChange={(e) => handleChange('hivExposureStatus', e.target.value)}
                      >
                        <option value="">Select status</option>
                        <option value="exposed">Exposed</option>
                        <option value="not-exposed">Not Exposed</option>
                        <option value="unknown">Unknown</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Immunization Started</label>
                      <select
                        className={inputClass}
                        value={formData.immunizationStarted}
                        onChange={(e) => handleChange('immunizationStarted', e.target.value)}
                      >
                        <option value="">Select option</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Vitamin A Status</label>
                      <select
                        className={inputClass}
                        value={formData.vitaminAStatus}
                        onChange={(e) => handleChange('vitaminAStatus', e.target.value)}
                      >
                        <option value="">Select status</option>
                        <option value="given">Given</option>
                        <option value="due">Due</option>
                        <option value="not-due">Not Due</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Deworming Status</label>
                      <select
                        className={inputClass}
                        value={formData.dewormingStatus}
                        onChange={(e) => handleChange('dewormingStatus', e.target.value)}
                      >
                        <option value="">Select status</option>
                        <option value="given">Given</option>
                        <option value="due">Due</option>
                        <option value="not-due">Not Due</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Health Facility Name</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={formData.healthFacilityName}
                        onChange={(e) => handleChange('healthFacilityName', e.target.value)}
                        placeholder="Enter health facility name"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Facility Contact Number</label>
                      <input
                        type="tel"
                        className={inputClass}
                        value={formData.facilityContactNumber}
                        onChange={(e) => handleChange('facilityContactNumber', e.target.value)}
                        placeholder="e.g. +254712345678"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className={sectionCardClass}>
                <div className="flex items-center gap-3 border-b border-pink-100 bg-gradient-to-r from-pink-50 via-white to-teal-50 px-6 py-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-200 text-pink-700">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">System Account &amp; Linking</h2>
                    <p className="text-sm text-gray-500">Manage digital credentials and confirm the maternal linkage.</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <h3 className="col-span-full text-lg font-medium text-pink-700 mt-4 mb-2 border-b border-pink-100 pb-1">
                      System Account &amp; Linking
                    </h3>

                    <div className="md:col-span-2 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-700">
                      <span className="font-semibold">Active Child Record Number:</span> {childId || 'Not generated'}
                    </div>

                    {(formData.motherName || formData.motherRecordId || formData.motherPhone) && (
                      <div className="md:col-span-2 rounded-xl border border-pink-100 bg-pink-50 px-4 py-3 text-sm text-pink-700">
                        <div className="font-semibold text-pink-800">Mother Link</div>
                        <div className="mt-1">
                          {formData.motherName && <span className="block">Name: {formData.motherName}</span>}
                          {formData.motherRecordId && (
                            <span className="block">Record Number: {formData.motherRecordId}</span>
                          )}
                          {formData.motherPhone && <span className="block">Contact: {formData.motherPhone}</span>}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className={labelClass}>
                        Child Access PIN <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        className={inputClass}
                        value={formData.childPIN}
                        onChange={(e) => handleChange('childPIN', e.target.value)}
                        placeholder="Enter 4-digit PIN"
                        maxLength={6}
                      />
                      {errors.childPIN && <p className={errorClass}>{errors.childPIN}</p>}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Confirm PIN <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        className={inputClass}
                        value={formData.confirmPIN}
                        onChange={(e) => handleChange('confirmPIN', e.target.value)}
                        placeholder="Confirm PIN"
                        maxLength={6}
                      />
                      {errors.confirmPIN && <p className={errorClass}>{errors.confirmPIN}</p>}
                    </div>
                  </div>
                </div>
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-teal-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium text-teal-600 hover:text-teal-700">
                  <ArrowLeft size={16} />
                  Back to Login
                </Link>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="w-full rounded-xl border border-teal-200 bg-white px-5 py-2 text-sm font-semibold text-teal-600 transition hover:bg-teal-50 sm:w-auto"
                  >
                    Clear Form
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={`w-full rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm transition sm:w-auto ${
                      isSaving ? 'bg-pink-300 cursor-not-allowed' : 'bg-pink-600 hover:bg-pink-700'
                    }`}
                  >
                    {isSaving ? 'Saving...' : 'Save Record'}
                  </button>
                </div>
              </div>
              {submitError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {submitError}
                </div>
              )}
            </form>
          </div>
        </motion.div>
      </main>
      <Footer />

      {showToast && (
        <Toast
          message={`✅ Child registered and linked to mother ${formData.motherName || formData.motherRecordId || 'profile'}. Redirecting to Doctor Authentication...`}
          type="success"
          visible={showToast}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  )
}

