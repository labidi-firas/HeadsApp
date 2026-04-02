const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

//  Template engine 
const TEMPLATES_DIR = path.join(__dirname, '../templates/emails');

/**
 * Load an HTML template and replace all {{PLACEHOLDER}} occurrences.
 * @param {string} name - Template filename without extension (e.g. 'welcome')
 * @param {Object} vars - Key/value pairs for substitution
 * @returns {string} Rendered HTML
 */
function renderTemplate(name, vars) {
  const filePath = path.join(TEMPLATES_DIR, `${name}.html`);
  let html = fs.readFileSync(filePath, 'utf8');
  Object.entries(vars).forEach(([key, value]) => {
    html = html.split(`{{${key}}}`).join(value != null ? String(value) : '');
  });
  return html;
}

//  Transporter 
let transporter;

// Create transporter based on environment
const createTransporter = async () => {
  // Fallback: if SMTP credentials are missing, log emails to console.
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.log('📧 Using console-based email logger (missing SMTP credentials)');
    
    // Return a mock transporter that logs to console
    return {
      sendMail: async (mailOptions) => {
        console.log('\n' + '='.repeat(80));
        console.log('📧 EMAIL SENT (CONSOLE MODE)');
        console.log('='.repeat(80));
        console.log('From:', mailOptions.from);
        console.log('To:', mailOptions.to);
        console.log('Subject:', mailOptions.subject);
        console.log('-'.repeat(80));
        console.log('HTML Preview: Check your code editor or terminal');
        console.log('-'.repeat(80));
        
        // Extract reset URL from HTML if present
        const resetUrlMatch = mailOptions.html?.match(/href="([^"]*reset-password[^"]*)"/);
        if (resetUrlMatch) {
          console.log('🔗 RESET PASSWORD LINK:');
          console.log('   ', resetUrlMatch[1]);
          console.log('-'.repeat(80));
        }
        
        console.log('='.repeat(80) + '\n');
        
        return {
          messageId: `<mock-${Date.now()}@headsapp.local>`,
          accepted: [mailOptions.to],
          response: '250 Message accepted (console mode)'
        };
      }
    };
  }
  
  // Production: Use Gmail or custom SMTP
  transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });
  
  console.log('✅ Gmail SMTP configured');
  return transporter;
};

// Initialize transporter (synchronous in dev mode)
let transporterPromise;
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
  transporterPromise = Promise.resolve(createTransporter());
} else {
  transporterPromise = createTransporter();
}

//  Base send function 
/**
 * Send an email.
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 * @param {string} [options.text]
 */
