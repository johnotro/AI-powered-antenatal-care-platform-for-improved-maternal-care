import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { doc, getDoc } from 'firebase/firestore'
import {
  Baby,
  Hospital,
  Syringe,
  HeartPulse,
  CalendarIcon,
  Weight,
  MapPin,
  Stethoscope,
  AlertTriangle,
  Download,
  PenSquare,
  RefreshCcw,
  Bot,
  CalendarClock,
} from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { db } from '../config/firebase'
import { useUser } from '../context/UserContext'

const cn = (...classes) => classes.filter(Boolean).join(' ')

const Card = ({ className, children }) => (
  <div className={cn('rounded-2xl bg-white shadow-sm border border-gray-100', className)}>
    {children}
  </div>
)

const CardHeader = ({ title, icon: Icon, className, actions }) => (
  <div className={cn('flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4', className)}>
    <div className="flex items-center gap-3">
      {Icon ? (
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-teal-100 text-teal-600">
          <Icon size={20} />
        </span>
      ) : null}
      <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
    </div>
    {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
  </div>
)

const CardContent = ({ className, children }) => (
  <div className={cn('px-6 py-5 space-y-4', className)}>{children}</div>
)

const InfoRow = ({ label, value, icon: Icon }) => (
  <div className="flex items-start gap-3">
    {Icon ? (
      <span className="mt-1 text-teal-600">
        <Icon size={16} />
      </span>
    ) : null}
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-gray-800">{value ?? '—'}</p>
    </div>
  </div>
)

const Pill = ({ status, label, color = 'teal' }) => {
  const palette =
    color === 'pink'
      ? ['bg-pink-100 text-pink-700', 'bg-pink-500']
      : ['bg-teal-100 text-teal-700', 'bg-teal-500']
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold',
        status ? palette[0] : 'bg-gray-100 text-gray-600'
      )}
    >
      <span
        className={cn(
          'h-2 w-2 rounded-full',
          status ? palette[1] : 'bg-gray-400'
        )}
      />
      {label}
    </span>
  )
}

const AlertBanner = ({ tone = 'warning', message }) => {
  const palette =
    tone === 'critical'
      ? ['bg-rose-50 border-rose-200 text-rose-700']
      : ['bg-amber-50 border-amber-200 text-amber-700']
  return (
    <div className={cn('rounded-xl border px-4 py-3 text-sm flex items-start gap-3', ...palette)}>
      <AlertTriangle size={18} className="mt-0.5" />
      <p>{message}</p>
    </div>
  )
}

const Skeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-36 rounded-2xl bg-white shadow-sm border border-gray-100" />
    <div className="grid gap-4 md:grid-cols-2">
      <div className="h-64 rounded-2xl bg-white shadow-sm border border-gray-100" />
      <div className="h-64 rounded-2xl bg-white shadow-sm border border-gray-100" />
      <div className="h-40 rounded-2xl bg-white shadow-sm border border-gray-100" />
      <div className="h-40 rounded-2xl bg-white shadow-sm border border-gray-100" />
    </div>
  </div>
)

