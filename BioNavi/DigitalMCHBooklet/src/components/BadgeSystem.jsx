import { useMemo } from 'react'
import { Trophy, Star, Heart, Award, Target, CheckCircle2, Lock } from 'lucide-react'

export default function BadgeSystem({ ancVisits = [], lmp, immunizations = [] }) {
  // Calculate badges from real data
  const allBadges = useMemo(() => {
    const completedVisits = ancVisits.filter(v => v.date && new Date(v.date) <= new Date())
    const visitCount = completedVisits.length
    
    // Check if first visit was before 12 weeks
    const firstVisit = completedVisits.length > 0 
      ? completedVisits.sort((a, b) => new Date(a.date) - new Date(b.date))[0]
      : null
    
    let firstVisitWeek = null
    if (firstVisit && lmp) {
      const lmpDate = new Date(lmp)
      const firstVisitDate = new Date(firstVisit.date)
      const diffDays = Math.floor((firstVisitDate - lmpDate) / (1000 * 60 * 60 * 24))
      firstVisitWeek = Math.floor(diffDays / 7)
    }

    const badges = [
      {
        id: 1,
        name: "First Visit Star",
        icon: Star,
        description: "Completed your first ANC visit",
        earned: visitCount >= 1,
        date: firstVisit?.date,
        color: "from-yellow-400 to-orange-500",
        progress: visitCount >= 1 ? 100 : (visitCount / 1) * 100
      },
      {
        id: 2,
        name: "Healthy Mama 🩷",
        icon: Heart,
        description: "Completed 3 ANC visits",
        earned: visitCount >= 3,
        date: visitCount >= 3 ? completedVisits[2]?.date : null,
        color: "from-pink-400 to-rose-500",
        progress: visitCount >= 3 ? 100 : Math.min((visitCount / 3) * 100, 100)
      },
      {
        id: 3,
        name: "On Track Champion",
        icon: Target,
        description: "Complete 5 ANC visits",
        earned: visitCount >= 5,
        date: visitCount >= 5 ? completedVisits[4]?.date : null,
        color: "from-blue-400 to-cyan-500",
        progress: visitCount >= 5 ? 100 : Math.min((visitCount / 5) * 100, 100)
      },
      {
        id: 4,
        name: "Perfect Attendance",
        icon: Trophy,
        description: "Complete all 8 ANC visits",
        earned: visitCount >= 8,
        date: visitCount >= 8 ? completedVisits[7]?.date : null,
        color: "from-purple-400 to-indigo-500",
        progress: visitCount >= 8 ? 100 : Math.min((visitCount / 8) * 100, 100)
      },
      {
        id: 5,
        name: "Early Bird",
        icon: Award,
        description: "Book your first visit before 12 weeks",
        earned: firstVisitWeek !== null && firstVisitWeek < 12,
        date: firstVisitWeek !== null && firstVisitWeek < 12 ? firstVisit?.date : null,
        color: "from-green-400 to-emerald-500",
        progress: firstVisitWeek !== null && firstVisitWeek < 12 ? 100 : (firstVisitWeek !== null ? Math.min((12 - firstVisitWeek) / 12 * 100, 100) : 0)
      },
      {
        id: 6,
        name: "Vaccination Hero",
        icon: CheckCircle2,
        description: "Complete all required vaccinations",
        earned: immunizations.length >= 3, // Adjust based on your requirements
        date: immunizations.length >= 3 ? immunizations[immunizations.length - 1]?.date : null,
        color: "from-teal-400 to-blue-500",
        progress: immunizations.length >= 3 ? 100 : Math.min((immunizations.length / 3) * 100, 100)
      },
    ]

    return badges
  }, [ancVisits, lmp, immunizations])

  const earnedBadges = useMemo(() => allBadges.filter(b => b.earned), [allBadges])
  const availableBadges = useMemo(() => allBadges.filter(b => !b.earned), [allBadges])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <Trophy className="text-white" size={28} />
          </div>
          <div>
            <h2 className="font-heading text-white text-2xl font-bold">Achievement Badges</h2>
            <p className="font-body text-white/90 text-sm">Earn rewards for your health journey</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="soft-card p-6 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-gray-800 dark:to-gray-700 border border-yellow-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Earned</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{earnedBadges.length}</p>
              <p className="font-body text-xs text-gray-500 dark:text-gray-500">badges</p>
            </div>
            <Trophy className="text-yellow-600" size={40} />
          </div>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-gray-800 dark:to-gray-700 border border-purple-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Available</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">{availableBadges.length}</p>
              <p className="font-body text-xs text-gray-500 dark:text-gray-500">to unlock</p>
            </div>
            <Lock className="text-purple-600" size={40} />
          </div>
        </div>

        <div className="soft-card p-6 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-body text-sm text-gray-600 dark:text-gray-400">Progress</p>
              <p className="font-heading text-3xl font-bold text-gray-800 dark:text-gray-100">
                {Math.round((earnedBadges.length / allBadges.length) * 100)}%
              </p>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
                <div 
                  className="bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(earnedBadges.length / allBadges.length) * 100}%` }}
                ></div>
              </div>
            </div>
            <Star className="text-[#3FBBC0]" size={40} />
          </div>
        </div>
      </div>

      {/* Earned Badges */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Trophy className="text-yellow-500" size={22} />
          Your Badges
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {earnedBadges.map((badge) => {
            const Icon = badge.icon
            return (
              <div
                key={badge.id}
                className="p-6 rounded-xl bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 border-2 border-gray-200 dark:border-gray-600 hover:shadow-lg transition-all"
              >
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${badge.color} flex items-center justify-center mb-4 mx-auto`}>
                  <Icon className="text-white" size={32} />
                </div>
                <h4 className="font-heading font-bold text-lg text-center text-gray-800 dark:text-gray-100 mb-2">
                  {badge.name}
                </h4>
                <p className="font-body text-sm text-center text-gray-600 dark:text-gray-400 mb-3">
                  {badge.description}
                </p>
                <p className="font-body text-xs text-center text-gray-500 dark:text-gray-500">
                  Earned: {new Date(badge.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Available Badges */}
      <div className="soft-card p-6 slide-up">
        <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Lock className="text-gray-400" size={22} />
          Unlock More Badges
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {availableBadges.map((badge) => {
            const Icon = badge.icon
            return (
              <div
                key={badge.id}
                className="p-6 rounded-xl bg-gray-50 dark:bg-gray-800/50 border-2 border-gray-200 dark:border-gray-700 opacity-75 relative"
              >
                <div className="absolute top-4 right-4">
                  <Lock className="text-gray-400" size={20} />
                </div>
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${badge.color} opacity-50 flex items-center justify-center mb-4 mx-auto`}>
                  <Icon className="text-white" size={32} />
                </div>
                <h4 className="font-heading font-bold text-lg text-center text-gray-600 dark:text-gray-400 mb-2">
                  {badge.name}
                </h4>
                <p className="font-body text-sm text-center text-gray-500 dark:text-gray-500 mb-4">
                  {badge.description}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-body text-gray-500 dark:text-gray-500">Progress</span>
                    <span className="font-heading font-semibold text-gray-700 dark:text-gray-300">{badge.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className={`bg-gradient-to-r ${badge.color} h-2 rounded-full transition-all duration-500`}
                      style={{ width: `${badge.progress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}







