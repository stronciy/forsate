/**
 * Organization Blocked Email Template
 * Sends notification when an organization's access is suspended
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationBlockedTemplate = (organizationData, reason = null, language = 'bilingual') => {
  const { name, name_ar, email, created_at, registration_number } = organizationData;
  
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

  const formattedDate = formatDate(new Date());
  const orgDisplayName = name_ar || name;
  const orgDisplayNameEn = name;

  const subject = language === 'en'
    ? `⚠️ Access Suspended | ${orgDisplayNameEn}`
    : language === 'ar'
    ? `⚠️ تم تعليق الوصول | ${orgDisplayName}`
    : `⚠️ Access Suspended - تم تعليق الوصول | ${orgDisplayNameEn}`;

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('⚠️ Access Suspended', 'warning')}
        <div class="content">
          <div class="warning-box">
            <h2>Organization Access Suspended</h2>
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>We regret to inform you that your organization's access to Forsate Platform has been temporarily suspended.</p>
          </div>
          
          <div class="section">
            <h2>Organization Details</h2>
            <table class="details-table">
              <tr><td>Organization Name:</td><td>${name}</td></tr>
              <tr><td>Email Address:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration Number:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Suspension Date:</td><td>${formattedDate.en}</td></tr>
              ${reason ? `<tr><td>Reason:</td><td>${reason}</td></tr>` : ''}
            </table>
          </div>

          <div class="section">
            <h2>What This Means</h2>
            <ul>
              <li>Your organization cannot create new competitions</li>
              <li>Existing competitions may be affected</li>
              <li>Access to dashboard is restricted</li>
              <li>Payment processing is suspended</li>
            </ul>
          </div>

          <div class="section">
            <h2>Next Steps</h2>
            <p>To resolve this issue and restore access:</p>
            <ol>
              <li>Review our terms of service</li>
              <li>Contact our support team</li>
              <li>Provide any requested documentation</li>
              <li>Wait for review completion</li>
            </ol>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-warning">Contact Support</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">We apologize for any inconvenience caused.</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('⚠️ تم تعليق الوصول', 'warning')}
        <div class="content arabic">
          <div class="warning-box">
            <h2>تم تعليق وصول المنظمة</h2>
            <p><strong>عزيزي ${orgDisplayName},</strong></p>
            <p>نأسف لإبلاغكم بأنه تم تعليق وصول منظمتكم إلى منصة فرصتي مؤقتاً.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>اسم المنظمة:</td><td>${name_ar || name}</td></tr>
              <tr><td>عنوان البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>تاريخ التعليق:</td><td>${formattedDate.ar}</td></tr>
              ${reason ? `<tr><td>السبب:</td><td>${reason}</td></tr>` : ''}
            </table>
          </div>

          <div class="section">
            <h2>ما يعني هذا</h2>
            <ul>
              <li>لا يمكن لمنظمتكم إنشاء مسابقات جديدة</li>
              <li>قد تتأثر المسابقات الحالية</li>
              <li>الوصول إلى لوحة التحكم مقيد</li>
              <li>معالجة المدفوعات معلقة</li>
            </ul>
          </div>

          <div class="section">
            <h2>الخطوات التالية</h2>
            <p>لحل هذه المشكلة واستعادة الوصول:</p>
            <ol>
              <li>مراجعة شروط الخدمة</li>
              <li>التواصل مع فريق الدعم</li>
              <li>تقديم أي وثائق مطلوبة</li>
              <li>انتظار اكتمال المراجعة</li>
            </ol>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-warning">التواصل مع الدعم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">نعتذر عن أي إزعاج قد يسببه هذا.</p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('⚠️ Access Suspended', '⚠️ تم تعليق الوصول', 'warning')}
        <div class="content">
          <div class="warning-box">
            <h2 class="english">Organization Access Suspended</h2>
            <h2 class="arabic">تم تعليق وصول المنظمة</h2>
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName},</strong></p>
            <p class="english">Your organization's access has been temporarily suspended.</p>
            <p class="arabic">تم تعليق وصول منظمتكم مؤقتاً.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Organization Details</h2>
            <h2 class="arabic">تفاصيل المنظمة</h2>
            <table class="details-table">
              <tr><td>Name / الاسم:</td><td>${name} ${name_ar ? `| ${name_ar}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              ${registration_number ? `<tr><td>Registration / رقم التسجيل:</td><td>${registration_number}</td></tr>` : ''}
              <tr><td>Suspension Date / تاريخ التعليق:</td><td>${formattedDate.en} | ${formattedDate.ar}</td></tr>
              ${reason ? `<tr><td>Reason / السبب:</td><td>${reason}</td></tr>` : ''}
            </table>
          </div>

          <div class="section">
            <h2 class="english">What This Means</h2>
            <h2 class="arabic">ما يعني هذا</h2>
            <div class="english">
              <ul>
                <li>Cannot create new competitions</li>
                <li>Existing competitions may be affected</li>
                <li>Dashboard access is restricted</li>
              </ul>
            </div>
            <div class="arabic">
              <ul>
                <li>لا يمكن إنشاء مسابقات جديدة</li>
                <li>قد تتأثر المسابقات الحالية</li>
                <li>الوصول إلى لوحة التحكم مقيد</li>
              </ul>
            </div>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-warning">Contact Support / التواصل مع الدعم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">
            <span class="english">We apologize for any inconvenience.</span><br>
            <span class="arabic">نعتذر عن أي إزعاج.</span>
          </p>
        </div>
      `;
    }
  };

  // Generate text version
  const textVersion = language === 'en' 
    ? `Organization Access Suspended\n\nDear ${orgDisplayNameEn},\n\nYour organization's access to Forsate Platform has been temporarily suspended.\n\nOrganization Details:\n- Name: ${name}\n- Email: ${email}${registration_number ? `\n- Registration: ${registration_number}` : ''}\n- Suspension Date: ${formattedDate.en}${reason ? `\n- Reason: ${reason}` : ''}\n\nWhat This Means:\n- Cannot create new competitions\n- Existing competitions may be affected\n- Dashboard access is restricted\n\nNext Steps:\n1. Review our terms of service\n2. Contact our support team\n3. Provide any requested documentation\n4. Wait for review completion\n\nContact Support: support@forsate.com\n\nWe apologize for any inconvenience caused.`
    : language === 'ar'
    ? `تم تعليق وصول المنظمة\n\nعزيزي ${orgDisplayName},\n\nتم تعليق وصول منظمتكم إلى منصة فرصتي مؤقتاً.\n\nتفاصيل المنظمة:\n- الاسم: ${name_ar || name}\n- البريد الإلكتروني: ${email}${registration_number ? `\n- رقم التسجيل: ${registration_number}` : ''}\n- تاريخ التعليق: ${formattedDate.ar}${reason ? `\n- السبب: ${reason}` : ''}\n\nما يعني هذا:\n- لا يمكن إنشاء مسابقات جديدة\n- قد تتأثر المسابقات الحالية\n- الوصول إلى لوحة التحكم مقيد\n\nالخطوات التالية:\n1. مراجعة شروط الخدمة\n2. التواصل مع فريق الدعم\n3. تقديم أي وثائق مطلوبة\n4. انتظار اكتمال المراجعة\n\nالتواصل مع الدعم: support@forsate.com\n\nنعتذر عن أي إزعاج قد يسببه هذا.`
    : `Organization Access Suspended / تم تعليق وصول المنظمة\n\nDear ${orgDisplayNameEn} / عزيزي ${orgDisplayName}\n\nYour organization's access has been temporarily suspended / تم تعليق وصول منظمتكم مؤقتاً\n\nOrganization Details / تفاصيل المنظمة:\n- Name / الاسم: ${name}${name_ar ? ` | ${name_ar}` : ''}\n- Email / البريد الإلكتروني: ${email}${registration_number ? `\n- Registration / رقم التسجيل: ${registration_number}` : ''}\n- Suspension Date / تاريخ التعليق: ${formattedDate.en} | ${formattedDate.ar}${reason ? `\n- Reason / السبب: ${reason}` : ''}\n\nWhat This Means / ما يعني هذا:\n- Cannot create new competitions / لا يمكن إنشاء مسابقات جديدة\n- Existing competitions may be affected / قد تتأثر المسابقات الحالية\n- Dashboard access is restricted / الوصول إلى لوحة التحكم مقيد\n\nContact Support / التواصل مع الدعم: support@forsate.com\n\nWe apologize for any inconvenience / نعتذر عن أي إزعاج`;

  const content = getContent();
  return createEmailTemplate({ content, textVersion });
};

export default organizationBlockedTemplate;
