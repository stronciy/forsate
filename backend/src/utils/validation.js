// Email validation
export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim().toLowerCase());
};

// Password validation - at least 8 characters
export const validatePassword = (password) => {
  if (!password || typeof password !== 'string') {
    return false;
  }
  
  return password.length >= 8;
};

// Name validation - at least 2 characters, only letters and spaces
export const validateName = (name) => {
  if (!name || typeof name !== 'string') {
    return false;
  }
  
  const trimmedName = name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 50) {
    return false;
  }
  
  // Allow letters, spaces, hyphens, and apostrophes
  const nameRegex = /^[a-zA-Z\u0600-\u06FF\s\-']+$/;
  return nameRegex.test(trimmedName);
};

// Normalize phone number to international format
export const normalizePhone = (phone) => {
  if (!phone || typeof phone !== 'string') {
    return null;
  }

  // Remove all non-digit characters except +
  let cleanPhone = phone.replace(/[^\d+]/g, '');

  // If phone doesn't start with +, add it (assuming it's international format)
  if (!cleanPhone.startsWith('+')) {
    cleanPhone = '+' + cleanPhone;
  }

  return cleanPhone;
};

// Phone validation - basic international format
export const validatePhone = (phone) => {
  if (!phone || typeof phone !== 'string') {
    return false;
  }

  const normalizedPhone = normalizePhone(phone);

  // Check if it's a valid international format
  // Should start with + and have 7-15 digits
  const phoneRegex = /^\+\d{7,15}$/;
  return phoneRegex.test(normalizedPhone);
};

// Gender validation
export const validateGender = (gender) => {
  if (!gender) {
    return true; // Gender is optional
  }
  
  const validGenders = ['male', 'female', 'other'];
  return validGenders.includes(gender.toLowerCase());
};

// URL validation
export const validateUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// Sanitize input - remove potentially harmful characters
export const sanitizeInput = (input) => {
  if (!input || typeof input !== 'string') {
    return '';
  }
  
  return input.trim().replace(/[<>]/g, '');
};

// Validate UUID
export const validateUUID = (uuid) => {
  if (!uuid || typeof uuid !== 'string') {
    return false;
  }
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

// Validate date
export const validateDate = (date) => {
  if (!date) {
    return false;
  }
  
  const parsedDate = new Date(date);
  return !isNaN(parsedDate.getTime());
};

// Validate positive number
export const validatePositiveNumber = (number) => {
  const num = parseFloat(number);
  return !isNaN(num) && num > 0;
};

// Validate integer
export const validateInteger = (number) => {
  const num = parseInt(number, 10);
  return !isNaN(num) && Number.isInteger(num);
};

// Validate positive integer
export const validatePositiveInteger = (number) => {
  const num = parseInt(number, 10);
  return !isNaN(num) && Number.isInteger(num) && num > 0;
};

// Validate string length
export const validateStringLength = (str, minLength = 0, maxLength = Infinity) => {
  if (!str || typeof str !== 'string') {
    return minLength === 0;
  }
  
  const length = str.trim().length;
  return length >= minLength && length <= maxLength;
};

// Validate array
export const validateArray = (arr, minLength = 0, maxLength = Infinity) => {
  if (!Array.isArray(arr)) {
    return minLength === 0;
  }
  
  return arr.length >= minLength && arr.length <= maxLength;
};

// Validate enum value
export const validateEnum = (value, validValues) => {
  if (!Array.isArray(validValues)) {
    return false;
  }
  
  return validValues.includes(value);
};

// Validate file type
export const validateFileType = (filename, allowedTypes) => {
  if (!filename || !Array.isArray(allowedTypes)) {
    return false;
  }
  
  const extension = filename.toLowerCase().split('.').pop();
  return allowedTypes.includes(extension);
};

// Validate file size (in bytes)
export const validateFileSize = (size, maxSize) => {
  const fileSize = parseInt(size, 10);
  const maxFileSize = parseInt(maxSize, 10);
  
  return !isNaN(fileSize) && !isNaN(maxFileSize) && fileSize <= maxFileSize;
};

// Comprehensive user registration validation
export const validateUserRegistration = (data) => {
  const errors = {};
  
  if (!validateEmail(data.email)) {
    errors.email = 'Invalid email format';
  }
  
  if (!validatePassword(data.password)) {
    errors.password = 'Password must be at least 8 characters';
  }
  
  if (!validateName(data.firstName)) {
    errors.firstName = 'First name must be 2-50 characters and contain only letters';
  }
  
  if (!validateName(data.lastName)) {
    errors.lastName = 'Last name must be 2-50 characters and contain only letters';
  }
  
  if (data.phone && !validatePhone(data.phone)) {
    errors.phone = 'Invalid phone number format';
  }
  
  if (data.gender && !validateGender(data.gender)) {
    errors.gender = 'Invalid gender value';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Comprehensive user profile update validation
export const validateUserProfileUpdate = (data) => {
  const errors = {};
  
  if (data.firstName !== undefined && !validateName(data.firstName)) {
    errors.firstName = 'First name must be 2-50 characters and contain only letters';
  }
  
  if (data.lastName !== undefined && !validateName(data.lastName)) {
    errors.lastName = 'Last name must be 2-50 characters and contain only letters';
  }
  
  if (data.phone !== undefined && data.phone !== null && !validatePhone(data.phone)) {
    errors.phone = 'Invalid phone number format';
  }
  
  if (data.gender !== undefined && data.gender !== null && !validateGender(data.gender)) {
    errors.gender = 'Invalid gender value';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
