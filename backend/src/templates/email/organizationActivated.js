import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationActivatedTemplate = (organizationData, language = 'bilingual') => {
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

  const subject = {
    en: `🎉 Organization Activated - Start Posting Advertisements!`,
    ar: `🎉 تم تفعيل منظمتكم - ابدأوا في نشر الإعلانات!`,
    bilingual: `🎉 Organization Activated - تم تفعيل منظمتكم | Start Posting Ads - ابدأوا نشر الإعلانات`
  };

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('🎉 Organization Activated')}
        <div class="content">
          <div class="success-box">
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>Congratulations! Your organization has been successfully activated on the Forsate platform.</p>
          </div>
          
          <div class="section">
            <h2>Organization Details</h2>
            <table class="details-table">
              <tr><td>Name:</td><td>${name}</td></tr>
              <tr><td>Email:</td><td>${email}</td></tr>
              <tr><td>Registration Number:</td><td>${registration_number || 'N/A'}</td></tr>
              <tr><td>Activation Date:</td><td>${formattedDate.en}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>What you can do now:</h2>
            <div class="info-box">
              <p>✓ Login to your dashboard<br>
              ✓ Create and post advertisements<br>
              ✓ Target specific audiences<br>
              ✓ Monitor advertisement performance<br>
              ✓ Manage advertising budgets<br>
              ✓ Access detailed analytics</p>
            </div>
          </div>

          <div class="section">
            <h2>Quick Links</h2>
            <p>
              <a href="${frontendUrl}/en/org/login" class="button">Login</a>
              <a href="${frontendUrl}/en/org/ads/create" class="button">Create Advertisement</a>
              <a href="${frontendUrl}/en/org/dashboard" class="button button-secondary">Dashboard</a>
            </p>
          </div>

          <div class="section">
            <h2>Advertising Guide</h2>
            <div class="info-box">
              <p>1. Login to your organization dashboard<br>
              2. Click "Create Advertisement"<br>
              3. Fill in advertisement details<br>
              4. Set your target audience<br>
              5. Choose your budget and duration<br>
              6. Submit for review</p>
            </div>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">Need help? Contact our support team at <a href="mailto:support@forsate.com">support@forsate.com</a></p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('🎉 تم تفعيل المنظمة')}
        <div class="content arabic">
          <div class="success-box">
            <p><strong>عزيزي ${orgDisplayName}،</strong></p>
            <p>تهانينا! تم تفعيل منظمتكم بنجاح على منصة فرصتي.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>الاسم:</td><td>${name_ar || name}</td></tr>
              <tr><td>البريد الإلكتروني:</td><td>${email}</td></tr>
              <tr><td>رقم التسجيل:</td><td>${registration_number || 'غير متوفر'}</td></tr>
              <tr><td>تاريخ التفعيل:</td><td>${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2>ما يمكنكم فعله الآن:</h2>
            <div class="info-box">
              <p>✓ تسجيل الدخول إلى لوحة التحكم<br>
              ✓ إنشاء ونشر الإعلانات<br>
              ✓ استهداف جماهير محددة<br>
              ✓ متابعة أداء الإعلانات<br>
              ✓ إدارة ميزانيات الإعلانات<br>
              ✓ الوصول إلى تحليلات مفصلة</p>
            </div>
          </div>

          <div class="section">
            <h2>روابط سريعة</h2>
            <p>
              <a href="${frontendUrl}/ar/org/login" class="button">تسجيل الدخول</a>
              <a href="${frontendUrl}/ar/org/ads/create" class="button">إنشاء إعلان</a>
              <a href="${frontendUrl}/ar/org/dashboard" class="button button-secondary">لوحة التحكم</a>
            </p>
          </div>

          <div class="section">
            <h2>دليل الإعلانات</h2>
            <div class="info-box">
              <p>1. تسجيل الدخول إلى لوحة تحكم المنظمة<br>
              2. النقر على "إنشاء إعلان"<br>
              3. ملء تفاصيل الإعلان<br>
              4. تحديد الجمهور المستهدف<br>
              5. اختيار الميزانية والمدة<br>
              6. إرسال للمراجعة</p>
            </div>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">تحتاج مساعدة؟ تواصل مع فريق الدعم على <a href="mailto:support@forsate.com">support@forsate.com</a></p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('🎉 Organization Activated', '🎉 تم تفعيل المنظمة')}
        <div class="content">
          <div class="success-box">
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName}،</strong></p>
            <p class="english">Congratulations! Your organization has been successfully activated on the Forsate platform.</p>
            <p class="arabic">تهانينا! تم تفعيل منظمتكم بنجاح على منصة فرصتي.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Organization Details</h2>
            <h2 class="arabic">تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>Name / الاسم:</td><td>${name} ${name_ar ? `/ ${name_ar}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              <tr><td>Registration Number / رقم التسجيل:</td><td>${registration_number || 'N/A / غير متوفر'}</td></tr>
              <tr><td>Activation Date / تاريخ التفعيل:</td><td>${formattedDate.en} / ${formattedDate.ar}</td></tr>
            </table>
          </div>

          <div class="section">
            <h2 class="english">What you can do now:</h2>
            <h2 class="arabic">ما يمكنكم فعله الآن:</h2>
            <div class="info-box">
              <p class="english">✓ Login to your dashboard<br>✓ Create and post advertisements<br>✓ Target specific audiences<br>✓ Monitor advertisement performance<br>✓ Manage advertising budgets<br>✓ Access detailed analytics</p>
              <p class="arabic">✓ تسجيل الدخول إلى لوحة التحكم<br>✓ إنشاء ونشر الإعلانات<br>✓ استهداف جماهير محددة<br>✓ متابعة أداء الإعلانات<br>✓ إدارة ميزانيات الإعلانات<br>✓ الوصول إلى تحليلات مفصلة</p>
            </div>
          </div>

          <div class="section">
            <h2 class="english">Quick Links</h2>
            <h2 class="arabic">روابط سريعة</h2>
            <p>
              <a href="${frontendUrl}/en/org/login" class="button">Login / تسجيل الدخول</a>
              <a href="${frontendUrl}/en/org/ads/create" class="button">Create Advertisement / إنشاء إعلان</a>
              <a href="${frontendUrl}/en/org/dashboard" class="button button-secondary">Dashboard / لوحة التحكم</a>
            </p>
          </div>

          <div class="section">
            <h2 class="english">Advertising Guide</h2>
            <h2 class="arabic">دليل الإعلانات</h2>
            <div class="info-box">
              <p class="english">1. Login to your organization dashboard<br>2. Click "Create Advertisement"<br>3. Fill in advertisement details<br>4. Set your target audience<br>5. Choose your budget and duration<br>6. Submit for review</p>
              <p class="arabic">1. تسجيل الدخول إلى لوحة تحكم المنظمة<br>2. النقر على "إنشاء إعلان"<br>3. ملء تفاصيل الإعلان<br>4. تحديد الجمهور المستهدف<br>5. اختيار الميزانية والمدة<br>6. إرسال للمراجعة</p>
            </div>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">
            <span class="english">Need help? Contact our support team at <a href="mailto:support@forsate.com">support@forsate.com</a></span><br>
            <span class="arabic">تحتاج مساعدة؟ تواصل مع فريق الدعم على <a href="mailto:support@forsate.com">support@forsate.com</a></span>
          </p>
        </div>
      `;
    }
  };

  const template = createEmailTemplate(getContent());

  return {
    subject: subject[language] || subject.bilingual,
    html: template,
    text: template.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
  };
};

export default organizationActivatedTemplate;