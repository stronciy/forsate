import twilio from 'twilio';

// Initialize Twilio client conditionally
let client = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_ACCOUNT_SID.startsWith('AC')) {
  try {
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('✅ Twilio SMS service initialized');
  } catch (error) {
    console.error('❌ Failed to initialize Twilio:', error.message);
  }
} else {
  console.log('⚠️  Twilio SMS service disabled (missing or invalid credentials)');
}

// SMS templates
const templates = {
  phoneVerification: {
    ar: (token) => `رمز التحقق الخاص بك في دريم درو هو: ${token}. صالح لمدة 10 دقائق.`,
    en: (token) => `Your Dream Draw verification code is: ${token}. Valid for 10 minutes.`
  },
  
  ticketPurchase: {
    ar: (data) => `تم شراء تذكرتك بنجاح! رقم التذكرة: ${data.ticketNumber}. تاريخ السحب: ${data.drawDate}. حظاً سعيداً!`,
    en: (data) => `Ticket purchased successfully! Ticket #: ${data.ticketNumber}. Draw date: ${data.drawDate}. Good luck!`
  },

  winnerNotification: {
    ar: (data) => `مبروك! لقد فزت في مسابقة ${data.competitionTitle}! يرجى التواصل معنا لاستلام جائزتك.`,
    en: (data) => `Congratulations! You won the ${data.competitionTitle} competition! Please contact us to claim your prize.`
  },

  drawReminder: {
    ar: (data) => `تذكير: سحب مسابقة ${data.competitionTitle} سيكون خلال ${data.hoursRemaining} ساعة. حظاً سعيداً!`,
    en: (data) => `Reminder: ${data.competitionTitle} draw will be in ${data.hoursRemaining} hours. Good luck!`
  }
};

// Send SMS function
export const sendSMS = async ({ to, message, template, data, language = 'ar' }) => {
  try {
    if (!client) {
      console.log('SMS service not configured - would send:', message || template);
      // TODO: Integrate with real SMS provider (Twilio, AWS SNS, etc.)
      return { sid: null, status: 'not_configured', error: 'SMS service not configured' };
    }

    let smsContent;

    if (template && templates[template] && templates[template][language]) {
      smsContent = templates[template][language](data);
    } else {
      smsContent = message;
    }

    const result = await client.messages.create({
      body: smsContent,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log('SMS sent successfully:', result.sid);
    return result;
  } catch (error) {
    console.error('SMS sending failed:', error);
    throw error;
  }
};

// Send bulk SMS
export const sendBulkSMS = async (messages) => {
  try {
    const results = [];

    for (const msg of messages) {
      try {
        const result = await sendSMS(msg);
        results.push({ success: true, phone: msg.to, sid: result.sid });
      } catch (error) {
        results.push({ success: false, phone: msg.to, error: error.message });
      }
    }

    return results;
  } catch (error) {
    console.error('Bulk SMS sending failed:', error);
    throw error;
  }
};

// Validate phone number format
export const validatePhoneNumber = (phone) => {
  const jordanPhoneRegex = /^\+962[0-9]{9}$/;
  return jordanPhoneRegex.test(phone);
};

// Format phone number for Jordan
export const formatJordanPhone = (phone) => {
  // Remove any spaces, dashes, or parentheses
  let cleaned = phone.replace(/[\s\-\(\)]/g, '');
  
  // If it starts with 962, add +
  if (cleaned.startsWith('962')) {
    cleaned = '+' + cleaned;
  }
  
  // If it starts with 0, replace with +962
  if (cleaned.startsWith('0')) {
    cleaned = '+962' + cleaned.substring(1);
  }
  
  // If it doesn't start with +962, assume it's a local number
  if (!cleaned.startsWith('+962')) {
    cleaned = '+962' + cleaned;
  }
  
  return cleaned;
};
