import { useState, useMemo, useEffect } from 'react'
import { useParams, Navigate, Link } from 'react-router-dom'
import { doc, onSnapshot, collection, query, where, orderBy } from 'firebase/firestore'
import { db } from '../config/firebase'
import DashboardHeader from '../components/DashboardHeader'
import SidebarChild from '../components/SidebarChild'
import Modal from '../components/Modal'
import AlertSection from '../components/AlertSection'
import RemindersPage from '../components/RemindersPage'
import MamaAI from '../components/MamaAI'
import EnhancedDataCard from '../components/EnhancedDataCard'
import ActionModal from '../components/ActionModal'
import Toast from '../components/Toast'
import HealthAndDevelopment from '../components/HealthAndDevelopment'
import ImmunizationFollowUp from '../components/ImmunizationFollowUp'
import GrowthAndNutrition from '../components/GrowthAndNutrition'
import { useUser } from '../context/UserContext'
import { useMockAuth } from '../context/MockAuthContext'
import {
  getChildProfile,
  getChildVisits,
  getGrowthRecords,
  getChildImmunizations,
  addChildVisit,
  addGrowthRecord,
  addChildImmunization,
  timestampToDate
} from '../services/firebaseService'
import { Baby, Syringe, LineChart, Plus, Calendar, FileText, User, IdCard, CalendarCheck, TrendingUp, Activity, BarChart3, UtensilsCrossed, Pill, Menu, Lock, Loader2 } from 'lucide-react'
import { exportToPDF, formatMedicalRecordForExport } from '../utils/exportUtils'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

