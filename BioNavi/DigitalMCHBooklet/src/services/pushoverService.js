/**
 * Pushover Notification Service
 * Sends push notifications via Pushover API
 */

/**
 * Send a notification via Pushover API
 * @param {string} message - The message to send
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const sendPushoverNotification = async (message) => {
  try {
    const token = import.meta.env.VITE_PUSHOVER_API;
    const user = import.meta.env.VITE_PUSHOVER_USER;

    if (!token || !user) {
      throw new Error('Pushover API credentials not configured. Please set VITE_PUSHOVER_API and VITE_PUSHOVER_USER in your .env file');
    }

    const formData = new URLSearchParams({
      token: token,
      user: user,
      message: message,
    });

    const response = await fetch('https://api.pushover.net/1/messages.json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const result = await response.json();

    if (response.ok && result.status === 1) {
      return { success: true };
    } else {
      throw new Error(result.errors?.[0] || 'Failed to send notification');
    }
  } catch (error) {
    console.error('Error sending Pushover notification:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to send notification' 
    };
  }
};


