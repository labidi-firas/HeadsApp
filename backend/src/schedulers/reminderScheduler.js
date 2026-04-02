const cron = require('node-cron');
const { sendEventReminders } = require('../services/callReminderService');

/**
 * Start the daily call-reminder cron job.
 * Fires every day at 10:00 AM (Africa/Algiers timezone).
 * Finds all PUBLISHED events scheduled for the next day and calls registered
 * participants that have a phone number.
 */
function startReminderScheduler() {
  // Cron: "0 10 * * *" = every day at 10:00 AM
  cron.schedule(
    '0 10 * * *',
    async () => {
      console.log('[Scheduler] ⏰ Running daily call reminders…');
      try {
        const count = await sendEventReminders();
        console.log(`[Scheduler] ✓ Done — ${count} calls initiated.`);
      } catch (err) {
        console.error('[Scheduler] ✗ Error during reminders:', err.message);
      }
    },
    { timezone: 'Africa/Algiers' }
  );

  console.log('[Scheduler] Call reminder scheduler started (daily @ 10:00 Africa/Algiers)');
}

module.exports = { startReminderScheduler };
