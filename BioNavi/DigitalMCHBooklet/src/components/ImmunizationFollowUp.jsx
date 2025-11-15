import { useState, useEffect, useMemo, useCallback } from 'react'
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, Timestamp, onSnapshot } from 'firebase/firestore'
import { Syringe, ChevronDown, ChevronUp, Loader2, CheckCircle2, AlertTriangle, Calendar, Plus, AlertCircle } from 'lucide-react'
import { db } from '../config/firebase'
import { useMockAuth } from '../context/MockAuthContext'
import Toast from './Toast'

// Kenya EPI Schedule
const kenyaEPISchedule = [
  { id: 'bcg', name: 'BCG', dose: 1, ageWeeks: 0, ageMonths: 0, description: 'Bacillus Calmette-Guérin' },
  { id: 'opv0', name: 'OPV 0', dose: 0, ageWeeks: 0, ageMonths: 0, description: 'Oral Polio Vaccine (Birth)' },
  { id: 'opv1', name: 'OPV 1', dose: 1, ageWeeks: 6, ageMonths: 1.5, description: 'Oral Polio Vaccine' },
  { id: 'dpt1', name: 'DPT-HepB-Hib 1', dose: 1, ageWeeks: 6, ageMonths: 1.5, description: 'Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib' },
  { id: 'pcv1', name: 'Pneumococcal 1', dose: 1, ageWeeks: 6, ageMonths: 1.5, description: 'Pneumococcal Conjugate Vaccine' },
  { id: 'rv1', name: 'Rotavirus 1', dose: 1, ageWeeks: 6, ageMonths: 1.5, description: 'Rotavirus Vaccine' },
  { id: 'opv2', name: 'OPV 2', dose: 2, ageWeeks: 10, ageMonths: 2.5, description: 'Oral Polio Vaccine' },
  { id: 'dpt2', name: 'DPT-HepB-Hib 2', dose: 2, ageWeeks: 10, ageMonths: 2.5, description: 'Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib' },
  { id: 'pcv2', name: 'Pneumococcal 2', dose: 2, ageWeeks: 10, ageMonths: 2.5, description: 'Pneumococcal Conjugate Vaccine' },
  { id: 'rv2', name: 'Rotavirus 2', dose: 2, ageWeeks: 10, ageMonths: 2.5, description: 'Rotavirus Vaccine' },
  { id: 'opv3', name: 'OPV 3', dose: 3, ageWeeks: 14, ageMonths: 3.5, description: 'Oral Polio Vaccine' },
  { id: 'dpt3', name: 'DPT-HepB-Hib 3', dose: 3, ageWeeks: 14, ageMonths: 3.5, description: 'Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib' },
  { id: 'pcv3', name: 'Pneumococcal 3', dose: 3, ageWeeks: 14, ageMonths: 3.5, description: 'Pneumococcal Conjugate Vaccine' },
  { id: 'measles1', name: 'Measles 1', dose: 1, ageWeeks: 36, ageMonths: 9, description: 'Measles Vaccine' },
  { id: 'yellowfever', name: 'Yellow Fever', dose: 1, ageWeeks: 52, ageMonths: 12, description: 'Yellow Fever Vaccine' },
  { id: 'measles2', name: 'Measles 2', dose: 2, ageWeeks: 78, ageMonths: 18, description: 'Measles Second Dose' },
  { id: 'opv4', name: 'OPV 4', dose: 4, ageWeeks: 78, ageMonths: 18, description: 'Oral Polio Vaccine' },
  { id: 'dpt4', name: 'DPT-HepB-Hib 4', dose: 4, ageWeeks: 78, ageMonths: 18, description: 'Diphtheria, Pertussis, Tetanus, Hepatitis B, Hib' }
]

