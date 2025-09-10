// Professional organization activation email template with standardized business styling
import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationActivatedProfessionalTemplate = (organizationData, language = 'bilingual') => {
  const { name, name_ar, email, created_at, registration_number } = organizationData;

  // Get frontend URL from environment
  const frontendUrl = process.env.NODE_ENV === 'development'
    ? 'http://localhost:3010'
    : (process.env.FRONTEND_URL || 'https://forsate.com');
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return {
      en: date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      ar: date.toLocaleDateString('ar-SA', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    };
  };

  const formattedDate = formatDate(created_at);
  const orgDisplayName = name_ar || name;
  const orgDisplayNameEn = name;

  const subject = language === 'ar'
    ? `✅ تأكيد تفعيل المنظمة - ${orgDisplayName}`
    : language === 'en'
    ? `✅ Organization Activation Confirmed - ${orgDisplayNameEn}`
    : `✅ Organization Activation Confirmed - تأكيد تفعيل المنظمة | ${orgDisplayNameEn}`;

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('✅ Organization Activation Confirmed')}
        <div class="content">
          <div class="success-box">
            <h2>Welcome to Forsate Platform!</h2>
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>Congratulations! Your organization has been successfully activated on our platform. You can now access all premium features and start posting advertisements.</p>
          </div>
          
          <div class="section">
            <h2>Organization Details</h2>
            <table class="details-table">
              <tr><td>Organization Name:</td><td>${name}</td></tr>
              <tr><td>Email Address:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration Number:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Activation Date:</td><td>${formattedDate.en}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>What's Next?</h2>
            <ul>
              <li>Access your organization dashboard</li>
              <li>Create and manage job postings</li>
              <li>View applications and manage candidates</li>
              <li>Customize your organization profile</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login to Dashboard</a>
              <a href="${frontendUrl}/organization/profile" class="button button-secondary">Complete Profile</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">Thank you for choosing Forsate Platform!</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('✅ تأكيد تفعيل المنظمة')}
        <div class="content arabic">
          <div class="success-box">
            <h2>مرحباً بكم في منصة فرصتي!</h2>
            <p><strong>عزيزي ${orgDisplayName},</strong></p>
            <p>تهانينا! تم تفعيل منظمتكم بنجاح على منصتنا. يمكنكم الآن الوصول إلى جميع الميزات المتقدمة والبدء في نشر الإعلانات.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>اسم المنظمة:</td><td>${name_ar || name}</td></tr>
              <tr><td>عنوان البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>تاريخ التفعيل:</td><td>${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>ما التالي؟</h2>
            <ul>
              <li>الوصول إلى لوحة تحكم المنظمة</li>
              <li>إنشاء وإدارة إعلانات الوظائف</li>
              <li>عرض الطلبات وإدارة المرشحين</li>
              <li>تخصيص ملف المنظمة</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">تسجيل الدخول للوحة التحكم</a>
              <a href="${frontendUrl}/organization/profile" class="button button-secondary">إكمال الملف الشخصي</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">شكراً لاختياركم منصة فرصتي!</p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('✅ Organization Activation Confirmed', '✅ تأكيد تفعيل المنظمة')}
        <div class="content">
          <div class="success-box">
            <h2 class="english">Welcome to Forsate Platform!</h2>
            <h2 class="arabic">مرحباً بكم في منصة فرصتي!</h2>
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName},</strong></p>
            <p class="english">Congratulations! Your organization has been successfully activated on our platform.</p>
            <p class="arabic">تهانينا! تم تفعيل منظمتكم بنجاح على منصتنا.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Organization Details</h2>
            <h2 class="arabic">تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>Name / الاسم:</td><td>${name} ${name_ar ? `| ${name_ar}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration / رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Activation Date / تاريخ التفعيل:</td><td>${formattedDate.en} | ${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2 class="english">What's Next?</h2>
            <h2 class="arabic">ما التالي؟</h2>
            <div class="english">
              <ul>
                <li>Access your organization dashboard</li>
                <li>Create and manage job postings</li>
                <li>View applications and manage candidates</li>
              </ul>
            </div>
            <div class="arabic">
              <ul>
                <li>الوصول إلى لوحة تحكم المنظمة</li>
                <li>إنشاء وإدارة إعلانات الوظائف</li>
                <li>عرض الطلبات وإدارة المرشحين</li>
              </ul>
            </div>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login / تسجيل الدخول</a>
              <a href="${frontendUrl}/organization/profile" class="button button-secondary">Complete Profile / إكمال الملف</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">
            <span class="english">Thank you for choosing Forsate Platform!</span><br>
            <span class="arabic">شكراً لاختياركم منصة فرصتي!</span>
          </p>
        </div>
      `;
    }
  };

  // Generate text version for compatibility
  const textVersion = language === 'bilingual'
    ? `ORGANIZATION ACTIVATION CONFIRMED - تأكيد تفعيل المنظمة\n\nDear ${orgDisplayNameEn},\nعزيزي ${orgDisplayName},\n\nCongratulations! Your organization has been successfully activated.\nتهانينا! تم تفعيل منظمتكم بنجاح.\n\n--- Organization Details | تفاصيل المنظمة ---\nName: ${name} | ${name_ar || name}\nEmail: ${email}\nRegistration: ${registration_number || 'N/A'}\nActivation Date: ${formattedDate.en} | ${formattedDate.ar}\n\nThank you for choosing Forsate Platform!\nشكراً لاختياركم منصة فرصتي!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`
    : language === 'ar'
    ? `تأكيد تفعيل المنظمة\n\nعزيزي ${orgDisplayName},\n\nتهانينا! تم تفعيل منظمتكم بنجاح على منصتنا.\n\n--- تفاصيل المنظمة ---\nاسم المنظمة: ${name_ar || name}\nالبريد الإلكتروني: ${email}\nرقم التسجيل: ${registration_number || 'غير متوفر'}\nتاريخ التفعيل: ${formattedDate.ar}\n\nشكراً لاختياركم منصة فرصتي!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`
    : `ORGANIZATION ACTIVATION CONFIRMED\n\nDear ${orgDisplayNameEn},\n\nCongratulations! Your organization has been successfully activated on our platform.\n\n--- Organization Details ---\nName: ${name}\nEmail: ${email}\nRegistration: ${registration_number || 'N/A'}\nActivation Date: ${formattedDate.en}\n\nThank you for choosing Forsate Platform!\n\nForsate.com (c) 2024-2025. All Rights Reserved.`;

  // Use standardized email template
  const html = createEmailTemplate(getContent());

  return {
    subject,
    text: textVersion,
    html
  };
};

export default organizationActivatedProfessionalTemplate;