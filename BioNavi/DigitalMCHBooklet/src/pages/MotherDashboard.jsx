import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DashboardHeader from '../components/DashboardHeader'
import SidebarMother from '../components/SidebarMother'
import RemindersWidget from '../components/RemindersWidget'
import ANCVisitForm from '../components/ANCVisitForm'
import RemindersPage from '../components/RemindersPage'
import MamaAI from '../components/MamaAI'
import AlertSection from '../components/AlertSection'
import EnhancedDataCard from '../components/EnhancedDataCard'
import ActivityTimeline from '../components/ActivityTimeline'
import ActionModal from '../components/ActionModal'
import Toast from '../components/Toast'
import ANCTrackerDashboard from '../components/ANCTrackerDashboard'
import NearestFacilities from '../components/NearestFacilities'
import FacilityCoordination from '../components/FacilityCoordination'
import BadgeSystem from '../components/BadgeSystem'
import LabInvestigations from '../components/LabInvestigations'
import MedicationsSupplements from '../components/MedicationsSupplements'
import { useUser } from '../context/UserContext'
import { useMockAuth } from '../context/MockAuthContext'
import { 
  getMotherProfile, 
  getANCVisits, 
  getVitals, 
  getLabTests, 
  getMedications,
  getPostnatalVisits,
  addANCVisit,
  addVitals,
  saveMotherProfile,
  timestampToDate,
  getReminders,
  addReminder,
  getChildrenByMotherId
} from '../services/firebaseService'
import { Bell, Plus, Activity, FileText, Calendar, User, IdCard, CalendarCheck, BookOpen, BarChart3, Phone, Menu, Lock, Loader2 } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '../config/firebase'

