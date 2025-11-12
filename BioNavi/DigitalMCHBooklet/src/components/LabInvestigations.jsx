import { useEffect, useMemo, useState } from 'react'
import { FlaskConical, CalendarDays, Plus, X } from 'lucide-react'
import { addLabTest } from '../services/firebaseService'

const TEST_OPTIONS = [
  'Hemoglobin',
  'HIV Test',
  'Malaria',
  'Blood Sugar',
  'Urine Test',
  'Ultrasound',
]

const STATUS_OPTIONS = ['Normal', 'Abnormal', 'Pending']

const statusStyles = {
  Normal: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  Abnormal: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  Pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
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

const normaliseStatus = (status) => {
  const value = (status || '').toString().toLowerCase()
  if (value.includes('pending')) return 'Pending'
  if (value.includes('abnormal') || value.includes('positive') || value.includes('high')) {
    return 'Abnormal'
  }
  return 'Normal'
}

export default function LabInvestigations({
  labTests = [],
  motherId,
  currentDoctor,
  onRefresh,
  isReadOnly = false,
}) {
  const [entries, setEntries] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    testName: TEST_OPTIONS[0],
    date: '',
    result: '',
    doctor: currentDoctor?.name || '',
    status: STATUS_OPTIONS[0],
    comment: '',
    file: null,
  })

  useEffect(() => {
    const mapped = labTests.map((item, index) => ({
      id: item.id ?? index,
      testName: item.testName || item.test || 'Lab Test',
      result: item.result || item.results || 'Pending',
      date: formatDateValue(item.date),
      doctor: item.doctor || item.orderedBy || currentDoctor?.name || 'Healthcare Provider',
      status: normaliseStatus(item.status),
      comment: item.comment || item.notes || item.results || 'No additional comments',
    }))
    setEntries(mapped)
  }, [labTests, currentDoctor])

  const summary = useMemo(() => {
    const total = entries.length
    const pending = entries.filter((entry) => entry.status === 'Pending').length
    const lastUpdated =
      entries.reduce((latest, current) => {
        if (!current.date) return latest
        return new Date(current.date) > new Date(latest) ? current.date : latest
      }, entries[0]?.date || '') || 'Not available'

    return {
      total,
      pending,
      lastUpdated,
    }
  }, [entries])

  const handleOpenModal = () => {
    setFormData({
      testName: TEST_OPTIONS[0],
      date: '',
      result: '',
      doctor: currentDoctor?.name || '',
      status: STATUS_OPTIONS[0],
      comment: '',
      file: null,
    })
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

    const newEntry = {
      id: Date.now(),
      testName: formData.testName,
      result: formData.result || 'Awaiting results',
      date: formData.date || new Date().toISOString().split('T')[0],
      doctor: currentDoctor?.name || formData.doctor || 'Dr. Assigned',
      status: formData.status,
      comment: formData.comment || 'No comments provided.',
      fileName: formData.file?.name || null,
    }

    try {
      await addLabTest(motherId, {
        test: newEntry.testName,
        result: newEntry.result,
        date: newEntry.date,
        doctor: newEntry.doctor,
        status: newEntry.status,
        comment: newEntry.comment,
      })
      setEntries((prev) => [newEntry, ...prev])
      await onRefresh?.()
    } catch (error) {
      console.error('Error saving lab test:', error)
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
              <FlaskConical className="text-primary" size={28} />
              Lab &amp; Investigations
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              View and manage your laboratory test results.
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleOpenModal}
              disabled={!motherId}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-semibold shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Plus size={18} />
              Add New Test
            </button>
          )}
        </header>

        {/* Summary */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="rounded-2xl border border-teal-100 bg-teal-50 p-4 sm:p-6 shadow-sm">
            <p className="text-sm text-teal-700 flex items-center gap-2 font-medium">
              <FlaskConical size={16} /> Total Tests Done
            </p>
            <p className="text-2xl font-semibold text-teal-900 mt-2">{summary.total}</p>
          </article>
          <article className="rounded-2xl border border-amber-100 bg-amber-50 p-4 sm:p-6 shadow-sm">
            <p className="text-sm text-amber-700 flex items-center gap-2 font-medium">
              <FlaskConical size={16} /> Tests Pending
            </p>
            <p className="text-2xl font-semibold text-amber-900 mt-2">{summary.pending}</p>
          </article>
          <article className="rounded-2xl border border-purple-100 bg-purple-50 p-4 sm:p-6 shadow-sm">
            <p className="text-sm text-purple-700 flex items-center gap-2 font-medium">
              <CalendarDays size={16} /> Last Updated
            </p>
            <p className="text-lg font-semibold text-purple-900 mt-2">
              {summary.lastUpdated !== 'Not available'
                ? new Date(summary.lastUpdated).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : summary.lastUpdated}
            </p>
          </article>
        </section>

        {/* Table */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 text-sm uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Test Name</th>
                  <th className="px-4 py-3 text-left">Result</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Doctor</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Comment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-100 font-medium">
                      {entry.testName}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{entry.result}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-200 whitespace-nowrap">
                      {entry.date ? new Date(entry.date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{entry.doctor}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                          statusStyles[entry.status] || statusStyles.Normal
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{entry.comment}</td>
                  </tr>
                ))}
                {entries.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-gray-500 dark:text-gray-400 text-sm"
                    >
                      No lab investigations recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4 py-6 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <FlaskConical size={18} className="text-primary" />
                Add New Lab Test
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
                  Test Name
                </label>
                <select
                  value={formData.testName}
                  onChange={(event) => handleChange('testName', event.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                >
                  {TEST_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Date
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(event) => handleChange('date', event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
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

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Result
                </label>
                <input
                  type="text"
                  value={formData.result}
                  onChange={(event) => handleChange('result', event.target.value)}
                  placeholder="e.g., 11.4 g/dL"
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
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    File Upload (optional)
                  </label>
                  <input
                    type="file"
                    onChange={(event) => handleChange('file', event.target.files?.[0] || null)}
                    className="mt-1 block w-full text-sm text-gray-600 dark:text-gray-300 file:mr-2 file:px-3 file:py-1.5 file:rounded-lg file:border file:border-gray-200 dark:file:border-gray-700 file:text-sm file:bg-white file:text-gray-700 dark:file:bg-gray-900 dark:file:text-gray-300"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Doctor&apos;s Comment
                </label>
                <textarea
                  value={formData.comment}
                  onChange={(event) => handleChange('comment', event.target.value)}
                  rows={3}
                  placeholder="Add relevant notes or follow-up instructions..."
                  className="mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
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
                  {isSubmitting ? 'Saving...' : 'Save Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

