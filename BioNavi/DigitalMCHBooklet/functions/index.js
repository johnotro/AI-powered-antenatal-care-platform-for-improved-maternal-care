/* eslint-disable no-console */
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const emailjs = require('@emailjs/nodejs');

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Helper to resolve environment / functions config values.
 * Configure using:
 * firebase functions:config:set emailjs.service_id="..." emailjs.template_id="..." emailjs.public_key="..."
 */
const emailJSConfig = functions.config().emailjs || {};

/**
 * Format Firestore timestamp/string/date into a friendly date string.
 * @param {any} value
 * @returns {string}
 */
const formatDueDate = (value) => {
  if (!value) return 'Date not specified';

  try {
    if (typeof value === 'string') {
      return new Date(value).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }

    if (value.toDate && typeof value.toDate === 'function') {
      return value.toDate().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }

    return new Date(value).toLocaleDateString();
  } catch (error) {
    console.warn('Unable to format due date, returning raw value', value, error);
    return value;
  }
};

/**
 * Build the HTML body for the reminder email.
 * @param {Object} params
 * @param {string} params.motherName
 * @param {string} params.message
 * @param {string} params.dueDate
 * @param {string} params.hospital
 * @returns {string}
 */
const buildEmailTemplate = ({ motherName, message, dueDate, hospital }) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #1f2937; padding: 12px;">
    <header style="padding-bottom: 12px; border-bottom: 2px solid #0f766e;">
      <h2 style="margin: 0; color: #0f766e;">Hello ${motherName || 'Mama'} 🌷</h2>
    </header>

    <main style="margin-top: 16px;">
      <p>We hope you are well! This is a gentle reminder from your Digital MCH care team.</p>

      <section style="background: #f0fdfa; border-left: 4px solid #0f766e; padding: 12px 16px; border-radius: 12px; margin: 20px 0;">
        <p style="margin: 0;"><strong>Reminder:</strong> ${message || 'Your upcoming ANC visit'}</p>
        <p style="margin: 8px 0 0;"><strong>Due Date:</strong> ${dueDate}</p>
        <p style="margin: 8px 0 0;"><strong>Hospital:</strong> ${hospital || 'Your registered facility'}</p>
      </section>

      <p style="margin-top: 12px;">Keep up with your ANC visits, Mama ❤️ We’re cheering you on every step of the way.</p>
      <p>Consistent antenatal visits help ensure you and your baby stay healthy.</p>
    </main>

    <footer style="margin-top: 24px; border-top: 1px solid #d1d5db; padding-top: 12px; font-size: 0.9rem; color: #6b7280;">
      Warm regards,<br/>
      <strong>Digital MCH Team</strong><br/>
      Empowering Healthy Mothers and Babies
    </footer>
  </div>
`;

const buildImmunizationEmailTemplate = ({
  motherName,
  vaccine,
  dose,
  dateAdministered,
  status,
  nextDoseDate,
  provider,
  notes,
  isCreate,
}) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #1f2937; padding: 12px;">
    <header style="padding-bottom: 12px; border-bottom: 2px solid #0f766e;">
      <h2 style="margin: 0; color: #0f766e;">Hello ${motherName || 'Mama'} 💉</h2>
    </header>

    <main style="margin-top: 16px;">
      <p>${isCreate ? 'We have recorded a new maternal immunization in your Digital MCH booklet.' : 'We have an important update about your maternal immunization schedule.'}</p>

      <section style="background: #fdf2f8; border-left: 4px solid #db2777; padding: 12px 16px; border-radius: 12px; margin: 20px 0;">
        <p style="margin: 0;"><strong>Vaccine:</strong> ${vaccine || 'Vaccine'}</p>
        ${dose ? `<p style="margin: 8px 0 0;"><strong>Dose:</strong> ${dose}</p>` : ''}
        ${dateAdministered ? `<p style="margin: 8px 0 0;"><strong>Date Given:</strong> ${dateAdministered}</p>` : ''}
        ${status ? `<p style="margin: 8px 0 0;"><strong>Status:</strong> ${status}</p>` : ''}
        ${nextDoseDate ? `<p style="margin: 8px 0 0;"><strong>Next Dose:</strong> ${nextDoseDate}</p>` : ''}
        ${provider ? `<p style="margin: 8px 0 0;"><strong>Provider:</strong> ${provider}</p>` : ''}
      </section>

      ${notes ? `<p style="margin-top: 12px;"><strong>Notes from your care team:</strong> ${notes}</p>` : ''}
      <p style="margin-top: 12px;">Please keep your maternal health booklet updated and present it during your next clinic visit.</p>
    </main>

    <footer style="margin-top: 24px; border-top: 1px solid #d1d5db; padding-top: 12px; font-size: 0.9rem; color: #6b7280;">
      With care,<br/>
      <strong>Digital MCH Team</strong><br/>
      Empowering Healthy Mothers and Babies
    </footer>
  </div>
`;