export default function ChildDashboard() {
  const { isReadOnly } = useUser()
  const { user } = useMockAuth()
  const { childId: paramChildId } = useParams()
  const [activeSection, setActiveSection] = useState('Child Profile & Birth Details')
  const [activeSubSection, setActiveSubSection] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [openFeed, setOpenFeed] = useState(false)
  const [toast, setToast] = useState({ visible: false, message: '' })
  
  // Child data state
  const [childData, setChildData] = useState(null)
  const [childVisits, setChildVisits] = useState([])
  const [growthRecords, setGrowthRecords] = useState([])
  const [immunizations, setImmunizations] = useState([])
  
  const [modalState, setModalState] = useState({
    measurement: false,
    vaccination: false,
    appointment: false
  })

  const [formData, setFormData] = useState({
    measurement: { weightKg: '', lengthCm: '', date: '' },
    vaccination: { vaccine: '', date: '', notes: '' },
    appointment: { date: '', time: '', reason: '' }
  })

  const resolvedChildId = useMemo(
    () => paramChildId || user?.childId || user?.firebaseUser?.uid,
    [paramChildId, user]
  )

  // Set up real-time listeners for child data
  useEffect(() => {
    const childId = resolvedChildId
    if (!childId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    // Listen to child profile changes in real-time
    const childProfileRef = doc(db, 'children', childId)
    const unsubscribeProfile = onSnapshot(
      childProfileRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          setChildData({ id: docSnapshot.id, ...docSnapshot.data() })
          setLoading(false)
        } else {
          setError('Profile not found. Please complete your registration.')
          setLoading(false)
        }
      },
      (err) => {
        console.error('Error listening to child profile:', err)
        setError('Failed to load child profile. Please refresh the page.')
        setLoading(false)
      }
    )

    // Listen to child visits in real-time
    const visitsQuery = query(
      collection(db, 'childVisits'),
      where('childId', '==', childId),
      orderBy('date', 'desc')
    )
    const unsubscribeVisits = onSnapshot(
      visitsQuery,
      (snapshot) => {
        const visits = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          date: timestampToDate(doc.data().date) || doc.data().date
        }))
        setChildVisits(visits)
      },
      (err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Index not ready for child visits, trying unordered fetch')
          // Fallback to unordered query
          const fallbackQuery = query(
            collection(db, 'childVisits'),
            where('childId', '==', childId)
          )
          onSnapshot(fallbackQuery, (snapshot) => {
            const visits = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data(),
              date: timestampToDate(doc.data().date) || doc.data().date
            })).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
            setChildVisits(visits)
          })
        } else {
          console.warn('Error listening to child visits:', err)
        }
      }
    )

    // Listen to growth records in real-time
    const growthQuery = query(
      collection(db, 'growthRecords'),
      where('childId', '==', childId),
      orderBy('recordedAt', 'desc')
    )
    const unsubscribeGrowth = onSnapshot(
      growthQuery,
      (snapshot) => {
        const growth = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          recordedAt: timestampToDate(doc.data().recordedAt) || doc.data().recordedAt
        }))
        setGrowthRecords(growth)
      },
      (err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Index not ready for growth records, trying unordered fetch')
          const fallbackQuery = query(
            collection(db, 'growthRecords'),
            where('childId', '==', childId)
          )
          onSnapshot(fallbackQuery, (snapshot) => {
            const growth = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data(),
              recordedAt: timestampToDate(doc.data().recordedAt) || doc.data().recordedAt
            })).sort((a, b) => new Date(b.recordedAt || 0) - new Date(a.recordedAt || 0))
            setGrowthRecords(growth)
          })
        } else {
          console.warn('Error listening to growth records:', err)
        }
      }
    )

    // Listen to immunizations in real-time
    const immunizationsQuery = query(
      collection(db, 'childImmunizations'),
      where('childId', '==', childId),
      orderBy('date', 'desc')
    )
    const unsubscribeImmunizations = onSnapshot(
      immunizationsQuery,
      (snapshot) => {
        const immun = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          date: timestampToDate(doc.data().date) || doc.data().date
        }))
        setImmunizations(immun)
      },
      (err) => {
        if (err.code === 'failed-precondition') {
          console.warn('Index not ready for immunizations, trying unordered fetch')
          const fallbackQuery = query(
            collection(db, 'childImmunizations'),
            where('childId', '==', childId)
          )
          onSnapshot(fallbackQuery, (snapshot) => {
            const immun = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data(),
              date: timestampToDate(doc.data().date) || doc.data().date
            })).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
            setImmunizations(immun)
          })
        } else {
          console.warn('Error listening to immunizations:', err)
        }
      }
    )

    // Cleanup listeners on unmount or when childId changes
    return () => {
      unsubscribeProfile()
      unsubscribeVisits()
      unsubscribeGrowth()
      unsubscribeImmunizations()
    }
  }, [resolvedChildId])

  // Create merged data object
  const activeChildData = useMemo(() => {
    if (!childData) return null

    // Build growth data from records
    const weightHistory = growthRecords
      .filter(g => g.weightKg)
      .map(g => g.weightKg)
      .reverse()
    const lengthHistory = growthRecords
      .filter(g => g.lengthCm)
      .map(g => g.lengthCm)
      .reverse()

    const education = childData.education || {}
    const feedingTips = Array.isArray(education.feeding) ? education.feeding : []
    const dangerSigns = Array.isArray(education.danger) ? education.danger : []

    const visitsList = Array.isArray(childVisits) ? childVisits : []
    const immunizationList = Array.isArray(immunizations) ? immunizations : []

    return {
      profile: childData.profile || {},
      birthDetails: childData.birthDetails || {},
      growth: {
        weightKg: weightHistory,
        lengthCm: lengthHistory,
        months: growthRecords.map((_, i) => i === 0 ? 'Birth' : `${i}m`),
        previousWeight: weightHistory[weightHistory.length - 2] || null,
        previousLength: lengthHistory[lengthHistory.length - 2] || null,
        weightHistory: weightHistory,
        lengthHistory: lengthHistory
      },
      nutrition: childData.nutrition || {},
      vitaminA: childData.vitaminA || [],
      deworming: childData.deworming || [],
      hivEid: childData.hivEid || {},
      developmentalMilestones: childData.developmentalMilestones || [],
      illnesses: childData.illnesses || [],
      postnatalVisits: visitsList,
      immunizations: immunizationList,
      education: { ...education, feeding: feedingTips, danger: dangerSigns },
      alerts: childData.alerts || [],
      activities: [
        ...visitsList.map(v => ({
          type: 'visit',
          title: 'Growth Checkup',
          date: v.date,
          summary: `Weight: ${v.weight} kg, Length: ${v.length} cm`,
          details: v
        })),
        ...immunizationList.map(i => ({
          type: 'immunization',
          title: i.vaccine,
          date: i.date,
          summary: `Vaccination: ${i.vaccine}`,
          details: i
        }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date))
    }
  }, [childData, childVisits, growthRecords, immunizations])

  // Prepare growth chart data with dual-axis
  const growthChartData = useMemo(() => {
    if (!activeChildData) return []
    const growth = activeChildData.growth || {}
    const months =
      growth.months ||
      activeChildData.weightRecords?.map((record) => record.age || record.date) ||
      []
    const weights =
      growth.weightKg ||
      activeChildData.weightRecords?.map((record) => parseFloat(record.weight)) ||
      []
    const lengths = growth.lengthCm || []

    return months.map((month, index) => ({
      month,
      weight: weights[index] || 0,
      length: lengths[index] || 0,
    }))
  }, [activeChildData])

  const showToast = (message) => {
    setToast({ visible: true, message })
  }

  const handleSubmit = async (type) => {
    const childId = resolvedChildId
    if (!childId) {
      showToast('Error: User not authenticated')
      return
    }

    try {
      if (type === 'measurement') {
        await addGrowthRecord(childId, {
          weightKg: parseFloat(formData.measurement.weightKg) || null,
          lengthCm: parseFloat(formData.measurement.lengthCm) || null,
          date: formData.measurement.date
        })
        // Refresh growth records
        const growth = await getGrowthRecords(childId)
        setGrowthRecords(growth.map(g => ({ ...g, recordedAt: timestampToDate(g.recordedAt) || g.recordedAt })))
      } else if (type === 'vaccination') {
        await addChildImmunization(childId, {
          vaccine: formData.vaccination.vaccine,
          date: formData.vaccination.date,
          status: 'Done',
          notes: formData.vaccination.notes
        })
        // Refresh immunizations
        const immun = await getChildImmunizations(childId)
        setImmunizations(immun.map(i => ({ ...i, date: timestampToDate(i.date) || i.date })))
      }
      
      const typeLabels = {
        measurement: 'Growth measurements',
        vaccination: 'Vaccination record',
        appointment: 'Appointment'
      }
      showToast(`${typeLabels[type]} saved successfully!`)
      setModalState(prev => ({ ...prev, [type]: false }))
      setFormData(prev => ({
        ...prev,
        [type]: type === 'measurement' 
          ? { weightKg: '', lengthCm: '', date: '' }
          : type === 'vaccination'
          ? { vaccine: '', date: '', notes: '' }
          : { date: '', time: '', reason: '' }
      }))
    } catch (error) {
      console.error('Error saving data:', error)
      showToast('Failed to save. Please try again.')
    }
  }

  const handleExport = () => {
    const content = formatMedicalRecordForExport('child', activeChildData)
    exportToPDF('Child Medical Record', content)
    showToast('Medical record exported successfully!')
  }

  // Get current weight and length
  const currentWeight =
    activeChildData?.growth?.weightKg?.[activeChildData.growth.weightKg.length - 1] ||
    activeChildData?.weightRecords?.[activeChildData.weightRecords.length - 1]?.weight ||
    0
  const currentLength =
    activeChildData?.growth?.lengthCm?.[activeChildData.growth.lengthCm.length - 1] || 0

  // Determine status based on growth
  const getGrowthStatus = (current, previous, type) => {
    if (!current || !previous) return 'normal'
    const diff = current - previous
    if (type === 'weight') {
      if (diff < 0.3) return 'concern'
      if (diff < 0.5) return 'caution'
      return 'healthy'
    } else {
      if (diff < 1) return 'concern'
      if (diff < 2) return 'caution'
      return 'healthy'
    }
  }

  // Sub-section tabs component
  const SubSectionTabs = ({ sections, active, onSelect }) => (
    <div className="flex gap-2 mb-4 border-b border-gray-200 overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
      <div className="flex gap-2 min-w-max">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => onSelect(section.id)}
            className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
              active === section.id
                ? 'border-[#0891B2] text-[#0891B2]'
                : 'border-transparent text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {section.label}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="h-screen bg-background dark:bg-background-dark flex flex-col overflow-hidden">
      <DashboardHeader title="Child Tracking" />
      <div className="flex flex-1 overflow-hidden relative" style={{ height: 'calc(100vh - 64px)', maxHeight: 'calc(100vh - 64px)' }}>
        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
        <div className={`${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-50 md:z-auto transition-transform duration-300 md:h-full md:max-h-full md:flex-shrink-0 md:overflow-hidden`}>
          <SidebarChild active={activeSection} onItemClick={(section) => {
            setActiveSection(section)
            setActiveSubSection(null) // Reset sub-section when changing main section
            setIsMobileMenuOpen(false) // Close mobile menu after selection
          }} />
        </div>
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto md:ml-0 min-h-0 h-full max-h-full" style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth', overscrollBehavior: 'contain' }}>
          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden mb-4 p-2 rounded-lg bg-primary text-white"
          >
            <Menu size={24} />
          </button>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-primary" size={32} />
              <span className="ml-3 text-gray-600">Loading child data...</span>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-600 font-medium mb-2">{error}</p>
              {error.includes('indexes') && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-red-700">
                    <strong>Quick Fix:</strong> Click the links in your browser console to create the indexes, or:
                  </p>
                  <a 
                    href="https://console.firebase.google.com/project/digital-mch/firestore/indexes"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:text-blue-800 underline"
                  >
                    → Go to Firestore Indexes
                  </a>
                  <p className="text-xs text-red-600 mt-2">
                    After creating indexes, wait 2-5 minutes for them to build, then refresh this page.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* No Data State */}
          {!loading && !error && !activeChildData && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-yellow-800">No child data found. Please complete registration.</p>
            </div>
          )}
          
          {/* Read-Only Mode Banner */}
          {isReadOnly && (
            <div className="bg-gradient-to-r from-[#0891B2]/10 to-[#EC4899]/10 border-l-4 border-[#0891B2] rounded-lg p-4 mb-4 slide-up flex items-center gap-3">
              <div className="flex-shrink-0">
                <Lock className="text-[#0891B2] dark:text-[#0891B2]" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-1">View-Only Mode</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">You are viewing this dashboard in read-only mode. All editing features are disabled.</p>
              </div>
            </div>
          )}

          {/* Main Content - Only show if data is loaded */}
          {!loading && activeChildData && (
            <>
          
          {/* Overview Card */}
          {activeChildData && (
            <div className="bg-white shadow-md rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center mb-4 slide-up">
              <div className="flex-1">
                <h2 className="text-2xl font-semibold text-gray-800">{activeChildData.name || activeChildData.fullName}</h2>
                <p className="text-gray-600 mt-1">Mother: {activeChildData.motherName || activeChildData.profile?.motherName}</p>
                <p className="text-gray-500 text-sm mt-1">
                  ID: {activeChildData.childId || activeChildData.profile?.childId} | DOB: {activeChildData.dob || activeChildData.profile?.dob} | Sex: {activeChildData.sex || activeChildData.profile?.gender}
                </p>
              </div>
              <span className="bg-teal-100 text-teal-700 px-3 py-1 rounded-full text-sm font-medium mt-4 md:mt-0">
                Active Child Profile
              </span>
            </div>
          )}

          {/* Header */}
          <div className="soft-card p-4 mb-4 slide-up">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-gray-100">Welcome, {activeChildData.name || activeChildData.profile?.name || activeChildData.fullName}</h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{activeSection} - Child Health Records</p>
          </div>

          <div className="soft-card p-4 mb-4 slide-up flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-teal-50 via-white to-pink-50 border border-teal-100">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Need to view the mother’s profile?
              </p>
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                Switch to the Mother Dashboard to review ANC visits, medications, and maternal immunizations.
              </h3>
            </div>
            <Link
              to="/mother"
              className="inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-300"
            >
              Go to Mother Dashboard
            </Link>
          </div>

          {/* 1. CHILD PROFILE & BIRTH DETAILS - Merge: Child Profile + Birth & Neonatal Details */}
          {activeSection === 'Child Profile & Birth Details' && (
            <>
              {!activeSubSection && (
                <SubSectionTabs 
                  sections={[
                    { id: 'profile', label: 'Child Profile' },
                    { id: 'birth', label: 'Birth & Neonatal Details' }
                  ]}
                  active={activeSubSection || 'profile'}
                  onSelect={setActiveSubSection}
                />
              )}

              {(activeSubSection === 'profile' || !activeSubSection) && (
                <>
                  {/* Overview Cards with Gradients */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="gradient-card-primary p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#0891B2]/20 rounded-lg">
                          <Baby className="text-[#0891B2]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">Child's Name</h3>
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">{activeChildData.name || activeChildData.profile?.name || activeChildData.fullName}</p>
                    </div>

                    <div className="gradient-card-secondary p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#EC4899]/20 rounded-lg">
                          <IdCard className="text-[#EC4899]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">Child ID</h3>
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">{activeChildData.profile.childId}</p>
                    </div>

                    <div className="gradient-card-accent p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#F97316]/20 rounded-lg">
                          <CalendarCheck className="text-[#F97316]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">Date of Birth</h3>
            </div>
                      <p className="text-xl font-bold text-gray-800">{activeChildData.profile.dob}</p>
                      <p className="text-xs text-gray-600 mt-1">Age: 3 months</p>
            </div>
          </div>

                  {/* Enhanced Data Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <EnhancedDataCard
                      title="Weight"
                      value={currentWeight}
                      previousValue={activeChildData.growth?.previousWeight ?? null}
                      unit=" kg"
                      status={getGrowthStatus(currentWeight, activeChildData.growth?.previousWeight ?? null, 'weight')}
                      sparklineData={activeChildData.growth?.weightHistory || []}
                      bgColor="bg-teal-50"
                    />
                    <EnhancedDataCard
                      title="Length"
                      value={currentLength}
                      previousValue={activeChildData.growth?.previousLength ?? null}
                      unit=" cm"
                      status={getGrowthStatus(currentLength, activeChildData.growth?.previousLength ?? null, 'length')}
                      bgColor="bg-pink-50"
                    />
                    <EnhancedDataCard
                      title="Age"
                      value="3 months"
                      bgColor="bg-teal-50/60"
                    />
                  </div>
                </>
              )}

              {activeSubSection === 'birth' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Birth & Neonatal Details</h3>
                  <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                      <h4 className="font-semibold text-gray-800 mb-4">Birth Information</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <p className="text-gray-600"><strong>Birth Date:</strong> {activeChildData.birthDetails?.deliveryDate || activeChildData.profile.dob}</p>
                          <p className="text-gray-600"><strong>Birth Time:</strong> {activeChildData.birthDetails?.deliveryTime || 'Not recorded'}</p>
                          <p className="text-gray-600"><strong>Birth Weight:</strong> {activeChildData.birthDetails?.birthWeight || activeChildData.growth?.weightKg?.[0] || 'N/A'} kg</p>
                          <p className="text-gray-600"><strong>Birth Length:</strong> {activeChildData.birthDetails?.birthLength || activeChildData.growth?.lengthCm?.[0] || 'N/A'} cm</p>
                          <p className="text-gray-600"><strong>Head Circumference:</strong> {activeChildData.birthDetails?.headCircumference ? `${activeChildData.birthDetails.headCircumference} cm` : 'Not recorded'}</p>
                        </div>
                        <div className="space-y-2">
                          <p className="text-gray-600"><strong>Delivery Mode:</strong> {activeChildData.birthDetails?.deliveryMode || 'Not recorded'}</p>
                          <p className="text-gray-600"><strong>APGAR Score (1 min):</strong> {activeChildData.birthDetails?.apgarScore1min || 'Not recorded'}</p>
                          <p className="text-gray-600"><strong>APGAR Score (5 min):</strong> {activeChildData.birthDetails?.apgarScore5min || 'Not recorded'}</p>
                          <p className="text-gray-600"><strong>Neonatal Status:</strong> {activeChildData.birthDetails?.neonatalStatus || 'Good'}</p>
                          <p className="text-gray-600"><strong>Breastfeeding Initiated:</strong> {activeChildData.birthDetails?.breastfeedingInitiated || 'Not recorded'}</p>
                          <p className="text-gray-600"><strong>Complications:</strong> {activeChildData.birthDetails?.complications || 'None'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. GROWTH & NUTRITION - Merge: Growth Monitoring + Nutritional Assessment + Vitamin A & Deworming */}
          {activeSection === 'Growth & Nutrition' && (
            <GrowthAndNutrition
              childId={resolvedChildId}
              childProfile={activeChildData.profile}
              isReadOnly={isReadOnly}
            />
          )}

          {/* 3. IMMUNIZATION & HIV FOLLOW-UP - Merge: Immunization Schedule + HIV Exposure & EID */}
          {activeSection === 'Immunization & HIV Follow-up' && (
            <ImmunizationFollowUp
              childId={resolvedChildId}
              childProfile={activeChildData.profile}
              isReadOnly={isReadOnly}
            />
          )}

          {/* 4. HEALTH & DEVELOPMENT - Merge: IYCF + Developmental Milestones + Illness & Treatment Record + Postnatal Visits */}
          {activeSection === 'Health & Development' && (
            <HealthAndDevelopment
              childId={resolvedChildId}
              childProfile={activeChildData.profile}
              immunizations={immunizations}
              isReadOnly={isReadOnly}
            />
          )}

          {/* 5. REPORTS & ALERTS - Merge: Reports / Analytics + Alerts / Reminders */}
          {activeSection === 'Reports & Alerts' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'reports', label: 'Reports & Analytics' },
                  { id: 'alerts', label: 'Alerts' },
                  { id: 'reminders', label: 'Reminders' }
                ]}
                active={activeSubSection || 'reports'}
                onSelect={setActiveSubSection}
              />

              {(activeSubSection === 'reports' || !activeSubSection) && (
                <div className="space-y-4">
                  <div className="soft-card p-6 slide-up">
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                      <BarChart3 size={24} /> Reports & Analytics
                    </h3>
                    <div className="space-y-4">
                      <div className="soft-card p-6">
                        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                          <LineChart size={20} /> Growth Chart - Weight & Height
                        </h3>
                        <ResponsiveContainer width="100%" height={250} className="max-w-full h-auto min-h-[200px] sm:min-h-[250px] md:min-h-[300px]">
                          <AreaChart data={growthChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0891B2" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#0891B2" stopOpacity={0.1}/>
                              </linearGradient>
                              <linearGradient id="colorLength" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#EC4899" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#EC4899" stopOpacity={0.1}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                            <XAxis 
                              dataKey="month" 
                              stroke="#6b7280"
                              style={{ fontSize: '12px' }}
                            />
                            <YAxis 
                              yAxisId="left"
                              stroke="#6b7280"
                              style={{ fontSize: '12px' }}
                              label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#0891B2' } }}
                            />
                            <YAxis 
                              yAxisId="right"
                              orientation="right"
                              stroke="#6b7280"
                              style={{ fontSize: '12px' }}
                              label={{ value: 'Length (cm)', angle: 90, position: 'insideRight', style: { fontSize: '12px', fill: '#EC4899' } }}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'white', 
                                border: '1px solid #e5e7eb', 
                                borderRadius: '8px',
                                fontSize: '12px'
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                            <Area 
                              yAxisId="left"
                              type="monotone" 
                              dataKey="weight" 
                              stroke="#0891B2" 
                              strokeWidth={3}
                              fill="url(#colorWeight)"
                              name="Weight (kg)"
                            />
                            <Area 
                              yAxisId="right"
                              type="monotone" 
                              dataKey="length" 
                              stroke="#EC4899" 
                              strokeWidth={3}
                              fill="url(#colorLength)"
                              name="Length (cm)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                        <div className="flex items-center justify-center gap-6 mt-4 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded bg-[#0891B2]"></div>
                            <span className="text-gray-600">Weight (kg)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded bg-[#EC4899]"></div>
                            <span className="text-gray-600">Length (cm)</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Weight Records Table - Show registered child data */}
                      {activeChildData.weightRecords && activeChildData.weightRecords.length > 0 && (
                        <div className="mt-6">
                          <h4 className="text-lg font-semibold text-gray-800 mb-4">Weight Records</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse bg-white rounded-lg shadow-sm">
                              <thead className="bg-primary/10">
                                <tr>
                                  <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-700">Age</th>
                                  <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-700">Weight (kg)</th>
                                  <th className="border border-gray-200 px-4 py-2 text-left text-sm font-semibold text-gray-700">Date</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeChildData.weightRecords.map((record, idx) => (
                                  <tr key={idx} className="hover:bg-gray-50">
                                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-700">{record.age}</td>
                                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-700 font-medium">{record.weight} kg</td>
                                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-700">{record.date}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                        <EnhancedDataCard 
                          title="Total Immunizations" 
                          value={activeChildData.immunizationRecords ? activeChildData.immunizationRecords.filter(i => i.status === 'Given' || i.status === 'Done').length : (activeChildData.immunizations?.filter(i => i.status === 'Done').length || 0)} 
                          bgColor="bg-teal-50" 
                        />
                        <EnhancedDataCard 
                          title="Due Immunizations" 
                          value={activeChildData.immunizationRecords ? activeChildData.immunizationRecords.filter(i => i.status === 'Scheduled' || i.status === 'Due').length : (activeChildData.immunizations?.filter(i => i.status === 'Due').length || 0)} 
                          bgColor="bg-yellow-50" 
                        />
                        <EnhancedDataCard title="Growth Status" value="Normal" bgColor="bg-green-50" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSubSection === 'alerts' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Alerts</h3>
                  <AlertSection alerts={activeChildData.alerts} type="child" />
                </div>
              )}

              {activeSubSection === 'reminders' && (
                <div className="slide-up">
                  <RemindersPage type="child" initialReminders={[]} />
                </div>
              )}
            </>
          )}

          {/* 6. MAMA AI */}
          {activeSection === 'Mama AI' && (
            <div className="slide-up">
              <MamaAI type="child" />
            </div>
          )}

          {/* Quick Action Buttons - Show on relevant sections */}
          {(activeSection === 'Child Profile & Birth Details' || activeSection === 'Growth & Nutrition' || activeSection === 'Immunization & HIV Follow-up') && (
            <div className="soft-card p-4 mb-4 slide-up">
              <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3 text-sm sm:text-base">Quick Actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, measurement: true }))}
                  disabled={isReadOnly}
                  className={`btn-primary flex items-center justify-center gap-2 py-3 text-sm sm:text-base rounded-xl ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Record Measurements'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Plus size={18} />}
                  <span className="hidden sm:inline">{isReadOnly ? 'View Only' : 'Record Measurements'}</span>
                  <span className="sm:hidden">{isReadOnly ? 'View Only' : 'Measurements'}</span>
                </button>
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, vaccination: true }))}
                  disabled={isReadOnly}
                  className={`btn-secondary flex items-center justify-center gap-2 py-3 text-sm sm:text-base rounded-xl ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Add Vaccination'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Syringe size={18} />}
                  <span className="hidden sm:inline">{isReadOnly ? 'View Only' : 'Add Vaccination'}</span>
                  <span className="sm:hidden">{isReadOnly ? 'View Only' : 'Vaccination'}</span>
                </button>
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, appointment: true }))}
                  disabled={isReadOnly}
                  className={`px-4 py-3 rounded-xl bg-[#EC4899]/10 text-[#EC4899] ${isReadOnly ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#EC4899]/20'} transition-colors flex items-center justify-center gap-2 border border-[#EC4899]/30 text-sm sm:text-base`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Schedule Appointment'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Calendar size={18} />}
                  <span className="hidden sm:inline">{isReadOnly ? 'View Only' : 'Schedule Appointment'}</span>
                  <span className="sm:hidden">{isReadOnly ? 'View Only' : 'Schedule'}</span>
                </button>
                <button
                  onClick={() => handleExport()}
                  className="px-4 py-3 rounded-xl bg-[#0891B2]/10 text-[#0891B2] hover:bg-[#0891B2]/20 transition-colors flex items-center justify-center gap-2 border border-[#0891B2]/30 text-sm sm:text-base"
                >
                  <FileText size={18} />
                  <span className="hidden sm:inline">View Records</span>
                  <span className="sm:hidden">Records</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Modals - Only show if not read-only */}
          {!isReadOnly && (
            <>
          <ActionModal
            open={modalState.measurement}
            onClose={() => setModalState(prev => ({ ...prev, measurement: false }))}
            title="Record Growth Measurements"
            onSubmit={(e) => {
              e.preventDefault()
              return handleSubmit('measurement')
            }}
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Measurement Date</label>
              <input
                type="date"
                value={formData.measurement.date}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  measurement: { ...prev.measurement, date: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={formData.measurement.weightKg}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  measurement: { ...prev.measurement, weightKg: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., 5.8"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Length (cm)</label>
              <input
                type="number"
                step="0.1"
                value={formData.measurement.lengthCm}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  measurement: { ...prev.measurement, lengthCm: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., 61"
                required
              />
            </div>
          </ActionModal>

          <ActionModal
            open={modalState.vaccination}
            onClose={() => setModalState(prev => ({ ...prev, vaccination: false }))}
            title="Add Vaccination Record"
            onSubmit={(e) => {
              e.preventDefault()
              return handleSubmit('vaccination')
            }}
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vaccine Name</label>
              <input
                type="text"
                value={formData.vaccination.vaccine}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  vaccination: { ...prev.vaccination, vaccine: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., DPT-HepB-Hib 2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vaccination Date</label>
              <input
                type="date"
                value={formData.vaccination.date}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  vaccination: { ...prev.vaccination, date: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={formData.vaccination.notes}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  vaccination: { ...prev.vaccination, notes: e.target.value }
                }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="Any observations or notes..."
              />
            </div>
          </ActionModal>

          <ActionModal
            open={modalState.appointment}
            onClose={() => setModalState(prev => ({ ...prev, appointment: false }))}
            title="Schedule Appointment"
            onSubmit={(e) => {
              e.preventDefault()
              return handleSubmit('appointment')
            }}
            submitLabel="Schedule"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Appointment Date</label>
              <input
                type="date"
                value={formData.appointment.date}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  appointment: { ...prev.appointment, date: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
              <input
                type="time"
                value={formData.appointment.time}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  appointment: { ...prev.appointment, time: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                required
              />
          </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
              <input
                type="text"
                value={formData.appointment.reason}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  appointment: { ...prev.appointment, reason: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., Growth checkup, vaccination"
                required
              />
      </div>
          </ActionModal>
            </>
          )}

          {/* Existing Modals */}
          <Modal open={openFeed} onClose={() => setOpenFeed(false)} title="Feeding Recommendations">
        <ul className="list-disc pl-5 space-y-1">
              {activeChildData.education.feeding.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
        </ul>
      </Modal>

          {/* Toast Notification */}
          <Toast
            visible={toast.visible}
            message={toast.message}
            onClose={() => setToast({ visible: false, message: '' })}
          />
            </>
          )}
        </main>
      </div>
    </div>
  )
}