const calculateAge = (dobString) => {
  if (!dobString) return 'Age unknown'
  const dob = new Date(dobString)
  if (Number.isNaN(dob.getTime())) return 'Age unknown'
  const now = new Date()
  const diffMs = now - dob
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''}`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${diffDays / 7 >= 2 ? 's' : ''}`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} month${diffDays / 30 >= 2 ? 's' : ''}`
  const years = Math.floor(diffDays / 365)
  const months = Math.floor((diffDays % 365) / 30)
  return `${years} yr${years > 1 ? 's' : ''}${months > 0 ? ` ${months} mo` : ''}`
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
}

const computeAIBirthSummary = (child) => {
  if (!child) return ''
  const notes = []
  const name = child.fullName || 'This baby'
  if (child.deliveryMode) {
    notes.push(`${name} was born via ${child.deliveryMode.toLowerCase()} delivery`)
  }
  if (child.gestationAge) {
    notes.push(`at ${child.gestationAge} weeks ${child.gestationAge >= 37 ? '(full-term)' : ''}`)
  }
  if (child.birthWeight) {
    if (child.birthWeight < 2.5) {
      notes.push('with a low birth weight—close follow-up is recommended')
    } else {
      notes.push(`with a healthy birth weight of ${child.birthWeight} kg`)
    }
  }
  const essentialCareFlags = [
    { label: 'Vitamin K', value: child.vitaminK },
    { label: 'Eye care', value: child.eyeCare },
    { label: 'Cord care', value: child.cordCare },
  ]
  const missingCare = essentialCareFlags.filter((item) => item.value === false).map((item) => item.label)
  if (missingCare.length === 0) {
    notes.push('All essential newborn care interventions were completed.')
  } else {
    notes.push(`${missingCare.join(', ')} not documented—please confirm at the next visit.`)
  }
  return notes.join('. ') || 'Birth summary is not available.'
}

const defaultVaccines = [
  { key: 'bcg', label: 'BCG' },
  { key: 'opv0', label: 'OPV 0' },
  { key: 'hepB', label: 'Hepatitis B' },
]

export default function ChildProfile() {
  const { childId } = useParams()
  const navigate = useNavigate()
  const { role } = useUser()
  const [child, setChild] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchChild = async () => {
    if (!childId) {
      setError('Missing child identifier.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const snapshot = await getDoc(doc(db, 'children', childId))
      if (!snapshot.exists()) {
        setError('No child record found for this ID.')
        setChild(null)
      } else {
        setChild({ id: snapshot.id, ...snapshot.data() })
      }
    } catch (err) {
      console.error('Error fetching child profile:', err)
      setError('Unable to load child profile. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchChild()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId])

  const alerts = useMemo(() => {
    if (!child) return []
    const list = []
    if (child.birthWeight && child.birthWeight < 2.5) {
      list.push({
        tone: 'critical',
        message: 'Low birth weight detected — schedule close follow-up and monitor weight gain weekly.',
      })
    }
    const essentialCareFlags = [
      { label: 'Vitamin K', value: child.vitaminK },
      { label: 'Eye care', value: child.eyeCare },
      { label: 'Cord care', value: child.cordCare },
    ]
    const missing = essentialCareFlags.filter((item) => item.value === false)
    if (missing.length > 0) {
      list.push({
        tone: 'warning',
        message: `Essential newborn care pending: ${missing.map((item) => item.label).join(', ')}.`,
      })
    }
    return list
  }, [child])

  const aiSummary = useMemo(() => computeAIBirthSummary(child), [child])

  const vaccineStatus = useMemo(() => {
    const birthVaccines = child?.birthVaccines || {}
    return defaultVaccines.map((item) => ({
      ...item,
      done: Boolean(birthVaccines[item.key]),
    }))
  }, [child])

  const nextVisitInfo = useMemo(() => {
    if (!child?.nextVisitDate && !child?.nextVisitFacility) return null
    return {
      date: formatDate(child.nextVisitDate),
      facility: child.nextVisitFacility || 'Designated facility',
      notes: child.nextVisitNotes || 'Ensure routine newborn assessment and weight check.',
    }
  }, [child])

  const createdAt = useMemo(() => {
    if (!child?.createdAt) return null
    if (child.createdAt.toDate) return child.createdAt.toDate()
    return new Date(child.createdAt)
  }, [child])

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-pink-50">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-medium text-teal-600 transition hover:bg-teal-50"
            >
              <RefreshCcw size={16} />
              Back
            </button>
            {role === 'doctor' ? (
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-pink-700 transition"
              >
                <PenSquare size={16} />
                Edit Details
              </button>
            ) : null}
          </div>

          {loading ? (
            <Skeleton />
          ) : error ? (
            <Card className="px-6 py-8 text-center space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">We hit a snag</h2>
              <p className="text-sm text-gray-600">{error}</p>
              <button
                type="button"
                onClick={fetchChild}
                className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-teal-700 transition"
              >
                <RefreshCcw size={16} />
                Try Again
              </button>
            </Card>
          ) : !child ? (
            <Card className="px-6 py-8 text-center">
              <h2 className="text-xl font-semibold text-gray-800">Child record not found</h2>
              <p className="text-sm text-gray-600">
                We couldn&apos;t locate this child ID. Please verify the record number or contact the clinic.
              </p>
            </Card>
          ) : (
            <>
              <Card className="bg-gradient-to-r from-blue-50 via-white to-pink-50">
                <div className="flex flex-col gap-6 px-6 py-6 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-teal-200 text-2xl font-semibold text-teal-700 shadow-inner">
                        {(child.fullName || child.profile?.name || 'Baby')[0]}
                      </div>
                      <span className="absolute -bottom-1 -right-1 inline-flex items-center justify-center rounded-full bg-white p-1 text-teal-600 shadow">
                        <Baby size={16} />
                      </span>
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        {child.fullName || child.profile?.name || 'Baby'}
                      </h1>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-700 shadow">
                          <CalendarIcon size={14} />
                          {formatDate(child.dob || child.profile?.dob)} • {calculateAge(child.dob || child.profile?.dob)}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-pink-600 shadow">
                          ID: {child.id}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:block rounded-2xl border border-white bg-white/80 p-3 shadow-sm">
                      <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-teal-100 to-pink-100 text-xs font-semibold text-teal-700">
                        {child.id}
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-teal-600 shadow hover:bg-teal-50 transition"
                      >
                        <Download size={16} />
                        Download QR
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-medium text-teal-600 shadow hover:bg-teal-50 transition"
                      >
                        <CalendarClock size={16} />
                        Schedule Visit
                      </button>
                    </div>
                  </div>
                </div>
              </Card>

              {alerts.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {alerts.map((alert, index) => (
                    <AlertBanner key={index} tone={alert.tone} message={alert.message} />
                  ))}
                </div>
              ) : null}

              <div className="grid gap-6 lg:grid-cols-[2fr,1.2fr]">
                <Card className="shadow-md border-none">
                  <CardHeader
                    icon={Baby}
                    title="Personal Overview"
                    className="bg-gradient-to-r from-white via-pink-50 to-teal-50"
                    actions={
                      <span className="text-xs uppercase tracking-wide text-gray-500">
                        Updated {createdAt ? formatDate(createdAt) : 'Recently'}
                      </span>
                    }
                  />
                  <CardContent>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <InfoRow label="Gender" value={child.gender || child.profile?.gender || '—'} icon={Baby} />
                      <InfoRow
                        label="Mother"
                        value={child.motherName || child.profile?.motherName || 'Not linked'}
                        icon={HeartPulse}
                      />
                      <InfoRow label="Doctor" value={child.doctorName || 'Not set'} icon={Stethoscope} />
                      <InfoRow
                        label="Birth Weight"
                        value={child.birthWeight ? `${child.birthWeight} kg` : '—'}
                        icon={Weight}
                      />
                      <InfoRow
                        label="Current Weight"
                        value={child.currentWeight ? `${child.currentWeight} kg` : 'Pending'}
                        icon={Weight}
                      />
                      <InfoRow
                        label="Delivery Facility"
                        value={child.placeOfBirth || child.profile?.placeOfBirth || '—'}
                        icon={Hospital}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-md border-none">
                  <CardHeader
                    icon={Hospital}
                    title="Birth & Delivery"
                    className="bg-gradient-to-r from-white via-blue-50 to-pink-50"
                  />
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 text-sm">
                      <div className="flex items-center justify-between rounded-xl bg-teal-50 px-4 py-3 text-teal-700">
                        <div>
                          <p className="text-xs uppercase tracking-wide">Delivery Mode</p>
                          <p className="text-sm font-semibold">{child.deliveryMode || 'Not recorded'}</p>
                        </div>
                        <HeartPulse size={20} />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <InfoRow label="Gestational Age" value={child.gestationAge ? `${child.gestationAge} weeks` : '—'} icon={CalendarIcon} />
                        <InfoRow
                          label="Resuscitation"
                          value={child.resuscitation ?? 'Not documented'}
                          icon={HeartPulse}
                        />
                      </div>
                      <div className="space-y-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                        <p className="text-xs uppercase tracking-wide text-gray-500">Apgar Scores</p>
                        <div className="flex flex-wrap gap-2 text-sm font-semibold text-gray-700">
                          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 shadow">
                            1 min: {child.apgarScore?.['1min'] ?? '—'}
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 shadow">
                            5 min: {child.apgarScore?.['5min'] ?? '—'}
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 shadow">
                            10 min: {child.apgarScore?.['10min'] ?? '—'}
                          </span>
                        </div>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <Pill label="Vitamin K" status={child.vitaminK} />
                        <Pill label="Eye Care" status={child.eyeCare} />
                        <Pill label="Cord Care" status={child.cordCare} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-[1.4fr,1fr]">
                <Card className="shadow-md border-none">
                  <CardHeader
                    icon={Syringe}
                    title="Birth Vaccines"
                    className="bg-gradient-to-r from-white via-teal-50 to-teal-100"
                  />
                  <CardContent className="space-y-3">
                    <p className="text-sm text-gray-600">
                      Every newborn should receive the following vaccines within the first 24 hours of life.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {vaccineStatus.map((item) => (
                        <span
                          key={item.key}
                          className={cn(
                            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition',
                            item.done
                              ? 'bg-teal-600 text-white shadow-teal-200'
                              : 'bg-gray-100 text-gray-600'
                          )}
                        >
                          <Syringe size={14} />
                          {item.label}
                          <span
                            className={cn(
                              'ml-2 inline-flex h-2 w-2 rounded-full',
                              item.done ? 'bg-white' : 'bg-gray-400'
                            )}
                          />
                          {item.done ? 'Done' : 'Pending'}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-md border-none">
                  <CardHeader
                    icon={Bot}
                    title="Mama AI Insight"
                    className="bg-gradient-to-r from-white via-purple-50 to-pink-50"
                  />
                  <CardContent className="space-y-3">
                    <p className="text-sm text-gray-700 leading-relaxed">{aiSummary}</p>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-teal-600 shadow hover:bg-teal-50 transition"
                    >
                      Ask Mama AI
                    </button>
                  </CardContent>
                </Card>
              </div>

              {nextVisitInfo ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-5 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <CalendarClock className="mt-1 text-amber-600" size={18} />
                    <div>
                      <p className="text-sm font-semibold text-amber-800">Next Visit Reminder</p>
                      <p className="text-sm text-amber-700">
                        Scheduled on <span className="font-semibold">{nextVisitInfo.date}</span> at{' '}
                        <span className="font-semibold">{nextVisitInfo.facility}</span>.
                      </p>
                      <p className="mt-1 text-xs text-amber-700">{nextVisitInfo.notes}</p>
                    </div>
                  </div>
                </motion.div>
              ) : null}

              <Card className="shadow-md border-none">
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-gray-600">
                    <p>
                      <span className="font-semibold text-gray-800">Recorded by:</span>{' '}
                      {child.doctorName || '—'}
                    </p>
                    <p>
                      <span className="font-semibold text-gray-800">Timestamp:</span>{' '}
                      {createdAt ? formatDate(createdAt) : '—'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-medium text-teal-600 shadow hover:bg-teal-50 transition"
                      onClick={handleExport}
                    >
                      <Download size={16} />
                      Download Birth Summary
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-pink-700 transition"
                    >
                      <Bot size={16} />
                      Ask Mama AI
                    </button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </motion.div>
      </main>
      <Footer />
    </div>
  )
}

