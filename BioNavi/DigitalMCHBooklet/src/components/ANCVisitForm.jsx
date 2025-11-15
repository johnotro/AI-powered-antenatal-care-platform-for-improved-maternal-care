import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useUser } from '../context/UserContext'
import { addANCVisit, addReminder } from '../services/firebaseService'

const DRUG_OPTIONS = ['Iron/Folate', 'Tetanus', 'SP (Malaria)', 'Deworming']

const initialFormState = (initialDate) => ({
  visitDate: initialDate,
  visitNumber: '',
  gestationalAge: '',
  bloodPressure: '',
  weight: '',
  hemoglobin: '',
  fetalHeartRate: '',
  fundalHeight: '',
  drugsGiven: [],
  notes: ''
})

export default function ANCVisitForm({ motherId, onSaved, lastVisitDate }) {
  const { role, currentDoctor } = useUser()
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [formData, setFormData] = useState(() =>
    initialFormState(dayjs().format('YYYY-MM-DD'))
  )

  const readOnly = role === 'mother' || role === 'guest' || !motherId

  const lastRecordedVisit = useMemo(
    () => (lastVisitDate ? dayjs(lastVisitDate) : null),
    [lastVisitDate]
  )

  const nextVisitDate = useMemo(() => {
    if (lastRecordedVisit) {
      return lastRecordedVisit.add(4, 'week').format('YYYY-MM-DD')
    }
    const baseDate = formData.visitDate ? dayjs(formData.visitDate) : dayjs()
    return baseDate.add(4, 'week').format('YYYY-MM-DD')
  }, [formData.visitDate, lastRecordedVisit])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleCheckboxChange = (drug) => {
    setFormData((prev) => {
      const exists = prev.drugsGiven.includes(drug)
      return {
        ...prev,
        drugsGiven: exists
          ? prev.drugsGiven.filter((item) => item !== drug)
          : [...prev.drugsGiven, drug]
      }
    })
  }

  const resetForm = (lastVisitNumber) => {
    setFormData((prev) => ({
      ...initialFormState(nextVisitDate),
      visitNumber:
        lastVisitNumber && !Number.isNaN(Number(lastVisitNumber))
          ? String(Number(lastVisitNumber) + 1)
          : ''
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (readOnly) return
    if (!motherId) {
      setFeedback({
        type: 'error',
        message: 'Mother profile is not loaded yet. Please try again.'
      })
      return
    }

    setLoading(true)
    setFeedback(null)

    try {
      const visitPayload = {
        ...formData,
        visitDate: formData.visitDate || dayjs().format('YYYY-MM-DD'),
        nextVisit: nextVisitDate,
        doctor: currentDoctor?.name || 'Unknown Doctor',
        doctorId: currentDoctor?.id || null,
        hospital: currentDoctor?.hospital || 'Unknown Facility'
      }

      await addANCVisit(motherId, visitPayload)

      await addReminder(motherId, {
        title: 'ANC Follow-up',
        message: `Your next ANC visit is scheduled for ${nextVisitDate}`,
        dueDate: nextVisitDate,
        status: 'pending',
        createdBy: currentDoctor?.name || 'Digital MCH System',
        category: 'ANC Visit',
        deliveryChannel: 'in-app'
      })

      setFeedback({
        type: 'success',
        message: 'ANC visit recorded successfully!'
      })

      resetForm(formData.visitNumber)
      onSaved?.()
    } catch (error) {
      console.error('Error saving ANC visit:', error)
      setFeedback({
        type: 'error',
        message: 'Error saving visit data. Please try again.'
      })
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-teal-100 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-200 transition-shadow'
  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1'
  const infoBoxClass =
    'col-span-full flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-700'

  const disabledClasses = readOnly
    ? 'cursor-not-allowed bg-gray-100 text-gray-400'
    : ''

  return (
    <div className="bg-white rounded-xl shadow-md border border-pink-100 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-pink-100 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-pink-700">ANC Visit Record</h2>
          <p className="text-sm text-gray-500">
            Capture antenatal care details and automatically schedule the next visit.
          </p>
        </div>
        <span
          className={`rounded-full px-4 py-1 text-xs font-semibold ${
            readOnly ? 'bg-gray-100 text-gray-500' : 'bg-teal-100 text-teal-600'
          }`}
        >
          {readOnly ? 'View Only' : 'Doctor Access'}
        </span>
      </div>

      {feedback && (
        <div
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-teal-200 bg-teal-50 text-teal-700'
              : 'border-pink-200 bg-pink-50 text-pink-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>Visit Date</label>
          <input
            type="date"
            name="visitDate"
            value={formData.visitDate}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Visit Number</label>
          <input
            type="text"
            name="visitNumber"
            placeholder="e.g., 1, 2, 3"
            value={formData.visitNumber}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
          />
        </div>

        <div>
          <label className={labelClass}>Gestational Age (weeks)</label>
          <input
            type="number"
            name="gestationalAge"
            placeholder="e.g., 24"
            value={formData.gestationalAge}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
          />
        </div>

        <div>
          <label className={labelClass}>Blood Pressure (mmHg)</label>
          <input
            type="text"
            name="bloodPressure"
            placeholder="e.g., 120/80"
            value={formData.bloodPressure}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
          />
        </div>

        <div>
          <label className={labelClass}>Weight (kg)</label>
          <input
            type="number"
            name="weight"
            placeholder="e.g., 68.5"
            value={formData.weight}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
            step="0.1"
          />
        </div>

        <div>
          <label className={labelClass}>Hemoglobin (g/dL)</label>
          <input
            type="number"
            name="hemoglobin"
            placeholder="e.g., 11.2"
            value={formData.hemoglobin}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
            step="0.1"
          />
        </div>

        <div>
          <label className={labelClass}>Fetal Heart Rate (bpm)</label>
          <input
            type="number"
            name="fetalHeartRate"
            placeholder="e.g., 145"
            value={formData.fetalHeartRate}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
          />
        </div>

        <div>
          <label className={labelClass}>Fundal Height (cm)</label>
          <input
            type="number"
            name="fundalHeight"
            placeholder="e.g., 24"
            value={formData.fundalHeight}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses}`}
            step="0.1"
          />
        </div>

        <div className="md:col-span-2">
          <fieldset
            className={`rounded-lg border border-pink-100 bg-pink-50/80 px-4 py-3 ${
              readOnly ? 'opacity-70' : ''
            }`}
          >
            <legend className="px-2 text-xs font-semibold uppercase tracking-wide text-pink-600">
              Drugs Given
            </legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {DRUG_OPTIONS.map((drug) => (
                <label key={drug} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={formData.drugsGiven.includes(drug)}
                    onChange={() => handleCheckboxChange(drug)}
                    disabled={readOnly}
                    className="h-4 w-4 rounded border-teal-300 text-teal-500 focus:ring-teal-400"
                  />
                  {drug}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="md:col-span-2">
          <label className={labelClass}>Doctor’s Notes / Observations</label>
          <textarea
            name="notes"
            placeholder="Key observations, follow-up actions, or recommendations..."
            value={formData.notes}
            onChange={handleChange}
            disabled={readOnly}
            className={`${inputClass} ${disabledClasses} min-h-[110px] resize-none`}
          />
        </div>

        <div className={infoBoxClass}>
          <div>
            <p className="font-semibold text-teal-700">Next Visit Auto-Scheduled</p>
            <p className="text-xs text-teal-600">
              {lastRecordedVisit
                ? `Based on last visit recorded on ${lastRecordedVisit.format('YYYY-MM-DD')}.`
                : 'Default interval is 4 weeks. Adjust visit date above to recalculate.'}
            </p>
          </div>
          <span className="rounded-full bg-white px-4 py-1 text-xs font-semibold text-teal-600 shadow-sm">
            {nextVisitDate}
          </span>
        </div>

        {!readOnly && (
          <div className="col-span-full mt-2 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-pink-600 px-6 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

