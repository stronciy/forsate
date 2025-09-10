/**
 * Organization Reactivated Compact Email Template
 * Sends reactivation confirmation to organizations with compact styling
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationReactivatedCompactTemplate = ({ organizationName, organizationNameAr, email, registrationNumber, language = 'both' }) => {
  const orgDisplayName = organizationNameAr || organizationName;
  const orgDisplayNameEn = organizationName;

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
    ? `✅ Organization Reactivated | ${orgDisplayNameEn}`
    : language === 'ar'
    ? `✅ إعادة تفعيل المنظمة | ${orgDisplayName}`
    : `✅ Organization Reactivated - إعادة تفعيل المنظمة | ${orgDisplayNameEn}`;

  // Generate content based on language
  const getContent = () => {
    if (language === 'en') {
      return `
        <div class="content-section">
          <div class="status-badge success">✅ REACTIVATED</div>
          <h2>Organization Successfully Reactivated</h2>
          <p>Dear ${orgDisplayNameEn} Team,</p>
          <p>We're pleased to inform you that your organization has been successfully reactivated on ${formattedDate}.</p>
          
          <div class="info-box">
            <h3>Organization Details:</h3>
            <p><strong>Name:</strong> ${orgDisplayNameEn}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Registration:</strong> ${registrationNumber}</p>
          </div>
          
          <p>You can now access all platform features and services. If you have any questions, please contact our support team.</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        <div class="content-section arabic">
          <div class="status-badge success">✅ تم إعادة التفعيل</div>
          <h2>تم إعادة تفعيل المنظمة بنجاح</h2>
          <p>عزيزي فريق ${orgDisplayName}،</p>
          <p>يسعدنا إبلاغكم بأنه تم إعادة تفعيل منظمتكم بنجاح في ${formattedDateAr}.</p>
          
          <div class="info-box">
            <h3>تفاصيل المنظمة:</h3>
            <p><strong>الاسم:</strong> ${orgDisplayName}</p>
            <p><strong>البريد الإلكتروني:</strong> ${email}</p>
            <p><strong>رقم التسجيل:</strong> ${registrationNumber}</p>
          </div>
          
          <p>يمكنكم الآن الوصول إلى جميع ميزات وخدمات المنصة. إذا كان لديكم أي استفسارات، يرجى التواصل مع فريق الدعم.</p>
        </div>
      `;
    } else {
      return `
        <div class="content-section">
          <div class="status-badge success">✅ REACTIVATED</div>
          <h2>Organization Successfully Reactivated</h2>
          <p>Dear ${orgDisplayNameEn} Team,</p>
          <p>We're pleased to inform you that your organization has been successfully reactivated on ${formattedDate}.</p>
          
          <div class="info-box">
            <h3>Organization Details:</h3>
            <p><strong>Name:</strong> ${orgDisplayNameEn}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Registration:</strong> ${registrationNumber}</p>
          </div>
          
          <p>You can now access all platform features and services. If you have any questions, please contact our support team.</p>
        </div>
        
        <div class="content-section arabic">
          <div class="status-badge success">✅ تم إعادة التفعيل</div>
          <h2>تم إعادة تفعيل المنظمة بنجاح</h2>
          <p>عزيزي فريق ${orgDisplayName}،</p>
          <p>يسعدنا إبلاغكم بأنه تم إعادة تفعيل منظمتكم بنجاح في ${formattedDateAr}.</p>
          
          <div class="info-box">
            <h3>تفاصيل المنظمة:</h3>
            <p><strong>الاسم:</strong> ${orgDisplayName}</p>
            <p><strong>البريد الإلكتروني:</strong> ${email}</p>
            <p><strong>رقم التسجيل:</strong> ${registrationNumber}</p>
          </div>
          
          <p>يمكنكم الآن الوصول إلى جميع ميزات وخدمات المنصة. إذا كان لديكم أي استفسارات، يرجى التواصل مع فريق الدعم.</p>
        </div>
      `;
    }
  };

  // Generate text version
  const getText = () => {
    if (language === 'en') {
      return `Organization Successfully Reactivated\n\nDear ${orgDisplayNameEn} Team,\n\nWe're pleased to inform you that your organization has been successfully reactivated on ${formattedDate}.\n\nOrganization Details:\nName: ${orgDisplayNameEn}\nEmail: ${email}\nRegistration: ${registrationNumber}\n\nYou can now access all platform features and services. If you have any questions, please contact our support team.`;
    } else if (language === 'ar') {
      return `تم إعادة تفعيل المنظمة بنجاح\n\nعزيزي فريق ${orgDisplayName}،\n\nيسعدنا إبلاغكم بأنه تم إعادة تفعيل منظمتكم بنجاح في ${formattedDateAr}.\n\nتفاصيل المنظمة:\nالاسم: ${orgDisplayName}\nالبريد الإلكتروني: ${email}\nرقم التسجيل: ${registrationNumber}\n\nيمكنكم الآن الوصول إلى جميع ميزات وخدمات المنصة. إذا كان لديكم أي استفسارات، يرجى التواصل مع فريق الدعم.`;
    } else {
      return `Organization Successfully Reactivated\n\nDear ${orgDisplayNameEn} Team,\n\nWe're pleased to inform you that your organization has been successfully reactivated on ${formattedDate}.\n\nOrganization Details:\nName: ${orgDisplayNameEn}\nEmail: ${email}\nRegistration: ${registrationNumber}\n\nYou can now access all platform features and services.\n\n---\n\nتم إعادة تفعيل المنظمة بنجاح\n\nعزيزي فريق ${orgDisplayName}،\n\nيسعدنا إبلاغكم بأنه تم إعادة تفعيل منظمتكم بنجاح في ${formattedDateAr}.\n\nتفاصيل المنظمة:\nالاسم: ${orgDisplayName}\nالبريد الإلكتروني: ${email}\nرقم التسجيل: ${registrationNumber}\n\nيمكنكم الآن الوصول إلى جميع ميزات وخدمات المنصة.`;
    }
  };

  return createEmailTemplate({
    subject,
    content: getContent(),
    language
  });
};

export default organizationReactivatedCompactTemplate;