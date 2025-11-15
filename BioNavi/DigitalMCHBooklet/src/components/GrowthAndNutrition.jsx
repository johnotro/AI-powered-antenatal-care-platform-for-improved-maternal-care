import { useState, useEffect, useMemo, useCallback } from 'react'
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, Timestamp, onSnapshot } from 'firebase/firestore'
import { TrendingUp, UtensilsCrossed, Pill, ChevronDown, ChevronUp, Loader2, CheckCircle2, AlertTriangle, Calendar, Plus, AlertCircle, BarChart3 } from 'lucide-react'
import { db } from '../config/firebase'
import { useMockAuth } from '../context/MockAuthContext'
import Toast from './Toast'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const calculateAgeInMonths = (dob, referenceDate = new Date()) => {
  if (!dob) return null
  const dateOfBirth = new Date(dob)
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate)
  if (Number.isNaN(dateOfBirth.getTime()) || Number.isNaN(ref.getTime())) return null
  let months = (ref.getFullYear() - dateOfBirth.getFullYear()) * 12
  months += ref.getMonth() - dateOfBirth.getMonth()
  if (ref.getDate() < dateOfBirth.getDate()) months -= 1
  return Math.max(months, 0)
}

const calculateBMI = (weightKg, heightCm) => {
  if (!weightKg || !heightCm) return null
  const heightM = heightCm / 100
  return Number((weightKg / (heightM * heightM)).toFixed(1))
}

const classifyGrowth = (weightKg, heightCm, ageMonths) => {
  if (!weightKg || !heightCm || ageMonths === null) return 'Unknown'
  
  // Simplified classification based on WHO growth standards approximations
  // Weight-for-Age Z-score approximations
  const expectedWeight = ageMonths < 24 
    ? 3.5 + (ageMonths * 0.5) // Simplified for 0-24 months
    : 10 + ((ageMonths - 24) * 0.3) // Simplified for 24+ months
  
  const expectedHeight = ageMonths < 24
    ? 50 + (ageMonths * 2.5) // Simplified for 0-24 months
    : 87 + ((ageMonths - 24) * 0.5) // Simplified for 24+ months
  
  const weightRatio = (weightKg / expectedWeight) * 100
  const heightRatio = (heightCm / expectedHeight) * 100
  const bmi = calculateBMI(weightKg, heightCm)
  
  if (weightRatio < 80 || bmi < 14) return 'Underweight'
  if (heightRatio < 90) return 'Stunted'
  if (bmi < 16 || (weightRatio < 90 && heightRatio >= 90)) return 'Wasted'
  return 'Normal'
}

const formatDate = (value) => {
  if (!value) return ''
  if (value instanceof Timestamp) return value.toDate().toISOString().split('T')[0]
  if (value instanceof Date) return value.toISOString().split('T')[0]
  return typeof value === 'string' ? value : ''
}

const foodGroups = [
  { id: 'grains', label: 'Grains, roots, and tubers' },
  { id: 'legumes', label: 'Legumes and nuts' },
  { id: 'dairy', label: 'Dairy products' },
  { id: 'flesh', label: 'Flesh foods (meat, fish, poultry)' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'vitaminA', label: 'Vitamin A-rich fruits and vegetables' },
  { id: 'otherFruits', label: 'Other fruits and vegetables' }
]

const hygienePractices = [
  { id: 'boilsWater', label: 'Boils drinking water' },
  { id: 'washesHands', label: 'Washes hands before feeding' },
  { id: 'cleansUtensils', label: 'Uses clean feeding utensils' },
  { id: 'safeStorage', label: 'Stores food safely' },
  { id: 'properWaste', label: 'Proper waste disposal' }
]

const vitaminASchedule = [
  { month: 6, event: 'Vitamin A 1', type: 'vitaminA' },
  { month: 12, event: 'Vitamin A 2', type: 'vitaminA' },
  { month: 18, event: 'Vitamin A 3', type: 'vitaminA' },
  { month: 24, event: 'Vitamin A 4', type: 'vitaminA' },
  { month: 30, event: 'Vitamin A 5', type: 'vitaminA' },
  { month: 36, event: 'Vitamin A 6', type: 'vitaminA' },
  { month: 42, event: 'Vitamin A 7', type: 'vitaminA' },
  { month: 48, event: 'Vitamin A 8', type: 'vitaminA' },
  { month: 54, event: 'Vitamin A 9', type: 'vitaminA' },
  { month: 60, event: 'Vitamin A 10', type: 'vitaminA' }
]

