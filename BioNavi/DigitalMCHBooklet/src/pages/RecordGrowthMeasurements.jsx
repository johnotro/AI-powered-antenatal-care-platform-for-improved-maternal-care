import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import {
  Baby,
  Calendar,
  ClipboardList,
  Info,
  Loader2,
  Stethoscope,
  Syringe,
  TrendingUp,
  Weight,
} from 'lucide-react'
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { motion } from 'framer-motion'
import Header from '../components/Header'
import Footer from '../components/Footer'
import Toast from '../components/Toast'
import { db } from '../config/firebase'
import { useMockAuth } from '../context/MockAuthContext'

const inputBase =
  'w-full rounded-xl border border-teal-100 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-200 transition'

const labelBase = 'text-sm font-semibold text-gray-700'

const formatDate = (value) => {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().split('T')[0]
}

const calculateAgeInMonths = (dob, referenceDate) => {
  if (!dob) return ''
  const dobDate = new Date(dob)
  const refDate = new Date(referenceDate)
  if (Number.isNaN(dobDate.getTime()) || Number.isNaN(refDate.getTime())) return ''
  const years = refDate.getFullYear() - dobDate.getFullYear()
  const months = refDate.getMonth() - dobDate.getMonth()
  const total = years * 12 + months - (refDate.getDate() < dobDate.getDate() ? 1 : 0)
  return Math.max(total, 0)
}

const calculateBMI = (weightKg, heightCm) => {
  if (!weightKg || !heightCm) return null
  const heightM = heightCm / 100
  if (!heightM) return null
  return Number((weightKg / (heightM * heightM)).toFixed(1))
}

const badgeClass = (tone) => {
  switch (tone) {
    case 'critical':
      return 'bg-rose-100 text-rose-700 border border-rose-200'
    case 'warning':
      return 'bg-amber-100 text-amber-700 border border-amber-200'
    default:
      return 'bg-teal-100 text-teal-700 border border-teal-200'
  }
}