// Vitamin A & Deworming schedule (6-60 months)
const vitaminADewormingSchedule = [
  { month: 6, vitaminA: true, deworming: true },
  { month: 12, vitaminA: true, deworming: true },
  { month: 18, vitaminA: true, deworming: true },
  { month: 24, vitaminA: true, deworming: true },
  { month: 30, vitaminA: true, deworming: true },
  { month: 36, vitaminA: true, deworming: true },
  { month: 42, vitaminA: true, deworming: true },
  { month: 48, vitaminA: true, deworming: true },
  { month: 54, vitaminA: true, deworming: true },
  { month: 60, vitaminA: true, deworming: true }
]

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

const calculateDueDate = (dob, ageWeeks) => {
  if (!dob) return null
  const dateOfBirth = new Date(dob)
  if (Number.isNaN(dateOfBirth.getTime())) return null
  const dueDate = new Date(dateOfBirth)
  dueDate.setDate(dueDate.getDate() + (ageWeeks * 7))
  return dueDate.toISOString().split('T')[0]
}

const formatDate = (value) => {
  if (!value) return ''
  if (value instanceof Timestamp) return value.toDate().toISOString().split('T')[0]
  if (value instanceof Date) return value.toISOString().split('T')[0]
  return typeof value === 'string' ? value : ''
}

