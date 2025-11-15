import { useCallback, useEffect, useMemo, useState } from 'react'
import { collection, addDoc, getDocs, orderBy, query, serverTimestamp, Timestamp, onSnapshot } from 'firebase/firestore'
import { Info, ChevronDown, ChevronUp, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { db } from '../config/firebase'
import { useMockAuth } from '../context/MockAuthContext'
import Toast from './Toast'

const milestoneCategories = [
  {
    id: 'physical',
    label: 'Physical Development',
    accent: 'border-l-4 border-[#10B981]',
    badgeColor: 'bg-green-100 text-green-700',
    milestones: [
      { id: 'headControl', label: 'Holds head steady', typicalAge: 'By 3 months' },
      { id: 'rollsOver', label: 'Rolls over both ways', typicalAge: 'By 6 months' },
      { id: 'sitsWithoutSupport', label: 'Sits without support', typicalAge: 'By 7-9 months' },
      { id: 'crawls', label: 'Crawls on hands and knees', typicalAge: 'By 9 months' },
      { id: 'walksWithSupport', label: 'Walks holding on to furniture', typicalAge: 'By 12 months' },
      { id: 'walksAlone', label: 'Takes independent steps', typicalAge: 'By 15 months' }
    ]
  },
  {
    id: 'social',
    label: 'Social & Emotional',
    accent: 'border-l-4 border-[#F97316]',
    badgeColor: 'bg-orange-100 text-orange-700',
    milestones: [
      { id: 'smiles', label: 'Smiles responsively', typicalAge: 'By 2 months' },
      { id: 'recognisesCaregivers', label: 'Recognises familiar faces', typicalAge: 'By 4 months' },
      { id: 'strangerAnxiety', label: 'Shows stranger anxiety', typicalAge: 'By 8 months' },
      { id: 'playsGames', label: 'Enjoys peek-a-boo', typicalAge: 'By 9 months' },
      { id: 'wavesBye', label: 'Waves bye-bye or claps', typicalAge: 'By 12 months' }
    ]
  },
  {
    id: 'language',
    label: 'Language & Communication',
    accent: 'border-l-4 border-[#6366F1]',
    badgeColor: 'bg-indigo-100 text-indigo-700',
    milestones: [
      { id: 'coos', label: 'Coos and gurgles', typicalAge: 'By 3 months' },
      { id: 'laughs', label: 'Laughs out loud', typicalAge: 'By 4 months' },
      { id: 'babbles', label: 'Babbles consonant sounds', typicalAge: 'By 6 months' },
      { id: 'respondsName', label: 'Responds to their name', typicalAge: 'By 9 months' },
      { id: 'firstWords', label: 'Says basic words (mama, baba)', typicalAge: 'By 12 months' }
    ]
  },
  {
    id: 'cognitive',
    label: 'Cognitive Development',
    accent: 'border-l-4 border-[#0EA5E9]',
    badgeColor: 'bg-sky-100 text-sky-700',
    milestones: [
      { id: 'tracksObjects', label: 'Tracks moving objects', typicalAge: 'By 3 months' },
      { id: 'handToMouth', label: 'Brings toys to mouth', typicalAge: 'By 5 months' },
      { id: 'objectPermanence', label: 'Looks for hidden objects', typicalAge: 'By 9 months' },
      { id: 'usesObjects', label: 'Uses objects correctly (cup, spoon)', typicalAge: 'By 12 months' },
      { id: 'imitates', label: 'Imitates gestures or sounds', typicalAge: 'By 14 months' }
    ]
  }
]

const hygienePractices = [
  { id: 'boilsWater', label: 'Boils drinking water' },
  { id: 'washesHands', label: 'Washes hands before feeding' },
  { id: 'cleansUtensils', label: 'Uses clean feeding utensils' },
  { id: 'treatsFood', label: 'Stores food safely' }
]

const screeningOptions = [
  { id: 'vision', label: 'Vision Screening' },
  { id: 'hearing', label: 'Hearing Screening' },
  { id: 'dental', label: 'Dental Check' },
  { id: 'disability', label: 'Disability Screening' }
]

const calculateAgeInMonths = (dob, referenceDate = new Date()) => {
  if (!dob) return null

  const dateOfBirth = new Date(dob)
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate)

  if (Number.isNaN(dateOfBirth.getTime()) || Number.isNaN(ref.getTime())) return null

  let months = (ref.getFullYear() - dateOfBirth.getFullYear()) * 12
  months += ref.getMonth() - dateOfBirth.getMonth()

  if (ref.getDate() < dateOfBirth.getDate()) {
    months -= 1
  }

  return Math.max(months, 0)
}

