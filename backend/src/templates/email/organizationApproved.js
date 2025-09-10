// Organization approval email template with standardized business styling
import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationApprovedTemplate = (organizationData, language = 'bilingual') => {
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
    ? `🎉 تم قبول منظمتكم - ${orgDisplayName}`
    : language === 'en'
    ? `🎉 Organization Approved - ${orgDisplayNameEn}`
    : `🎉 Organization Approved - تم قبول منظمتكم | ${orgDisplayNameEn}`;

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('🎉 Organization Approved')}
        <div class="content">
          <div class="success-box">
            <h2>Welcome to Forsate Platform!</h2>
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>Congratulations! Your organization has been successfully approved and activated on our platform. You can now access all features and start creating competitions.</p>
          </div>
          
          <div class="section">
            <h2>Organization Details</h2>
            <table class="details-table">
              <tr><td>Organization Name:</td><td>${name}</td></tr>
              <tr><td>Email Address:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration Number:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Approval Date:</td><td>${formattedDate.en}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>Available Features</h2>
            <ul>
              <li>Create and manage competitions</li>
              <li>Ticket sales and management</li>
              <li>Access to analytics dashboard</li>
              <li>Organization settings management</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login to Dashboard</a>
              <a href="${frontendUrl}/organization/competitions/create" class="button button-secondary">Create Competition</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">Thank you for choosing Forsate Platform!</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('🎉 تم قبول منظمتكم')}
        <div class="content arabic">
          <div class="success-box">
            <h2>مرحباً بكم في منصة فرصتي!</h2>
            <p><strong>عزيزي ${orgDisplayName},</strong></p>
            <p>تهانينا! تم قبول وتفعيل منظمتكم بنجاح على منصتنا. يمكنكم الآن الوصول إلى جميع الميزات والبدء في إنشاء المسابقات.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>اسم المنظمة:</td><td>${name_ar || name}</td></tr>
              <tr><td>عنوان البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>تاريخ الموافقة:</td><td>${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>الميزات المتاحة</h2>
            <ul>
              <li>إنشاء وإدارة المسابقات</li>
              <li>إدارة التذاكر والمبيعات</li>
              <li>الوصول إلى لوحة الإحصائيات</li>
              <li>إدارة إعدادات المنظمة</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">تسجيل الدخول للوحة التحكم</a>
              <a href="${frontendUrl}/organization/competitions/create" class="button button-secondary">إنشاء مسابقة</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">شكراً لاختياركم منصة فرصتي!</p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('🎉 Organization Approved', '🎉 تم قبول منظمتكم')}
        <div class="content">
          <div class="success-box">
            <h2 class="english">Welcome to Forsate Platform!</h2>
            <h2 class="arabic">مرحباً بكم في منصة فرصتي!</h2>
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName},</strong></p>
            <p class="english">Congratulations! Your organization has been successfully approved and activated.</p>
            <p class="arabic">تهانينا! تم قبول وتفعيل منظمتكم بنجاح على منصتنا.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Organization Details</h2>
            <h2 class="arabic">تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>Name / الاسم:</td><td>${name} ${name_ar ? `| ${name_ar}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration / رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Approval Date / تاريخ الموافقة:</td><td>${formattedDate.en} | ${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2 class="english">Available Features</h2>
            <h2 class="arabic">الميزات المتاحة</h2>
            <div class="english">
              <ul>
                <li>Create and manage competitions</li>
                <li>Ticket sales and management</li>
                <li>Access to analytics dashboard</li>
              </ul>
            </div>
            <div class="arabic">
              <ul>
                <li>إنشاء وإدارة المسابقات</li>
                <li>إدارة التذاكر والمبيعات</li>
                <li>الوصول إلى لوحة الإحصائيات</li>
              </ul>
            </div>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="${frontendUrl}/organization/login" class="button">Login / تسجيل الدخول</a>
              <a href="${frontendUrl}/organization/competitions/create" class="button button-secondary">Create Competition / إنشاء مسابقة</a>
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

  // Generate text version
  const textVersion = language === 'en' 
    ? `Organization Approved - Forsate Platform\n\nDear ${orgDisplayNameEn},\n\nCongratulations! Your organization has been successfully approved and activated on our platform.\n\nOrganization Details:\n- Name: ${name}\n- Email: ${email}\n${registration_number ? `- Registration Number: ${registration_number}\n` : ''}- Approval Date: ${formattedDate.en}\n\nAvailable Features:\n- Create and manage competitions\n- Ticket sales and management\n- Access to analytics dashboard\n- Organization settings management\n\nLogin to Dashboard: ${frontendUrl}/organization/login\nCreate Competition: ${frontendUrl}/organization/competitions/create\n\nThank you for choosing Forsate Platform!`
    : language === 'ar'
    ? `تم قبول المنظمة - منصة فرصتي\n\nعزيزي ${orgDisplayName},\n\nتهانينا! تم قبول وتفعيل منظمتكم بنجاح على منصتنا.\n\nتفاصيل المنظمة:\n- الاسم: ${name_ar || name}\n- البريد الإلكتروني: ${email}\n${registration_number ? `- رقم التسجيل: ${registration_number}\n` : ''}- تاريخ الموافقة: ${formattedDate.ar}\n\nالميزات المتاحة:\n- إنشاء وإدارة المسابقات\n- إدارة التذاكر والمبيعات\n- الوصول إلى لوحة الإحصائيات\n- إدارة إعدادات المنظمة\n\nتسجيل الدخول: ${frontendUrl}/organization/login\nإنشاء مسابقة: ${frontendUrl}/organization/competitions/create\n\nشكراً لاختياركم منصة فرصتي!`
    : `Organization Approved - Forsate Platform\n\nDear ${orgDisplayNameEn} / عزيزي ${orgDisplayName},\n\nCongratulations! Your organization has been successfully approved.\nتهانينا! تم قبول وتفعيل منظمتكم بنجاح.\n\nOrganization Details / تفاصيل المنظمة:\n- Name / الاسم: ${name} ${name_ar ? `| ${name_ar}` : ''}\n- Email / البريد الإلكتروني: ${email}\n${registration_number ? `- Registration / رقم التسجيل: ${registration_number}\n` : ''}- Approval Date / تاريخ الموافقة: ${formattedDate.en} | ${formattedDate.ar}\n\nAvailable Features / الميزات المتاحة:\n- Create and manage competitions / إنشاء وإدارة المسابقات\n- Ticket sales and management / إدارة التذاكر والمبيعات\n- Access to analytics dashboard / الوصول إلى لوحة الإحصائيات\n\nLogin / تسجيل الدخول: ${frontendUrl}/organization/login\nCreate Competition / إنشاء مسابقة: ${frontendUrl}/organization/competitions/create\n\nThank you for choosing Forsate Platform! / شكراً لاختياركم منصة فرصتي!`;

  return createEmailTemplate({
    subject,
    content: getContent(),
    textVersion
  });
};

export default organizationApprovedTemplate;
