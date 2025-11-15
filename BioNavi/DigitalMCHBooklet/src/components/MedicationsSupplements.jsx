import { useEffect, useMemo, useState } from 'react'
import { Pill, Plus, CalendarDays, Clock, Stethoscope, Sparkles, X, Bell } from 'lucide-react'
import { addMedication, addReminder } from '../services/firebaseService'
import ReminderStatus from './ReminderStatus'

const STATUS_OPTIONS = ['Active', 'Completed']

const statusStyles = {
  Active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  Completed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
}

const formatDateValue = (value) => {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (value.toDate) {
    try {
      return value.toDate().toISOString().split('T')[0]
    } catch (error) {
      console.warn('Unable to convert Firestore timestamp:', error)
    }
  }
  try {
    return new Date(value).toISOString().split('T')[0]
  } catch (error) {
    return ''
  }
}

export default function MedicationsSupplements({
  medications = [],
  reminders = [],
  motherId,
  currentDoctor,
  onRefresh,
  isReadOnly = false,
}) {
  const [entries, setEntries] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [enableReminder, setEnableReminder] = useState(false)
  const [reminderTime, setReminderTime] = useState('08:00')
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    duration: '',
    purpose: '',
    doctor: currentDoctor?.name || '',
    status: STATUS_OPTIONS[0],
    startDate: '',
    endDate: '',
  })

  useEffect(() => {
    setEntries(medications)
  }, [medications])

  useEffect(() => {
    const mapped = medications.map((item, index) => ({
      id: item.id ?? index,
      name: item.name || 'Medication',
      dosage: item.dosage || item.dose || 'As prescribed',
      duration: item.duration || item.frequency || 'Per instructions',
      startDate: formatDateValue(item.startDate),
      endDate: formatDateValue(item.endDate),
      doctor: item.doctor || item.prescriber || currentDoctor?.name || 'Healthcare Provider',
      purpose: item.purpose || item.notes || 'Not specified',
      status: item.status || 'Active',
      reminder:
        item.reminder ||
        (item.status === 'Active' ? 'Next dose scheduled' : 'No upcoming doses scheduled'),
    }))
    setEntries(mapped)
  }, [medications, currentDoctor])

  // Filter out medications with passed reminder dates
  const filteredEntries = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0) // Set to start of day for comparison
    
    return entries.filter((med) => {
      // If medication is not active, keep it
      if (med.status !== 'Active') return true
      
      // Find medication reminders by matching medication name
      const medicationReminders = reminders.filter(
        (reminder) => 
          reminder.category === 'Medication' && 
          reminder.title?.includes(med.name)
      )
      
      // If no reminders found, keep the medication
      if (medicationReminders.length === 0) return true
      
      // Check if any reminder date has passed
      const hasPassedReminder = medicationReminders.some((reminder) => {
        if (!reminder.dueDate) return false
        const dueDate = new Date(reminder.dueDate)
        dueDate.setHours(0, 0, 0, 0)
        return dueDate < now
      })
      
      // Keep medication if reminder date hasn't passed
      return !hasPassedReminder
    })
  }, [entries, reminders])

  const summary = useMemo(() => {
    const activeCount = filteredEntries.filter((med) => med.status === 'Active').length
    return {
      activeCount,
    }
  }, [filteredEntries])

  const handleOpenModal = () => {
    setFormData({
      name: '',
      dosage: '',
      duration: '',
      purpose: '',
      doctor: currentDoctor?.name || '',
      status: STATUS_OPTIONS[0],
      startDate: '',
      endDate: '',
    })
    setEnableReminder(false)
    setReminderTime('08:00')
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsSubmitting(false)
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!motherId || isReadOnly) {
      setIsModalOpen(false)
      return
    }

    setIsSubmitting(true)

    const newMedication = {
      id: Date.now(),
      name: formData.name.trim() || 'New Medication',
      dosage: formData.dosage.trim() || 'Per prescription',
      duration: formData.duration.trim() || 'As advised',
      startDate: formData.startDate || new Date().toISOString().split('T')[0],
      endDate: formData.endDate || '',
      doctor: currentDoctor?.name || formData.doctor.trim() || 'Dr. Assigned',
      purpose: formData.purpose.trim() || 'General supplementation',
      status: formData.status,
      reminder:
        formData.status === 'Active'
          ? 'Next dose: Tomorrow at 8 AM'
          : 'No upcoming doses scheduled',
    }

    try {
      await addMedication(motherId, {
        name: newMedication.name,
        dosage: newMedication.dosage,
        duration: newMedication.duration,
        startDate: newMedication.startDate,
        endDate: newMedication.endDate,
        prescriber: newMedication.doctor,
        purpose: newMedication.purpose,
        status: newMedication.status,
        reminder: newMedication.reminder,
      })
      // Create reminder only if enabled and medication is active
      if (enableReminder && formData.status === 'Active') {
        try {
          await addReminder(motherId, {
            title: `Medication Reminder: ${newMedication.name}`,
            message: `${newMedication.dosage} • ${newMedication.purpose}`,
            dueDate: newMedication.startDate,
            dueTime: reminderTime,
            status: 'pending',
            category: 'Medication',
            hospital: currentDoctor?.hospital || 'Care Team',
            doctor: newMedication.doctor,
          })
        } catch (reminderError) {
          console.warn('Unable to create reminder for medication:', reminderError)
        }
      }
      setEntries((prev) => [newMedication, ...prev])
      await onRefresh?.()
    } catch (error) {
      console.error('Error saving medication:', error)
    }

    setIsSubmitting(false)
    setIsModalOpen(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Pill className="text-primary" size={28} />
              Medications &amp; Supplements
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              View prescribed medicines, supplements, and their schedules.
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleOpenModal}
              disabled={!motherId}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-semibold shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Plus size={18} />
              Add Medication
            </button>
          )}
        </header>

        {/* Summary */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article className="rounded-2xl border border-purple-100 bg-purple-50 p-4 sm:p-6 shadow-sm">
            <p className="text-sm text-purple-700 flex items-center gap-2 font-medium">
              <Pill size={16} /> Active Medications
            </p>
            <p className="text-2xl font-semibold text-purple-900 mt-2">
              {summary.activeCount > 0
                ? `You currently have ${summary.activeCount} active medication${
                    summary.activeCount > 1 ? 's' : ''
                  } 💊`
                : 'No active medications at the moment 💊'}
            </p>
          </article>
          <article className="rounded-2xl border border-teal-100 bg-teal-50 p-4 sm:p-6 shadow-sm">
            <p className="text-sm text-teal-700 flex items-center gap-2 font-medium">
              <Sparkles size={16} /> Wellness Tip
            </p>
            <p className="text-sm text-teal-800 mt-2">
              Take your supplements after meals for better absorption 💧.
            </p>
          </article>
        </section>

        {/* Reminder Agent Status - Only visible to doctors */}
        {!isReadOnly && (
          <section className="mt-4">
            <ReminderStatus />
          </section>
        )}

        {/* Medications List */}
        <section className="grid gap-4 sm:gap-6">
          {filteredEntries.map((medication) => (
            <article
              key={medication.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-5 sm:p-6 transition-shadow hover:shadow-md"
            >
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                      {medication.name}
                    </h2>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${statusStyles[medication.status]}`}
                    >
                      {medication.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600 dark:text-gray-300">
                    <p className="flex items-center gap-2">
                      <Clock size={16} className="text-primary" />
                      <span>
                        <strong>Dosage:</strong> {medication.dosage}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CalendarDays size={16} className="text-secondary" />
                      <span>
                        <strong>Duration:</strong> {medication.duration}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Stethoscope size={16} className="text-purple-500" />
                      <span>
                        <strong>Doctor:</strong> {medication.doctor}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Sparkles size={16} className="text-amber-500" />
                      <span>
                        <strong>Purpose:</strong> {medication.purpose}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      <strong>Start:</strong> {medication.startDate}
                    </span>
                    {medication.endDate && (
                      <span>
                        <strong>End:</strong> {medication.endDate}
                      </span>
                    )}
                    <span>
                      <strong>Reminder:</strong> {medication.reminder || 'No reminder scheduled'}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {filteredEntries.length === 0 && (
            <div className="bg-white dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-8 text-center text-gray-500 dark:text-gray-400">
              No medications recorded yet.
            </div>
          )}
        </section>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4 py-6 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <Pill size={18} className="text-primary" />
                Add Medication
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Medication Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) => handleChange('name', event.target.value)}
                  placeholder="e.g., Prenatal Multivitamin"
                  className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Dosage
                  </label>
                  <input
                    type="text"
                    value={formData.dosage}
                    onChange={(event) => handleChange('dosage', event.target.value)}
                    placeholder="e.g., 1 tablet daily"
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(event) => handleChange('duration', event.target.value)}
                    placeholder="e.g., 30 days"
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(event) => handleChange('startDate', event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(event) => handleChange('endDate', event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Purpose
                </label>
                <input
                  type="text"
                  value={formData.purpose}
                  onChange={(event) => handleChange('purpose', event.target.value)}
                  placeholder="e.g., Prevent anemia"
                  className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Doctor
                  </label>
                  <input
                    type="text"
                    value={formData.doctor}
                    onChange={(event) => handleChange('doctor', event.target.value)}
                    placeholder="e.g., Dr. Amina"
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(event) => handleChange('status', event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Reminder Section */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <Bell size={16} className="text-primary" />
                    Set Reminder for Patient
                  </label>
                  <button
                    type="button"
                    onClick={() => setEnableReminder(!enableReminder)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                      enableReminder ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        enableReminder ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                {enableReminder && (
                  <div className="mt-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                      Reminder Time
                    </label>
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(event) => setReminderTime(event.target.value)}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      required={enableReminder}
                    />
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                      The patient will receive a reminder at this time each day (only for Active medications)
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? 'Saving...' : 'Save Medication'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