const sendEmail = async (options) => {
  // Ensure transporter is initialized
  const trans = await transporterPromise;
  
  const mailOptions = {
    from: `HeadsApp <${process.env.EMAIL_USER || 'noreply@headsapp.com'}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  };

  try {
    const info = await trans.sendMail(mailOptions);
    console.log('✅ Email envoyé:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Erreur envoi email:', error);
    throw new Error("Erreur lors de l'envoi de l'email");
  }
};

//  Email functions 

/**
 * Send a password-reset email.
 * @param {string} email
 * @param {string} resetToken
 * @param {string} userName
 */
const sendPasswordResetEmail = async (email, resetToken, userName) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  const html = renderTemplate('password-reset', {
    USER_NAME: userName,
    RESET_URL: resetUrl,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🔐 Réinitialisation de votre mot de passe HeadsApp',
    html,
  });
};

/**
 * Send a password-changed confirmation email.
 * @param {string} email
 * @param {string} userName
 */
const sendPasswordChangedConfirmation = async (email, userName) => {
  const html = renderTemplate('password-changed', {
    USER_NAME: userName,
    DATE: new Date().toLocaleDateString('fr-FR', { dateStyle: 'long' }),
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '✅ Votre mot de passe a été modifié - HeadsApp',
    html,
  });
};

/**
 * Send a welcome email after account creation.
 * @param {string} email
 * @param {string} userName
 * @param {string} userRole
 */
const sendWelcomeEmail = async (email, userName, userRole) => {
  const roleNames = {
    LABORATOIRE: 'Laboratory',
    PARTICIPANT: 'Participant',
    ADMINISTRATEUR: 'Administrator',
  };

  const html = renderTemplate('welcome', {
    USER_NAME: userName,
    USER_EMAIL: email,
    USER_ROLE: roleNames[userRole] || userRole,
    LOGIN_URL: `${process.env.FRONTEND_URL}/login`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🎉 Welcome to HeadsApp - Account Created',
    html,
  });
};

/**
 * Send a 6-digit verification code.
 * @param {string} email
 * @param {string} verificationCode
 * @param {string} userName
 */
const sendVerificationCode = async (email, verificationCode, userName) => {
  const html = renderTemplate('verification-code', {
    USER_NAME: userName,
    VERIFICATION_CODE: verificationCode,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '✉️ Code de vérification HeadsApp',
    html,
  });
};

/**
 * Send a failed-login security alert.
 * @param {string} email
 * @param {string} userName
 * @param {number} attemptCount
 */
const sendFailedLoginAlert = async (email, userName, attemptCount) => {
  const html = renderTemplate('failed-login', {
    USER_NAME: userName,
    ATTEMPT_COUNT: String(attemptCount),
    FORGOT_URL: `${process.env.FRONTEND_URL}/forgot-password`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🔒 Security Alert: Failed Login Attempts Detected',
    html,
  });
};

/**
 * Send credentials to a participant who registered for an event.
 * @param {string} email
 * @param {string} userName
 * @param {string} loginEmail
 * @param {string} password
 */
const sendEventRegistrationCredentials = async (email, userName, loginEmail, password) => {
  const html = renderTemplate('event-registration-credentials', {
    USER_NAME: userName,
    LOGIN_EMAIL: loginEmail,
    PASSWORD: password,
    LOGIN_URL: `${process.env.FRONTEND_URL || 'http://localhost:8080'}/login`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🎉 Welcome to VeriLab - Your Account Credentials',
    html,
  });
};

/**
 * Send credentials to a newly admin-created account.
 * @param {string} email
 * @param {string} userName
 * @param {string} password
 * @param {string} role
 */
const sendAccountCreationCredentials = async (email, userName, password, role) => {
  const roleNames = {
    LABORATOIRE: 'Laboratoire',
    PARTICIPANT: 'Participant',
    ADMINISTRATEUR: 'Administrateur',
  };

  const html = renderTemplate('account-creation-credentials', {
    USER_NAME: userName,
    USER_EMAIL: email,
    PASSWORD: password,
    USER_ROLE: roleNames[role] || role,
    LOGIN_URL: `${process.env.FRONTEND_URL || 'http://localhost:8081'}/login`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🎉 Bienvenue sur HeadsApp - Vos identifiants de connexion',
    html,
  });
};

/**
 * Notify a user that an admin updated their account.
 * @param {string} email
 * @param {string} nom
 * @param {string} prenom
 * @param {string[]} changes
 */
const sendAccountUpdate = async (email, nom, prenom, changes) => {
  const changesList = changes.map((c) => `<li>${c}</li>`).join('');

  const html = renderTemplate('account-update', {
    USER_NOM: nom,
    USER_PRENOM: prenom,
    CHANGES_LIST: changesList,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '🔔 Mise à jour de votre compte HeadsApp',
    html,
  });
};

/**
 * Send a sponsorship approval notification.
 * @param {string} email
 * @param {string} userName
 * @param {string} eventName
 * @param {string} eventDate
 * @param {string} eventLocation
 * @param {string} laboratoryName
 * @param {string} [note]
 */
const sendSponsorshipApprovedEmail = async (email, userName, eventName, eventDate, eventLocation, laboratoryName, note, sponsorshipAmount) => {
  let noteSection = '';
  if (note) {
    noteSection = `
      <div class="note-box">
        <p><strong>Note du laboratoire:</strong></p>
        <p>${note}</p>
      </div>
    `;
  }

  let amountSection = '';
  if (sponsorshipAmount != null) {
    amountSection = `
      <div class="amount-box">
        <p class="amount-label">💰 Montant de la prise en charge</p>
        <p class="amount-value">${Number(sponsorshipAmount).toLocaleString('fr-DZ')} DA</p>
      </div>
    `;
  }

  const html = renderTemplate('sponsorship-approved', {
    USER_NAME: userName,
    EVENT_NAME: eventName,
    EVENT_DATE: eventDate,
    EVENT_LOCATION: eventLocation || 'Non spécifié',
    LABORATORY_NAME: laboratoryName,
    NOTE_SECTION: noteSection,
    AMOUNT_SECTION: amountSection,
    LOGIN_URL: `${process.env.FRONTEND_URL || 'http://localhost:8080'}/login`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '✅ Prise en charge approuvée - HeadsApp',
    html,
  });
};

/**
 * Send a sponsorship rejection notification.
 * @param {string} email
 * @param {string} userName
 * @param {string} eventName
 * @param {string} eventDate
 * @param {string} eventLocation
 * @param {string} laboratoryName
 * @param {string} [note]
 */
/**
 * Send sponsorship request notification to laboratory
 * @param {string} labEmail - Laboratory contact email
 * @param {string} labName - Laboratory name
 * @param {Object} participant - { prenom, nom, email, phone, specialty, fonction, institution, motivation }
 * @param {Object} event - { nom, dateDebut, location }
 * @param {number|null} requestedAmount
 */
const sendSponsorshipRequestEmail = async (labEmail, labName, participant, event, requestedAmount) => {
  const eventDate = new Date(event.dateDebut).toLocaleDateString('fr-FR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  let amountSection = '';
  if (requestedAmount != null) {
    amountSection = `<div class="amount-box">
      <p class="amount-label">💰 Montant demandé par le participant</p>
      <p class="amount-value">${Number(requestedAmount).toLocaleString('fr-DZ')} DA</p>
    </div>`;
  }

  let motivationSection = '';
  if (participant.motivation && participant.motivation.trim()) {
    motivationSection = `<div class="motivation-box">
      <p><strong>Motivation :</strong></p>
      <p>${participant.motivation}</p>
    </div>`;
  }

  const html = renderTemplate('sponsorship-request', {
    LAB_NAME: labName,
    PARTICIPANT_NAME: `${participant.prenom} ${participant.nom}`,
    PARTICIPANT_EMAIL: participant.email,
    PARTICIPANT_PHONE: participant.phone || 'Non renseigné',
    PARTICIPANT_SPECIALTY: participant.specialty,
    PARTICIPANT_FONCTION: participant.fonction,
    PARTICIPANT_INSTITUTION: participant.institution || 'Non renseignée',
    EVENT_NAME: event.nom,
    EVENT_DATE: eventDate,
    AMOUNT_SECTION: amountSection,
    MOTIVATION_SECTION: motivationSection,
    SPONSORSHIP_URL: `${process.env.FRONTEND_URL || 'http://localhost:8080'}/sponsorship-requests`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: labEmail,
    subject: `📋 Nouvelle demande de prise en charge — ${event.nom} — HeadsApp`,
    html,
  });
};

const sendSponsorshipRejectedEmail = async (email, userName, eventName, eventDate, eventLocation, laboratoryName, note) => {
  let noteSection = '';
  if (note) {
    noteSection = `
      <div class="note-box">
        <p><strong>Raison du refus:</strong></p>
        <p>${note}</p>
      </div>
    `;
  }

  const html = renderTemplate('sponsorship-rejected', {
    USER_NAME: userName,
    EVENT_NAME: eventName,
    EVENT_DATE: eventDate,
    EVENT_LOCATION: eventLocation || 'Non spécifié',
    LABORATORY_NAME: laboratoryName,
    NOTE_SECTION: noteSection,
    EVENTS_URL: `${process.env.FRONTEND_URL || 'http://localhost:8080'}/events`,
    YEAR: new Date().getFullYear(),
  });

  await sendEmail({
    to: email,
    subject: '❌ Demande de prise en charge - HeadsApp',
    html,
  });
};

/**
 * Notify admins when a participant requests sponsorship from a laboratory
 * that is not in the platform yet.
 * @param {string[]} adminEmails
 * @param {Object} payload
 */
const sendNewLaboratoryRequestToAdmins = async (adminEmails, payload) => {
  if (!Array.isArray(adminEmails) || adminEmails.length === 0) return;

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
      <h2 style="margin-bottom: 8px;">New External Laboratory Request</h2>
      <p style="margin-top: 0; color: #4b5563;">
        A participant submitted an event registration and requested a laboratory that is not yet in the system.
      </p>

      <h3 style="margin-bottom: 6px;">Participant</h3>
      <ul style="margin-top: 0;">
        <li><strong>Name:</strong> ${payload.participantName}</li>
        <li><strong>Email:</strong> ${payload.participantEmail}</li>
        <li><strong>Phone:</strong> ${payload.participantPhone || '-'}</li>
        <li><strong>Specialty:</strong> ${payload.participantSpecialty || '-'}</li>
        <li><strong>Function:</strong> ${payload.participantFunction || '-'}</li>
        <li><strong>Institution:</strong> ${payload.participantInstitution || '-'}</li>
      </ul>

      <h3 style="margin-bottom: 6px;">Event</h3>
      <ul style="margin-top: 0;">
        <li><strong>Title:</strong> ${payload.eventName}</li>
        <li><strong>Date:</strong> ${payload.eventDate || '-'}</li>
      </ul>

      <h3 style="margin-bottom: 6px;">Requested Laboratory (not in platform)</h3>
      <ul style="margin-top: 0;">
        <li><strong>Name:</strong> ${payload.laboratoryName}</li>
        <li><strong>Email:</strong> ${payload.laboratoryEmail}</li>
        <li><strong>Phone:</strong> ${payload.laboratoryPhone}</li>
      </ul>

      <p style="margin-top: 16px; color: #111827;">
        Please create a laboratory account and contact this lab to complete onboarding.
      </p>
    </div>
  `;

  await sendEmail({
    to: adminEmails.join(','),
    subject: `New laboratory onboarding request - ${payload.eventName}`,
    html,
  });
};

//  Exports 
module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendPasswordChangedConfirmation,
  sendWelcomeEmail,
  sendVerificationCode,
  sendFailedLoginAlert,
  sendEventRegistrationCredentials,
  sendAccountCreationCredentials,
  sendAccountUpdate,
  sendSponsorshipRequestEmail,
  sendSponsorshipApprovedEmail,
  sendSponsorshipRejectedEmail,
  sendNewLaboratoryRequestToAdmins,
  transporter,
};
