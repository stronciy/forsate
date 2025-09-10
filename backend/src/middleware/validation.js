import { validationResult } from 'express-validator';
import { getErrorMessage, getLanguageFromRequest } from '../lib/i18n/index.js';

// Middleware to handle validation errors
export const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const language = getLanguageFromRequest(req);
    const translatedError = getErrorMessage('validation_error', language);
    console.log('🔍 Validation error - Language:', language, 'Translated:', translatedError);
    
    const errorMessages = errors.array().map(error => ({
      type: 'field',
      msg: error.msg,
      path: error.path,
      location: 'body',
      value: error.value
    }));

    return res.status(400).json({
      success: false,
      error: translatedError,
      details: errorMessages
    });
  }

  next();
};

// Email settings validation middleware
export const validateEmailSettings = (req, res, next) => {
  const {
    smtp_host,
    smtp_port,
    smtp_secure,
    smtp_auth_user,
    smtp_auth_pass,
    from_email,
    from_name,
    reply_to_email,
    encryption_type,
    connection_timeout,
    socket_timeout
  } = req.body;

  const errors = [];

  // Required field validations
  if (!smtp_host || typeof smtp_host !== 'string' || smtp_host.trim().length === 0) {
    errors.push({ field: 'smtp_host', message: 'SMTP host is required and must be a valid string' });
  }

  // Convert smtp_port to integer if it's a string
  const portNumber = typeof smtp_port === 'string' ? parseInt(smtp_port, 10) : smtp_port;
  if (!smtp_port || !Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
    errors.push({ field: 'smtp_port', message: 'SMTP port must be a valid integer between 1 and 65535' });
  } else {
    // Update the request body with the parsed integer
    req.body.smtp_port = portNumber;
    
    // Handle empty or missing encryption_type - default to NONE
    let finalEncryptionType = encryption_type;
    if (!encryption_type || encryption_type.trim() === '') {
      req.body.encryption_type = 'NONE';
      finalEncryptionType = 'NONE';
    }

    // Logical validations - flexible encryption type validation
    // Allow NONE for testing and development environments
    if (portNumber === 465 && !['SSL', 'TLS', 'NONE'].includes(finalEncryptionType)) {
      errors.push({ field: 'encryption_type', message: 'Encryption type should be SSL, TLS, or NONE when using port 465' });
    }

    if (portNumber === 587 && !['TLS', 'STARTTLS', 'SSL', 'NONE'].includes(finalEncryptionType)) {
      errors.push({ field: 'encryption_type', message: 'Encryption type should be TLS, STARTTLS, SSL, or NONE when using port 587' });
    }

    if (portNumber === 25 && !['NONE', 'STARTTLS'].includes(finalEncryptionType)) {
      errors.push({ field: 'encryption_type', message: 'Encryption type should be NONE or STARTTLS when using port 25' });
    }
  }

  if (!smtp_auth_user || typeof smtp_auth_user !== 'string' || smtp_auth_user.trim().length === 0) {
    errors.push({ field: 'smtp_auth_user', message: 'SMTP authentication user is required' });
  }

  if (!smtp_auth_pass || typeof smtp_auth_pass !== 'string' || smtp_auth_pass.trim().length === 0) {
    errors.push({ field: 'smtp_auth_pass', message: 'SMTP authentication password is required' });
  }

  if (!from_email || typeof from_email !== 'string' || from_email.trim().length === 0) {
    errors.push({ field: 'from_email', message: 'From email address is required' });
  } else {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(from_email)) {
      errors.push({ field: 'from_email', message: 'From email must be a valid email address' });
    }
  }

  // Optional field validations
  if (reply_to_email && typeof reply_to_email === 'string' && reply_to_email.trim().length > 0) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(reply_to_email)) {
      errors.push({ field: 'reply_to_email', message: 'Reply-to email must be a valid email address' });
    }
  }

  if (from_name && (typeof from_name !== 'string' || from_name.trim().length === 0)) {
    errors.push({ field: 'from_name', message: 'From name must be a valid string if provided' });
  }

  // Encryption type validation is handled above in port-specific logic

  if (smtp_secure !== undefined && typeof smtp_secure !== 'boolean') {
    errors.push({ field: 'smtp_secure', message: 'SMTP secure must be a boolean value' });
  }



  // Convert timeout values to integers if they're strings
  if (connection_timeout !== undefined) {
    const timeoutNumber = typeof connection_timeout === 'string' ? parseInt(connection_timeout, 10) : connection_timeout;
    if (!Number.isInteger(timeoutNumber) || timeoutNumber < 1000) {
      errors.push({ field: 'connection_timeout', message: 'Connection timeout must be an integer >= 1000 milliseconds' });
    } else {
      req.body.connection_timeout = timeoutNumber;
    }
  }

  if (socket_timeout !== undefined) {
    const timeoutNumber = typeof socket_timeout === 'string' ? parseInt(socket_timeout, 10) : socket_timeout;
    if (!Number.isInteger(timeoutNumber) || timeoutNumber < 1000) {
      errors.push({ field: 'socket_timeout', message: 'Socket timeout must be an integer >= 1000 milliseconds' });
    } else {
      req.body.socket_timeout = timeoutNumber;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: 'Email settings validation failed',
      details: errors
    });
  }

  next();
};