export default function ImmunizationFollowUp({
  childId,
  childProfile = {},
  isReadOnly = false
}) {
  const { user } = useMockAuth()
  const [immunizationRecords, setImmunizationRecords] = useState([])
  const [hivFollowUpRecords, setHivFollowUpRecords] = useState([])
  const [vitaminADewormingRecords, setVitaminADewormingRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' })
  const [expanded, setExpanded] = useState({ immunization: true, hiv: true, vitamins: true })
  const [showImmunizationForm, setShowImmunizationForm] = useState(false)
  const [showHIVForm, setShowHIVForm] = useState(false)
  const [editingRecord, setEditingRecord] = useState(null)

  // Form states
  const [immunizationForm, setImmunizationForm] = useState({
    vaccineId: '',
    dateGiven: '',
    administeredBy: '',
    remarks: ''
  })
  const [hivForm, setHivForm] = useState({
    exposureStatus: '',
    motherOnART: false,
    infantProphylaxisType: '',
    pcr1Date: '',
    pcr1Result: '',
    pcr2Date: '',
    pcr2Result: '',
    rapidTestDate: '',
    rapidTestResult: '',
    finalHIVStatus: '',
    counselingProvided: false,
    referralInfo: ''
  })
  const [vitaminADewormingForm, setVitaminADewormingForm] = useState({})

  const dob = childProfile?.dob || childProfile?.dateOfBirth || childProfile?.birthDate
  const currentAgeMonths = useMemo(() => calculateAgeInMonths(dob), [dob])

  // Calculate vaccine statuses
  const vaccineStatuses = useMemo(() => {
    return kenyaEPISchedule.map(vaccine => {
      const dueDate = calculateDueDate(dob, vaccine.ageWeeks)
      const record = immunizationRecords.find(r => r.vaccineId === vaccine.id)
      const dateGiven = record ? formatDate(record.dateGiven || record.date) : null
      const now = new Date()
      const due = dueDate ? new Date(dueDate) : null
      
      let status = 'due'
      if (dateGiven) {
        status = 'given'
      } else if (due && due < now) {
        const daysOverdue = Math.floor((now - due) / (1000 * 60 * 60 * 24))
        status = daysOverdue > 30 ? 'overdue' : 'due_soon'
      } else if (due && due <= new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)) {
        status = 'due_soon'
      }

      return {
        ...vaccine,
        dueDate,
        dateGiven,
        status,
        record
      }
    })
  }, [dob, immunizationRecords])

  // Calculate progress
  const progress = useMemo(() => {
    const total = kenyaEPISchedule.length
    const given = vaccineStatuses.filter(v => v.status === 'given').length
    const due = vaccineStatuses.filter(v => v.status === 'due' || v.status === 'due_soon').length
    const overdue = vaccineStatuses.filter(v => v.status === 'overdue').length
    return { total, given, due, overdue, percentage: total > 0 ? Math.round((given / total) * 100) : 0 }
  }, [vaccineStatuses])

  // HIV status check
  const hivAlert = useMemo(() => {
    const latestRecord = hivFollowUpRecords[0]
    if (!latestRecord) return null
    if (latestRecord.pcr1Result === '+' || latestRecord.pcr2Result === '+' || latestRecord.rapidTestResult === '+') {
      return '⚠️ Infant HIV positive — refer to nearest ART clinic.'
    }
    return null
  }, [hivFollowUpRecords])

  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type })
  }, [])

  // Set up real-time listeners for records
  useEffect(() => {
    if (!childId) return

    setLoading(true)

    // Listen to immunizations in real-time (using subcollection path)
    const immCollection = collection(db, 'children', childId, 'immunizationRecords')
    let immQuery
    try {
      immQuery = query(immCollection, orderBy('dateGivenTimestamp', 'desc'))
    } catch (err) {
      immQuery = immCollection // Fallback to unordered
    }

    const unsubscribeImmunizations = onSnapshot(
      immQuery,
      (snapshot) => {
        setImmunizationRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
        setLoading(false)
      },
      (err) => {
        console.warn('Error listening to immunizations, trying unordered fetch', err)
        // Fallback to unordered
        onSnapshot(immCollection, (snapshot) => {
          const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.dateGivenTimestamp || 0) - new Date(a.dateGivenTimestamp || 0))
          setImmunizationRecords(records)
          setLoading(false)
        })
      }
    )

    // Listen to HIV follow-up in real-time
    const hivCollection = collection(db, 'children', childId, 'hivFollowUp')
    let hivQuery
    try {
      hivQuery = query(hivCollection, orderBy('createdAt', 'desc'))
    } catch (err) {
      hivQuery = hivCollection
    }

    const unsubscribeHiv = onSnapshot(
      hivQuery,
      (snapshot) => {
        setHivFollowUpRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
      },
      (err) => {
        console.warn('Error listening to HIV follow-up, trying unordered fetch', err)
        onSnapshot(hivCollection, (snapshot) => {
          const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          setHivFollowUpRecords(records)
        })
      }
    )

    // Cleanup listeners
    return () => {
      unsubscribeImmunizations()
      unsubscribeHiv()
    }
  }, [childId])

  // Load records function for manual refresh (kept for backward compatibility)
  const loadRecords = useCallback(async () => {
    // Real-time listeners handle updates automatically
    // This function is kept for compatibility but doesn't need to do anything
  }, [])

  const resetImmunizationForm = () => {
    setImmunizationForm({ vaccineId: '', dateGiven: '', administeredBy: '', remarks: '' })
    setEditingRecord(null)
    setShowImmunizationForm(false)
  }

  const handleSaveImmunization = async (e) => {
    e.preventDefault()
    if (isReadOnly) return
    if (!childId) {
      showToast('Missing child identifier. Unable to save.', 'error')
      return
    }

    setSaving(true)
    try {
      const vaccine = kenyaEPISchedule.find(v => v.id === immunizationForm.vaccineId)
      if (!vaccine) {
        showToast('Please select a valid vaccine.', 'error')
        return
      }

      const payload = {
        childId,
        vaccineId: vaccine.id,
        vaccineName: vaccine.name,
        dose: vaccine.dose,
        dateGiven: immunizationForm.dateGiven,
        dateGivenTimestamp: serverTimestamp(),
        administeredBy: immunizationForm.administeredBy.trim() || null,
        remarks: immunizationForm.remarks.trim() || null,
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null
      }

      const immCollection = collection(db, 'children', childId, 'immunizationRecords')
      await addDoc(immCollection, payload)
      showToast('Immunization record saved successfully.')
      resetImmunizationForm()
      await loadRecords()
    } catch (error) {
      console.error('Error saving immunization:', error)
      showToast('Failed to save immunization record. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveHIV = async (e) => {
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
        exposureStatus: hivForm.exposureStatus,
        motherOnART: hivForm.motherOnART,
        infantProphylaxisType: hivForm.infantProphylaxisType.trim() || null,
        pcr1Date: hivForm.pcr1Date || null,
        pcr1Result: hivForm.pcr1Result || null,
        pcr2Date: hivForm.pcr2Date || null,
        pcr2Result: hivForm.pcr2Result || null,
        rapidTestDate: hivForm.rapidTestDate || null,
        rapidTestResult: hivForm.rapidTestResult || null,
        finalHIVStatus: hivForm.finalHIVStatus.trim() || null,
        counselingProvided: hivForm.counselingProvided,
        referralInfo: hivForm.referralInfo.trim() || null,
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null
      }

      const hivCollection = collection(db, 'children', childId, 'hivFollowUp')
      await addDoc(hivCollection, payload)
      showToast('HIV follow-up record saved successfully.')
      setHivForm({
        exposureStatus: '',
        motherOnART: false,
        infantProphylaxisType: '',
        pcr1Date: '',
        pcr1Result: '',
        pcr2Date: '',
        pcr2Result: '',
        rapidTestDate: '',
        rapidTestResult: '',
        finalHIVStatus: '',
        counselingProvided: false,
        referralInfo: ''
      })
      setShowHIVForm(false)
      await loadRecords()
    } catch (error) {
      console.error('Error saving HIV follow-up:', error)
      showToast('Failed to save HIV follow-up record. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleVitaminADewormingToggle = async (month, type) => {
    if (isReadOnly) return
    // This would save to a collection or update state
    // For now, we'll just update local state
    setVitaminADewormingForm(prev => ({
      ...prev,
      [`${type}_${month}`]: !prev[`${type}_${month}`]
    }))
    showToast(`${type === 'vitaminA' ? 'Vitamin A' : 'Deworming'} for ${month} months recorded.`)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'given':
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"><CheckCircle2 size={12} /> Given</span>
      case 'due_soon':
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700"><AlertTriangle size={12} /> Due Soon</span>
      case 'overdue':
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700"><AlertCircle size={12} /> Overdue</span>
      default:
        return <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">Due</span>
    }
  }

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Immunization Progress</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Track vaccine completion and upcoming doses</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-gray-500">Completed</p>
              <p className="text-2xl font-bold text-green-600">{progress.given}/{progress.total}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500">Due</p>
              <p className="text-2xl font-bold text-amber-600">{progress.due}</p>
            </div>
            {progress.overdue > 0 && (
              <div className="text-center">
                <p className="text-xs text-gray-500">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{progress.overdue}</p>
              </div>
            )}
          </div>
        </div>
        <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              progress.percentage >= 80 ? 'bg-green-500' : progress.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'
            }`}
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
        <p className="text-sm text-gray-600">{progress.percentage}% of vaccines completed</p>
      </div>

      {/* HIV Alert */}
      {hivAlert && (
        <div className="soft-card p-4 bg-red-50 border-red-200 border-l-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <p className="text-sm font-semibold text-red-800">{hivAlert}</p>
          </div>
        </div>
      )}

      {/* Immunization Schedule */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpanded(prev => ({ ...prev, immunization: !prev.immunization }))}
            className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100"
          >
            <Syringe size={24} />
            Immunization Schedule
            {expanded.immunization ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          {!isReadOnly && (
            <button
              onClick={() => setShowImmunizationForm(!showImmunizationForm)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={18} />
              Add Record
            </button>
          )}
        </div>

        {expanded.immunization && (
          <>
            {showImmunizationForm && (
              <form onSubmit={handleSaveImmunization} className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Vaccine</span>
                    <select
                      value={immunizationForm.vaccineId}
                      onChange={(e) => setImmunizationForm(prev => ({ ...prev, vaccineId: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    >
                      <option value="">Select vaccine</option>
                      {kenyaEPISchedule.map(v => (
                        <option key={v.id} value={v.id}>{v.name} - {v.description}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Date Given</span>
                    <input
                      type="date"
                      value={immunizationForm.dateGiven}
                      onChange={(e) => setImmunizationForm(prev => ({ ...prev, dateGiven: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Administered By</span>
                    <input
                      type="text"
                      value={immunizationForm.administeredBy}
                      onChange={(e) => setImmunizationForm(prev => ({ ...prev, administeredBy: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="e.g., Nurse Mary"
                    />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Remarks</span>
                    <textarea
                      value={immunizationForm.remarks}
                      onChange={(e) => setImmunizationForm(prev => ({ ...prev, remarks: e.target.value }))}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="Any observations or notes..."
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetImmunizationForm}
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

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Vaccine</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Dose</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Due Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Date Given</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Administered By</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {vaccineStatuses.map((vaccine) => (
                    <tr key={vaccine.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{vaccine.name}</p>
                          <p className="text-xs text-gray-500">{vaccine.description}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{vaccine.dose}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {vaccine.dueDate ? (
                          <div className="flex items-center gap-1">
                            <Calendar size={14} />
                            {vaccine.dueDate}
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {vaccine.dateGiven || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {vaccine.record?.administeredBy || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {getStatusBadge(vaccine.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* HIV Follow-Up */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpanded(prev => ({ ...prev, hiv: !prev.hiv }))}
            className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100"
          >
            <AlertCircle size={24} />
            HIV Follow-Up
            {expanded.hiv ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          {!isReadOnly && (
            <button
              onClick={() => setShowHIVForm(!showHIVForm)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={18} />
              Add Record
            </button>
          )}
        </div>

        {expanded.hiv && (
          <>
            {showHIVForm && (
              <form onSubmit={handleSaveHIV} className="bg-gray-50 rounded-lg p-4 space-y-4 border border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">HIV Exposure Status</span>
                    <select
                      value={hivForm.exposureStatus}
                      onChange={(e) => setHivForm(prev => ({ ...prev, exposureStatus: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      required
                    >
                      <option value="">Select status</option>
                      <option value="exposed">HIV Exposed</option>
                      <option value="not_exposed">Not HIV Exposed</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </label>
                  <label className="block flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      checked={hivForm.motherOnART}
                      onChange={(e) => setHivForm(prev => ({ ...prev, motherOnART: e.target.checked }))}
                      className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                    />
                    <span className="text-sm font-medium text-gray-700">Mother on ART?</span>
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Infant Prophylaxis Type</span>
                    <input
                      type="text"
                      value={hivForm.infantProphylaxisType}
                      onChange={(e) => setHivForm(prev => ({ ...prev, infantProphylaxisType: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="e.g., NVP for 6 weeks"
                    />
                  </label>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">PCR 1 @ 6 weeks</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Date Done</span>
                      <input
                        type="date"
                        value={hivForm.pcr1Date}
                        onChange={(e) => setHivForm(prev => ({ ...prev, pcr1Date: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Result</span>
                      <select
                        value={hivForm.pcr1Result}
                        onChange={(e) => setHivForm(prev => ({ ...prev, pcr1Result: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      >
                        <option value="">Select result</option>
                        <option value="+">Positive (+)</option>
                        <option value="-">Negative (-)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">PCR 2 @ 9 months</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Date Done</span>
                      <input
                        type="date"
                        value={hivForm.pcr2Date}
                        onChange={(e) => setHivForm(prev => ({ ...prev, pcr2Date: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Result</span>
                      <select
                        value={hivForm.pcr2Result}
                        onChange={(e) => setHivForm(prev => ({ ...prev, pcr2Result: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      >
                        <option value="">Select result</option>
                        <option value="+">Positive (+)</option>
                        <option value="-">Negative (-)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">Rapid Test @ 18 months</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Date Done</span>
                      <input
                        type="date"
                        value={hivForm.rapidTestDate}
                        onChange={(e) => setHivForm(prev => ({ ...prev, rapidTestDate: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Result</span>
                      <select
                        value={hivForm.rapidTestResult}
                        onChange={(e) => setHivForm(prev => ({ ...prev, rapidTestResult: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      >
                        <option value="">Select result</option>
                        <option value="+">Positive (+)</option>
                        <option value="-">Negative (-)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700">Final HIV Status</span>
                    <input
                      type="text"
                      value={hivForm.finalHIVStatus}
                      onChange={(e) => setHivForm(prev => ({ ...prev, finalHIVStatus: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="e.g., Negative, confirmed"
                    />
                  </label>
                  <label className="block flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      checked={hivForm.counselingProvided}
                      onChange={(e) => setHivForm(prev => ({ ...prev, counselingProvided: e.target.checked }))}
                      className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                    />
                    <span className="text-sm font-medium text-gray-700">Counseling Provided</span>
                  </label>
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-gray-700">Referral Info (Optional)</span>
                    <input
                      type="text"
                      value={hivForm.referralInfo}
                      onChange={(e) => setHivForm(prev => ({ ...prev, referralInfo: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                      placeholder="e.g., Referred to Thika Level 5 Hospital ART Clinic"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowHIVForm(false)
                      setHivForm({
                        exposureStatus: '',
                        motherOnART: false,
                        infantProphylaxisType: '',
                        pcr1Date: '',
                        pcr1Result: '',
                        pcr2Date: '',
                        pcr2Result: '',
                        rapidTestDate: '',
                        rapidTestResult: '',
                        finalHIVStatus: '',
                        counselingProvided: false,
                        referralInfo: ''
                      })
                    }}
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

            {/* HIV Records Display */}
            {hivFollowUpRecords.length > 0 && (
              <div className="space-y-4">
                {hivFollowUpRecords.map((record, idx) => (
                  <div key={record.id || idx} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium text-gray-700">Exposure Status:</p>
                        <p className="text-gray-900">{record.exposureStatus || '—'}</p>
                      </div>
                      <div>
                        <p className="font-medium text-gray-700">Mother on ART:</p>
                        <p className="text-gray-900">{record.motherOnART ? 'Yes' : 'No'}</p>
                      </div>
                      {record.pcr1Date && (
                        <>
                          <div>
                            <p className="font-medium text-gray-700">PCR 1:</p>
                            <p className="text-gray-900">{formatDate(record.pcr1Date)} - {record.pcr1Result || '—'}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-700">PCR 2:</p>
                            <p className="text-gray-900">{formatDate(record.pcr2Date) || '—'} - {record.pcr2Result || '—'}</p>
                          </div>
                          <div>
                            <p className="font-medium text-gray-700">Rapid Test:</p>
                            <p className="text-gray-900">{formatDate(record.rapidTestDate) || '—'} - {record.rapidTestResult || '—'}</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Vitamin A & Deworming */}
      <div className="soft-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpanded(prev => ({ ...prev, vitamins: !prev.vitamins }))}
            className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100"
          >
            <CheckCircle2 size={24} />
            Vitamin A & Deworming (6-60 months)
            {expanded.vitamins ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>

        {expanded.vitamins && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">Age (months)</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-700">Vitamin A</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-700">Deworming</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {vitaminADewormingSchedule.map((item) => (
                  <tr key={item.month} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.month} months</td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={vitaminADewormingForm[`vitaminA_${item.month}`] || false}
                        onChange={() => handleVitaminADewormingToggle(item.month, 'vitaminA')}
                        disabled={isReadOnly || (currentAgeMonths !== null && item.month > currentAgeMonths)}
                        className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={vitaminADewormingForm[`deworming_${item.month}`] || false}
                        onChange={() => handleVitaminADewormingToggle(item.month, 'deworming')}
                        disabled={isReadOnly || (currentAgeMonths !== null && item.month > currentAgeMonths)}
                        className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, visible: false }))}
      />
    </div>
  )
}

