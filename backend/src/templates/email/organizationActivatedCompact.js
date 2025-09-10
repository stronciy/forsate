/**
 * Compact email template for organization activation
 * Uses standardized business styling with quiet colors
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

/**
 * Generates compact email for organization activation
 * @param {Object} organizationData - organization data
 * @param {string} language - language ('bilingual', 'en', 'ar')
 * @returns {Object} object with subject, html and text versions
 */
export function organizationActivatedCompactTemplate(organizationData, language = 'bilingual') {
  const {
    name,
    name_ar,
    email,
    registration_number,
    created_at
  } = organizationData;

  // Format dates
  const formattedDate = new Date(created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedDateAr = new Date(created_at).toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Get frontend URL from environment
  const frontendUrl = process.env.NODE_ENV === 'development'
    ? 'http://localhost:3010'
    : (process.env.FRONTEND_URL || 'https://forsate.com');

  // Display names
  const displayName = name_ar ? `${name} | ${name_ar}` : name;
  const orgDisplayName = name_ar || name;
  const orgDisplayNameEn = name;

  // Email subject
  const subject = language === 'bilingual' 
    ? `✓ Organization Activated - تم تفعيل المنظمة | ${displayName}`
    : language === 'ar'
    ? `✓ تم تفعيل المنظمة - ${name_ar || name}`
    : `✓ Organization Activated - ${name}`;

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('✓ Organization Activated')}
        <div class="content">
          <div class="success-box">
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>Your organization has been activated successfully. You can now start posting advertisements.</p>
          </div>
          
          <div class="section">
            <h2>Organization Details</h2>
            <table class="details-table">
              <tr><td>Name:</td><td>${name}</td></tr>
              <tr><td>Email:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Activation Date:</td><td>${formattedDate}</td></tr>
            </table>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login</a>
              <a href="${frontendUrl}/organization/dashboard" class="button button-secondary">Dashboard</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">Thank you for joining Forsate!</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('✓ تم تفعيل المنظمة')}
        <div class="content arabic">
          <div class="success-box">
            <p><strong>عزيزي ${orgDisplayName},</strong></p>
            <p>تم تفعيل منظمتكم بنجاح. يمكنكم الآن البدء في نشر الإعلانات.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>الاسم:</td><td>${name_ar || name}</td></tr>
              <tr><td>البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>تاريخ التفعيل:</td><td>${formattedDateAr}</td></tr>
            </table>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">تسجيل الدخول</a>
              <a href="${frontendUrl}/organization/dashboard" class="button button-secondary">لوحة التحكم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">شكراً لانضمامكم إلى فرصتي!</p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('✓ Organization Activated', '✓ تم تفعيل المنظمة')}
        <div class="content">
          <div class="success-box">
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName},</strong></p>
            <p class="english">Your organization has been activated successfully. You can now start posting advertisements.</p>
            <p class="arabic">تم تفعيل منظمتكم بنجاح. يمكنكم الآن البدء في نشر الإعلانات.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Organization Details</h2>
            <h2 class="arabic">تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>Name / الاسم:</td><td>${name} ${name_ar ? `| ${name_ar}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration / رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Activation Date / تاريخ التفعيل:</td><td>${formattedDate} | ${formattedDateAr}</td></tr>
            </table>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login / تسجيل الدخول</a>
              <a href="${frontendUrl}/organization/dashboard" class="button button-secondary">Dashboard / لوحة التحكم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">
            <span class="english">Thank you for joining Forsate!</span><br>
            <span class="arabic">شكراً لانضمامكم إلى فرصتي!</span>
          </p>
        </div>
      `;
    }
  };

  // Use standardized email template
  const html = createEmailTemplate(getContent());

  // Generate text version for compatibility
  const text = language === 'bilingual'
    ? `ORGANIZATION ACTIVATED - تم تفعيل المنظمة\n\nDear ${name},\nعزيزي ${name_ar || name},\n\nYour organization has been activated successfully.\nتم تفعيل منظمتكم بنجاح.\n\nYou can now start posting advertisements.\nيمكنكم الآن البدء في نشر الإعلانات.\n\n--- Organization Details | تفاصيل المنظمة ---\nName: ${name}\nاسم المنظمة: ${name_ar || name}\nEmail: ${email}\nRegistration Number: ${registration_number || 'N/A'}\nActivation Date: ${formattedDate}\nتاريخ التفعيل: ${formattedDateAr}\n\nThank you for joining Forsate!\nشكراً لانضمامكم إلى فرصاتي!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`
    : language === 'ar'
    ? `تم تفعيل المنظمة\n\nعزيزي ${name_ar || name},\n\nتم تفعيل منظمتكم بنجاح.\nيمكنكم الآن البدء في نشر الإعلانات.\n\n--- تفاصيل المنظمة ---\nاسم المنظمة: ${name_ar || name}\nالبريد الإلكتروني: ${email}\nرقم التسجيل: ${registration_number || 'غير متوفر'}\nتاريخ التفعيل: ${formattedDateAr}\n\nشكراً لانضمامكم إلى فرصاتي!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`
    : `ORGANIZATION ACTIVATED\n\nDear ${name},\n\nYour organization has been activated successfully.\nYou can now start posting advertisements.\n\n--- Organization Details ---\nName: ${name}\nEmail: ${email}\nRegistration Number: ${registration_number || 'N/A'}\nActivation Date: ${formattedDate}\n\nThank you for joining Forsate!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`;



  return {
    subject,
    text,
    html
  };
}

export default organizationActivatedCompactTemplate;