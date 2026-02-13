const nodemailer = require('nodemailer');

/**
 * Configuration du service d'envoi d'emails
 */

// Créer un transporteur d'emails
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail', // gmail, outlook, etc.
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD, // App password pour Gmail
  },
});

/**
 * Envoyer un email
 * @param {Object} options - Options de l'email
 * @param {String} options.to - Email destinataire
 * @param {String} options.subject - Sujet de l'email
 * @param {String} options.html - Contenu HTML de l'email
 * @param {String} options.text - Contenu texte de l'email (optionnel)
 * @returns {Promise}
 */
const sendEmail = async (options) => {
  const mailOptions = {
    from: `HeadsApp <${process.env.EMAIL_USER}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email envoyé:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Erreur envoi email:', error);
    throw new Error('Erreur lors de l\'envoi de l\'email');
  }
};

/**
 * Envoyer un email de réinitialisation de mot de passe
 * @param {String} email - Email du destinataire
 * @param {String} resetToken - Token de réinitialisation
 * @param {String} userName - Nom de l'utilisateur
 */
const sendPasswordResetEmail = async (email, resetToken, userName) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #999; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔐 Réinitialisation de mot de passe</h1>
        </div>
        <div class="content">
          <p>Bonjour <strong>${userName}</strong>,</p>
          
          <p>Vous avez demandé la réinitialisation de votre mot de passe sur <strong>HeadsApp</strong>.</p>
          
          <p>Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :</p>
          
          <center>
            <a href="${resetUrl}" class="button">Réinitialiser mon mot de passe</a>
          </center>
          
          <p>Ou copiez ce lien dans votre navigateur :</p>
          <p style="background: #e9ecef; padding: 10px; border-radius: 5px; word-break: break-all;">
            ${resetUrl}
          </p>
          
          <div class="warning">
            <strong>⚠️ Important :</strong>
            <ul>
              <li>Ce lien est valide pendant <strong>1 heure</strong></li>
              <li>Si vous n'avez pas demandé cette réinitialisation, ignorez cet email</li>
              <li>Ne partagez jamais ce lien avec personne</li>
            </ul>
          </div>
          
          <p>Cordialement,<br>L'équipe HeadsApp</p>
        </div>
        <div class="footer">
          <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
          <p>&copy; 2026 HeadsApp - Système de Vérification de Prise en Charge</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Bonjour ${userName},
    
    Vous avez demandé la réinitialisation de votre mot de passe sur HeadsApp.
    
    Cliquez sur ce lien pour réinitialiser votre mot de passe :
    ${resetUrl}
    
    Ce lien est valide pendant 1 heure.
    
    Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
    
    Cordialement,
    L'équipe HeadsApp
  `;

  await sendEmail({
    to: email,
    subject: '🔐 Réinitialisation de votre mot de passe HeadsApp',
    html,
    text,
  });
};

/**
 * Envoyer un email de confirmation de changement de mot de passe
 * @param {String} email - Email du destinataire
 * @param {String} userName - Nom de l'utilisateur
 */
const sendPasswordChangedConfirmation = async (email, userName) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .success { background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Mot de passe modifié</h1>
        </div>
        <div class="content">
          <p>Bonjour <strong>${userName}</strong>,</p>
          
          <div class="success">
            <strong>✅ Succès !</strong><br>
            Votre mot de passe a été modifié avec succès.
          </div>
          
          <p>Si vous n'êtes pas à l'origine de cette modification, contactez immédiatement notre support.</p>
          
          <p>Cordialement,<br>L'équipe HeadsApp</p>
        </div>
        <div class="footer">
          <p>&copy; 2026 HeadsApp</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: email,
    subject: '✅ Votre mot de passe a été modifié - HeadsApp',
    html,
  });
};

/**
 * Envoyer un email de bienvenue
 * @param {String} email - Email du destinataire
 * @param {String} userName - Nom de l'utilisateur
 * @param {String} userRole - Rôle de l'utilisateur
 */
