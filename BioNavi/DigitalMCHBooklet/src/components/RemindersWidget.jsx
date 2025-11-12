export default function RemindersWidget({ reminders }) {
  const reminderList = Array.isArray(reminders)
    ? reminders
    : Array.isArray(reminders?.items)
    ? reminders.items
    : reminders?.nextANC || reminders?.tips
    ? [
        ...(reminders.nextANC
          ? [
              {
                id: 'legacy-next-anc',
                title: 'Next ANC Visit',
                message: `Scheduled for ${reminders.nextANC}`,
                dueDate: reminders.nextANC,
                status: 'pending'
              }
            ]
          : []),
        ...(Array.isArray(reminders.tips)
          ? reminders.tips.map((tip, index) => ({
              id: `legacy-tip-${index}`,
              title: 'Health Tip',
              message: tip,
              dueDate: null,
              status: 'info'
            }))
          : [])
      ]
    : []

  const sortedReminders = [...reminderList].sort((a, b) => {
    const dateA = a.dueDate ? new Date(a.dueDate) : new Date(8640000000000000)
    const dateB = b.dueDate ? new Date(b.dueDate) : new Date(8640000000000000)
    return dateA - dateB
  })

  const upcomingReminder =
    sortedReminders.find((item) => item.status !== 'completed') ||
    sortedReminders[0]

  const previewReminders = sortedReminders.slice(0, 3)

  return (
    <div className="soft-card p-4 bg-gradient-to-br from-teal-50/80 via-white to-pink-50/80 border border-teal-100/70 rounded-2xl shadow-sm">
      <h3 className="font-heading font-semibold text-gray-800 mb-3 flex items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-teal-600">
          🔔
        </span>
        Upcoming Reminders
      </h3>

      {upcomingReminder ? (
        <div className="mb-4 rounded-xl border border-teal-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-500">
            Next Due
          </p>
          <p className="font-heading text-base text-gray-800">
            {upcomingReminder.title || 'Reminder'}
          </p>
          {upcomingReminder.message && (
            <p className="text-sm text-gray-600 mt-1">
              {upcomingReminder.message}
            </p>
          )}
          {upcomingReminder.dueDate && (
            <p className="mt-2 text-xs font-medium text-gray-500">
              Due on{' '}
              {new Date(upcomingReminder.dueDate).toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}
            </p>
          )}
        </div>
      ) : (
        <div className="mb-4 rounded-xl border border-teal-200 bg-white px-4 py-3 shadow-sm text-sm text-gray-600">
          All caught up! No upcoming reminders.
        </div>
      )}

      {previewReminders.length > 0 && (
        <ul className="space-y-2">
          {previewReminders.map((reminder) => (
            <li
              key={reminder.id}
              className="rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-gray-800">
                    {reminder.title || 'Reminder'}
                  </p>
                  {reminder.message && (
                    <p className="text-xs text-gray-500">{reminder.message}</p>
                  )}
                </div>
                <span className="text-xs capitalize text-pink-500">
                  {reminder.status || 'pending'}
                </span>
              </div>
              {reminder.dueDate && (
                <p className="mt-1 text-xs text-gray-500">
                  Due {new Date(reminder.dueDate).toLocaleDateString()}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
