/**
 * User Status Changed Email Template
 * Notifies users when their account status changes
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const userStatusChangedTemplate = ({ firstName, lastName, email, newStatus, reason, adminEmail, language = 'both' }) => {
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

  // Status configurations
  const statusConfig = {
    active: {
      icon: '✅',
      titleEn: 'Account Activated',
      titleAr: 'تم تفعيل الحساب',
      messageEn: 'Your account has been successfully activated. You can now access all features and participate in competitions.',
      messageAr: 'تم تفعيل حسابك بنجاح. يمكنك الآن الوصول إلى جميع الميزات والمشاركة في المسابقات.',
      color: '#28a745'
    },
    suspended: {
      icon: '⚠️',
      titleEn: 'Account Suspended',
      titleAr: 'تم تعليق الحساب',
      messageEn: 'Your account has been temporarily suspended. Please contact support for assistance.',
      messageAr: 'تم تعليق حسابك مؤقتاً. يرجى الاتصال بالدعم للحصول على المساعدة.',
      color: '#ffc107'
    },
    banned: {
      icon: '🚫',
      titleEn: 'Account Banned',
      titleAr: 'تم حظر الحساب',
      messageEn: 'Your account has been permanently banned. If you believe this is an error, please contact support.',
      messageAr: 'تم حظر حسابك نهائياً. إذا كنت تعتقد أن هذا خطأ، يرجى الاتصال بالدعم.',
      color: '#dc3545'
    },
    pending_verification: {
      icon: '📧',
      titleEn: 'Verification Required',
      titleAr: 'مطلوب التحقق',
      messageEn: 'Your account requires verification. Please check your email for verification instructions.',
      messageAr: 'حسابك يتطلب التحقق. يرجى التحقق من بريدك الإلكتروني للحصول على تعليمات التحقق.',
      color: '#17a2b8'
    }
  };

  const config = statusConfig[newStatus] || statusConfig.active;

  // Dynamic subject based on language
  const subject = language === 'en'
    ? `${config.icon} ${config.titleEn} | ${userDisplayName}`
    : language === 'ar'
    ? `${config.icon} ${config.titleAr} | ${userDisplayNameAr}`
    : `${config.icon} ${config.titleEn} - ${config.titleAr} | ${userDisplayName}`;

  // Generate content based on language
  const getContent = () => {
    if (language === 'en') {
      return `
        <div class="content-section">
          <div class="status-badge ${newStatus}">${config.icon} ${config.titleEn.toUpperCase()}</div>
          <h2>${config.titleEn}</h2>
          <p>Dear ${userDisplayName},</p>
          <p>${config.messageEn}</p>
          
          <div class="info-box">
            <h3>Account Information:</h3>
            <p><strong>Name:</strong> ${userDisplayName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Status:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
            <p><strong>Updated:</strong> ${formattedDate}</p>
            ${adminEmail ? `<p><strong>Updated by:</strong> ${adminEmail}</p>` : ''}
          </div>
          
          ${reason ? `
          <div class="warning-box">
            <h3>Reason:</h3>
            <p>${reason}</p>
          </div>
          ` : ''}
          
          <div class="action-button-container">
            <a href="${process.env.FRONTEND_URL || 'https://forsate.com'}/login" class="action-button primary">Go to Dashboard</a>
          </div>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        <div class="content-section arabic">
          <div class="status-badge ${newStatus}">${config.icon} ${config.titleAr.toUpperCase()}</div>
          <h2>${config.titleAr}</h2>
          <p>عزيزي ${userDisplayNameAr}،</p>
          <p>${config.messageAr}</p>
          
          <div class="info-box">
            <h3>معلومات الحساب:</h3>
            <p><strong>الاسم:</strong> ${userDisplayNameAr}</p>
            <p><strong>البريد الإلكتروني:</strong> ${email}</p>
            <p><strong>الحالة:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
            <p><strong>تم التحديث:</strong> ${formattedDateAr}</p>
            ${adminEmail ? `<p><strong>تم التحديث بواسطة:</strong> ${adminEmail}</p>` : ''}
          </div>
          
          ${reason ? `
          <div class="warning-box">
            <h3>السبب:</h3>
            <p>${reason}</p>
          </div>
          ` : ''}
          
          <div class="action-button-container">
            <a href="${process.env.FRONTEND_URL || 'https://forsate.com'}/login" class="action-button primary">الذهاب إلى لوحة التحكم</a>
          </div>
        </div>
      `;
    } else {
      return `
        <div class="content-section">
          <div class="status-badge ${newStatus}">${config.icon} ${config.titleEn.toUpperCase()}</div>
          <h2>${config.titleEn}</h2>
          <p>Dear ${userDisplayName},</p>
          <p>${config.messageEn}</p>
          
          <div class="info-box">
            <h3>Account Information:</h3>
            <p><strong>Name:</strong> ${userDisplayName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Status:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
            <p><strong>Updated:</strong> ${formattedDate}</p>
            ${adminEmail ? `<p><strong>Updated by:</strong> ${adminEmail}</p>` : ''}
          </div>
          
          ${reason ? `
          <div class="warning-box">
            <h3>Reason:</h3>
            <p>${reason}</p>
          </div>
          ` : ''}
          
          <div class="action-button-container">
            <a href="${process.env.FRONTEND_URL || 'https://forsate.com'}/login" class="action-button primary">Go to Dashboard</a>
          </div>
        </div>
        
        <div class="content-section arabic">
          <div class="status-badge ${newStatus}">${config.icon} ${config.titleAr.toUpperCase()}</div>
          <h2>${config.titleAr}</h2>
          <p>عزيزي ${userDisplayNameAr}،</p>
          <p>${config.messageAr}</p>
          
          <div class="info-box">
            <h3>معلومات الحساب:</h3>
            <p><strong>الاسم:</strong> ${userDisplayNameAr}</p>
            <p><strong>البريد الإلكتروني:</strong> ${email}</p>
            <p><strong>الحالة:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
            <p><strong>تم التحديث:</strong> ${formattedDateAr}</p>
            ${adminEmail ? `<p><strong>تم التحديث بواسطة:</strong> ${adminEmail}</p>` : ''}
          </div>
          
          ${reason ? `
          <div class="warning-box">
            <h3>السبب:</h3>
            <p>${reason}</p>
          </div>
          ` : ''}
          
          <div class="action-button-container">
            <a href="${process.env.FRONTEND_URL || 'https://forsate.com'}/login" class="action-button primary">الذهاب إلى لوحة التحكم</a>
          </div>
        </div>
      `;
    }
  };

  // Generate text version
  const getText = () => {
    if (language === 'en') {
      return `${config.titleEn}\n\nDear ${userDisplayName},\n\n${config.messageEn}\n\nAccount Information:\nName: ${userDisplayName}\nEmail: ${email}\nStatus: ${newStatus.replace('_', ' ').toUpperCase()}\nUpdated: ${formattedDate}${adminEmail ? `\nUpdated by: ${adminEmail}` : ''}${reason ? `\n\nReason: ${reason}` : ''}\n\nGo to Dashboard: ${process.env.FRONTEND_URL || 'https://forsate.com'}/login`;
    } else if (language === 'ar') {
      return `${config.titleAr}\n\nعزيزي ${userDisplayNameAr}،\n\n${config.messageAr}\n\nمعلومات الحساب:\nالاسم: ${userDisplayNameAr}\nالبريد الإلكتروني: ${email}\nالحالة: ${newStatus.replace('_', ' ').toUpperCase()}\nتم التحديث: ${formattedDateAr}${adminEmail ? `\nتم التحديث بواسطة: ${adminEmail}` : ''}${reason ? `\n\nالسبب: ${reason}` : ''}\n\nالذهاب إلى لوحة التحكم: ${process.env.FRONTEND_URL || 'https://forsate.com'}/login`;
    } else {
      return `${config.titleEn}\n\nDear ${userDisplayName},\n\n${config.messageEn}\n\nAccount Information:\nName: ${userDisplayName}\nEmail: ${email}\nStatus: ${newStatus.replace('_', ' ').toUpperCase()}\nUpdated: ${formattedDate}${adminEmail ? `\nUpdated by: ${adminEmail}` : ''}${reason ? `\n\nReason: ${reason}` : ''}\n\n---\n\n${config.titleAr}\n\nعزيزي ${userDisplayNameAr}،\n\n${config.messageAr}\n\nمعلومات الحساب:\nالاسم: ${userDisplayNameAr}\nالبريد الإلكتروني: ${email}\nالحالة: ${newStatus.replace('_', ' ').toUpperCase()}\nتم التحديث: ${formattedDateAr}${adminEmail ? `\nتم التحديث بواسطة: ${adminEmail}` : ''}${reason ? `\n\nالسبب: ${reason}` : ''}`;
    }
  };

  return createEmailTemplate({
    subject,
    content: getContent(),
    language
  });
};

export default userStatusChangedTemplate;