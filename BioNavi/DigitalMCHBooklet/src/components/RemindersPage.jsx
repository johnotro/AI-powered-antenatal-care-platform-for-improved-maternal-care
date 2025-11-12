import { useState } from 'react'
import { Bell, Plus, Calendar, Clock, CheckCircle2, Circle, Trash2, Edit2, AlertCircle, Brain, MessageSquare } from 'lucide-react'

export default function RemindersPage({ type = 'mother', initialReminders = [] }) {
  const [reminders, setReminders] = useState(initialReminders.length > 0 ? initialReminders : [
    {
      id: 1,
      title: 'Next ANC Visit',
      description: 'Routine antenatal care checkup',
      date: '2024-02-15',
      time: '10:00',
      type: 'appointment',
      status: 'pending',
      priority: 'high'
    },
    {
      id: 2,
      title: 'Take Folic Acid',
      description: 'Daily supplement',
      date: '2024-02-12',
      time: '09:00',
      type: 'medication',
      status: 'pending',
      priority: 'medium',
      repeat: 'daily'
    },
    {
      id: 3,
      title: 'Ultrasound Scan',
      description: '20-week anatomy scan',
      date: '2024-02-20',
      time: '14:30',
      type: 'test',
      status: 'pending',
      priority: 'high'
    }
  ])
  
  const [showModal, setShowModal] = useState(false)
  const [editingReminder, setEditingReminder] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    type: 'appointment',
    priority: 'medium',
    repeat: 'none'
  })

  const handleOpenModal = (reminder = null) => {
    if (reminder) {
      setEditingReminder(reminder)
      setFormData({
        title: reminder.title,
        description: reminder.description,
        date: reminder.date,
        time: reminder.time,
        type: reminder.type,
        priority: reminder.priority || 'medium',
        repeat: reminder.repeat || 'none'
      })
    } else {
      setEditingReminder(null)
      setFormData({
        title: '',
        description: '',
        date: '',
        time: '',
        type: 'appointment',
        priority: 'medium',
        repeat: 'none'
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingReminder(null)
    setFormData({
      title: '',
      description: '',
      date: '',
      time: '',
      type: 'appointment',
      priority: 'medium',
      repeat: 'none'
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (editingReminder) {
      setReminders(reminders.map(r => 
        r.id === editingReminder.id 
          ? { ...r, ...formData, status: 'pending' }
          : r
      ))
    } else {
      const newReminder = {
        id: Date.now(),
        ...formData,
        status: 'pending'
      }
      setReminders([...reminders, newReminder])
    }
    handleCloseModal()
  }

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this reminder?')) {
      setReminders(reminders.filter(r => r.id !== id))
    }
  }

  const handleToggleStatus = (id) => {
    setReminders(reminders.map(r => 
      r.id === id 
        ? { ...r, status: r.status === 'pending' ? 'completed' : 'pending' }
        : r
    ))
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'
      case 'medium': return 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300'
      default: return 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300'
    }
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'appointment': return <Calendar size={18} />
      case 'medication': return <Circle size={18} />
      case 'test': return <AlertCircle size={18} />
      default: return <Bell size={18} />
    }
  }

  const sortedReminders = [...reminders].sort((a, b) => {
    const dateA = new Date(`${a.date} ${a.time}`)
    const dateB = new Date(`${b.date} ${b.time}`)
    return dateA - dateB
  })

  const pendingReminders = sortedReminders.filter(r => r.status === 'pending')
  const completedReminders = sortedReminders.filter(r => r.status === 'completed')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
              <Bell className="text-white" size={28} />
            </div>
            <div>
              <h2 className="font-heading text-white text-2xl font-bold">Reminders & Schedule</h2>
              <p className="font-body text-white/90 text-sm">Manage your health appointments and tasks</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleOpenModal()}
              className="px-6 py-3 bg-white text-[#FF7B9C] font-heading font-semibold rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              <Plus size={20} />
              Add Reminder
            </button>
          </div>
        </div>
        
        {/* Mama AI Integration Banner */}
        <div className="mt-4 p-4 bg-white/20 backdrop-blur-sm rounded-lg border border-white/30">
          <div className="flex items-center gap-3">
            <Brain className="text-white" size={24} />
            <div className="flex-1">
              <p className="font-heading text-white font-semibold text-sm mb-1">💡 Ask Mama AI for Help</p>
              <p className="font-body text-white/90 text-xs">
                Need help managing reminders? Ask Mama AI about your appointments, scheduling, or setting new reminders!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="soft-card p-4 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Total Reminders</p>
              <p className="font-heading text-2xl font-bold text-gray-800 dark:text-gray-100">{reminders.length}</p>
            </div>
            <Bell className="text-[#3FBBC0]" size={32} />
          </div>
        </div>
        <div className="soft-card p-4 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-gray-800 dark:to-gray-700 border border-pink-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Pending</p>
              <p className="font-heading text-2xl font-bold text-gray-800 dark:text-gray-100">{pendingReminders.length}</p>
            </div>
            <Clock className="text-[#FF7B9C]" size={32} />
          </div>
        </div>
        <div className="soft-card p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-gray-800 dark:to-gray-700 border border-green-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Completed</p>
              <p className="font-heading text-2xl font-bold text-gray-800 dark:text-gray-100">{completedReminders.length}</p>
            </div>
            <CheckCircle2 className="text-green-600" size={32} />
          </div>
        </div>
      </div>

      {/* Pending Reminders */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Clock className="text-[#3FBBC0]" size={22} />
          Pending Reminders
        </h3>
        {pendingReminders.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 font-body">
            <Bell className="mx-auto mb-2 opacity-50" size={48} />
            <p>No pending reminders. Add one to get started!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingReminders.map((reminder) => (
              <div
                key={reminder.id}
                className={`p-4 rounded-xl border-2 transition-all hover:shadow-md ${
                  reminder.priority === 'high' 
                    ? 'bg-red-50/50 border-red-200 dark:bg-red-900/10 dark:border-red-800' 
                    : reminder.priority === 'medium'
                    ? 'bg-amber-50/50 border-amber-200 dark:bg-amber-900/10 dark:border-amber-800'
                    : 'bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <button
                      onClick={() => handleToggleStatus(reminder.id)}
                      className="mt-1 text-gray-400 hover:text-green-600 transition-colors"
                    >
                      <Circle size={20} />
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`${getPriorityColor(reminder.priority)} px-2 py-1 rounded-full text-xs font-medium border`}>
                          {reminder.priority}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400 font-body text-sm">{reminder.type}</span>
                        {reminder.repeat !== 'none' && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">({reminder.repeat})</span>
                        )}
                      </div>
                      <h4 className="font-heading font-semibold text-gray-800 dark:text-gray-100 mb-1">
                        {reminder.title}
                      </h4>
                      <p className="font-body text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {reminder.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(reminder.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          {reminder.time}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenModal(reminder)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-[#3FBBC0] hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-lg transition-colors"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(reminder.id)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Reminders */}
      {completedReminders.length > 0 && (
        <div className="soft-card p-6 slide-up">
          <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
            <CheckCircle2 className="text-green-600" size={22} />
            Completed
          </h3>
          <div className="space-y-3">
            {completedReminders.map((reminder) => (
              <div
                key={reminder.id}
                className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 opacity-75"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <CheckCircle2 className="mt-1 text-green-600" size={20} />
                    <div className="flex-1">
                      <h4 className="font-heading font-semibold text-gray-600 dark:text-gray-400 line-through mb-1">
                        {reminder.title}
                      </h4>
                      <p className="font-body text-sm text-gray-500 dark:text-gray-500 line-through">
                        {reminder.description}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(reminder.id)}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] p-6 rounded-t-2xl">
              <h3 className="font-heading text-white text-xl font-bold">
                {editingReminder ? 'Edit Reminder' : 'Add New Reminder'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                  placeholder="e.g., Next ANC Visit"
                />
              </div>
              <div>
                <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                  rows="3"
                  placeholder="Add any additional details..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                  />
                </div>
                <div>
                  <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                >
                  <option value="appointment">Appointment</option>
                  <option value="medication">Medication</option>
                  <option value="test">Test/Scan</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block font-body text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Repeat
                </label>
                <select
                  value={formData.repeat}
                  onChange={(e) => setFormData({ ...formData, repeat: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 font-body focus:outline-none focus:ring-2 focus:ring-[#3FBBC0]"
                >
                  <option value="none">None</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg font-body font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] text-white rounded-lg font-heading font-semibold hover:shadow-lg transition-all"
                >
                  {editingReminder ? 'Update' : 'Add'} Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