const sendWelcomeEmail = async (email, userName, userRole) => {
  const roleNames = {
    LABORATOIRE: 'Laboratory',
    PARTICIPANT: 'Participant',
    ADMINISTRATEUR: 'Administrator'
  };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #999; }
        .success { background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0; }
        .info-box { background: white; border: 1px solid #e0e0e0; padding: 15px; border-radius: 5px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Welcome to HeadsApp!</h1>
        </div>
        <div class="content">
          <p>Hello <strong>${userName}</strong>,</p>
          
          <div class="success">
            <strong>✅ Account created successfully!</strong><br>
            Welcome to the HeadsApp platform.
          </div>
          
          <div class="info-box">
            <p><strong>Your account information:</strong></p>
            <ul>
              <li><strong>Email:</strong> ${email}</li>
              <li><strong>Role:</strong> ${roleNames[userRole] || userRole}</li>
              <li><strong>Status:</strong> Active</li>
            </ul>
          </div>
          
          <p>You can now log in and access all platform features.</p>
          
          <center>
            <a href="${process.env.FRONTEND_URL}/login" class="button">Sign In Now</a>
          </center>
          
          <p>If you have any questions or need help, don't hesitate to contact our support team.</p>
          
          <p>Best regards,<br>The HeadsApp Team</p>
        </div>
        <div class="footer">
          <p>This email was sent automatically, please do not reply.</p>
          <p>&copy; 2026 HeadsApp</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: email,
    subject: '🎉 Welcome to HeadsApp - Account Created',
    html,
  });
};

/**
 * Envoyer un code de vérification à 6 chiffres
 * @param {String} email - Email du destinataire
 * @param {String} verificationCode - Code à 6 chiffres
 * @param {String} userName - Nom de l'utilisateur
 */