export default function RecordGrowthMeasurements() {
  const { childId } = useParams()
  const navigate = useNavigate()
  const { user } = useMockAuth()

  const [child, setChild] = useState(null)
  const [loading, setLoading] = useState(true)
  const [recordsLoading, setRecordsLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const today = useMemo(() => formatDate(new Date()), [])

  const [formData, setFormData] = useState({
    dateOfVisit: today,
    ageInMonths: '',
    weightKg: '',
    heightCm: '',
    muacCm: '',
    headCircumferenceCm: '',
    feedingType: 'Exclusive Breastfeeding',
    vitaminA: false,
    vitaminADate: '',
    deworming: false,
    dewormingDate: '',
    ironSupplement: false,
    appetiteNotes: '',
    immunizationUpToDate: true,
    recentIllness: '',
    nextVisitDate: '',
  })

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type })
  }

  useEffect(() => {
    if (!childId) {
      setError('Child identifier is missing.')
      setLoading(false)
      return
    }
    const fetchChild = async () => {
      setLoading(true)
      try {
        const snapshot = await getDoc(doc(db, 'children', childId))
        if (snapshot.exists()) {
          const data = snapshot.data()
          setChild({ id: snapshot.id, ...data })
          const age = calculateAgeInMonths(data.dob || data.profile?.dob, formData.dateOfVisit || today)
          setFormData((prev) => ({ ...prev, ageInMonths: age }))
        } else {
          setError('Child record not found.')
        }
      } catch (err) {
        console.error('Error fetching child data:', err)
        setError('Unable to load child details. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    fetchChild()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId])

  useEffect(() => {
    if (!childId) return
    setRecordsLoading(true)
    const q = query(
      collection(db, 'children', childId, 'growthRecords'),
      orderBy('dateOfVisit', 'asc')
    )
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => {
          const data = docSnap.data()
          return {
            id: docSnap.id,
            ...data,
            dateOfVisit: data.dateOfVisit?.toDate ? data.dateOfVisit.toDate() : new Date(data.dateOfVisit),
            vitaminADate: data.vitaminADate?.toDate ? data.vitaminADate.toDate() : data.vitaminADate,
            dewormingDate: data.dewormingDate?.toDate ? data.dewormingDate.toDate() : data.dewormingDate,
          }
        })
        setRecords(list)
        setRecordsLoading(false)
      },
      (err) => {
        console.error('Error fetching growth records:', err)
        showToast('Unable to fetch growth records.', 'error')
        setRecordsLoading(false)
      }
    )
    return () => unsubscribe()
  }, [childId])

  useEffect(() => {
    if (!child?.dob) return
    const age = calculateAgeInMonths(child.dob, formData.dateOfVisit || today)
    setFormData((prev) => ({ ...prev, ageInMonths: age }))
  }, [child, formData.dateOfVisit, today])

  const bmi = useMemo(() => calculateBMI(parseFloat(formData.weightKg), parseFloat(formData.heightCm)), [
    formData.weightKg,
    formData.heightCm,
  ])

  const bmiAlert = useMemo(() => {
    if (!bmi) return null
    if (bmi < 14) return { tone: 'critical', message: 'BMI indicates underweight — schedule nutrition counseling.' }
    if (bmi > 20) return { tone: 'warning', message: 'BMI suggests possible overweight — monitor diet and activity.' }
    return { tone: 'default', message: 'BMI within expected range.' }
  }, [bmi])

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!childId) {
      showToast('Child ID missing. Unable to save record.', 'error')
      return
    }
    if (!formData.weightKg || !formData.heightCm) {
      showToast('Weight and height are required fields.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'children', childId, 'growthRecords'), {
        ...formData,
        weightKg: parseFloat(formData.weightKg),
        heightCm: parseFloat(formData.heightCm),
        muacCm: formData.muacCm ? parseFloat(formData.muacCm) : null,
        headCircumferenceCm: formData.headCircumferenceCm ? parseFloat(formData.headCircumferenceCm) : null,
        immunizationUpToDate: Boolean(formData.immunizationUpToDate),
        dateOfVisit: new Date(formData.dateOfVisit),
        nextVisitDate: formData.nextVisitDate ? new Date(formData.nextVisitDate) : null,
        vitaminADate: formData.vitaminA && formData.vitaminADate ? new Date(formData.vitaminADate) : null,
        dewormingDate: formData.deworming && formData.dewormingDate ? new Date(formData.dewormingDate) : null,
        ageInMonths: Number(formData.ageInMonths),
        bmi,
        doctorName: user?.profile?.name || user?.profile?.fullName || user?.profile?.doctorName || 'Doctor',
        createdBy: user?.firebaseUser?.uid || user?.motherId || null,
        createdAt: serverTimestamp(),
      })
      showToast('Growth record saved successfully!')
      setFormData((prev) => ({
        ...prev,
        weightKg: '',
        heightCm: '',
        muacCm: '',
        headCircumferenceCm: '',
        vitaminA: false,
        vitaminADate: '',
        deworming: false,
        dewormingDate: '',
        ironSupplement: false,
        appetiteNotes: '',
        immunizationUpToDate: true,
        recentIllness: '',
        nextVisitDate: '',
      }))
    } catch (err) {
      console.error('Error saving growth record:', err)
      showToast('Failed to save growth record. Please try again.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const chartData = useMemo(() => {
    if (!records || records.length === 0) return []
    return records.map((record) => ({
      age: record.ageInMonths,
      weight: record.weightKg || null,
      height: record.heightCm || null,
      bmi: record.bmi || calculateBMI(record.weightKg, record.heightCm) || null,
      date: formatDate(record.dateOfVisit),
    }))
  }, [records])

  const renderTrend = (current, previous) => {
    if (current == null || previous == null) return '—'
    if (current > previous) return '▲'
    if (current < previous) return '▼'
    return '—'
  }

  const recentWeight = records.length > 1 ? records[records.length - 2]?.weightKg : null

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-pink-50">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Record Growth Measurements</h1>
              <p className="text-sm text-gray-600">
                MoH 216 – Child Growth Monitoring | {child?.fullName || 'Baby'}{' '}
                {child?.dob ? `• Born ${formatDate(child.dob)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-medium text-teal-600 transition hover:bg-teal-50"
            >
              <Baby size={16} />
              Back to Child Profile
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-teal-100 bg-white px-6 py-10 text-center text-sm text-gray-500 shadow-sm">
              <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-teal-500" />
              Loading child details…
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-sm text-rose-600 shadow-sm">
              {error}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
              <section className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                <header className="mb-4 flex items-center gap-3 border-b border-teal-100 pb-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-teal-100 text-teal-600">
                    <ClipboardList size={18} />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">Growth Measurement Form</h2>
                    <p className="text-xs text-gray-500">Store anthropometric measurements and nutrition notes</p>
                  </div>
                </header>

                <form className="space-y-5" onSubmit={handleSubmit}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Date of Visit</span>
                      <input
                        type="date"
                        value={formData.dateOfVisit}
                        onChange={(e) => handleChange('dateOfVisit', e.target.value)}
                        className={inputBase}
                        max={today}
                        required
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Age (months)</span>
                      <input
                        value={formData.ageInMonths ?? ''}
                        readOnly
                        className={`${inputBase} bg-gray-50`}
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>
                        Weight (kg) <span className="text-rose-500">*</span>
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={formData.weightKg}
                        onChange={(e) => handleChange('weightKg', e.target.value)}
                        className={inputBase}
                        required
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>
                        Height/Length (cm) <span className="text-rose-500">*</span>
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={formData.heightCm}
                        onChange={(e) => handleChange('heightCm', e.target.value)}
                        className={inputBase}
                        required
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>MUAC (cm)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={formData.muacCm}
                        onChange={(e) => handleChange('muacCm', e.target.value)}
                        className={inputBase}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Head Circumference (cm)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={formData.headCircumferenceCm}
                        onChange={(e) => handleChange('headCircumferenceCm', e.target.value)}
                        className={inputBase}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>BMI (auto)</span>
                      <input value={bmi ?? ''} readOnly className={`${inputBase} bg-gray-50`} />
                    </label>
                  </div>

                  {bmiAlert ? (
                    <div className={`rounded-xl px-4 py-3 text-sm ${badgeClass(bmiAlert.tone)}`}>
                      <div className="flex items-center gap-2">
                        <Info size={16} />
                        <span>{bmiAlert.message}</span>
                      </div>
                    </div>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Feeding Type</span>
                      <select
                        value={formData.feedingType}
                        onChange={(e) => handleChange('feedingType', e.target.value)}
                        className={inputBase}
                      >
                        <option value="Exclusive Breastfeeding">Exclusive Breastfeeding</option>
                        <option value="Mixed Feeding">Mixed Feeding</option>
                        <option value="Complementary Feeding">Complementary Feeding</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Immunization Up-to-Date</span>
                      <select
                        value={formData.immunizationUpToDate ? 'yes' : 'no'}
                        onChange={(e) => handleChange('immunizationUpToDate', e.target.value === 'yes')}
                        className={inputBase}
                      >
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3">
                      <span className={labelBase}>Vitamin A Given</span>
                      <div className="mt-2 flex items-center gap-3">
                        <label className="inline-flex items-center gap-2 text-sm text-teal-700">
                          <input
                            type="checkbox"
                            checked={formData.vitaminA}
                            onChange={(e) => handleChange('vitaminA', e.target.checked)}
                            className="h-4 w-4 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
                          />
                          Administered
                        </label>
                        {formData.vitaminA ? (
                          <input
                            type="date"
                            value={formData.vitaminADate}
                            onChange={(e) => handleChange('vitaminADate', e.target.value)}
                            className={inputBase}
                          />
                        ) : null}
                      </div>
                    </label>
                    <label className="flex flex-col gap-1 rounded-xl border border-pink-100 bg-pink-50 px-4 py-3">
                      <span className={labelBase}>Deworming</span>
                      <div className="mt-2 flex items-center gap-3">
                        <label className="inline-flex items-center gap-2 text-sm text-pink-700">
                          <input
                            type="checkbox"
                            checked={formData.deworming}
                            onChange={(e) => handleChange('deworming', e.target.checked)}
                            className="h-4 w-4 rounded border-pink-400 text-pink-600 focus:ring-pink-500"
                          />
                          Given
                        </label>
                        {formData.deworming ? (
                          <input
                            type="date"
                            value={formData.dewormingDate}
                            onChange={(e) => handleChange('dewormingDate', e.target.value)}
                            className={inputBase}
                          />
                        ) : null}
                      </div>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.ironSupplement}
                        onChange={(e) => handleChange('ironSupplement', e.target.checked)}
                        className="h-4 w-4 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
                      />
                      <span className={labelBase}>Iron Supplementation</span>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className={labelBase}>Next Visit Date</span>
                      <input
                        type="date"
                        value={formData.nextVisitDate}
                        onChange={(e) => handleChange('nextVisitDate', e.target.value)}
                        className={inputBase}
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className={labelBase}>Appetite / Feeding Notes</span>
                    <textarea
                      rows={3}
                      value={formData.appetiteNotes}
                      onChange={(e) => handleChange('appetiteNotes', e.target.value)}
                      className={`${inputBase} resize-none`}
                      placeholder="Child feeding well, no feeding difficulties observed…"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className={labelBase}>Recent Illness / Hospital visits</span>
                    <textarea
                      rows={3}
                      value={formData.recentIllness}
                      onChange={(e) => handleChange('recentIllness', e.target.value)}
                      className={`${inputBase} resize-none`}
                      placeholder="e.g., Fever two weeks ago, treated at clinic…"
                    />
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-gray-500">
                      <p>
                        <span className="font-semibold">Doctor:</span>{' '}
                        {user?.profile?.name || user?.profile?.fullName || '—'}
                      </p>
                      <p>
                        <span className="font-semibold">Child:</span> {child?.fullName || child?.profile?.name || 'Baby'}
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-pink-700 transition disabled:cursor-not-allowed disabled:bg-pink-300"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Stethoscope size={16} />}
                      {submitting ? 'Saving…' : 'Save Growth Record'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="space-y-6">
                <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-pink-100 text-teal-600">
                        <TrendingUp size={16} />
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-gray-800">Growth Trends</h3>
                        <p className="text-xs text-gray-500">Weight and height progression by age</p>
                      </div>
                    </div>
                  </div>
                  <div className="h-64 w-full">
                    {recordsLoading ? (
                      <div className="flex h-full items-center justify-center text-sm text-gray-500">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-500" />
                        Loading chart…
                      </div>
                    ) : chartData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-gray-500">
                        No growth records yet.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="age" label={{ value: 'Age (months)', position: 'insideBottom', dy: 12 }} />
                          <YAxis yAxisId="left" label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }} />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            label={{ value: 'Height (cm)', angle: 90, position: 'insideRight' }}
                          />
                          <Tooltip />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="weight"
                            name="Weight (kg)"
                            stroke="#0f766e"
                            strokeWidth={2}
                            dot
                            activeDot={{ r: 6 }}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="height"
                            name="Height (cm)"
                            stroke="#f43f5e"
                            strokeWidth={2}
                            dot
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-pink-100 text-teal-600">
                      <Weight size={16} />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-gray-800">Growth Records</h3>
                      <p className="text-xs text-gray-500">Historical anthropometric measurements</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-left text-sm text-gray-700">
                      <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="px-3 py-2">Visit Date</th>
                          <th className="px-3 py-2">Age (mo)</th>
                          <th className="px-3 py-2">Weight (kg)</th>
                          <th className="px-3 py-2">Height (cm)</th>
                          <th className="px-3 py-2">MUAC (cm)</th>
                          <th className="px-3 py-2">BMI</th>
                          <th className="px-3 py-2">Trend</th>
                          <th className="px-3 py-2">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-sm">
                        {records.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-3 py-6 text-center text-xs text-gray-500">
                              No growth records saved yet.
                            </td>
                          </tr>
                        ) : (
                          records.map((record, index) => (
                            <tr key={record.id} className="hover:bg-gray-50">
                              <td className="px-3 py-3 text-gray-700">{formatDate(record.dateOfVisit)}</td>
                              <td className="px-3 py-3 text-gray-700">{record.ageInMonths ?? '—'}</td>
                              <td className="px-3 py-3 text-gray-700">{record.weightKg ?? '—'}</td>
                              <td className="px-3 py-3 text-gray-700">{record.heightCm ?? '—'}</td>
                              <td className="px-3 py-3 text-gray-700">{record.muacCm ?? '—'}</td>
                              <td className="px-3 py-3 text-gray-700">
                                {record.bmi ?? calculateBMI(record.weightKg, record.heightCm) ?? '—'}
                              </td>
                              <td className="px-3 py-3 text-gray-700 text-base">
                                {renderTrend(record.weightKg, index > 0 ? records[index - 1]?.weightKg : recentWeight)}
                              </td>
                              <td className="px-3 py-3 text-gray-600">
                                {record.appetiteNotes?.slice(0, 40) || '—'}
                                {record.appetiteNotes && record.appetiteNotes.length > 40 ? '…' : ''}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          )}
        </motion.div>
      </main>
      <Footer />

      {toast.visible ? (
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type === 'error' ? 'error' : 'success'}
          onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
        />
      ) : null}
    </div>
  )
}