export default function MotherDashboard() {
  const { isReadOnly, currentDoctor } = useUser()
  const { user } = useMockAuth()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('Mother Profile')
  const [activeSubSection, setActiveSubSection] = useState(null) // For nested tabs within merged sections
  const [toast, setToast] = useState({ visible: false, message: '' })
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [loadingChild, setLoadingChild] = useState(false)
  
  // Mother data state
  const [motherData, setMotherData] = useState(null)
  const [ancVisits, setAncVisits] = useState([])
  const [vitalsRecords, setVitalsRecords] = useState([])
  const [labTests, setLabTests] = useState([])
  const [medications, setMedications] = useState([])
  const [postnatalVisits, setPostnatalVisits] = useState([])
  const [reminders, setReminders] = useState([])
  const [maternalImmunizations, setMaternalImmunizations] = useState([])
  const [educationSessions] = useState([])
  const [maternalImmunizationError, setMaternalImmunizationError] = useState(null)
  const [loadingMaternalImmunizations, setLoadingMaternalImmunizations] = useState(false)
  
  const [modalState, setModalState] = useState({
    visit: false,
    vitals: false,
    appointment: false,
    history: false
  })

  const QUICK_VISIT_DRUG_OPTIONS = ['Iron/Folate', 'Tetanus', 'SP (Malaria)', 'Deworming']

  const createInitialQuickActionsState = () => ({
    visit: {
      date: '',
      gestationalAge: '',
      bloodPressure: '',
      weight: '',
      hemoglobin: '',
      fetalHeartRate: '',
      fundalHeight: '',
      drugsGiven: [],
      notes: ''
    },
    vitals: {
      bp: '',
      weightKg: '',
      temperature: '',
      pulse: '',
      respiratoryRate: '',
      bloodSugar: '',
      spo2: ''
    },
    appointment: {
      date: '',
      time: '',
      reason: '',
      hospital: '',
      doctor: '',
      notes: ''
    }
  })

  const [formData, setFormData] = useState(() => createInitialQuickActionsState())
  const toggleQuickVisitDrug = (drug) => {
    setFormData((prev) => {
      const exists = prev.visit.drugsGiven.includes(drug)
      return {
        ...prev,
        visit: {
          ...prev.visit,
          drugsGiven: exists
            ? prev.visit.drugsGiven.filter((item) => item !== drug)
            : [...prev.visit.drugsGiven, drug]
        }
      }
    })
  }


  const motherId = useMemo(
    () => user?.motherId || user?.firebaseUser?.uid,
    [user]
  )

  const formatDateValue = useCallback((value) => {
    if (!value) return null;
    const fromTimestamp = timestampToDate(value);
    if (fromTimestamp) return fromTimestamp;
    if (value?.toDate) {
      try {
        return value.toDate().toISOString().split('T')[0];
      } catch (error) {
        console.warn('Unable to convert Firestore timestamp:', error);
      }
    }
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString().split('T')[0];
    return null;
  }, [])

  const fetchMaternalImmunizations = useCallback(async () => {
    if (!motherId) return;
    setLoadingMaternalImmunizations(true);
    setMaternalImmunizationError(null);
    try {
      const immunizationsRef = collection(db, 'immunizations');
      let immunizationQuery = query(
        immunizationsRef,
        where('motherId', '==', motherId),
        orderBy('dateAdministered', 'desc')
      );

      let snapshot;
      try {
        snapshot = await getDocs(immunizationQuery);
      } catch (error) {
        if (error.code === 'failed-precondition') {
          snapshot = await getDocs(query(immunizationsRef, where('motherId', '==', motherId)));
        } else {
          throw error;
        }
      }

      const records = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: docSnap.id,
          vaccine: data.vaccine || data.vaccineName || 'Vaccine',
          dose: data.dose || data.doseNumber || '',
          date: formatDateValue(data.dateAdministered || data.administeredOn || data.date),
          batch: data.batchNumber || data.lotNumber || '',
          site: data.administrationSite || data.site || '',
          provider: data.administeredBy || data.provider || '',
          status: data.status || data.state || 'Pending',
          nextDose: formatDateValue(data.nextDoseDate || data.nextDose || data.scheduledDate),
        }
      });

      setMaternalImmunizations(
        records.sort((a, b) => {
          const dateA = a.date ? new Date(a.date).getTime() : 0
          const dateB = b.date ? new Date(b.date).getTime() : 0
          return dateB - dateA
        })
      );
    } catch (error) {
      console.error('Error fetching maternal immunizations:', error);
      setMaternalImmunizationError('Unable to load maternal immunization records.');
      setMaternalImmunizations([]);
    } finally {
      setLoadingMaternalImmunizations(false);
    }
  }, [formatDateValue, motherId])

  useEffect(() => {
    fetchMaternalImmunizations();
  }, [fetchMaternalImmunizations])

  const refreshVisitsAndReminders = useCallback(async () => {
    if (!motherId) return { indexError: false }

    let indexError = false

    try {
      const visits = await getANCVisits(motherId)
      setAncVisits(
        visits.map((v) => ({
          ...v,
          date: v.visitDate || timestampToDate(v.date) || v.date,
        }))
      )
    } catch (err) {
      console.warn('Error fetching ANC visits:', err)
      if (err.code === 'failed-precondition') {
        indexError = true
        setError((prev) =>
          prev ||
          'Firestore indexes are being created. Please wait 2-5 minutes and refresh. Check: https://console.firebase.google.com/project/digital-mch/firestore/indexes'
        )
      }
      setAncVisits([])
    }

    try {
      const reminderList = await getReminders(motherId)
      setReminders(reminderList)
    } catch (err) {
      console.warn('Error fetching reminders:', err)
    }

    return { indexError }
  }, [motherId])

  const fetchMotherData = useCallback(async () => {
    if (!motherId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const profile = await getMotherProfile(motherId)
      if (profile) {
        setMotherData(profile)
      } else {
        setError('Profile not found. Please complete your registration.')
        setLoading(false)
        return
      }

      let indexErrorShown = false
      const { indexError } = await refreshVisitsAndReminders()
      indexErrorShown = indexError

      try {
        const vitals = await getVitals(motherId)
        setVitalsRecords(
          vitals.map((v) => ({
            ...v,
            recordedAt: timestampToDate(v.recordedAt) || v.recordedAt,
          }))
        )
      } catch (err) {
        console.warn('Error fetching vitals:', err)
        if (err.code === 'failed-precondition' && !indexErrorShown) {
          setError(
            'Firestore indexes are being created. Please wait 2-5 minutes and refresh. Check: https://console.firebase.google.com/project/digital-mch/firestore/indexes'
          )
          indexErrorShown = true
        }
        setVitalsRecords([])
      }

      try {
        const tests = await getLabTests(motherId)
        setLabTests(tests.map((t) => ({ ...t, date: timestampToDate(t.date) || t.date })))
      } catch (err) {
        console.warn('Error fetching lab tests:', err)
        if (err.code === 'failed-precondition' && !indexErrorShown) {
          setError('Firestore indexes are being created. Please wait 2-5 minutes and refresh.')
          indexErrorShown = true
        }
        setLabTests([])
      }

      try {
        const meds = await getMedications(motherId)
        setMedications(
          meds.map((m) => ({ ...m, startDate: timestampToDate(m.startDate) || m.startDate }))
        )
      } catch (err) {
        console.warn('Error fetching medications:', err)
        if (err.code === 'failed-precondition' && !indexErrorShown) {
          setError('Firestore indexes are being created. Please wait 2-5 minutes and refresh.')
          indexErrorShown = true
        }
        setMedications([])
      }

      try {
        const postnatal = await getPostnatalVisits(motherId)
        setPostnatalVisits(
          postnatal.map((p) => ({ ...p, date: timestampToDate(p.date) || p.date }))
        )
      } catch (err) {
        console.warn('Error fetching postnatal visits:', err)
        if (err.code === 'failed-precondition' && !indexErrorShown) {
          setError('Firestore indexes are being created. Please wait 2-5 minutes and refresh.')
          indexErrorShown = true
        }
        setPostnatalVisits([])
      }
    } catch (err) {
      console.error('Error fetching mother data:', err)
      let errorMsg = 'Failed to load data. '

      if (err.code === 'permission-denied') {
        errorMsg += 'Permission denied. Please check Firestore security rules are deployed.'
      } else if (err.code === 'failed-precondition') {
        errorMsg +=
          'Firestore indexes are being created. Please wait 2-5 minutes and refresh. Check: https://console.firebase.google.com/project/digital-mch/firestore/indexes'
      } else if (err.message) {
        errorMsg += err.message
      } else {
        errorMsg += 'Please refresh the page or check your internet connection.'
      }

      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }, [motherId, refreshVisitsAndReminders])

  useEffect(() => {
    fetchMotherData()
  }, [fetchMotherData])

  // Create a merged data object similar to motherMock structure
  const motherDataMerged = useMemo(() => {
    if (!motherData) return null

    // Get latest vitals
    const latestVitals = vitalsRecords.length > 0 ? vitalsRecords[0] : null
    const previousVitals = vitalsRecords.length > 1 ? vitalsRecords[1] : null
    
    // Build weight history from vitals
    const weightHistory = vitalsRecords
      .filter(v => v.weightKg)
      .map(v => v.weightKg)
      .reverse()

    const legacyReminders = Array.isArray(motherData.reminders)
      ? motherData.reminders
      : motherData.reminders
      ? [
          ...(motherData.reminders.nextANC
            ? [
                {
                  id: 'legacy-next-anc',
                  title: 'Next ANC Visit',
                  message: `Scheduled for ${motherData.reminders.nextANC}`,
                  dueDate: motherData.reminders.nextANC,
                  status: 'pending'
                }
              ]
            : []),
          ...(Array.isArray(motherData.reminders.tips)
            ? motherData.reminders.tips.map((tip, index) => ({
                id: `legacy-tip-${index}`,
                title: 'Health Tip',
                message: tip,
                dueDate: null,
                status: 'info'
              }))
            : [])
        ]
      : []

    const reminderItems =
      reminders.length > 0
        ? reminders
        : legacyReminders

    const normalizedReminders = reminderItems.map((item, index) => {
      const dueDateValue =
        item.dueDate ||
        item.date ||
        (item.dueDateTimestamp ? timestampToDate(item.dueDateTimestamp) : null)

      return {
        id: item.id || `reminder-${index}`,
        ...item,
        title: item.title || 'Reminder',
        message: item.message || item.description || '',
        description: item.description || item.message || '',
        dueDate: dueDateValue,
        date: item.date || dueDateValue || '',
        time: item.time || item.dueTime || '',
        status: item.status || 'pending'
      }
    })

    return {
      profile: motherData.profile || {},
      vitals: {
        bp: latestVitals?.bp || motherData.vitals?.bp || null,
        weightKg: latestVitals?.weightKg || motherData.vitals?.weightKg || null,
        previousBp: previousVitals?.bp || motherData.vitals?.previousBp || null,
        previousWeightKg: previousVitals?.weightKg || motherData.vitals?.previousWeightKg || null,
        weightHistory: weightHistory.length > 0 ? weightHistory : (motherData.vitals?.weightHistory || [])
      },
      reminders: normalizedReminders,
      ancVisits: ancVisits,
      labTests: labTests,
      medications: medications,
      birthPlan: motherData.birthPlan || {},
      delivery: motherData.delivery || {},
      postnatalVisits: postnatalVisits,
      familyPlanning: motherData.familyPlanning || {},
      healthEducation: educationSessions,
      maternalImmunization: maternalImmunizations,
      alerts: motherData.alerts || [],
      activities: [
        ...ancVisits.map(v => ({
          type: 'visit',
          title: 'ANC Visit',
          date: v.date,
          summary: v.notes || 'Routine checkup',
          details: v
        })),
        ...vitalsRecords.map(v => ({
          type: 'vital',
          title: 'Vital Signs Recorded',
          date: v.recordedAt,
          summary: `BP: ${v.bp}, Weight: ${v.weightKg} kg`,
          details: v
        }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date))
    }
  }, [motherData, ancVisits, vitalsRecords, labTests, medications, postnatalVisits, reminders, maternalImmunizations, educationSessions])

  const pregnancySummary = useMemo(() => {
    const profile = motherDataMerged?.profile
    if (!profile) {
      return {
        week: null,
        message: null,
        dueMessage: null,
      }
    }

    const parseDate = (value) => {
      if (!value) return null
      const parsed = new Date(value)
      return Number.isNaN(parsed.getTime()) ? null : parsed
    }

    let lmpDate = parseDate(profile.lmp)
    if (!lmpDate) {
      const eddDate = parseDate(profile.edd)
      if (eddDate) {
        const conceptionMs = 280 * 24 * 60 * 60 * 1000
        lmpDate = new Date(eddDate.getTime() - conceptionMs)
      }
    }

    if (!lmpDate) {
      return {
        week: null,
        message: null,
        dueMessage: profile.edd
          ? `Estimated due date: ${new Date(profile.edd).toLocaleDateString()}`
          : null,
      }
    }

    const today = new Date()
    const diffDays = Math.max(0, Math.floor((today - lmpDate) / (1000 * 60 * 60 * 24)))
    const week = Math.min(42, Math.floor(diffDays / 7))

    let message = 'Keep up with your scheduled antenatal visits.'
    if (week < 13) {
      message = 'Great time to focus on prenatal vitamins and early screenings.'
    } else if (week < 28) {
      message = 'Schedule your anatomy scan and continue monitoring your wellness.'
    } else if (week < 37) {
      message = 'Baby is growing fast—review your birth plan and monitor movements.'
    } else {
      message = 'Final stretch! Watch for labour signs and keep your hospital bag ready.'
    }

    let dueMessage = null
    const eddDate = parseDate(profile.edd)
    if (eddDate) {
      const daysToDue = Math.ceil((eddDate - today) / (1000 * 60 * 60 * 24))
      if (daysToDue > 0) {
        dueMessage = `${daysToDue} day${daysToDue === 1 ? '' : 's'} until your estimated due date (${eddDate.toLocaleDateString()}).`
      } else if (daysToDue === 0) {
        dueMessage = 'Your estimated due date is today—keep in touch with your care team!'
      } else {
        dueMessage = `EDD passed ${Math.abs(daysToDue)} day${Math.abs(daysToDue) === 1 ? '' : 's'} ago on ${eddDate.toLocaleDateString()}.`
      }
    }

    return {
      week,
      message,
      dueMessage,
    }
  }, [motherDataMerged?.profile])

  // Prepare weight trend data for chart
  const weightChartData = useMemo(() => {
    if (!motherDataMerged) return []
    const visitsWithWeight = (motherDataMerged.ancVisits || [])
      .filter((visit) => visit.weight)
      .map((visit) => {
        const rawDate = visit.visitDate || visit.date
        const parsedDate = rawDate ? new Date(rawDate) : null
        return {
          ...visit,
          parsedDate,
          weightValue: parseFloat(visit.weight),
        }
      })
      .filter((visit) => !Number.isNaN(visit.weightValue))

    visitsWithWeight.sort((a, b) => {
      if (a.parsedDate && b.parsedDate) return a.parsedDate - b.parsedDate
      if (a.parsedDate) return -1
      if (b.parsedDate) return 1
      return 0
    })

    return visitsWithWeight.map((visit, index) => {
      const formattedDate = visit.parsedDate
        ? visit.parsedDate.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : `Visit ${index + 1}`

      return {
        visitLabel: formattedDate,
        visitNumber: visit.visitNumber || `Visit ${index + 1}`,
        weight: visit.weightValue,
        gestationalAge: visit.gestationalAge || null,
      }
    })
  }, [motherDataMerged?.ancVisits])

  // Get last ANC visit
  const lastANCVisit = motherDataMerged?.ancVisits && motherDataMerged.ancVisits.length > 0 
    ? motherDataMerged.ancVisits[0] 
    : { date: 'N/A', notes: 'No visits recorded' }

  const showToast = (message) => {
    setToast({ visible: true, message })
  }

  const handleGoToChildDashboard = async () => {
    if (!motherId) {
      showToast('Error: User not authenticated')
      return
    }

    setLoadingChild(true)
    try {
      // Fetch children related to this mother
      const children = await getChildrenByMotherId(motherId)
      
      if (children && children.length > 0) {
        // Navigate to the first child's dashboard
        const firstChild = children[0]
        navigate(`/child-dashboard/${firstChild.id}`)
      } else {
        // No child found - show message and optionally navigate to registration
        showToast('No child record found. Please register a child first.')
        // Optionally navigate to child registration
        // navigate('/register-child')
      }
    } catch (error) {
      console.error('Error fetching child:', error)
      showToast('Error: Unable to load child dashboard. Please try again.')
    } finally {
      setLoadingChild(false)
    }
  }

  const handleSubmit = async (type) => {
    if (!motherId) {
      showToast('Error: User not authenticated')
      return
    }

    try {
      if (type === 'visit') {
        await addANCVisit(motherId, {
          visitDate: formData.visit.date,
          gestationalAge: formData.visit.gestationalAge || null,
          bloodPressure: formData.visit.bloodPressure || '',
          weight: formData.visit.weight || '',
          hemoglobin: formData.visit.hemoglobin || '',
          fetalHeartRate: formData.visit.fetalHeartRate || '',
          fundalHeight: formData.visit.fundalHeight || '',
          drugsGiven: formData.visit.drugsGiven || [],
          notes: formData.visit.notes,
          type: 'visit'
        })
        await refreshVisitsAndReminders()
      } else if (type === 'vitals') {
        await addVitals(motherId, {
          bp: formData.vitals.bp,
          weightKg: parseFloat(formData.vitals.weightKg) || null,
          temperature: formData.vitals.temperature ? parseFloat(formData.vitals.temperature) : null,
          pulse: formData.vitals.pulse ? parseInt(formData.vitals.pulse, 10) : null,
          respiratoryRate: formData.vitals.respiratoryRate ? parseInt(formData.vitals.respiratoryRate, 10) : null,
          bloodSugar: formData.vitals.bloodSugar ? parseFloat(formData.vitals.bloodSugar) : null,
          spo2: formData.vitals.spo2 ? parseInt(formData.vitals.spo2, 10) : null
        })
        // Refresh vitals
        const vitals = await getVitals(motherId)
        setVitalsRecords(vitals.map(v => ({ ...v, recordedAt: timestampToDate(v.recordedAt) || v.recordedAt })))
      } else if (type === 'appointment') {
        const dueDate = formData.appointment.date
        const messageParts = [
          formData.appointment.reason,
          formData.appointment.time ? `at ${formData.appointment.time}` : '',
          formData.appointment.hospital ? `(${formData.appointment.hospital})` : ''
        ].filter(Boolean)
        await addReminder(motherId, {
          title: 'Scheduled ANC Appointment',
          message: messageParts.length > 0 ? messageParts.join(' ') : 'Upcoming ANC appointment',
          dueDate,
          dueTime: formData.appointment.time || null,
          hospital: formData.appointment.hospital || null,
          doctor: formData.appointment.doctor || null,
          notes: formData.appointment.notes || '',
          status: 'pending',
          category: 'Appointment',
          createdBy: currentDoctor?.name || 'Digital MCH System'
        })
        await refreshVisitsAndReminders()
      }
      
        showToast(`${type === 'visit' ? 'Visit record' : type === 'vitals' ? 'Vital signs' : 'Appointment'} saved successfully!`)
        setModalState(prev => ({ ...prev, [type]: false }))
        setFormData(prev => {
          const updated = { ...prev }
          if (type === 'visit') {
            updated.visit = createInitialQuickActionsState().visit
          } else if (type === 'vitals') {
            updated.vitals = createInitialQuickActionsState().vitals
          } else if (type === 'appointment') {
            updated.appointment = createInitialQuickActionsState().appointment
          }
          return updated
        })
    } catch (error) {
      console.error('Error saving data:', error)
      showToast('Failed to save. Please try again.')
    }
  }

  // Determine status based on BP values
  const getBPStatus = (bp) => {
    if (!bp) return 'normal'
    const [systolic, diastolic] = bp.split('/').map(Number)
    if (systolic >= 140 || diastolic >= 90) return 'concern'
    if (systolic >= 130 || diastolic >= 80) return 'caution'
    return 'healthy'
  }

  const getWeightStatus = (current, previous) => {
    if (!current || !previous) return 'normal'
    const diff = current - previous
    if (diff > 2) return 'caution'
    if (diff < -2) return 'concern'
    return 'healthy'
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

  const notifications = useMemo(() => {
    const parseDateValue = (value) => {
      if (!value) return null
      if (value.toDate) {
        try {
          return value.toDate()
        } catch (error) {
          console.warn('Unable to convert Firestore timestamp:', error)
        }
      }
      const parsed = new Date(value)
      return Number.isNaN(parsed.getTime()) ? null : parsed
    }

    const formatDateTime = (date) => {
      if (!date) return ''
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    }

    const reminderNotifications = reminders.map((reminder, index) => {
      const dueDate = parseDateValue(reminder.dueDate || reminder.dueDateTimestamp)
      return {
        id: `reminder-${reminder.id || index}`,
        type: 'reminder',
        title: reminder.title || 'Reminder',
        message: reminder.message || 'Scheduled follow-up',
        time: formatDateTime(dueDate),
        status: reminder.status || 'pending',
        sortDate: dueDate ? dueDate.getTime() : 0,
      }
    })

    const alertNotifications = (motherDataMerged?.alerts || []).map((alert, index) => {
      const alertDate = parseDateValue(alert.date)
      return {
        id: `alert-${alert.id || index}`,
        type: alert.type || 'alert',
        title: alert.title || 'Alert',
        message: alert.message || '',
        time: formatDateTime(alertDate),
        status: alert.priority || 'info',
        sortDate: alertDate ? alertDate.getTime() : 0,
      }
    })

    return [...reminderNotifications, ...alertNotifications].sort(
      (a, b) => (b.sortDate || 0) - (a.sortDate || 0)
    )
  }, [reminders, motherDataMerged])

  return (
    <div className="h-screen bg-background dark:bg-background-dark flex flex-col overflow-hidden">
      <DashboardHeader
        title="Mother Tracking"
        notifications={notifications}
        onRefresh={fetchMotherData}
        loading={loading}
      />
      <div className="flex flex-1 overflow-hidden relative" style={{ height: 'calc(100vh - 64px)', maxHeight: 'calc(100vh - 64px)' }}>
        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
        <div className={`${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-50 md:z-auto transition-transform duration-300 md:h-full md:max-h-full md:flex-shrink-0 md:overflow-hidden`}>
          <SidebarMother active={activeSection} onItemClick={(section) => {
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
              <span className="ml-3 text-gray-600">Loading your data...</span>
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
          {!loading && !error && !motherDataMerged && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-yellow-800">No profile data found. Please complete your registration.</p>
            </div>
          )}

          {/* Welcome Header */}
          {motherDataMerged && (
          <div className="soft-card p-4 mb-4 slide-up">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-gray-100">
                Welcome, {motherDataMerged.profile.name || 'Mother'}
              </h2>
            <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {pregnancySummary.week !== null ? (
                <>
                  <span className="font-semibold text-primary">Week {pregnancySummary.week}</span>
                  {pregnancySummary.message ? ` — ${pregnancySummary.message}` : null}
                </>
              ) : (
                <span>
                  Update your LMP or EDD to unlock personalised pregnancy guidance.
                </span>
              )}
              {pregnancySummary.dueMessage && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {pregnancySummary.dueMessage}
                </p>
              )}
            </div>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{activeSection} - Maternal Health Records</p>
          </div>
          )}

          {/* Main Content - Only show if data is loaded */}
          {!loading && motherDataMerged && (
            <>
          <div className="soft-card p-4 mb-4 slide-up flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-pink-50 via-white to-teal-50 border border-pink-100">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Need to review the child’s dashboard?
              </p>
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                Switch to the Child Dashboard to track immunizations, growth, and milestones.
              </h3>
            </div>
            <button
              onClick={handleGoToChildDashboard}
              disabled={loadingChild}
              className="inline-flex items-center justify-center rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingChild ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={16} />
                  Loading...
                </>
              ) : (
                'Go to Child Dashboard'
              )}
            </button>
          </div>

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

          {/* 1. MOTHER PROFILE - Merge: Profile / Demographics + Medical History */}
          {activeSection === 'Mother Profile' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'profile', label: 'Profile & Demographics' },
                  { id: 'medical', label: 'Medical History' }
                ]}
                active={activeSubSection || 'profile'}
                onSelect={setActiveSubSection}
              />

              {(activeSubSection === 'profile' || !activeSubSection) && (
                <>
                  {/* Overview Cards with Gradients */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="gradient-card-primary p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#0891B2]/20 rounded-lg">
                          <User className="text-[#0891B2]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">Mother's Name</h3>
                      </div>
                      <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{motherDataMerged.profile.name}</p>
                    </div>

                    <div className="gradient-card-secondary p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#EC4899]/20 rounded-lg">
                          <IdCard className="text-[#EC4899]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">Mother ID</h3>
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">{motherDataMerged.profile.id || 'MTH-00145'}</p>
                    </div>

                    <div className="gradient-card-accent p-6 slide-up">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#F97316]/20 rounded-lg">
                          <CalendarCheck className="text-[#F97316]" size={24} />
                        </div>
                        <h3 className="text-sm font-medium text-gray-600">EDD</h3>
                      </div>
                      <p className="text-xl font-bold text-gray-800 dark:text-gray-100">{motherDataMerged.profile.edd}</p>
                      <p className="text-xs text-gray-600 mt-1">Blood Type: {motherDataMerged.profile.bloodType}</p>
                    </div>
                  </div>

                  {/* Enhanced Data Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <EnhancedDataCard
                      title="Blood Pressure"
                      value={motherDataMerged.vitals.bp}
                      previousValue={motherDataMerged.vitals.previousBp}
                      unit=" mmHg"
                      status={getBPStatus(motherDataMerged.vitals.bp)}
                      bgColor="bg-teal-50"
                    />
                    <EnhancedDataCard
                      title="Weight"
                      value={motherDataMerged.vitals.weightKg}
                      previousValue={motherDataMerged.vitals.previousWeightKg}
                      unit=" kg"
                      status={getWeightStatus(motherDataMerged.vitals.weightKg, motherDataMerged.vitals.previousWeightKg)}
                      sparklineData={motherDataMerged.vitals.weightHistory}
                      bgColor="bg-pink-50"
                    />
                    <EnhancedDataCard
                      title="Last ANC Visit"
                      value={lastANCVisit.date}
                      bgColor="bg-teal-50/60"
                    />
                  </div>

                  {/* Detailed Profile Information */}
                  <div className="soft-card p-6 slide-up mt-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6">Profile & Demographics</h3>
                    
                    {/* Personal Information Section */}
                    <div className="mb-6">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <User size={20} className="text-primary" />
                        Personal Information
                      </h4>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-600">Full Name</p>
                            <p className="text-base text-gray-800 dark:text-gray-200 font-medium">{motherDataMerged.profile.name}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Mother ID</p>
                            <p className="text-base text-gray-800 dark:text-gray-200 font-medium">{motherDataMerged.profile.id}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">National ID / Passport</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.nationalId || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Age</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.age} years</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Marital Status</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.maritalStatus || 'Not provided'}</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-600">Address</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.address}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Phone Number</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.phone}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Email Address</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.email || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Education Level</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.educationLevel || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Occupation</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.occupation || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Next of Kin Section */}
                    <div className="mb-6">
                      <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                        <Phone size={20} className="text-secondary" />
                        Next of Kin
                      </h4>
                      <div className="bg-pink-50 border border-pink-200 rounded-lg p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Name</p>
                          <p className="text-base text-gray-800 dark:text-gray-200 font-medium">{motherDataMerged.profile.nextOfKin?.name || 'Not provided'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Relationship</p>
                          <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.nextOfKin?.relationship || 'Not provided'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Phone Number</p>
                          <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.nextOfKin?.phone || 'Not provided'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Medical & Pregnancy Details Section */}
                    <div className="mb-6">
                      <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                        <Calendar size={20} className="text-primary" />
                        Medical & Pregnancy Details
                      </h4>
                      <div className="bg-teal-50 border border-teal-200 rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-600">Gravida (Number of pregnancies)</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.gravida}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Parity (Number of live births)</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.para}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Last Menstrual Period (LMP)</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.lmp}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Expected Delivery Date (EDD)</p>
                            <p className="text-base text-gray-800 dark:text-gray-200 font-semibold text-primary">{motherDataMerged.profile.edd}</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm font-medium text-gray-600">Height</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.height ? `${motherDataMerged.profile.height} cm` : 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Current Weight</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.vitals.weightKg} kg</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Blood Type</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.bloodType}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Medical Conditions</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {motherDataMerged.profile.medicalConditions && motherDataMerged.profile.medicalConditions.length > 0 ? (
                                motherDataMerged.profile.medicalConditions.map((condition, index) => (
                                  <span key={index} className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">
                                    {condition}
                                  </span>
                                ))
                              ) : (
                                <p className="text-base text-gray-800 dark:text-gray-200">None recorded</p>
                              )}
                            </div>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Allergies</p>
                            <p className="text-base text-gray-800 dark:text-gray-200">{motherDataMerged.profile.allergies || 'None recorded'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeSubSection === 'medical' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Medical History</h3>
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-gray-800 mb-2">Complete Medical Records</h4>
                      <p className="text-gray-600 text-sm mb-2">Full medical history including all visits, diagnoses, and treatments.</p>
                      <p className="text-sm text-gray-600"><strong>Allergies:</strong> {motherDataMerged.profile.allergies || 'None recorded'}</p>
                      <p className="text-sm text-gray-600">
                        <strong>Chronic Conditions:</strong>{' '}
                        {motherDataMerged.profile.medicalConditions && motherDataMerged.profile.medicalConditions.length > 0
                          ? motherDataMerged.profile.medicalConditions.join(', ')
                          : 'None recorded'}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Obstetric History:</strong>{' '}
                        Gravida: {motherDataMerged.profile.gravida}, Parity: {motherDataMerged.profile.para}
                        {motherDataMerged.profile.gravida === 1 && motherDataMerged.profile.para === 0 ? ' (First pregnancy)' : ''}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <EnhancedDataCard title="Total ANC Visits" value={motherDataMerged.ancVisits.length} bgColor="bg-teal-50" />
                      <EnhancedDataCard title="Last Visit" value={lastANCVisit.date} bgColor="bg-pink-50" />
                    </div>
                    <ActivityTimeline activities={motherDataMerged.activities} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* 2. ANTENATAL CARE (ANC) - Merge: ANC Visits + Lab & Investigations + Medications & Supplements */}
          {activeSection === 'Antenatal Care (ANC)' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'visits', label: 'ANC Visits' },
                  { id: 'labs', label: 'Lab & Investigations' },
                  { id: 'medications', label: 'Medications & Supplements' }
                ]}
                active={activeSubSection || 'visits'}
                onSelect={setActiveSubSection}
              />

              {(activeSubSection === 'visits' || !activeSubSection) && (
                <div className="space-y-4">
                  {motherId && (
                    <ANCVisitForm
                      motherId={motherId}
                      onSaved={refreshVisitsAndReminders}
                      lastVisitDate={ancVisits[0]?.visitDate || ancVisits[0]?.date || null}
                    />
                  )}
                  <div className="soft-card p-6 slide-up">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">ANC Visits History</h3>
                      <button
                        onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, visit: true }))}
                        disabled={isReadOnly}
                        className={`btn-primary flex items-center gap-2 ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Add New Visit'}
                      >
                        {isReadOnly ? <Lock size={18} /> : <Plus size={18} />}
                        {isReadOnly ? 'View Only' : 'Add New Visit'}
                      </button>
                    </div>
                    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                      <table className="w-full text-xs sm:text-sm min-w-[600px]">
                        <thead>
                          <tr className="text-left border-b border-gray-200">
                            <th className="pb-3 pr-3 sm:pr-4 font-semibold text-gray-700">Date</th>
                            <th className="pb-3 pr-3 sm:pr-4 font-semibold text-gray-700">GA</th>
                            <th className="pb-3 pr-3 sm:pr-4 font-semibold text-gray-700">FH</th>
                            <th className="pb-3 pr-3 sm:pr-4 font-semibold text-gray-700">FHR</th>
                            <th className="pb-3 pr-3 sm:pr-4 font-semibold text-gray-700">Notes</th>
                            <th className="pb-3 font-semibold text-gray-700">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {motherDataMerged.ancVisits.map((visit, idx) => (
                            <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                              <td className="py-3 pr-3 sm:pr-4 text-gray-800 dark:text-gray-200 font-medium">{visit.date}</td>
                              <td className="py-3 pr-3 sm:pr-4 text-gray-600 dark:text-gray-300">{visit.gestationalAge || 'N/A'}</td>
                              <td className="py-3 pr-3 sm:pr-4 text-gray-600 dark:text-gray-300">{visit.fundalHeight || 'N/A'}</td>
                              <td className="py-3 pr-3 sm:pr-4 text-gray-600 dark:text-gray-300">{visit.fetalHeartRate || 'N/A'}</td>
                              <td className="py-3 pr-3 sm:pr-4 text-gray-600 dark:text-gray-300">{visit.notes}</td>
                              <td className="py-3">
                                <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200 font-medium">
                                  Completed
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <ActivityTimeline activities={motherDataMerged.activities.filter(a => a.type === 'visit')} />
                </div>
              )}

              {activeSubSection === 'labs' && (
                <LabInvestigations
                  labTests={labTests}
                  motherId={motherId}
                  currentDoctor={currentDoctor}
                  onRefresh={fetchMotherData}
                  isReadOnly={isReadOnly}
                />
              )}

              {activeSubSection === 'medications' && (
                <MedicationsSupplements
                  medications={medications}
                  reminders={reminders}
                  motherId={motherId}
                  currentDoctor={currentDoctor}
                  onRefresh={fetchMotherData}
                  isReadOnly={isReadOnly}
                />
              )}
            </>
          )}

          {/* 3. DELIVERY & BIRTH DETAILS - Merge: Birth Plan / Delivery Preparation + Delivery Details */}
          {activeSection === 'Delivery & Birth Details' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'birthplan', label: 'Birth Plan' },
                  { id: 'delivery', label: 'Delivery Details' }
                ]}
                active={activeSubSection || 'birthplan'}
                onSelect={setActiveSubSection}
              />

              {activeSubSection === 'birthplan' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Birth Plan / Delivery Preparation</h3>
                  <div className="space-y-4">
                    <p className="text-gray-600">Birth preferences and delivery preparation information.</p>
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 space-y-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Preferred Delivery Mode:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.birthPlan?.preferredDeliveryMode || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Pain Relief Preference:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.birthPlan?.painRelief || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Support Person:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.birthPlan?.supportPerson || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Special Requests:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.birthPlan?.specialRequests || 'None'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Additional Notes:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.birthPlan?.notes || 'No additional notes'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSubSection === 'delivery' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Delivery Details</h3>
                  <div className="space-y-4">
                    <p className="text-gray-600">Delivery and birth outcome records.</p>
                    {motherDataMerged.delivery?.deliveryDate ? (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Delivery Date:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.deliveryDate}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Delivery Time:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.deliveryTime || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Delivery Mode:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.deliveryMode || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Delivery Provider:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.deliveryProvider || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Delivery Location:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.deliveryLocation || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Birth Weight:</p>
                            <p className="text-sm text-gray-700 font-medium">{motherDataMerged.delivery.birthWeight ? `${motherDataMerged.delivery.birthWeight} kg` : 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Birth Length:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.birthLength ? `${motherDataMerged.delivery.birthLength} cm` : 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">APGAR Score (1 min / 5 min):</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.apgarScore || (motherDataMerged.delivery.apgarScore1min && motherDataMerged.delivery.apgarScore5min ? `${motherDataMerged.delivery.apgarScore1min}/${motherDataMerged.delivery.apgarScore5min}` : 'Not recorded')}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Blood Loss:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.bloodLoss || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Episiotomy:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.episiotomy || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Placenta Delivery:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.placentaDelivery || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Cord Cutting:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.cordCutting || 'Not recorded'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Complications:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.complications || 'None'}</p>
                          </div>
                        </div>
                        {motherDataMerged.delivery.notes && (
                          <div>
                            <p className="text-sm font-semibold text-gray-800 mb-1">Notes:</p>
                            <p className="text-sm text-gray-700">{motherDataMerged.delivery.notes}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <p className="text-sm text-gray-700">Delivery records will be displayed here after birth.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 4. POSTNATAL & FAMILY PLANNING - Merge: Postnatal Care + Family Planning */}
          {activeSection === 'Postnatal & Family Planning' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'postnatal', label: 'Postnatal Care' },
                  { id: 'familyplanning', label: 'Family Planning' }
                ]}
                active={activeSubSection || 'postnatal'}
                onSelect={setActiveSubSection}
              />

              {activeSubSection === 'postnatal' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Postnatal Care</h3>
                  <div className="space-y-4">
                    <p className="text-gray-600">Postnatal care visits and follow-up records.</p>
                    {motherDataMerged.postnatalVisits && motherDataMerged.postnatalVisits.length > 0 && motherDataMerged.postnatalVisits[0].date ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left border-b border-gray-200">
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Date</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Visit Type</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Status</th>
                              <th className="pb-3 font-semibold text-gray-700">Notes</th>
                            </tr>
                          </thead>
                          <tbody>
                            {motherDataMerged.postnatalVisits.map((visit, idx) => (
                              <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                <td className="py-3 pr-4 text-gray-800 dark:text-gray-200 font-medium">{visit.date || 'Scheduled'}</td>
                                <td className="py-3 pr-4 text-gray-600">{visit.type}</td>
                                <td className="py-3 pr-4">
                                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                    {visit.status}
                                  </span>
                                </td>
                                <td className="py-3 text-gray-600">{visit.notes}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
                        <p className="text-sm font-semibold text-gray-800 mb-2">Postnatal Care Services:</p>
                        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                          <li>Breastfeeding support and counseling</li>
                          <li>Maternal health monitoring</li>
                          <li>Mental health screening</li>
                        </ul>
                        <p className="text-sm text-gray-600 mt-3">Postnatal visits will be scheduled after delivery.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeSubSection === 'familyplanning' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Family Planning</h3>
                  <div className="space-y-4">
                    <p className="text-gray-600">Family planning services and contraceptive records.</p>
                    <div className="bg-pink-50 border border-pink-200 rounded-lg p-6 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Counseling Date:</p>
                          <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.counselingDate || 'Not yet'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Method Selected:</p>
                          <p className="text-sm text-gray-700 font-medium">{motherDataMerged.familyPlanning?.method || 'Not selected'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Start Date:</p>
                          <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.startDate || 'Not started'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Insertion Date:</p>
                          <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.insertionDate || 'Scheduled'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Provider:</p>
                          <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.provider || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 mb-1">Next Review:</p>
                          <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.nextReview || 'N/A'}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Contraindications:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.contraindications || 'None'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800 mb-1">Notes:</p>
                        <p className="text-sm text-gray-700">{motherDataMerged.familyPlanning?.notes || 'Family planning counseling and contraception details will be recorded here.'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 5. EDUCATION & IMMUNIZATION - Merge: Health Education / Counseling + Immunization for Mother */}
          {activeSection === 'Education & Immunization' && (
            <>
              <SubSectionTabs 
                sections={[
                  { id: 'education', label: 'Health Education' },
                  { id: 'immunization', label: 'Maternal Immunization' }
                ]}
                active={activeSubSection || 'education'}
                onSelect={setActiveSubSection}
              />

              {activeSubSection === 'education' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                    <BookOpen size={24} /> Health Education & Counseling
                  </h3>
                  <div className="space-y-4">
                    {educationSessions.length > 0 ? (
                      <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                        <table className="w-full text-xs sm:text-sm min-w-[600px]">
                          <thead>
                            <tr className="text-left border-b border-gray-200">
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Topic</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Date</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Educator</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Duration</th>
                              <th className="pb-3 font-semibold text-gray-700">Summary</th>
                            </tr>
                          </thead>
                          <tbody>
                            {educationSessions.map((edu, idx) => (
                              <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                <td className="py-3 pr-4 text-gray-800 dark:text-gray-200 font-medium">{edu.topic}</td>
                                <td className="py-3 pr-4 text-gray-600">{edu.date}</td>
                                <td className="py-3 pr-4 text-gray-600">{edu.educator || 'N/A'}</td>
                                <td className="py-3 pr-4 text-gray-600">{edu.duration || 'N/A'}</td>
                                <td className="py-3 text-gray-600">{edu.summary}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="border border-dashed border-blue-200 rounded-2xl p-6 text-center text-sm text-blue-700 bg-blue-50/60">
                        No health education sessions recorded yet. Use the Maternal Education tools to capture counselling details.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeSubSection === 'immunization' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Maternal Immunization</h3>
                  <div className="space-y-4">
                    {loadingMaternalImmunizations ? (
                      <div className="flex items-center justify-center gap-3 text-gray-600">
                        <Loader2 className="animate-spin" size={20} />
                        Loading maternal immunizations...
                      </div>
                    ) : maternalImmunizationError ? (
                      <div className="border border-red-200 bg-red-50 text-red-700 rounded-2xl px-4 py-3">
                        {maternalImmunizationError}
                      </div>
                    ) : maternalImmunizations.length > 0 ? (
                      <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                        <table className="w-full text-xs sm:text-sm min-w-[600px]">
                          <thead>
                            <tr className="text-left border-b border-gray-200">
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Vaccine</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Dose</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Date</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Batch</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Site</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Provider</th>
                              <th className="pb-3 pr-4 font-semibold text-gray-700">Status</th>
                              <th className="pb-3 font-semibold text-gray-700">Next Dose</th>
                            </tr>
                          </thead>
                          <tbody>
                            {maternalImmunizations.map((immun) => (
                              <tr key={immun.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                <td className="py-3 pr-4 text-gray-800 dark:text-gray-200 font-medium">{immun.vaccine}</td>
                                <td className="py-3 pr-4 text-gray-600">{immun.dose || 'N/A'}</td>
                                <td className="py-3 pr-4 text-gray-600">{immun.date || 'Pending'}</td>
                                <td className="py-3 pr-4 text-gray-600">{immun.batch || 'N/A'}</td>
                                <td className="py-3 pr-4 text-gray-600">{immun.site || 'N/A'}</td>
                                <td className="py-3 pr-4 text-gray-600">{immun.provider || 'N/A'}</td>
                                <td className="py-3 pr-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    (immun.status || '').toLowerCase() === 'done' || (immun.status || '').toLowerCase() === 'completed'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {immun.status}
                                  </span>
                                </td>
                                <td className="py-3 text-gray-600">{immun.nextDose || 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="border border-dashed border-teal-200 rounded-2xl p-6 text-center text-sm text-teal-700 bg-teal-50/60">
                        No maternal immunizations recorded yet. Use the Maternal Immunization page to capture vaccine doses.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 6. REPORTS & ALERTS - Merge: Reports / Analytics + Notifications / Reminders */}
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
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="soft-card p-6 slide-up">
                          <h3 className="font-semibold text-gray-800 mb-4">Weight Trend</h3>
                          <ResponsiveContainer width="100%" height={250} className="max-w-full h-auto min-h-[200px] sm:min-h-[250px] md:min-h-[300px]">
                            <LineChart data={weightChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                              <XAxis 
                                dataKey="visitLabel" 
                                stroke="#6b7280"
                                style={{ fontSize: '12px' }}
                              />
                              <YAxis 
                                stroke="#6b7280"
                                style={{ fontSize: '12px' }}
                                label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
                              />
                              <Tooltip 
                                contentStyle={{ 
                                  backgroundColor: 'white', 
                                  border: '1px solid #e5e7eb', 
                                  borderRadius: '8px',
                                  fontSize: '12px'
                                }}
                                formatter={(value, name, props) => [
                                  `${value} kg`,
                                  'Weight'
                                ]}
                                labelFormatter={(label, payload) => {
                                  const entry = payload?.[0]?.payload
                                  const ga = entry?.gestationalAge
                                  return ga ? `${label} • ${ga} weeks` : label
                                }}
                              />
                              <Legend wrapperStyle={{ fontSize: '12px' }} />
                              <Line 
                                type="monotone" 
                                dataKey="weight" 
                                stroke="#0891B2" 
                                strokeWidth={3}
                                dot={{ fill: '#0891B2', r: 5 }}
                                activeDot={{ r: 7 }}
                                name="Weight (kg)"
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        <RemindersWidget reminders={motherDataMerged.reminders} />
                      </div>
                      <div className="grid md:grid-cols-3 gap-4">
                        <EnhancedDataCard title="Total Visits" value={motherDataMerged.ancVisits.length} bgColor="bg-teal-50" />
                        <EnhancedDataCard title="Completed Visits" value={motherDataMerged.ancVisits.length} bgColor="bg-green-50" />
                        <EnhancedDataCard title="Upcoming" value="1" bgColor="bg-yellow-50" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSubSection === 'alerts' && (
                <div className="soft-card p-6 slide-up">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Alerts</h3>
                  <AlertSection alerts={motherDataMerged.alerts} type="mother" />
                </div>
              )}

              {activeSubSection === 'reminders' && (
                <div className="slide-up">
                  <RemindersPage type="mother" initialReminders={motherDataMerged.reminders} />
                </div>
              )}
            </>
          )}

          {/* 7. MAMA AI */}
          {activeSection === 'Mama AI' && (
            <div className="slide-up">
              <MamaAI type="mother" />
            </div>
          )}

          {/* ANC IMPROVEMENT STRATEGIES */}
          
          {/* 3. ANC Tracker & Progress Dashboard */}
          {activeSection === 'ANC Tracker' && (
            <div className="slide-up">
              <ANCTrackerDashboard 
                ancVisits={ancVisits}
                edd={motherDataMerged?.profile?.edd}
                lmp={motherDataMerged?.profile?.lmp}
              />
            </div>
          )}

          {/* 5. Nearest Facilities */}
          {activeSection === 'Facilities' && (
            <div className="slide-up">
              <NearestFacilities profile={motherDataMerged?.profile} />
            </div>
          )}

          {/* 4. Facility Coordination */}
          {activeSection === 'Coordination' && (
            <div className="slide-up">
              <FacilityCoordination
                reminders={reminders}
                ancVisits={ancVisits}
                profile={motherDataMerged?.profile}
                currentDoctor={currentDoctor}
              />
            </div>
          )}

          {/* 6. Badge System */}
          {activeSection === 'Badges' && (
            <div className="slide-up">
              <BadgeSystem 
                ancVisits={ancVisits}
                lmp={motherDataMerged?.profile?.lmp}
                immunizations={motherDataMerged?.immunizations || []}
              />
            </div>
          )}

          {/* Quick Action Buttons - Show on main sections */}
          {(activeSection === 'Mother Profile' || activeSection === 'Antenatal Care (ANC)') && (
            <div className="soft-card p-4 mb-4 slide-up">
              <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-3">Quick Actions</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, visit: true }))}
                  disabled={isReadOnly}
                  className={`btn-primary flex items-center justify-center gap-2 py-3 ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Add New ANC Visit'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Plus size={18} />}
                  {isReadOnly ? 'View Only' : 'Add New ANC Visit'}
                </button>
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, vitals: true }))}
                  disabled={isReadOnly}
                  className={`btn-secondary flex items-center justify-center gap-2 py-3 ${isReadOnly ? 'opacity-50 cursor-not-allowed' : ''}`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Record Vital Signs'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Activity size={18} />}
                  {isReadOnly ? 'View Only' : 'Record Vital Signs'}
                </button>
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, history: true }))}
                  disabled={isReadOnly}
                  className={`px-4 py-3 rounded-xl bg-[#0891B2]/10 text-[#0891B2] ${isReadOnly ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#0891B2]/20'} transition-colors flex items-center justify-center gap-2 border border-[#0891B2]/30`}
                  title={isReadOnly ? 'View-only mode' : 'View Full History'}
                >
                  <FileText size={18} />
                  View Full History
                </button>
                <button
                  onClick={() => !isReadOnly && setModalState(prev => ({ ...prev, appointment: true }))}
                  disabled={isReadOnly}
                  className={`px-4 py-3 rounded-xl bg-[#EC4899]/10 text-[#EC4899] ${isReadOnly ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#EC4899]/20'} transition-colors flex items-center justify-center gap-2 border border-[#EC4899]/30`}
                  title={isReadOnly ? 'Edit access restricted in view-only mode' : 'Schedule Appointment'}
                >
                  {isReadOnly ? <Lock size={18} /> : <Calendar size={18} />}
                  {isReadOnly ? 'View Only' : 'Schedule Appointment'}
                </button>
              </div>
            </div>
          )}

          {/* Action Modals - Only show if not read-only */}
          {!isReadOnly && (
            <>
          <ActionModal
            open={modalState.visit}
            onClose={() => setModalState(prev => ({ ...prev, visit: false }))}
            title="Add New ANC Visit"
            onSubmit={(e) => {
              e.preventDefault()
              return handleSubmit('visit')
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Visit Date</label>
                <input
                  type="date"
                  value={formData.visit.date}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, date: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gestational Age (weeks)</label>
                <input
                  type="number"
                  value={formData.visit.gestationalAge}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, gestationalAge: e.target.value }
                  }))}
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 28"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure (mmHg)</label>
                <input
                  type="text"
                  value={formData.visit.bloodPressure}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, bloodPressure: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 120/80"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.visit.weight}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, weight: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 68.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hemoglobin (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.visit.hemoglobin}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, hemoglobin: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 11.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fetal Heart Rate (bpm)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.visit.fetalHeartRate}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, fetalHeartRate: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 140"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fundal Height (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.visit.fundalHeight}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    visit: { ...prev.visit, fundalHeight: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 30"
                />
              </div>
            </div>
            <fieldset className="mt-4">
              <legend className="block text-sm font-medium text-gray-700 mb-2">Drugs Administered</legend>
              <div className="flex flex-wrap gap-3">
                {QUICK_VISIT_DRUG_OPTIONS.map((drug) => (
                  <label key={drug} className="inline-flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={formData.visit.drugsGiven.includes(drug)}
                      onChange={() => toggleQuickVisitDrug(drug)}
                      className="rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                    />
                    {drug}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 mt-4">Notes / Observations</label>
              <textarea
                value={formData.visit.notes}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  visit: { ...prev.visit, notes: e.target.value }
                }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="Enter visit notes..."
              />
            </div>
          </ActionModal>

          <ActionModal
            open={modalState.vitals}
            onClose={() => setModalState(prev => ({ ...prev, vitals: false }))}
            title="Record Vital Signs"
            onSubmit={(e) => {
              e.preventDefault()
              return handleSubmit('vitals')
            }}
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure (mmHg)</label>
              <input
                type="text"
                value={formData.vitals.bp}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  vitals: { ...prev.vitals, bp: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., 120/80"
                pattern="\d{2,3}/\d{2,3}"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={formData.vitals.weightKg}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  vitals: { ...prev.vitals, weightKg: e.target.value }
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="e.g., 68.5"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Temperature (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.vitals.temperature}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    vitals: { ...prev.vitals, temperature: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 36.7"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pulse (bpm)</label>
                <input
                  type="number"
                  value={formData.vitals.pulse}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    vitals: { ...prev.vitals, pulse: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 82"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Respiratory Rate (breaths/min)</label>
                <input
                  type="number"
                  value={formData.vitals.respiratoryRate}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    vitals: { ...prev.vitals, respiratoryRate: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 18"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Sugar (mmol/L)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.vitals.bloodSugar}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    vitals: { ...prev.vitals, bloodSugar: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 4.8"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">SpO₂ (%)</label>
                <input
                  type="number"
                  value={formData.vitals.spo2}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    vitals: { ...prev.vitals, spo2: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., 98"
                />
              </div>
            </div>
          </ActionModal>

          <ActionModal
            open={modalState.appointment}
            onClose={() => setModalState(prev => ({ ...prev, appointment: false }))}
            title="Schedule Next Appointment"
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
                placeholder="e.g., Routine ANC checkup"
                required
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hospital / Facility</label>
                <input
                  type="text"
                  value={formData.appointment.hospital}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    appointment: { ...prev.appointment, hospital: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., Nairobi MCH Clinic"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Doctor / Provider</label>
                <input
                  type="text"
                  value={formData.appointment.doctor}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    appointment: { ...prev.appointment, doctor: e.target.value }
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                  placeholder="e.g., Dr. Amina"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={formData.appointment.notes}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  appointment: { ...prev.appointment, notes: e.target.value }
                }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0891B2] focus:border-[#0891B2]"
                placeholder="Add any preparation notes..."
              />
            </div>
          </ActionModal>

          <ActionModal
            open={modalState.history}
            onClose={() => setModalState(prev => ({ ...prev, history: false }))}
            title="Full Medical History"
            maxWidth="2xl"
            onSubmit={null}
          >
            <div className="space-y-4 max-h-96 overflow-y-auto">
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Profile Information</h4>
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <p><strong>Name:</strong> {motherDataMerged.profile.name}</p>
                  <p><strong>ID:</strong> {motherDataMerged.profile.id || 'MTH-00145'}</p>
                  <p><strong>EDD:</strong> {motherDataMerged.profile.edd}</p>
                  <p><strong>Blood Type:</strong> {motherDataMerged.profile.bloodType}</p>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">All ANC Visits</h4>
                <div className="space-y-2">
                  {motherDataMerged.ancVisits.map((visit, idx) => (
                    <div key={idx} className="bg-gray-50 p-3 rounded-lg text-sm">
                      <p className="font-medium">{visit.date}</p>
                      <p className="text-gray-600">{visit.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ActionModal>
            </>
          )}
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
