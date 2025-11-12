/**
 * Medication Reminder Agent
 * Checks for pending medication reminders and sends them via Pushover
 */

import { getAllMedicationReminders, updateReminder, getMedications } from './firebaseService';
import { sendPushoverNotification } from './pushoverService';

/**
 * Format medication information for reminder message
 */
const formatMedicationMessage = (reminder, medication) => {
  // Extract medication info from reminder message if available
  const reminderMessage = reminder.message || '';
  
  // If we have medication data, use it; otherwise parse from reminder message
  let medicationInfo = '';
  if (medication) {
    medicationInfo = `\n\nMedication: ${medication.name}\nDosage: ${medication.dosage}\nPurpose: ${medication.purpose || 'As prescribed'}\nPrescribed by: ${medication.prescriber || reminder.doctor || 'Healthcare Provider'}`;
  } else if (reminderMessage) {
    // Use the reminder message which already contains medication info
    medicationInfo = `\n\n${reminderMessage}`;
  }
  
  const title = reminder.title || 'Medication Reminder';
  return `${title}${medicationInfo}\n\nTime to take your medication! 💊`;
};

/**
 * Check if a reminder should be sent now
 * For daily medications, checks if current date matches or is after the start date
 * and if the current time matches the reminder time
 * @param {string} dueDate - Date in YYYY-MM-DD format (start date for medication)
 * @param {string} dueTime - Time in HH:MM format
 * @returns {boolean}
 */
const shouldSendReminder = (dueDate, dueTime) => {
  if (!dueDate || !dueTime) return false;

  try {
    const now = new Date();
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Check if today is on or after the reminder date
    if (today < dueDate) {
      return false; // Reminder date hasn't arrived yet
    }
    
    // Parse the reminder time
    const [reminderHour, reminderMinute] = dueTime.split(':').map(Number);
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    // Check if current time matches reminder time (within 1 minute window)
    const timeMatch = 
      currentHour === reminderHour && 
      Math.abs(currentMinute - reminderMinute) <= 1;
    
    return timeMatch;
  } catch (error) {
    console.error('Error checking reminder time:', error);
    return false;
  }
};

/**
 * Process and send medication reminders
 * @returns {Promise<{sent: number, errors: number, sentReminders: Array}>}
 */
export const processMedicationReminders = async () => {
  try {
    const reminders = await getAllMedicationReminders();
    const results = {
      sent: 0,
      errors: 0,
      sentReminders: []
    };

    for (const reminder of reminders) {
      try {
        // Check if reminder should be sent
        if (!shouldSendReminder(reminder.dueDate, reminder.dueTime)) {
          continue;
        }

        // Check if already sent today (for daily recurring reminders)
        const today = new Date().toISOString().split('T')[0];
        if (reminder.lastSentDate === today) {
          continue; // Already sent today, skip
        }

        // Get medication information if available
        let medication = null;
        if (reminder.motherId) {
          try {
            const medications = await getMedications(reminder.motherId);
            // Try to find medication by name from reminder title
            const medicationName = reminder.title?.replace('Medication Reminder: ', '') || '';
            if (medicationName) {
              medication = medications.find(med => 
                med.name === medicationName || 
                med.name?.toLowerCase().includes(medicationName.toLowerCase())
              );
            }
            // If not found, try to match from reminder message
            if (!medication && reminder.message) {
              medication = medications.find(med => 
                reminder.message.includes(med.name) ||
                reminder.message.includes(med.dosage)
              );
            }
            // Fallback to first active medication if still not found
            if (!medication) {
              medication = medications.find(med => med.status === 'Active') || medications[0];
            }
          } catch (medError) {
            console.warn('Could not fetch medication info:', medError);
          }
        }

        // Format message with medication information
        const message = formatMedicationMessage(reminder, medication);

        // Send notification via Pushover
        const pushResult = await sendPushoverNotification(message);

        if (pushResult.success) {
          // Update reminder: mark as sent and record today's date for daily tracking
          const today = new Date().toISOString().split('T')[0];
          await updateReminder(reminder.motherId, reminder.id, {
            status: 'sent',
            lastSentDate: today,
            sentAt: new Date().toISOString()
          });

          results.sent++;
          results.sentReminders.push({
            id: reminder.id,
            title: reminder.title,
            sentAt: new Date().toISOString()
          });
        } else {
          results.errors++;
          console.error('Failed to send reminder:', reminder.id, pushResult.error);
        }
      } catch (error) {
        results.errors++;
        console.error('Error processing reminder:', reminder.id, error);
      }
    }

    return results;
  } catch (error) {
    console.error('Error processing medication reminders:', error);
    throw error;
  }
};

/**
 * Start the reminder agent (runs every minute)
 * @param {Function} onRemindersSent - Callback when reminders are sent
 * @returns {Function} Stop function
 */
export const startReminderAgent = (onRemindersSent = null) => {
  let intervalId = null;

  const runAgent = async () => {
    try {
      const results = await processMedicationReminders();
      if (results.sent > 0 && onRemindersSent) {
        onRemindersSent(results);
      }
    } catch (error) {
      console.error('Reminder agent error:', error);
    }
  };

  // Run immediately, then every minute
  runAgent();
  intervalId = setInterval(runAgent, 60 * 1000); // Check every minute

  // Return stop function
  return () => {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
};