const formatDate = (value) => {
  if (!value) return ''
  if (value instanceof Timestamp) {
    return value.toDate().toISOString().split('T')[0]
  }
  if (value instanceof Date) {
    return value.toISOString().split('T')[0]
  }
  return typeof value === 'string' ? value : ''
}

const createInitialMilestoneState = () => {
  return milestoneCategories.reduce((acc, category) => {
    acc[category.id] = category.milestones.reduce((catAcc, milestone) => {
      catAcc[milestone.id] = { achieved: false, date: '' }
      return catAcc
    }, {})
    return acc
  }, {})
}

const createInitialScreeningState = () => {
  return screeningOptions.reduce((acc, option) => {
    acc[option.id] = { completed: false, result: '' }
    return acc
  }, {})
}

export default function HealthAndDevelopment({
  childId,
  childProfile = {},
  immunizations = [],
  isReadOnly = false
}) {
  const { user } = useMockAuth()
  const [milestoneState, setMilestoneState] = useState(() => createInitialMilestoneState())
  const [feedingState, setFeedingState] = useState({
    feedingType: '',
    mealsPerDay: '',
    appetiteLevel: 'good',
    hygiene: hygienePractices.reduce((acc, item) => ({ ...acc, [item.id]: false }), {})
  })
  const [screeningState, setScreeningState] = useState(() => createInitialScreeningState())
  const [parentConcerns, setParentConcerns] = useState('')
  const [doctorNotes, setDoctorNotes] = useState('')
  const [referral, setReferral] = useState({ made: false, details: '' })
  const [expanded, setExpanded] = useState(() => milestoneCategories.reduce((acc, item) => {
    acc[item.id] = true
    return acc
  }, {}))
  const [records, setRecords] = useState([])
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' })

  const totalMilestones = useMemo(() => {
    return milestoneCategories.reduce((count, category) => count + category.milestones.length, 0)
  }, [])

  const completedMilestones = useMemo(() => {
    return Object.values(milestoneState).reduce((sum, categoryState) => {
      return sum + Object.values(categoryState).filter((entry) => entry.achieved).length
    }, 0)
  }, [milestoneState])

  const developmentScore = useMemo(() => {
    if (!totalMilestones) return 0
    return Math.round((completedMilestones / totalMilestones) * 100)
  }, [completedMilestones, totalMilestones])

  const immunizationSummary = useMemo(() => {
    const total = immunizations.length
    const done = immunizations.filter((item) => (item.status || '').toLowerCase() === 'done').length
    const due = total - done
    return { total, done, due }
  }, [immunizations])

  const motivationalMessage = useMemo(() => {
    if (developmentScore >= 80) return 'Great progress! Your child is meeting milestones for their age 🎉'
    if (developmentScore >= 50) return 'Steady growth! Keep cheering on new skills 🌟'
    if (developmentScore > 0) return 'Let’s focus on the next milestones together 💪'
    return 'Start tracking milestones to celebrate every achievement 🎈'
  }, [developmentScore])

  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type })
  }, [])

  // Set up real-time listener for development records
  useEffect(() => {
    if (!childId) return

    setLoadingRecords(true)

    const devCollection = collection(db, 'children', childId, 'developmentRecords')
    let devQuery
    try {
      devQuery = query(devCollection, orderBy('createdAt', 'desc'))
    } catch (err) {
      devQuery = devCollection // Fallback to unordered
    }

    const unsubscribeDev = onSnapshot(
      devQuery,
      (snapshot) => {
        const parsed = snapshot.docs.map((docSnap) => {
          const data = docSnap.data()
          const createdAt = formatDate(data.createdAt)

          const milestoneItems = Array.isArray(data.milestones) ? data.milestones : []

          const totalItems = milestoneItems.reduce((sum, category) => {
            if (!category || !Array.isArray(category.items)) return sum
            return sum + category.items.length
          }, 0)

          const achievedItems = milestoneItems.reduce((sum, category) => {
            if (!category || !Array.isArray(category.items)) return sum
            return sum + category.items.filter((item) => item.achieved).length
          }, 0)

          const fallbackScore = totalItems ? Math.round((achievedItems / totalItems) * 100) : 0

          return {
            id: docSnap.id,
            ...data,
            createdAt,
            developmentScore: data.developmentScore ?? fallbackScore,
            achievedItems,
            totalItems
          }
        })
        setRecords(parsed)
        setLoadingRecords(false)
      },
      (err) => {
        console.warn('Error listening to development records, trying unordered fetch', err)
        // Fallback to unordered
        onSnapshot(devCollection, (snapshot) => {
          const parsed = snapshot.docs.map((docSnap) => {
            const data = docSnap.data()
            const createdAt = formatDate(data.createdAt)

            const milestoneItems = Array.isArray(data.milestones) ? data.milestones : []

            const totalItems = milestoneItems.reduce((sum, category) => {
              if (!category || !Array.isArray(category.items)) return sum
              return sum + category.items.length
            }, 0)

            const achievedItems = milestoneItems.reduce((sum, category) => {
              if (!category || !Array.isArray(category.items)) return sum
              return sum + category.items.filter((item) => item.achieved).length
            }, 0)

            const fallbackScore = totalItems ? Math.round((achievedItems / totalItems) * 100) : 0

            return {
              id: docSnap.id,
              ...data,
              createdAt,
              developmentScore: data.developmentScore ?? fallbackScore,
              achievedItems,
              totalItems
            }
          }).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          setRecords(parsed)
          setLoadingRecords(false)
        })
      }
    )

    // Cleanup listener
    return () => {
      unsubscribeDev()
    }
  }, [childId, showToast])

  // Load records function for manual refresh (kept for backward compatibility)
  const loadRecords = useCallback(async () => {
    // Real-time listeners handle updates automatically
    // This function is kept for compatibility but doesn't need to do anything
  }, [])

  const handleMilestoneToggle = (categoryId, milestoneId) => {
    setMilestoneState((prev) => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        [milestoneId]: {
          achieved: !prev[categoryId][milestoneId].achieved,
          date: !prev[categoryId][milestoneId].achieved ? prev[categoryId][milestoneId].date : ''
        }
      }
    }))
  }

  const handleMilestoneDateChange = (categoryId, milestoneId, value) => {
    setMilestoneState((prev) => ({
      ...prev,
      [categoryId]: {
        ...prev[categoryId],
        [milestoneId]: {
          ...prev[categoryId][milestoneId],
          date: value
        }
      }
    }))
  }

  const handleFeedingChange = (field, value) => {
    setFeedingState((prev) => ({
      ...prev,
      [field]: value
    }))
  }

  const handleHygieneToggle = (id) => {
    setFeedingState((prev) => ({
      ...prev,
      hygiene: {
        ...prev.hygiene,
        [id]: !prev.hygiene[id]
      }
    }))
  }

  const handleScreeningToggle = (id) => {
    setScreeningState((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        completed: !prev[id].completed
      }
    }))
  }

  const handleScreeningResultChange = (id, value) => {
    setScreeningState((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        result: value
      }
    }))
  }

  const resetForm = () => {
    setMilestoneState(createInitialMilestoneState())
    setFeedingState({
      feedingType: '',
      mealsPerDay: '',
      appetiteLevel: 'good',
      hygiene: hygienePractices.reduce((acc, item) => ({ ...acc, [item.id]: false }), {})
    })
    setScreeningState(createInitialScreeningState())
    setParentConcerns('')
    setDoctorNotes('')
    setReferral({ made: false, details: '' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isReadOnly) return
    if (!childId) {
      showToast('Missing child identifier. Unable to save.', 'error')
      return
    }

    setSaving(true)
    try {
      const milestonePayload = milestoneCategories.map((category) => ({
        categoryId: category.id,
        categoryLabel: category.label,
        items: category.milestones.map((milestone) => ({
          id: milestone.id,
          label: milestone.label,
          typicalAge: milestone.typicalAge,
          achieved: milestoneState[category.id][milestone.id].achieved,
          achievedDate: milestoneState[category.id][milestone.id].date || null
        }))
      }))

      const now = new Date()
      const dob = childProfile?.dob || childProfile?.dateOfBirth || childProfile?.birthDate
      const ageInMonths = calculateAgeInMonths(dob, now)

      const payload = {
        childId,
        childName: childProfile?.name || childProfile?.fullName || '',
        createdAt: serverTimestamp(),
        createdBy: user?.firebaseUser?.uid || user?.uid || null,
        milestones: milestonePayload,
        developmentScore,
        ageInMonths,
        recordedOn: now.toISOString().split('T')[0],
        feeding: {
          type: feedingState.feedingType,
          mealsPerDay: feedingState.mealsPerDay,
          appetiteLevel: feedingState.appetiteLevel,
          hygienePractices: Object.entries(feedingState.hygiene)
            .filter(([, value]) => value)
            .map(([key]) => key)
        },
        screenings: screeningOptions.map((option) => ({
          id: option.id,
          label: option.label,
          completed: screeningState[option.id].completed,
          result: screeningState[option.id].result
        })),
        parentConcerns: parentConcerns.trim() || null,
        doctorObservations: doctorNotes.trim() || null,
        referral: {
          made: referral.made,
          details: referral.made ? (referral.details.trim() || 'Referral details not provided') : null
        },
        immunizationSnapshot: {
          total: immunizationSummary.total,
          done: immunizationSummary.done,
          due: immunizationSummary.due
        }
      }

      const devCollection = collection(db, 'children', childId, 'developmentRecords')
      await addDoc(devCollection, payload)
      showToast('Health & development record saved successfully.')
      resetForm()
      await loadRecords()
    } catch (error) {
      console.error('Failed to save development record', error)
      showToast('Failed to save development record. Please retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="soft-card p-6 space-y-6">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Health & Development Overview</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Record milestones, nutrition practices, screenings, and care notes to build a full picture of your child&apos;s development.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-center">
                <p className="text-xs uppercase text-gray-500 tracking-wide">Milestones Achieved</p>
                <p className="text-2xl font-semibold text-[#0891B2]">{completedMilestones}/{totalMilestones}</p>
              </div>
              <div className="text-center">
                <p className="text-xs uppercase text-gray-500 tracking-wide">Development Score</p>
                <p className={`text-2xl font-semibold ${developmentScore >= 80 ? 'text-green-600' : developmentScore >= 50 ? 'text-amber-500' : 'text-red-500'}`}>
                  {developmentScore}%
                </p>
              </div>
            </div>
          </header>

          <div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  developmentScore >= 80 ? 'bg-green-500' : developmentScore >= 50 ? 'bg-amber-500' : 'bg-red-500'
                }`}
                style={{ width: `${developmentScore}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{motivationalMessage}</p>
          </div>
        </div>

        {/* Developmental Milestones */}
        <section className="soft-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Developmental Milestones</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Toggle milestones that have been achieved and record the date of achievement.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 text-green-700">
                <CheckCircle2 size={14} /> Achieved
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                <AlertTriangle size={14} /> Pending
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {milestoneCategories.map((category) => (
              <div key={category.id} className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-surface-dark shadow-sm ${category.accent}`}>
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [category.id]: !prev[category.id] }))}
                  className="w-full flex items-center justify-between px-4 py-3 text-left"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{category.label}</p>
                    <p className="text-xs text-gray-500">Achieved {Object.values(milestoneState[category.id]).filter((item) => item.achieved).length} of {category.milestones.length}</p>
                  </div>
                  {expanded[category.id] ? <ChevronUp size={18} className="text-gray-500" /> : <ChevronDown size={18} className="text-gray-500" />}
                </button>

                {expanded[category.id] && (
                  <div className="px-4 pb-4 space-y-4">
                    {category.milestones.map((milestone) => {
                      const state = milestoneState[category.id][milestone.id]
                      const badgeClass = state.achieved ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'
                      return (
                        <div
                          key={milestone.id}
                          className={`p-4 rounded-lg border ${badgeClass} transition-colors`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <label className="flex items-start gap-3 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  className="mt-1 h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                                  checked={state.achieved}
                                  onChange={() => handleMilestoneToggle(category.id, milestone.id)}
                                  disabled={isReadOnly}
                                />
                                <span className="text-sm text-gray-900 dark:text-gray-100">
                                  {milestone.label}
                                </span>
                              </label>
                              <button
                                type="button"
                                className="text-gray-500 hover:text-gray-700"
                                title={`Typical age: ${milestone.typicalAge}`}
                              >
                                <Info size={16} />
                              </button>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${state.achieved ? 'bg-green-600 text-white' : 'bg-amber-500 text-white'}`}>
                                {state.achieved ? 'Achieved' : 'Pending'}
                              </span>
                              <input
                                type="date"
                                value={state.date}
                                onChange={(event) => handleMilestoneDateChange(category.id, milestone.id, event.target.value)}
                                disabled={!state.achieved || isReadOnly}
                                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2] disabled:bg-gray-100 disabled:text-gray-500"
                              />
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Feeding & Nutrition */}
        <section className="soft-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Feeding & Nutrition</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Capture feeding type, frequency, appetite, and hygiene practices.</p>
            </div>
            <div className="text-sm text-gray-600">
              Immunization summary: <span className="font-medium text-gray-900 dark:text-gray-100">{immunizationSummary.done}</span> of <span className="font-medium text-gray-900 dark:text-gray-100">{immunizationSummary.total}</span> completed.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Feeding Type</span>
                <select
                  value={feedingState.feedingType}
                  onChange={(event) => handleFeedingChange('feedingType', event.target.value)}
                  disabled={isReadOnly}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                  required
                >
                  <option value="">Select feeding type</option>
                  <option value="breastfeeding">Breastfeeding</option>
                  <option value="complementary">Complementary Feeding</option>
                  <option value="familyDiet">Family Diet</option>
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Meals per Day</span>
                <input
                  type="number"
                  min="0"
                  value={feedingState.mealsPerDay}
                  onChange={(event) => handleFeedingChange('mealsPerDay', event.target.value)}
                  disabled={isReadOnly}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                  placeholder="e.g., 5"
                  required
                />
              </label>
            </div>

            <div className="space-y-3">
              <fieldset>
                <legend className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Appetite Level</legend>
                <div className="grid grid-cols-3 gap-2">
                  {['good', 'fair', 'poor'].map((level) => (
                    <label
                      key={level}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm capitalize cursor-pointer transition ${
                        feedingState.appetiteLevel === level
                          ? 'border-[#0891B2] bg-[#0891B2]/10 text-[#0891B2]'
                          : 'border-gray-300 text-gray-600 hover:border-[#0891B2]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="appetiteLevel"
                        value={level}
                        className="hidden"
                        checked={feedingState.appetiteLevel === level}
                        onChange={() => handleFeedingChange('appetiteLevel', level)}
                        disabled={isReadOnly}
                      />
                      {level}
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hygiene Practices</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {hygienePractices.map((practice) => (
                    <label key={practice.id} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                        checked={feedingState.hygiene[practice.id]}
                        onChange={() => handleHygieneToggle(practice.id)}
                        disabled={isReadOnly}
                      />
                      {practice.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
        </section>

        {/* Health Screening */}
        <section className="soft-card p-6 space-y-5">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Health Screening</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Record screenings completed and their outcomes.</p>
          </div>

          <div className="space-y-4">
            {screeningOptions.map((option) => (
              <div key={option.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3 bg-white dark:bg-surface-dark shadow-sm">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                    checked={screeningState[option.id].completed}
                    onChange={() => handleScreeningToggle(option.id)}
                    disabled={isReadOnly}
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{option.label}</p>
                    <p className="text-xs text-gray-500">Tick if completed and capture results.</p>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Results or observations"
                  value={screeningState[option.id].result}
                  onChange={(event) => handleScreeningResultChange(option.id, event.target.value)}
                  disabled={!screeningState[option.id].completed || isReadOnly}
                  className="w-full md:w-1/2 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2] disabled:bg-gray-100 disabled:text-gray-500"
                />
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#0891B2]/40 bg-[#0891B2]/10 px-4 py-3 text-sm text-[#036672]">
            Latest immunization status: <span className="font-semibold">{immunizationSummary.done}</span> completed,
            <span className="font-semibold"> {immunizationSummary.due}</span> pending.
            Keep screenings aligned with the immunization schedule for holistic care.
          </div>
        </section>

        {/* Parental Concerns & Notes */}
        <section className="soft-card p-6 space-y-5">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Parental Concerns & Notes</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Capture insights shared by parents or guardians alongside clinical observations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Parent Concerns</span>
              <textarea
                rows={4}
                className="mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                placeholder="e.g., Child is teething and appears fussy during meals..."
                value={parentConcerns}
                onChange={(event) => setParentConcerns(event.target.value)}
                disabled={isReadOnly}
              />
            </label>
            <label className="flex flex-col">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Doctor Observations</span>
              <textarea
                rows={4}
                className="mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2]"
                placeholder="Clinical notes, follow-up actions or developmental guidance..."
                value={doctorNotes}
                onChange={(event) => setDoctorNotes(event.target.value)}
                disabled={isReadOnly}
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-[#0891B2] focus:ring-[#0891B2]"
                checked={referral.made}
                onChange={() => setReferral((prev) => ({ ...prev, made: !prev.made }))}
                disabled={isReadOnly}
              />
              Referral made
            </label>
            <input
              type="text"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0891B2] disabled:bg-gray-100 disabled:text-gray-500"
              placeholder='Optional: e.g., "Referred to Thika Level 5 Hospital"'
              value={referral.details}
              onChange={(event) => setReferral((prev) => ({ ...prev, details: event.target.value }))}
              disabled={!referral.made || isReadOnly}
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className={`inline-flex items-center gap-2 rounded-lg bg-[#0891B2] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#06718A] focus:outline-none focus:ring-2 focus:ring-[#0891B2] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-300`}
            disabled={isReadOnly || saving}
          >
            {saving && <Loader2 size={18} className="animate-spin" />}
            Save Development Record
          </button>
        </div>
      </form>

      {/* Historical Records */}
      <section className="soft-card p-6 space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Past Development Records</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Review previously recorded milestones and follow-up actions.</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 text-green-700">
              <CheckCircle2 size={14} /> On Track
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 text-amber-700">
              <AlertTriangle size={14} /> Needs Follow-up
            </span>
          </div>
        </header>

        {loadingRecords ? (
          <div className="flex items-center justify-center py-8 text-gray-600 gap-2">
            <Loader2 className="animate-spin" size={20} />
            Loading development records...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-600">
            No records saved yet. Add a development record to see progress here.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Age (months)</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Milestones</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Development Score</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Doctor Notes</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wide">Referral</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {records.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3 text-gray-800 font-medium">{record.createdAt || record.recordedOn || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{record.ageInMonths != null ? `${record.ageInMonths} mo` : '—'}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {record.achievedItems ?? 0} / {record.totalItems ?? totalMilestones}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                            (record.developmentScore ?? 0) >= 80
                              ? 'bg-green-100 text-green-700'
                              : (record.developmentScore ?? 0) >= 50
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {record.developmentScore ?? 0}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {record.doctorObservations ? record.doctorObservations : '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {record?.referral?.made ? (record?.referral?.details || 'Referral made') : 'None'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </div>
  )
}

