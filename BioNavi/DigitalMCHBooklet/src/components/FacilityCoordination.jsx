import { useMemo } from 'react'
import { Calendar, Phone, MessageSquare, Clock, CheckCircle2, User } from 'lucide-react'

const formatDateTime = (date, time) => {
  if (!date) return { formattedDate: null, formattedTime: time || null }
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return { formattedDate: null, formattedTime: time || null }

  return {
    formattedDate: parsed.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    formattedTime: time || parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  }
}

export default function FacilityCoordination({ reminders = [], ancVisits = [], profile = {}, currentDoctor = null }) {
  const upcomingFollowUps = useMemo(() => {
    return reminders
      .filter((reminder) => reminder.dueDate && new Date(reminder.dueDate) >= new Date())
      .slice(0, 5)
      .map((reminder, index) => ({
        id: reminder.id || index,
        type: reminder.title || 'Scheduled Follow-up',
        facility: reminder.hospital || profile.facility || currentDoctor?.hospital || 'Assigned Facility',
        date: reminder.dueDate,
        time: reminder.dueTime || null,
        status: reminder.status || 'scheduled',
        healthcareWorker: reminder.doctor || currentDoctor?.name || 'Care Team',
        phone: reminder.contact || profile?.phone || currentDoctor?.phone || null,
        notes: reminder.message || reminder.notes || null,
      }))
  }, [reminders, profile, currentDoctor])

  const completedFollowUps = useMemo(() => {
    return ancVisits
      .filter((visit) => {
        const visitDate = visit.visitDate || visit.date
        if (!visitDate) return false
        return new Date(visitDate) < new Date()
      })
      .slice(0, 5)
      .map((visit, index) => ({
        id: visit.id || index,
        type: visit.notes ? visit.notes.split('.')[0] : 'ANC Visit',
        facility: visit.hospital || profile.facility || currentDoctor?.hospital || 'Assigned Facility',
        date: visit.visitDate || visit.date,
        time: visit.time || null,
        status: 'completed',
        healthcareWorker: visit.doctor || currentDoctor?.name || 'Care Team',
        notes: visit.notes || null,
      }))
  }, [ancVisits, profile, currentDoctor])

  const handleCall = (phone) => {
    window.open(`tel:${phone}`, '_self')
  }

  const handleMessage = (healthcareWorker, facility) => {
    alert(`Opening message to ${healthcareWorker} at ${facility}`)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-3 py-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 rounded-full text-xs font-medium flex items-center gap-1">
            <CheckCircle2 size={14} />
            Completed
          </span>
        )
      case 'scheduled':
        return (
          <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium flex items-center gap-1">
            <Calendar size={14} />
            Scheduled
          </span>
        )
      default:
        return (
          <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium flex items-center gap-1">
            <Clock size={14} />
            Pending
          </span>
        )
    }
  }

  const primaryProvider = {
    name: profile.primaryProvider?.name || currentDoctor?.name || 'Care Team',
    facility: profile.facility || currentDoctor?.hospital || 'Assigned Facility',
    title: profile.primaryProvider?.title || currentDoctor?.title || 'Maternal Health Specialist',
    phone: profile.primaryProvider?.phone || currentDoctor?.phone || profile.phone || '+254',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <MessageSquare className="text-white" size={28} />
          </div>
          <div>
            <h2 className="font-heading text-white text-2xl font-bold">Facility Coordination</h2>
            <p className="font-body text-white/90 text-sm">Connect with your healthcare team</p>
          </div>
        </div>
      </div>

      {/* Primary Healthcare Provider Card */}
      <div className="soft-card p-6 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
        <h3 className="font-heading text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Primary Healthcare Provider</h3>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#3FBBC0] to-[#FF7B9C] flex items-center justify-center">
              <User className="text-white" size={32} />
            </div>
            <div>
            <h4 className="font-heading font-bold text-gray-800 dark:text-gray-100">{primaryProvider.name}</h4>
            <p className="font-body text-sm text-gray-600 dark:text-gray-400">{primaryProvider.facility}</p>
            <p className="font-body text-xs text-gray-500 dark:text-gray-500">{primaryProvider.title}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => primaryProvider.phone && handleCall(primaryProvider.phone)}
              disabled={!primaryProvider.phone}
              className={`px-4 py-2 border rounded-lg font-body font-medium flex items-center gap-2 transition-colors ${
                primaryProvider.phone
                  ? 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-600'
                  : 'bg-gray-100 dark:bg-gray-700/40 border-gray-200 dark:border-gray-600 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Phone size={18} />
              Call
            </button>
            <button
            onClick={() => handleMessage(primaryProvider.name, primaryProvider.facility)}
              className="px-4 py-2 bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] text-white rounded-lg font-heading font-semibold hover:shadow-lg transition-all flex items-center gap-2"
            >
              <MessageSquare size={18} />
              Message
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming Follow-ups */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Calendar className="text-[#3FBBC0]" size={22} />
          Upcoming Follow-ups
        </h3>
        <div className="space-y-4">
          {upcomingFollowUps.length === 0 && (
            <p className="font-body text-sm text-gray-600 dark:text-gray-400">
              No upcoming follow-ups scheduled. Book an appointment to see it here.
            </p>
          )}
          {upcomingFollowUps.map((followUp) => {
            const { formattedDate, formattedTime } = formatDateTime(followUp.date, followUp.time)
            return (
            <div
              key={followUp.id}
              className="p-5 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-md transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h4 className="font-heading font-bold text-lg text-gray-800 dark:text-gray-100">
                      {followUp.type}
                    </h4>
                    {getStatusBadge(followUp.status)}
                  </div>

                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <p className="flex items-center gap-2">
                      <Calendar size={16} className="text-[#3FBBC0]" />
                      {formattedDate || 'Date to be confirmed'}
                      {formattedTime ? ` • ${formattedTime}` : ''}
                    </p>
                    <p className="flex items-center gap-2">
                      <MessageSquare size={16} className="text-[#FF7B9C]" />
                      {followUp.facility}
                    </p>
                    <p className="flex items-center gap-2">
                      <User size={16} className="text-purple-500" />
                      {followUp.healthcareWorker}
                    </p>
                    {followUp.notes && (
                      <p className="font-body text-gray-700 dark:text-gray-300 mt-2 italic">
                        {followUp.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 md:min-w-[140px]">
                  <button
                    onClick={() => followUp.phone && handleCall(followUp.phone)}
                    disabled={!followUp.phone}
                    className={`px-4 py-2 border rounded-lg font-body font-medium flex items-center justify-center gap-2 transition-colors ${
                      followUp.phone
                        ? 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-600'
                        : 'bg-gray-100 dark:bg-gray-700/40 border-gray-200 dark:border-gray-600 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Phone size={18} />
                    Call
                  </button>
                  <button
                    onClick={() => handleMessage(followUp.healthcareWorker, followUp.facility)}
                    className="px-4 py-2 bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] text-white rounded-lg font-heading font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <MessageSquare size={18} />
                    Message
                  </button>
                </div>
              </div>
            </div>
            )
          })}
        </div>
      </div>

      {/* Completed Follow-ups */}
      {completedFollowUps.length > 0 && (
        <div className="soft-card p-6 slide-up">
          <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
            <CheckCircle2 className="text-green-600" size={22} />
            Completed
          </h3>
          <div className="space-y-4">
            {completedFollowUps.map((item) => {
              const { formattedDate, formattedTime } = formatDateTime(item.date, item.time)
              return (
              <div
                key={item.id}
                className="p-5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 opacity-75"
              >
                <div className="flex items-center gap-3 mb-3">
                  <h4 className="font-heading font-bold text-lg text-gray-600 dark:text-gray-400 line-through">
                    {item.type}
                  </h4>
                  {getStatusBadge(item.status)}
                </div>
                <div className="space-y-2 text-sm text-gray-500 dark:text-gray-500">
                  <p className="line-through">
                    {formattedDate || 'Date not recorded'} {formattedTime ? ` • ${formattedTime}` : ''}
                  </p>
                  <p className="line-through">{item.facility} - {item.healthcareWorker}</p>
                  {item.notes && (
                    <p className="font-body mt-2 italic">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>
            )})}
          </div>
        </div>
      )}
    </div>
  )
}











