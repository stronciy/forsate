/**
 * User Password Reset Email Template
 * Sends password reset instructions to users
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const userPasswordResetTemplate = ({ firstName, lastName, email, resetToken, resetUrl, language = 'both' }) => {
  const userDisplayName = `${firstName} ${lastName}`.trim();
  const userDisplayNameAr = userDisplayName; // Assuming same name for Arabic

  // Format date
  const formatDate = (locale) => {
    return new Date().toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formattedDate = formatDate('en-US');
  const formattedDateAr = formatDate('ar-SA');

  // Dynamic subject based on language
  const subject = language === 'en'
    ? `🔐 Password Reset Request | ${userDisplayName}`
    : language === 'ar'
    ? `🔐 طلب إعادة تعيين كلمة المرور | ${userDisplayNameAr}`
    : `🔐 Password Reset Request - طلب إعادة تعيين كلمة المرور | ${userDisplayName}`;

  // Generate content based on language
  const getContent = () => {
    if (language === 'en') {
      return `
        <div class="content-section">
          <div class="status-badge warning">🔐 PASSWORD RESET</div>
          <h2>Password Reset Request</h2>
          <p>Dear ${userDisplayName},</p>
          <p>We received a request to reset your password on ${formattedDate}. If you made this request, please click the button below to reset your password.</p>
          
          <div class="action-button-container">
            <a href="${resetUrl}" class="action-button primary">Reset Password</a>
          </div>
          
          <div class="info-box">
            <h3>Security Information:</h3>
            <p><strong>Account:</strong> ${email}</p>
            <p><strong>Reset Token:</strong> ${resetToken}</p>
            <p><strong>Request Time:</strong> ${formattedDate}</p>
          </div>
          
          <div class="warning-box">
            <p><strong>⚠️ Important:</strong> This link will expire in 24 hours. If you didn't request this reset, please ignore this email or contact support.</p>
          </div>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        <div class="content-section arabic">
          <div class="status-badge warning">🔐 إعادة تعيين كلمة المرور</div>
          <h2>طلب إعادة تعيين كلمة المرور</h2>
          <p>عزيزي ${userDisplayNameAr}،</p>
          <p>تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك في ${formattedDateAr}. إذا كنت قد قمت بهذا الطلب، يرجى النقر على الزر أدناه لإعادة تعيين كلمة المرور.</p>
          
          <div class="action-button-container">
            <a href="${resetUrl}" class="action-button primary">إعادة تعيين كلمة المرور</a>
          </div>
          
          <div class="info-box">
            <h3>معلومات الأمان:</h3>
            <p><strong>الحساب:</strong> ${email}</p>
            <p><strong>رمز الإعادة:</strong> ${resetToken}</p>
            <p><strong>وقت الطلب:</strong> ${formattedDateAr}</p>
          </div>
          
          <div class="warning-box">
            <p><strong>⚠️ مهم:</strong> ستنتهي صلاحية هذا الرابط خلال 24 ساعة. إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد أو التواصل مع الدعم.</p>
          </div>
        </div>
      `;
    } else {
      return `
        <div class="content-section">
          <div class="status-badge warning">🔐 PASSWORD RESET</div>
          <h2>Password Reset Request</h2>
          <p>Dear ${userDisplayName},</p>
          <p>We received a request to reset your password on ${formattedDate}. If you made this request, please click the button below to reset your password.</p>
          
          <div class="action-button-container">
            <a href="${resetUrl}" class="action-button primary">Reset Password</a>
          </div>
          
          <div class="info-box">
            <h3>Security Information:</h3>
            <p><strong>Account:</strong> ${email}</p>
            <p><strong>Reset Token:</strong> ${resetToken}</p>
            <p><strong>Request Time:</strong> ${formattedDate}</p>
          </div>
          
          <div class="warning-box">
            <p><strong>⚠️ Important:</strong> This link will expire in 24 hours. If you didn't request this reset, please ignore this email or contact support.</p>
          </div>
        </div>
        
        <div class="content-section arabic">
          <div class="status-badge warning">🔐 إعادة تعيين كلمة المرور</div>
          <h2>طلب إعادة تعيين كلمة المرور</h2>
          <p>عزيزي ${userDisplayNameAr}،</p>
          <p>تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك في ${formattedDateAr}. إذا كنت قد قمت بهذا الطلب، يرجى النقر على الزر أدناه لإعادة تعيين كلمة المرور.</p>
          
          <div class="action-button-container">
            <a href="${resetUrl}" class="action-button primary">إعادة تعيين كلمة المرور</a>
          </div>
          
          <div class="info-box">
            <h3>معلومات الأمان:</h3>
            <p><strong>الحساب:</strong> ${email}</p>
            <p><strong>رمز الإعادة:</strong> ${resetToken}</p>
            <p><strong>وقت الطلب:</strong> ${formattedDateAr}</p>
          </div>
          
          <div class="warning-box">
            <p><strong>⚠️ مهم:</strong> ستنتهي صلاحية هذا الرابط خلال 24 ساعة. إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد أو التواصل مع الدعم.</p>
          </div>
        </div>
      `;
    }
  };

  // Generate text version
  const getText = () => {
    if (language === 'en') {
      return `Password Reset Request\n\nDear ${userDisplayName},\n\nWe received a request to reset your password on ${formattedDate}. If you made this request, please use the following link to reset your password:\n\n${resetUrl}\n\nSecurity Information:\nAccount: ${email}\nReset Token: ${resetToken}\nRequest Time: ${formattedDate}\n\n⚠️ Important: This link will expire in 24 hours. If you didn't request this reset, please ignore this email or contact support.`;
    } else if (language === 'ar') {
      return `طلب إعادة تعيين كلمة المرور\n\nعزيزي ${userDisplayNameAr}،\n\nتلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك في ${formattedDateAr}. إذا كنت قد قمت بهذا الطلب، يرجى استخدام الرابط التالي لإعادة تعيين كلمة المرور:\n\n${resetUrl}\n\nمعلومات الأمان:\nالحساب: ${email}\nرمز الإعادة: ${resetToken}\nوقت الطلب: ${formattedDateAr}\n\n⚠️ مهم: ستنتهي صلاحية هذا الرابط خلال 24 ساعة. إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد أو التواصل مع الدعم.`;
    } else {
      return `Password Reset Request\n\nDear ${userDisplayName},\n\nWe received a request to reset your password on ${formattedDate}. Please use the following link to reset your password:\n\n${resetUrl}\n\nSecurity Information:\nAccount: ${email}\nReset Token: ${resetToken}\nRequest Time: ${formattedDate}\n\n⚠️ Important: This link will expire in 24 hours.\n\n---\n\nطلب إعادة تعيين كلمة المرور\n\nعزيزي ${userDisplayNameAr}،\n\nتلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك في ${formattedDateAr}. يرجى استخدام الرابط التالي:\n\n${resetUrl}\n\nمعلومات الأمان:\nالحساب: ${email}\nرمز الإعادة: ${resetToken}\nوقت الطلب: ${formattedDateAr}\n\n⚠️ مهم: ستنتهي صلاحية هذا الرابط خلال 24 ساعة.`;
    }
  };

  return createEmailTemplate({
    subject,
    content: getContent(),
    language
  });
};

export default userPasswordResetTemplate;