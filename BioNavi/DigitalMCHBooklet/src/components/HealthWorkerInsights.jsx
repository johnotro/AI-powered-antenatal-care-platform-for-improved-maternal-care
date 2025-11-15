import { useMemo } from 'react'
import { BarChart3, TrendingUp, Users, Calendar, AlertTriangle, CheckCircle2, Clock, Target } from 'lucide-react'

const parseBloodPressure = (bpString) => {
  if (!bpString) return { systolic: null, diastolic: null }
  const [systolic, diastolic] = bpString.split('/').map((value) => Number(value.trim()))
  return {
    systolic: Number.isFinite(systolic) ? systolic : null,
    diastolic: Number.isFinite(diastolic) ? diastolic : null,
  }
}

const formatDate = (date) => {
  if (!date) return null
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export default function HealthWorkerInsights({
  ancVisits = [],
  vitals = [],
  reminders = [],
  labTests = [],
  profile = {},
}) {
  const totalRecommended = 8

  const attendanceStats = useMemo(() => {
    const completed = ancVisits.length
    const missed = reminders.filter((reminder) => {
      if (!reminder.dueDate) return false
      const due = new Date(reminder.dueDate)
      return !Number.isNaN(due.getTime()) && due < new Date() && reminder.status !== 'completed'
    }).length

    return {
      totalPatients: 1,
      activePatients: reminders.length > 0 ? 1 : 0,
      completedVisits: completed,
      missedVisits: missed,
      attendanceRate: Math.min(100, Math.round((completed / totalRecommended) * 100)),
    }
  }, [ancVisits, reminders])

  const trends = useMemo(() => {
    if (ancVisits.length === 0) return []

    const monthlyCounts = ancVisits.reduce((acc, visit) => {
      const eventDate = visit.visitDate || visit.date
      if (!eventDate) return acc
      const parsed = new Date(eventDate)
      if (Number.isNaN(parsed.getTime())) return acc

      const key = `${parsed.getFullYear()}-${parsed.getMonth()}`
      if (!acc[key]) {
        acc[key] = {
          month: parsed.toLocaleString('en-US', { month: 'short' }),
          visits: 0,
        }
      }
      acc[key].visits += 1
      return acc
    }, {})

    return Object.values(monthlyCounts)
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 6)
      .reverse()
      .map((entry) => ({
        ...entry,
        target: 1,
      }))
  }, [ancVisits])

  const riskCategories = useMemo(() => {
    let low = 0
    let medium = 0
    let high = 0

    ancVisits.forEach((visit) => {
      const { systolic, diastolic } = parseBloodPressure(visit.bloodPressure || visit.bp)
      if (systolic == null || diastolic == null) {
        low += 1
        return
      }

      if (systolic >= 140 || diastolic >= 90) {
        high += 1
      } else if (systolic >= 130 || diastolic >= 80) {
        medium += 1
      } else {
        low += 1
      }
    })

    if (low + medium + high === 0) {
      return [
        { category: 'Low Risk', count: 1, color: 'green' },
        { category: 'Medium Risk', count: 0, color: 'yellow' },
        { category: 'High Risk', count: 0, color: 'red' },
      ]
    }

    return [
      { category: 'Low Risk', count: low, color: 'green' },
      { category: 'Medium Risk', count: medium, color: 'yellow' },
      { category: 'High Risk', count: high, color: 'red' },
    ]
  }, [ancVisits])

  const upcomingAppointments = useMemo(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0) // Set to start of day for date-only comparison
    
    const upcoming = reminders
      .filter((reminder) => {
        if (!reminder.dueDate) return false
        const due = new Date(reminder.dueDate)
        if (Number.isNaN(due.getTime())) return false
        
        // Set to start of day for date-only comparison
        due.setHours(0, 0, 0, 0)
        
        // Only include reminders where the date hasn't passed
        return due >= now
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5)
      .map((reminder) => ({
        title: reminder.title || 'Upcoming Appointment',
        date: formatDate(reminder.dueDate),
        type: reminder.category || 'ANC Visit',
        status: reminder.status || 'pending',
      }))

    if (upcoming.length > 0) return upcoming

    return [
      {
        title: 'No appointments scheduled yet',
        date: null,
        type: 'Schedule a follow-up to see it here',
        status: 'info',
      },
    ]
  }, [reminders])

  const latestLab = labTests?.[0]
  const latestVitals = vitals?.[0]

  const getRiskColor = (color) => {
    switch (color) {
      case 'green':
        return 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
      case 'yellow':
        return 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
      case 'red':
        return 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
      default:
        return 'bg-gray-100 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <BarChart3 className="text-white" size={28} />
          </div>
          <div>
            <h2 className="font-heading text-white text-2xl font-bold">Health Worker Insights</h2>
            <p className="font-body text-white/90 text-sm">Personalized analytics based on your records</p>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="soft-card p-6 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-[#3FBBC0]" size={32} />
            <TrendingUp className="text-green-500" size={20} />
          </div>
          <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{attendanceStats.completedVisits}</p>
          <p className="font-body text-sm text-gray-600 dark:text-gray-400">Completed ANC Visits</p>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-gray-800 dark:to-gray-700 border border-pink-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle2 className="text-[#FF7B9C]" size={32} />
            <TrendingUp className="text-green-500" size={20} />
          </div>
          <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{attendanceStats.attendanceRate}%</p>
          <p className="font-body text-sm text-gray-600 dark:text-gray-400">Attendance Rate</p>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-gray-800 dark:to-gray-700 border border-purple-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="text-purple-600" size={32} />
            <TrendingUp className="text-green-500" size={20} />
          </div>
          <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">
            {upcomingAppointments[0]?.date ? upcomingAppointments[0].date.split(',')[0] : '--'}
          </p>
          <p className="font-body text-sm text-gray-600 dark:text-gray-400">Next Appointment</p>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-gray-800 dark:to-gray-700 border border-amber-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="text-amber-600" size={32} />
            <TrendingUp className="text-green-500" size={20} />
          </div>
          <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{attendanceStats.missedVisits}</p>
          <p className="font-body text-sm text-gray-600 dark:text-gray-400">Missed / Overdue</p>
        </div>
      </div>

      {/* Attendance Trends */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <TrendingUp className="text-[#3FBBC0]" size={22} />
          Monthly Attendance Trends
        </h3>
        <div className="space-y-4">
          {trends.length === 0 && (
            <p className="font-body text-sm text-gray-600 dark:text-gray-400">
              Record a few ANC visits to see monthly progress trends here.
            </p>
          )}
          {trends.map((trend, idx) => {
            const percentage = trend.target ? (trend.visits / trend.target) * 100 : 0
            return (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-semibold text-gray-800 dark:text-gray-100">{trend.month}</span>
                  <span className="font-body text-sm text-gray-600 dark:text-gray-400">
                    {trend.visits} visit{trend.visits === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${
                      percentage >= 100
                        ? 'bg-gradient-to-r from-green-400 to-green-600'
                        : percentage >= 50
                        ? 'bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C]'
                        : 'bg-gradient-to-r from-amber-400 to-amber-600'
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  ></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Risk Categories & Upcoming Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Categories */}
        <div className="soft-card p-6 slide-up">
          <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Target className="text-purple-600" size={22} />
            Patient Risk Categories
          </h3>
          <div className="space-y-4">
            {riskCategories.map((risk, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(risk.color)}`}>
                    {risk.category}
                  </span>
                  <span className="font-heading text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {risk.count}
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      risk.color === 'green'
                        ? 'bg-green-500'
                        : risk.color === 'yellow'
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{
                      width: `${
                        attendanceStats.completedVisits
                          ? Math.min((risk.count / attendanceStats.completedVisits) * 100, 100)
                          : risk.count > 0
                          ? 100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="soft-card p-6 slide-up">
          <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Clock className="text-[#FF7B9C]" size={22} />
            Upcoming Appointments
          </h3>
          <div className="space-y-3">
            {upcomingAppointments.map((appointment, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-heading font-semibold text-gray-800 dark:text-gray-100 mb-1">
                      {appointment.title}
                    </h4>
                    <p className="font-body text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {appointment.type}
                    </p>
                    <p className="font-body text-xs text-gray-500 dark:text-gray-500">
                      {appointment.date || 'Date to be confirmed'}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      appointment.status === 'confirmed'
                        ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
                        : appointment.status === 'pending'
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {appointment.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}