const sendVerificationCode = async (email, verificationCode, userName) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .code-box { background: white; border: 3px solid #667eea; padding: 30px; border-radius: 10px; text-align: center; margin: 30px 0; }
        .code { font-size: 48px; font-weight: bold; letter-spacing: 10px; color: #667eea; font-family: 'Courier New', monospace; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #999; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✉️ Vérification de votre email</h1>
        </div>
        <div class="content">
          <p>Bonjour <strong>${userName}</strong>,</p>
          
          <p>Bienvenue sur <strong>HeadsApp</strong> ! Pour activer votre compte, veuillez utiliser le code de vérification ci-dessous :</p>
          
          <div class="code-box">
            <p style="margin: 0; font-size: 14px; color: #666;">Votre code de vérification :</p>
            <div class="code">${verificationCode}</div>
          </div>
          
          <p style="text-align: center; font-size: 16px;">Entrez ce code sur la page de vérification pour confirmer votre email.</p>
          
          <div class="warning">
            <strong>⚠️ Important :</strong>
            <ul>
              <li>Ce code est valide pendant <strong>10 minutes</strong></li>
              <li>Si vous n'avez pas créé de compte, ignorez cet email</li>
              <li>Ne partagez jamais ce code avec personne</li>
            </ul>
          </div>
          
          <p>Cordialement,<br>L'équipe HeadsApp</p>
        </div>
        <div class="footer">
          <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
          <p>&copy; 2026 HeadsApp - Système de Vérification de Prise en Charge</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Bonjour ${userName},
    
    Bienvenue sur HeadsApp !
    
    Votre code de vérification : ${verificationCode}
    
    Ce code est valide pendant 10 minutes.
    
    Si vous n'avez pas créé de compte, ignorez cet email.
    
    Cordialement,
    L'équipe HeadsApp
  `;

  await sendEmail({
    to: email,
    subject: '✉️ Code de vérification HeadsApp',
    html,
    text,
  });
};

/**
 * Send security alert email for failed login attempts
 * @param {string} email - User email
 * @param {string} userName - User name
 * @param {number} attemptCount - Number of failed attempts
 */
const sendFailedLoginAlert = async (email, userName, attemptCount) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
      <div style="background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">🔒 Security Alert</h1>
      </div>
      
      <div style="background-color: white; padding: 40px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <p style="color: #374151; font-size: 16px; line-height: 1.6;">
          Hello <strong>${userName}</strong>,
        </p>
        
        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; border-radius: 4px;">
          <p style="color: #991b1b; margin: 0; font-weight: 600;">
            ⚠️ We detected ${attemptCount} failed login attempts on your account.
          </p>
        </div>
        
        <p style="color: #374151; font-size: 16px; line-height: 1.6;">
          If this was you, please make sure you're using the correct password. If you've forgotten your password, you can reset it using the link below:
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.FRONTEND_URL}/forgot-password" 
             style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
            Reset Password
          </a>
        </div>
        
        <p style="color: #374151; font-size: 16px; line-height: 1.6;">
          <strong>If this wasn't you:</strong>
        </p>
        <ul style="color: #374151; font-size: 14px; line-height: 1.8;">
          <li>Someone may be trying to access your account</li>
          <li>Please reset your password immediately</li>
          <li>Enable two-factor authentication if available</li>
          <li>Contact our support team if you need assistance</li>
        </ul>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 12px; line-height: 1.6;">
            This is an automated security notification from HeadsApp. Please do not reply to this email.
          </p>
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 20px;">
        <p style="color: #9ca3af; font-size: 12px;">
          © 2025 HeadsApp - All rights reserved
        </p>
      </div>
    </div>
  `;

  const text = `
    Security Alert - Failed Login Attempts
    
    Hello ${userName},
    
    We detected ${attemptCount} failed login attempts on your account.
    
    If this was you, please make sure you're using the correct password.
    If you've forgotten your password, you can reset it here: ${process.env.FRONTEND_URL}/forgot-password
    
    If this wasn't you, someone may be trying to access your account. Please reset your password immediately.
    
    Best regards,
    The HeadsApp Security Team
  `;

  await sendEmail({
    to: email,
    subject: '🔒 Security Alert: Failed Login Attempts Detected',
    html,
    text,
  });
};

/**
 * Send event registration credentials email
 * @param {String} email - User email
 * @param {String} userName - User name
 * @param {String} loginEmail - Login email
 * @param {String} password - Generated password
 */
const sendEventRegistrationCredentials = async (email, userName, loginEmail, password) => {
  const loginUrl = `${process.env.FRONTEND_URL || 'http://localhost:8080'}/login`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .credentials-box { background: white; border: 2px solid #667eea; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .credential-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e9ecef; }
        .credential-label { font-weight: bold; color: #667eea; }
        .credential-value { font-family: 'Courier New', monospace; background: #f8f9fa; padding: 5px 10px; border-radius: 4px; }
        .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
        .footer { text-align: center; color: #6c757d; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Welcome to VeriLab!</h1>
          <p>Your Account Has Been Created</p>
        </div>
        <div class="content">
          <p>Hello <strong>${userName}</strong>,</p>
          
          <p>Your account has been successfully created! You can now access the VeriLab platform and manage your event registrations.</p>
          
          <div class="credentials-box">
            <h3 style="margin-top: 0; color: #667eea;">🔐 Your Login Credentials</h3>
            <div class="credential-row">
              <span class="credential-label">Email:</span>
              <span class="credential-value">${loginEmail}</span>
            </div>
            <div class="credential-row" style="border-bottom: none;">
              <span class="credential-label">Password:</span>
              <span class="credential-value">${password}</span>
            </div>
          </div>
          
          <div class="warning">
            <strong>⚠️ Important:</strong> Please change your password after your first login for security purposes.
          </div>
          
          <div style="text-align: center;">
            <a href="${loginUrl}" class="button">Login to Your Account</a>
          </div>
          
          <h3 style="color: #667eea;">What's Next?</h3>
          <ul>
            <li>Login to your account using the credentials above</li>
            <li>Complete your profile information</li>
            <li>View and manage your event registrations</li>
            <li>Update your password in account settings</li>
          </ul>
          
          <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
          
          <p>Best regards,<br>
          <strong>The VeriLab Team</strong></p>
        </div>
        <div class="footer">
          <p>This email was sent because you registered for an event on our platform.</p>
          <p>© 2025 HeadsApp - VeriLab. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Welcome to VeriLab!
    
    Hello ${userName},
    
    Your account has been successfully created! Here are your login credentials:
    
    Email: ${loginEmail}
    Password: ${password}
    
    Login URL: ${loginUrl}
    
    Important: Please change your password after your first login for security purposes.
    
    What's Next?
    - Login to your account using the credentials above
    - Complete your profile information
    - View and manage your event registrations
    - Update your password in account settings
    
    If you have any questions, please contact our support team.
    
    Best regards,
    The VeriLab Team
  `;

  await sendEmail({
    to: email,
    subject: '🎉 Welcome to VeriLab - Your Account Credentials',
    html,
    text,
  });
};

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendPasswordChangedConfirmation,
  sendWelcomeEmail,
  sendVerificationCode,
  sendFailedLoginAlert,
  sendEventRegistrationCredentials,
  transporter,
};
