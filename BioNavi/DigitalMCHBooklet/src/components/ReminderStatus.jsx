import { useState, useEffect } from 'react';
import { Bell, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { startReminderAgent } from '../services/reminderAgent';

/**
 * Component to show reminder agent status and sent reminders
 */
export default function ReminderStatus() {
  const [sentReminders, setSentReminders] = useState([]);
  const [agentStatus, setAgentStatus] = useState('active');
  const [lastCheck, setLastCheck] = useState(null);

  useEffect(() => {
    // Start the reminder agent
    const stopAgent = startReminderAgent((results) => {
      // Update sent reminders list
      setSentReminders(prev => [
        ...results.sentReminders.map(r => ({
          ...r,
          timestamp: new Date()
        })),
        ...prev.slice(0, 9) // Keep last 10
      ]);
      setLastCheck(new Date());
    });

    // Cleanup on unmount
    return () => {
      stopAgent();
    };
  }, []);

  const formatTime = (date) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bell size={18} className="text-primary" />
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            Reminder Agent Status
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${
            agentStatus === 'active' ? 'bg-green-500' : 'bg-gray-400'
          }`} />
          <span className="text-xs text-gray-600 dark:text-gray-400">
            {agentStatus === 'active' ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {lastCheck && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Last check: {formatTime(lastCheck)}
        </p>
      )}

      {sentReminders.length > 0 ? (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Recently Sent ({sentReminders.length}):
          </p>
          {sentReminders.map((reminder, index) => (
            <div
              key={`${reminder.id}-${index}`}
              className="flex items-start gap-2 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800"
            >
              <CheckCircle2 size={14} className="text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-800 dark:text-gray-100 truncate">
                  {reminder.title || 'Medication Reminder'}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Sent at {formatTime(reminder.timestamp)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 py-2">
          <Clock size={14} />
          <span>No reminders sent yet</span>
        </div>
      )}
    </div>
  );
}