exports.sendEmailReminder = functions.firestore
  .document('mothers/{motherId}/reminders/{reminderId}')
  .onCreate(async (snap, context) => {
    const reminder = snap.data();
    const { motherId } = context.params;

    if (!emailJSConfig.service_id || !emailJSConfig.template_id || !emailJSConfig.public_key) {
      console.error('❌ EmailJS credentials not configured. Set functions config for emailjs.service_id, emailjs.template_id, emailjs.public_key (and optional emailjs.private_key).');
      return null;
    }

    try {
      const motherDoc = await db.collection('mothers').doc(motherId).get();

      if (!motherDoc.exists) {
        console.log('❌ Mother record not found for reminder:', motherId);
        return null;
      }

      const motherData = motherDoc.data() || {};
      const recipientEmail =
        motherData.email ||
        motherData?.profile?.email ||
        motherData?.contact?.email ||
        null;

      if (!recipientEmail) {
        console.log('❌ No email address on file for mother:', motherId);
        return null;
      }

      const motherName = motherData.name || motherData?.profile?.name || 'Mama';
      const hospitalName = reminder.hospital || motherData.hospital || motherData?.profile?.facility || null;

      const dueDateDisplay = formatDueDate(reminder.dueDate || reminder.dueDateTimestamp);
      const message = reminder.message || reminder.title || 'Your upcoming ANC visit';

      const templateParams = {
        to_email: recipientEmail,
        name: motherName,
        message,
        due_date: dueDateDisplay,
        hospital: hospitalName || 'Your registered facility',
      };

      await emailjs.send(
        emailJSConfig.service_id,
        emailJSConfig.template_id,
        templateParams,
        {
          publicKey: emailJSConfig.public_key,
          privateKey: emailJSConfig.private_key,
        },
      );

      console.log(`✅ EmailJS reminder sent to ${recipientEmail} for reminder ${context.params.reminderId}`);
    } catch (error) {
      console.error('❌ Error sending EmailJS reminder:', error);
    }

    return null;
  });

exports.sendMaternalImmunizationEmail = functions.firestore
  .document('immunizations/{immunizationId}')
  .onWrite(async (change, context) => {
    if (!emailJSConfig.service_id || !emailJSConfig.template_id || !emailJSConfig.public_key) {
      console.error('❌ EmailJS credentials not configured. Set functions config for emailjs.service_id, emailjs.template_id, emailjs.public_key (and optional emailjs.private_key).');
      return null;
    }

    const after = change.after.exists ? change.after.data() : null;
    const before = change.before.exists ? change.before.data() : null;

    if (!after) {
      // Deleted document - nothing to send.
      return null;
    }

    const isCreate = !change.before.exists;
    const statusChanged = before ? before.status !== after.status : false;

    const extractDateValue = (data) =>
      data?.dateAdministered ||
      data?.administeredOn ||
      data?.date ||
      data?.dateAdministeredTimestamp ||
      null;

    const extractNextDoseValue = (data) =>
      data?.nextDoseDate ||
      data?.nextDose ||
      data?.scheduledDate ||
      data?.nextDoseTimestamp ||
      null;

    const previousNextDose = before ? extractNextDoseValue(before) : null;
    const currentNextDose = extractNextDoseValue(after);

    const nextDoseChanged =
      isCreate ||
      (JSON.stringify(previousNextDose) !== JSON.stringify(currentNextDose) && currentNextDose);

    if (!isCreate && !statusChanged && !nextDoseChanged) {
      // No meaningful change that warrants an email.
      return null;
    }

    const motherId = after.motherId;
    if (!motherId) {
      console.warn('❌ Maternal immunization missing motherId. Skipping email.');
      return null;
    }

    try {
      const motherDoc = await db.collection('mothers').doc(motherId).get();

      if (!motherDoc.exists) {
        console.warn('❌ Mother record not found for immunization:', motherId);
        return null;
      }

      const motherData = motherDoc.data() || {};
      const recipientEmail =
        motherData.email ||
        motherData?.profile?.email ||
        motherData?.contact?.email ||
        null;

      if (!recipientEmail) {
        console.warn('❌ No email address on file for mother:', motherId);
        return null;
      }

      const motherName = motherData.name || motherData?.profile?.name || 'Mama';
      const vaccineName = after.vaccine || after.vaccineName || 'Vaccine';
      const doseLabel = after.dose || after.doseNumber || null;
      const statusLabel = after.status || after.state || null;
      const providerName = after.administeredBy || after.provider || null;
      const notes = after.notes || null;

      const dateAdministeredDisplay = formatDueDate(extractDateValue(after));
      const nextDoseDisplay = currentNextDose ? formatDueDate(currentNextDose) : null;

      const templateParams = {
        to_email: recipientEmail,
        motherName,
        vaccine: vaccineName,
        dose: doseLabel,
        date_administered: dateAdministeredDisplay,
        status: statusLabel || (isCreate ? 'Recorded' : 'Updated'),
        next_dose_date: nextDoseDisplay,
        provider: providerName || 'Your care team',
        notes: notes || '',
        is_create: isCreate ? 'true' : 'false',
      };

      const subject = isCreate
        ? `Maternal Immunization Recorded: ${vaccineName}`
        : nextDoseChanged && currentNextDose
        ? `Upcoming Dose Reminder: ${vaccineName}`
        : `Immunization Update: ${vaccineName}`;

      await emailjs.send(
        emailJSConfig.service_id,
        emailJSConfig.template_id,
        {
          ...templateParams,
          subject,
        },
        {
          publicKey: emailJSConfig.public_key,
          privateKey: emailJSConfig.private_key,
        },
      );

      console.log(`✅ Maternal immunization EmailJS message sent to ${recipientEmail} for ${context.params.immunizationId}`);
    } catch (error) {
      console.error('❌ Error sending maternal immunization EmailJS message:', error);
    }

    return null;
  });