const dewormingSchedule = [
  { month: 12, event: 'Deworming 1', type: 'deworming' },
  { month: 18, event: 'Deworming 2', type: 'deworming' },
  { month: 24, event: 'Deworming 3', type: 'deworming' },
  { month: 30, event: 'Deworming 4', type: 'deworming' },
  { month: 36, event: 'Deworming 5', type: 'deworming' },
  { month: 42, event: 'Deworming 6', type: 'deworming' },
  { month: 48, event: 'Deworming 7', type: 'deworming' },
  { month: 54, event: 'Deworming 8', type: 'deworming' },
  { month: 60, event: 'Deworming 9', type: 'deworming' }
]

export default function GrowthAndNutrition({
  childId,
  childProfile = {},
  isReadOnly = false
}) {
  const { user } = useMockAuth()
  const [activeSubPage, setActiveSubPage] = useState('overview')
  const [expanded, setExpanded] = useState({ overview: true, growth: true, nutrition: true, vitamins: true })
  
  // Data states
  const [growthRecords, setGrowthRecords] = useState([])
  const [nutritionAssessments, setNutritionAssessments] = useState([])
  const [micronutrientRecords, setMicronutrientRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' })
  
  // Form states
  const [growthForm, setGrowthForm] = useState({
    dateOfVisit: new Date().toISOString().split('T')[0],
    weightKg: '',
    heightCm: '',
    headCircumferenceCm: '',
    muacCm: '',
    notes: ''
  })
  const [nutritionForm, setNutritionForm] = useState({
    feedingType: '',
    appetite: 'good',
    feedingFrequency: '',
    dietaryDiversity: {},
    waterSource: '',
    hygienePractices: {},
    nutritionStatus: 'normal',
    counsellingNotes: ''
  })
  const [micronutrientForm, setMicronutrientForm] = useState({
    event: '',
    recommendedAge: '',
    dateGiven: '',
    administeredBy: '',
    remarks: ''
  })

  const dob = childProfile?.dob || childProfile?.dateOfBirth || childProfile?.birthDate
  const currentAgeMonths = useMemo(() => calculateAgeInMonths(dob), [dob])

  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type })
  }, [])

  // Set up real-time listeners for records
  useEffect(() => {
    if (!childId) return

    setLoading(true)

    // Listen to growth records in real-time (using subcollection path)
    const growthCollection = collection(db, 'children', childId, 'growthRecords')
    let growthQuery
    try {
      growthQuery = query(growthCollection, orderBy('dateOfVisit', 'desc'))
    } catch (err) {
      growthQuery = growthCollection // Fallback to unordered
    }
    
    const unsubscribeGrowth = onSnapshot(
      growthQuery,
      (snapshot) => {
        setGrowthRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
        setLoading(false)
      },
      (err) => {
        console.warn('Error listening to growth records, trying unordered fetch', err)
        // Fallback to unordered
        onSnapshot(growthCollection, (snapshot) => {
          const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.dateOfVisit || 0) - new Date(a.dateOfVisit || 0))
          setGrowthRecords(records)
          setLoading(false)
        })
      }
    )

    // Listen to nutrition assessments in real-time
    const nutritionCollection = collection(db, 'children', childId, 'nutritionAssessments')
    let nutritionQuery
    try {
      nutritionQuery = query(nutritionCollection, orderBy('createdAt', 'desc'))
    } catch (err) {
      nutritionQuery = nutritionCollection
    }

    const unsubscribeNutrition = onSnapshot(
      nutritionQuery,
      (snapshot) => {
        setNutritionAssessments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
      },
      (err) => {
        console.warn('Error listening to nutrition assessments, trying unordered fetch', err)
        onSnapshot(nutritionCollection, (snapshot) => {
          const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          setNutritionAssessments(records)
        })
      }
    )

    // Listen to micronutrient records in real-time
    const micronutrientCollection = collection(db, 'children', childId, 'micronutrientRecords')
    let micronutrientQuery
    try {
      micronutrientQuery = query(micronutrientCollection, orderBy('dateGiven', 'desc'))
    } catch (err) {
      micronutrientQuery = micronutrientCollection
    }

    const unsubscribeMicronutrient = onSnapshot(
      micronutrientQuery,
      (snapshot) => {
        setMicronutrientRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
      },
      (err) => {
        console.warn('Error listening to micronutrient records, trying unordered fetch', err)
        onSnapshot(micronutrientCollection, (snapshot) => {
          const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.dateGiven || 0) - new Date(a.dateGiven || 0))
          setMicronutrientRecords(records)
        })
      }
    )

    // Cleanup listeners
    return () => {
      unsubscribeGrowth()
      unsubscribeNutrition()
      unsubscribeMicronutrient()
    }
  }, [childId])

  // Load records function for manual refresh (kept for backward compatibility)
  const loadRecords = useCallback(async () => {
    // Real-time listeners handle updates automatically
    // This function is kept for compatibility but doesn't need to do anything
  }, [])

  // Calculate overview stats
  const overviewStats = useMemo(() => {
    const latestGrowth = growthRecords[0]
    const latestNutrition = nutritionAssessments[0]
    
    const growthStatus = latestGrowth 
      ? classifyGrowth(latestGrowth.weightKg, latestGrowth.heightCm, latestGrowth.ageInMonths)
      : 'Unknown'
    
    const nutritionStatus = latestNutrition?.nutritionStatus || 'Unknown'
    
    const vitaminACompleted = micronutrientRecords.filter(r => r.type === 'vitaminA').length
    const vitaminATotal = vitaminASchedule.length
    const vitaminACompletion = vitaminATotal > 0 ? Math.round((vitaminACompleted / vitaminATotal) * 100) : 0
    
    return { growthStatus, nutritionStatus, vitaminACompletion }
  }, [growthRecords, nutritionAssessments, micronutrientRecords])

  // Prepare chart data
  const growthChartData = useMemo(() => {
    return growthRecords
      .sort((a, b) => {
        const dateA = a.dateOfVisit ? (a.dateOfVisit instanceof Timestamp ? a.dateOfVisit.toDate() : new Date(a.dateOfVisit)) : new Date(0)
        const dateB = b.dateOfVisit ? (b.dateOfVisit instanceof Timestamp ? b.dateOfVisit.toDate() : new Date(b.dateOfVisit)) : new Date(0)
        return dateA - dateB
      })
      .map((record, index) => ({
        age: record.ageInMonths || index,
        weight: record.weightKg || 0,
        height: record.heightCm || 0,
        bmi: calculateBMI(record.weightKg, record.heightCm) || 0,
        date: formatDate(record.dateOfVisit)
      }))
  }, [growthRecords])

  const handleSaveGrowth = async (e) => {
    e.preventDefault()
    if (isReadOnly) return
    if (!childId) {
      showToast('Missing child identifier. Unable to save.', 'error')
      return
    }

    setSaving(true)
    try {
      const ageInMonths = calculateAgeInMonths(dob, growthForm.dateOfVisit)
      const bmi = calculateBMI(parseFloat(growthForm.weightKg), parseFloat(growthForm.heightCm))
      const classification = classifyGrowth(
        parseFloat(growthForm.weightKg),
        parseFloat(growthForm.heightCm),
        ageInMonths
      )

      const payload = {
        childId,
        dateOfVisit: new Date(growthForm.dateOfVisit),
        ageInMonths,
        weightKg: parseFloat(growthForm.weightKg),
        heightCm: parseFloat(growthForm.heightCm),
        headCircumferenceCm: growthForm.headCircumferenceCm ? parseFloat(growthForm.headCircumferenceCm) : null,
        muacCm: growthForm.muacCm ? parseFloat(growthForm.muacCm) : null,
        bmi,
        growthClassification: classification,
        notes: growthForm.notes.trim() || null,
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null
      }

      const growthCollection = collection(db, 'children', childId, 'growthRecords')
      await addDoc(growthCollection, payload)
      showToast('Growth record saved successfully.')
      setGrowthForm({
        dateOfVisit: new Date().toISOString().split('T')[0],
        weightKg: '',
        heightCm: '',
        headCircumferenceCm: '',
        muacCm: '',
        notes: ''
      })
      await loadRecords()
    } catch (error) {
      console.error('Error saving growth record:', error)
      showToast('Failed to save growth record. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveNutrition = async (e) => {
    e.preventDefault()
    if (isReadOnly) return
    if (!childId) {
      showToast('Missing child identifier. Unable to save.', 'error')
      return
    }

    setSaving(true)
    try {
      const selectedFoodGroups = Object.entries(nutritionForm.dietaryDiversity)
        .filter(([, value]) => value)
        .map(([key]) => key)
      const feedingScore = selectedFoodGroups.length

      const selectedHygiene = Object.entries(nutritionForm.hygienePractices)
        .filter(([, value]) => value)
        .map(([key]) => key)

      const payload = {
        childId,
        feedingType: nutritionForm.feedingType,
        appetite: nutritionForm.appetite,
        feedingFrequency: nutritionForm.feedingFrequency ? parseInt(nutritionForm.feedingFrequency) : null,
        dietaryDiversity: selectedFoodGroups,
        feedingScore,
        waterSource: nutritionForm.waterSource || null,
        hygienePractices: selectedHygiene,
        nutritionStatus: nutritionForm.nutritionStatus,
        counsellingNotes: nutritionForm.counsellingNotes.trim() || null,
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null
      }

      const nutritionCollection = collection(db, 'children', childId, 'nutritionAssessments')
      await addDoc(nutritionCollection, payload)
      showToast('Nutrition assessment saved successfully.')
      setNutritionForm({
        feedingType: '',
        appetite: 'good',
        feedingFrequency: '',
        dietaryDiversity: {},
        waterSource: '',
        hygienePractices: {},
        nutritionStatus: 'normal',
        counsellingNotes: ''
      })
      await loadRecords()
    } catch (error) {
      console.error('Error saving nutrition assessment:', error)
      showToast('Failed to save nutrition assessment. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveMicronutrient = async (e) => {
    e.preventDefault()
    if (isReadOnly) return
    if (!childId) {
      showToast('Missing child identifier. Unable to save.', 'error')
      return
    }

    setSaving(true)
    try {
      const payload = {
        childId,
        event: micronutrientForm.event,
        recommendedAge: micronutrientForm.recommendedAge,
        dateGiven: new Date(micronutrientForm.dateGiven),
        dateGivenTimestamp: serverTimestamp(),
        type: micronutrientForm.event.toLowerCase().includes('vitamin') ? 'vitaminA' : 'deworming',
        administeredBy: micronutrientForm.administeredBy.trim() || null,
        remarks: micronutrientForm.remarks.trim() || null,
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null
      }

      const micronutrientCollection = collection(db, 'children', childId, 'micronutrientRecords')
      await addDoc(micronutrientCollection, payload)
      showToast('Micronutrient record saved successfully.')
      setMicronutrientForm({
        event: '',
        recommendedAge: '',
        dateGiven: '',
        administeredBy: '',
        remarks: ''
      })
      await loadRecords()
    } catch (error) {
      console.error('Error saving micronutrient record:', error)
      showToast('Failed to save micronutrient record. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'normal':
        return 'bg-green-100 text-green-700'
      case 'at risk':
      case 'underweight':
      case 'stunted':
      case 'wasted':
        return 'bg-amber-100 text-amber-700'
      case 'malnourished':
      case 'critical':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  // Combined schedule for Vitamin A & Deworming
  const combinedSchedule = useMemo(() => {
    const all = [...vitaminASchedule, ...dewormingSchedule]
    return all.sort((a, b) => a.month - b.month).map(item => {
      const record = micronutrientRecords.find(r => 
        r.event === item.event && r.type === item.type
      )
      return {
        ...item,
        record,
        isDue: currentAgeMonths !== null && item.month <= currentAgeMonths && !record,
        isOverdue: currentAgeMonths !== null && item.month < currentAgeMonths && !record
      }
    })
  }, [micronutrientRecords, currentAgeMonths])

  return (
    <div className="space-y-6">
      {/* Sub-page Navigation */}
      <div className="flex gap-2 mb-4 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'growth', label: 'Growth Monitoring', icon: TrendingUp },
          { id: 'nutrition', label: 'Nutrition Assessment', icon: UtensilsCrossed },
          { id: 'vitamins', label: 'Vitamin A & Deworming', icon: Pill }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveSubPage(id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeSubPage === id
                ? 'border-[#0891B2] text-[#0891B2]'
                : 'border-transparent text-gray-600 hover:text-gray-800'
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {/* Overview Dashboard */}
      {activeSubPage === 'overview' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="soft-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className="text-[#0891B2]" size={24} />
                <h3 className="text-sm font-medium text-gray-600">Growth Status</h3>
              </div>
              <p className={`text-2xl font-bold ${getStatusColor(overviewStats.growthStatus)} px-3 py-2 rounded-lg inline-block`}>
                {overviewStats.growthStatus}
              </p>
            </div>
            <div className="soft-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <UtensilsCrossed className="text-[#EC4899]" size={24} />
                <h3 className="text-sm font-medium text-gray-600">Nutrition Status</h3>
              </div>
              <p className={`text-2xl font-bold ${getStatusColor(overviewStats.nutritionStatus)} px-3 py-2 rounded-lg inline-block`}>
                {overviewStats.nutritionStatus}
              </p>
            </div>
            <div className="soft-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <Pill className="text-[#F97316]" size={24} />
                <h3 className="text-sm font-medium text-gray-600">Vitamin A Completion</h3>
              </div>
              <p className="text-2xl font-bold text-[#F97316]">{overviewStats.vitaminACompletion}%</p>
              <div className="w-full h-2 bg-gray-200 rounded-full mt-2">
                <div
                  className="h-full bg-[#F97316] rounded-full transition-all"
                  style={{ width: `${overviewStats.vitaminACompletion}%` }}
                />
              </div>
            </div>
          </div>

          {/* Combined Growth Chart */}
          {growthChartData.length > 0 && (
            <div className="soft-card p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Growth Trends</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={growthChartData}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0891B2" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#0891B2" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorHeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EC4899" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#EC4899" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="age" label={{ value: 'Age (months)', position: 'insideBottom', offset: -5 }} />
                  <YAxis yAxisId="left" label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }} />
                  <YAxis yAxisId="right" orientation="right" label={{ value: 'Height (cm)', angle: 90, position: 'insideRight' }} />
                  <Tooltip />
                  <Legend />
                  <Area yAxisId="left" type="monotone" dataKey="weight" stroke="#0891B2" fill="url(#colorWeight)" name="Weight (kg)" />
                  <Area yAxisId="right" type="monotone" dataKey="height" stroke="#EC4899" fill="url(#colorHeight)" name="Height (cm)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Growth Monitoring */}
      {activeSubPage === 'growth' && (
        <div className="space-y-6">
          <div className="soft-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <TrendingUp size={24} />
                Growth Monitoring
              </h3>
              {!isReadOnly && (
                <button
                  onClick={() => setExpanded(prev => ({ ...prev, growth: !prev.growth }))}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Record
                </button>
              )}
            </div>

            {expanded.growth && !isReadOnly && (
              <form onSubmit={handleSaveGrowth} className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Date of Visit</span>
                    <input
                      type="date"
                      value={growthForm.dateOfVisit}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, dateOfVisit: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Age (months) - Auto-calculated</span>
                    <input
                      type="text"
                      value={calculateAgeInMonths(dob, growthForm.dateOfVisit) || ''}
                      disabled
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Weight (kg) *</span>
                    <input
                      type="number"
                      step="0.1"
                      value={growthForm.weightKg}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, weightKg: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Height/Length (cm) *</span>
                    <input
                      type="number"
                      step="0.1"
                      value={growthForm.heightCm}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, heightCm: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Head Circumference (cm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={growthForm.headCircumferenceCm}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, headCircumferenceCm: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">MUAC (cm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={growthForm.muacCm}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, muacCm: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Notes</span>
                    <textarea
                      value={growthForm.notes}
                      onChange={(e) => setGrowthForm(prev => ({ ...prev, notes: e.target.value }))}
                      rows={3}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                </div>
                {growthForm.weightKg && growthForm.heightCm && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm">
                      <strong>BMI:</strong> {calculateBMI(parseFloat(growthForm.weightKg), parseFloat(growthForm.heightCm)) || 'N/A'}
                      {' | '}
                      <strong>Classification:</strong> {classifyGrowth(
                        parseFloat(growthForm.weightKg),
                        parseFloat(growthForm.heightCm),
                        calculateAgeInMonths(dob, growthForm.dateOfVisit)
                      )}
                    </p>
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setExpanded(prev => ({ ...prev, growth: false }))}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary flex items-center gap-2"
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    Save Record
                  </button>
                </div>
              </form>
            )}

            {/* Growth Charts */}
            {growthChartData.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="soft-card p-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">Weight-for-Age</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={growthChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="age" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="weight" stroke="#0891B2" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="soft-card p-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">Height-for-Age</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={growthChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="age" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="height" stroke="#EC4899" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="soft-card p-4 md:col-span-2">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">BMI-for-Age</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={growthChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="age" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="bmi" stroke="#F97316" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Growth Records Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Age (mo)</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Weight (kg)</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Height (cm)</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">BMI</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {growthRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{formatDate(record.dateOfVisit)}</td>
                      <td className="px-4 py-3">{record.ageInMonths || '—'}</td>
                      <td className="px-4 py-3">{record.weightKg || '—'}</td>
                      <td className="px-4 py-3">{record.heightCm || '—'}</td>
                      <td className="px-4 py-3">{record.bmi || calculateBMI(record.weightKg, record.heightCm) || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(record.growthClassification)}`}>
                          {record.growthClassification || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Nutrition Assessment */}
      {activeSubPage === 'nutrition' && (
        <div className="space-y-6">
          <div className="soft-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <UtensilsCrossed size={24} />
                Nutrition Assessment
              </h3>
              {!isReadOnly && (
                <button
                  onClick={() => setExpanded(prev => ({ ...prev, nutrition: !prev.nutrition }))}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Assessment
                </button>
              )}
            </div>

            {expanded.nutrition && !isReadOnly && (
              <form onSubmit={handleSaveNutrition} className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Feeding Type</span>
                    <select
                      value={nutritionForm.feedingType}
                      onChange={(e) => setNutritionForm(prev => ({ ...prev, feedingType: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    >
                      <option value="">Select feeding type</option>
                      <option value="exclusive_breastfeeding">Exclusive Breastfeeding</option>
                      <option value="complementary_feeding">Complementary Feeding</option>
                      <option value="family_diet">Family Diet</option>
                      <option value="mixed">Mixed</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Appetite</span>
                    <div className="mt-1 flex gap-2">
                      {['good', 'fair', 'poor'].map(level => (
                        <label key={level} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="appetite"
                            value={level}
                            checked={nutritionForm.appetite === level}
                            onChange={(e) => setNutritionForm(prev => ({ ...prev, appetite: e.target.value }))}
                            className="h-4 w-4 text-[#0891B2] focus:ring-[#0891B2]"
                          />
                          <span className="text-sm capitalize">{level}</span>
                        </label>
                      ))}
                    </div>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Feeding Frequency (per day)</span>
                    <input
                      type="number"
                      min="0"
                      value={nutritionForm.feedingFrequency}
                      onChange={(e) => setNutritionForm(prev => ({ ...prev, feedingFrequency: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Water Source</span>
                    <select
                      value={nutritionForm.waterSource}
                      onChange={(e) => setNutritionForm(prev => ({ ...prev, waterSource: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    >
                      <option value="">Select water source</option>
                      <option value="piped">Piped water</option>
                      <option value="well">Well</option>
                      <option value="borehole">Borehole</option>
                      <option value="spring">Spring</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700 block mb-2">Dietary Diversity (Food Groups)</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {foodGroups.map(group => (
                      <label key={group.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={nutritionForm.dietaryDiversity[group.id] || false}
                          onChange={(e) => setNutritionForm(prev => ({
                            ...prev,
                            dietaryDiversity: { ...prev.dietaryDiversity, [group.id]: e.target.checked }
                          }))}
                          className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                        />
                        {group.label}
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Feeding Score: {Object.values(nutritionForm.dietaryDiversity).filter(Boolean).length} / {foodGroups.length}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700 block mb-2">Hygiene Practices</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {hygienePractices.map(practice => (
                      <label key={practice.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={nutritionForm.hygienePractices[practice.id] || false}
                          onChange={(e) => setNutritionForm(prev => ({
                            ...prev,
                            hygienePractices: { ...prev.hygienePractices, [practice.id]: e.target.checked }
                          }))}
                          className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                        />
                        {practice.label}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Nutrition Status</span>
                    <select
                      value={nutritionForm.nutritionStatus}
                      onChange={(e) => setNutritionForm(prev => ({ ...prev, nutritionStatus: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    >
                      <option value="normal">Normal</option>
                      <option value="at risk">At Risk</option>
                      <option value="malnourished">Malnourished</option>
                    </select>
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Counselling Notes</span>
                    <textarea
                      value={nutritionForm.counsellingNotes}
                      onChange={(e) => setNutritionForm(prev => ({ ...prev, counsellingNotes: e.target.value }))}
                      rows={3}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setExpanded(prev => ({ ...prev, nutrition: false }))}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary flex items-center gap-2"
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    Save Assessment
                  </button>
                </div>
              </form>
            )}

            {/* Nutrition Assessments Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Feeding Type</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Appetite</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Feeding Score</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {nutritionAssessments.map((assessment) => (
                    <tr key={assessment.id} className={`hover:bg-gray-50 ${assessment.nutritionStatus === 'at risk' ? 'bg-amber-50' : ''}`}>
                      <td className="px-4 py-3">{formatDate(assessment.createdAt)}</td>
                      <td className="px-4 py-3 capitalize">{assessment.feedingType?.replace('_', ' ') || '—'}</td>
                      <td className="px-4 py-3 capitalize">{assessment.appetite || '—'}</td>
                      <td className="px-4 py-3">{assessment.feedingScore || 0} / {foodGroups.length}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(assessment.nutritionStatus)}`}>
                          {assessment.nutritionStatus || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Vitamin A & Deworming */}
      {activeSubPage === 'vitamins' && (
        <div className="space-y-6">
          <div className="soft-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Pill size={24} />
                Vitamin A & Deworming Timeline
              </h3>
              {!isReadOnly && (
                <button
                  onClick={() => setExpanded(prev => ({ ...prev, vitamins: !prev.vitamins }))}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Record
                </button>
              )}
            </div>

            {expanded.vitamins && !isReadOnly && (
              <form onSubmit={handleSaveMicronutrient} className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Event</span>
                    <select
                      value={micronutrientForm.event}
                      onChange={(e) => {
                        const selected = combinedSchedule.find(item => item.event === e.target.value)
                        setMicronutrientForm(prev => ({
                          ...prev,
                          event: e.target.value,
                          recommendedAge: selected ? `${selected.month} months` : ''
                        }))
                      }}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    >
                      <option value="">Select event</option>
                      {combinedSchedule.map(item => (
                        <option key={`${item.type}-${item.month}`} value={item.event}>
                          {item.event} ({item.month} months)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Recommended Age</span>
                    <input
                      type="text"
                      value={micronutrientForm.recommendedAge}
                      disabled
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-gray-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Date Given</span>
                    <input
                      type="date"
                      value={micronutrientForm.dateGiven}
                      onChange={(e) => setMicronutrientForm(prev => ({ ...prev, dateGiven: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Administered By</span>
                    <input
                      type="text"
                      value={micronutrientForm.administeredBy}
                      onChange={(e) => setMicronutrientForm(prev => ({ ...prev, administeredBy: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="e.g., Nurse Mary"
                    />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Remarks</span>
                    <textarea
                      value={micronutrientForm.remarks}
                      onChange={(e) => setMicronutrientForm(prev => ({ ...prev, remarks: e.target.value }))}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setExpanded(prev => ({ ...prev, vitamins: false }))}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary flex items-center gap-2"
                  >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    Save Record
                  </button>
                </div>
              </form>
            )}

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Completion</span>
                <span className="text-sm font-semibold text-gray-900">
                  {micronutrientRecords.length} / {combinedSchedule.length} events
                </span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#F97316] transition-all"
                  style={{ width: `${(micronutrientRecords.length / combinedSchedule.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Timeline Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Event</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Recommended Age</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Date Given</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Administered By</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {combinedSchedule.map((item, idx) => {
                    const record = item.record
                    const statusColor = record 
                      ? 'bg-green-100 text-green-700'
                      : item.isOverdue
                      ? 'bg-red-100 text-red-700'
                      : item.isDue
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-100 text-gray-700'
                    
                    return (
                      <tr key={`${item.type}-${item.month}`} className={`hover:bg-gray-50 ${item.isOverdue ? 'bg-red-50' : item.isDue ? 'bg-amber-50' : ''}`}>
                        <td className="px-4 py-3 font-medium">{item.event}</td>
                        <td className="px-4 py-3">{item.month} months</td>
                        <td className="px-4 py-3">{record ? formatDate(record.dateGiven || record.dateGivenTimestamp) : '—'}</td>
                        <td className="px-4 py-3">{record?.administeredBy || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                            {record ? 'Completed' : item.isOverdue ? 'Overdue' : item.isDue ? 'Due' : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, visible: false }))}
      />
    </div>
  )
}

