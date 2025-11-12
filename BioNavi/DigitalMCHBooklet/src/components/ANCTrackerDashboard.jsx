import { useMemo } from 'react'
import { Calendar, TrendingUp, CheckCircle2, Clock, AlertCircle, Heart, Target } from 'lucide-react'

export default function ANCTrackerDashboard({ ancVisits = [], edd, lmp }) {
  // Calculate gestational age from LMP or EDD
  const calculateGestationalAge = (targetDate) => {
    if (!lmp && !edd) return null
    const referenceDate = lmp ? new Date(lmp) : (edd ? new Date(new Date(edd).getTime() - 280 * 24 * 60 * 60 * 1000) : null)
    if (!referenceDate) return null
    
    const comparisonDate = targetDate ? new Date(targetDate) : new Date()
    const diffTime = comparisonDate - referenceDate
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    const weeks = Math.floor(diffDays / 7)
    return Math.max(0, weeks)
  }

  const currentWeek = calculateGestationalAge()
  
  // Calculate stats from real ANC visits
  const completedVisits = useMemo(() => {
    return ancVisits
      .filter(visit => {
        const visitDate = visit.visitDate || visit.date
        return visitDate && new Date(visitDate) <= new Date()
      })
      .map(visit => {
        const visitDate = visit.visitDate || visit.date
        const week = calculateGestationalAge(visitDate) ?? currentWeek ?? 0
        return {
          week: week,
          date: visitDate,
          type: visit.type || visit.notes || 'Routine Check',
          status: 'completed',
          facility: visit.facility || 'Health Facility'
        }
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [ancVisits, currentWeek])

  const upcomingFromRecords = useMemo(() => {
    const today = new Date()
    const items = []

    ancVisits.forEach((visit) => {
      const candidateDate = visit.nextVisit || visit.followUpDate || visit.date || visit.visitDate
      if (!candidateDate) return
      const dateObj = new Date(candidateDate)
      if (Number.isNaN(dateObj.getTime()) || dateObj <= today) return

      items.push({
        week: calculateGestationalAge(candidateDate) ?? currentWeek ?? null,
        date: candidateDate,
        type: visit.notes || visit.type || 'Scheduled Follow-up',
        facility: visit.hospital || visit.facility || 'Health Facility',
        source: 'record'
      })
    })

    return items.sort((a, b) => new Date(a.date) - new Date(b.date))
  }, [ancVisits, currentWeek])

  // Calculate upcoming visits based on EDD
  const upcomingVisits = useMemo(() => {
    if (upcomingFromRecords.length > 0) {
      return upcomingFromRecords
    }

    if (!edd) return []
    
    const eddDate = new Date(edd)
    const visits = []
    const weeks = [20, 24, 28, 32, 36]
    
    weeks.forEach(week => {
      const visitDate = new Date(eddDate.getTime() - (40 - week) * 7 * 24 * 60 * 60 * 1000)
      if (visitDate > new Date()) {
        visits.push({
          week: week,
          date: visitDate.toISOString().split('T')[0],
          type: week === 36 ? 'Final Check' : week === 24 ? 'Ultrasound' : 'Routine Check',
          facility: 'Health Facility',
          source: 'prediction'
        })
      }
    })
    
    return visits.sort((a, b) => new Date(a.date) - new Date(b.date))
  }, [edd, upcomingFromRecords])

  // Calculate completion stats
  const totalRecommended = 8 // Standard ANC visits
  const completed = completedVisits.length
  const completionRate = Math.round((completed / totalRecommended) * 100)
  const remainingVisits = Math.max(0, totalRecommended - completed)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <Heart className="text-white" size={28} />
          </div>
          <div>
            <h2 className="font-heading text-white text-2xl font-bold">ANC Progress Tracker</h2>
            <p className="font-body text-white/90 text-sm">Track your antenatal care journey</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="soft-card p-6 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Completed Visits</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{completed}</p>
              <p className="font-body text-xs text-gray-500 dark:text-gray-500">out of {totalRecommended} total</p>
            </div>
            <CheckCircle2 className="text-[#3FBBC0]" size={40} />
          </div>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-gray-800 dark:to-gray-700 border border-pink-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Progress</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{completionRate}%</p>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
                <div 
                  className="bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${completionRate}%` }}
                ></div>
              </div>
            </div>
            <TrendingUp className="text-[#FF7B9C]" size={40} />
          </div>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-gray-800 dark:to-gray-700 border border-purple-200 dark:border-gray-600">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Remaining</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{remainingVisits}</p>
              <p className="font-body text-xs text-gray-500 dark:text-gray-500">visits to go</p>
            </div>
            <Target className="text-purple-600" size={40} />
          </div>
        </div>
      </div>

      {/* Progress Timeline */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Clock className="text-[#3FBBC0]" size={22} />
          Visit Timeline
        </h3>
        
        {/* Completed Visits */}
        <div className="mb-6">
          <h4 className="font-body text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3 uppercase tracking-wide">Completed</h4>
          <div className="space-y-3">
            {completedVisits.map((visit, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="text-white" size={20} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h5 className="font-heading font-semibold text-gray-800 dark:text-gray-100">Week {visit.week} - {visit.type}</h5>
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 rounded-full text-xs font-medium">
                      Completed
                    </span>
                  </div>
                  <p className="font-body text-sm text-gray-600 dark:text-gray-400">{new Date(visit.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Visits */}
        <div>
          <h4 className="font-body text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3 uppercase tracking-wide">Upcoming</h4>
          <div className="space-y-3">
            {upcomingVisits.length === 0 && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700">
                <Clock className="text-gray-500 dark:text-gray-400" size={20} />
                <p className="font-body text-sm text-gray-600 dark:text-gray-300">
                  No upcoming visits scheduled yet. Once a follow-up is booked, it will appear here.
                </p>
              </div>
            )}
            {upcomingVisits.map((visit, idx) => (
              <div key={idx} className={`flex items-start gap-4 p-4 rounded-xl border-2 ${
                idx === 0 
                  ? 'bg-teal-50 dark:bg-teal-900/20 border-teal-300 dark:border-teal-700' 
                  : 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700'
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  idx === 0 
                    ? 'bg-[#3FBBC0]' 
                    : 'bg-gray-300 dark:bg-gray-600'
                }`}>
                  {idx === 0 ? (
                    <AlertCircle className="text-white" size={20} />
                  ) : (
                    <Clock className="text-white" size={20} />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h5 className="font-heading font-semibold text-gray-800 dark:text-gray-100">
                      {visit.week != null ? `Week ${visit.week}` : 'Upcoming Visit'} - {visit.type}
                    </h5>
                    {idx === 0 && (
                      <span className="px-2 py-1 bg-[#3FBBC0] text-white rounded-full text-xs font-medium">
                        Next
                      </span>
                    )}
                    {visit.source === 'record' && (
                      <span className="px-2 py-1 bg-teal-100 text-teal-700 rounded-full text-xs font-medium">
                        Scheduled
                      </span>
                    )}
                    {visit.source === 'prediction' && (
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                        Suggested
                      </span>
                    )}
                  </div>
                  <p className="font-body text-sm text-gray-600 dark:text-gray-400 mb-1">
                    {new Date(visit.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  <p className="font-body text-xs text-gray-500 dark:text-gray-500">
                    <Calendar size={12} className="inline mr-1" />
                    {visit.facility}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}







