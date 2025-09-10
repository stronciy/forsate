/**
 * Organization Password Reset Email Template
 * Sends password reset instructions to organizations with reset token and link
 */

import { createEmailTemplate, getEmailHeader } from './shared/emailStyles.js';

const organizationPasswordResetTemplate = ({ organizationName, organizationNameAr, email, resetToken, resetUrl, language = 'both' }) => {
  const orgDisplayName = organizationNameAr || organizationName;
  const orgDisplayNameEn = organizationName;

  // Dynamic subject based on language
  const subject = language === 'en'
    ? `🔐 Password Reset Request | ${orgDisplayNameEn}`
    : language === 'ar'
    ? `🔐 طلب إعادة تعيين كلمة المرور | ${orgDisplayName}`
    : `🔐 Password Reset Request - طلب إعادة تعيين كلمة المرور | ${orgDisplayNameEn}`;

  const getContent = () => {
    if (language === 'en') {
      return `
        ${getEmailHeader('🔐 Password Reset Request', 'info')}
        <div class="content">
          <div class="info-box">
            <h2>Password Reset Request</h2>
            <p><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p>We received a request to reset the password for your organization account on Forsate Platform.</p>
          </div>
          
          <div class="section">
            <h2>Account Details</h2>
            <table class="details-table">
              <tr><td>Organization Name:</td><td>${organizationName}</td></tr>
              <tr><td>Email Address:</td><td>${email}</td></tr>
              <tr><td>Reset Token:</td><td><code>${resetToken}</code></td></tr>
            </table>
          </div>

          <div class="section">
            <h2>Reset Your Password</h2>
            <p>Click the button below to reset your password. This link will expire in 1 hour for security reasons.</p>
            <p style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" class="button button-primary">Reset Password</a>
            </p>
            <p><strong>Alternative:</strong> If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">${resetUrl}</p>
          </div>

          <div class="section">
            <h2>Security Notice</h2>
            <ul>
              <li>This reset link expires in 1 hour</li>
              <li>If you didn't request this reset, please ignore this email</li>
              <li>Your password won't change until you create a new one</li>
              <li>For security, we recommend using a strong, unique password</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-secondary">Contact Support</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">If you have any questions, please contact our support team.</p>
        </div>
      `;
    } else if (language === 'ar') {
      return `
        ${getEmailHeader('🔐 طلب إعادة تعيين كلمة المرور', 'info')}
        <div class="content arabic">
          <div class="info-box">
            <h2>طلب إعادة تعيين كلمة المرور</h2>
            <p><strong>عزيزي ${orgDisplayName},</strong></p>
            <p>تلقينا طلباً لإعادة تعيين كلمة المرور لحساب منظمتكم على منصة فرصتي.</p>
          </div>
          
          <div class="section">
            <h2>تفاصيل الحساب</h2>
            <table class="details-table">
              <tr><td>اسم المنظمة:</td><td>${organizationNameAr || organizationName}</td></tr>
              <tr><td>عنوان البريد الإلكتروني:</td><td>${email}</td></tr>
              <tr><td>رمز إعادة التعيين:</td><td><code>${resetToken}</code></td></tr>
            </table>
          </div>

          <div class="section">
            <h2>إعادة تعيين كلمة المرور</h2>
            <p>انقر على الزر أدناه لإعادة تعيين كلمة المرور. ستنتهي صلاحية هذا الرابط خلال ساعة واحدة لأسباب أمنية.</p>
            <p style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" class="button button-primary">إعادة تعيين كلمة المرور</a>
            </p>
            <p><strong>البديل:</strong> إذا لم يعمل الزر، انسخ والصق هذا الرابط في متصفحك:</p>
            <p style="word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">${resetUrl}</p>
          </div>

          <div class="section">
            <h2>تنبيه أمني</h2>
            <ul>
              <li>تنتهي صلاحية رابط إعادة التعيين خلال ساعة واحدة</li>
              <li>إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد</li>
              <li>لن تتغير كلمة المرور حتى تقوم بإنشاء واحدة جديدة</li>
              <li>للأمان، ننصح باستخدام كلمة مرور قوية وفريدة</li>
            </ul>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-secondary">التواصل مع الدعم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">إذا كان لديك أي أسئلة، يرجى التواصل مع فريق الدعم.</p>
        </div>
      `;
    } else {
      return `
        ${getEmailHeader('🔐 Password Reset Request', '🔐 طلب إعادة تعيين كلمة المرور', 'info')}
        <div class="content">
          <div class="info-box">
            <h2 class="english">Password Reset Request</h2>
            <h2 class="arabic">طلب إعادة تعيين كلمة المرور</h2>
            <p class="english"><strong>Dear ${orgDisplayNameEn},</strong></p>
            <p class="arabic"><strong>عزيزي ${orgDisplayName},</strong></p>
            <p class="english">We received a password reset request for your organization account.</p>
            <p class="arabic">تلقينا طلباً لإعادة تعيين كلمة المرور لحساب منظمتكم.</p>
          </div>
          
          <div class="section">
            <h2 class="english">Account Details</h2>
            <h2 class="arabic">تفاصيل الحساب</h2>
            <table class="details-table">
              <tr><td>Organization / المنظمة:</td><td>${organizationName} ${organizationNameAr ? `| ${organizationNameAr}` : ''}</td></tr>
              <tr><td>Email / البريد الإلكتروني:</td><td>${email}</td></tr>
              <tr><td>Reset Token / رمز إعادة التعيين:</td><td><code>${resetToken}</code></td></tr>
            </table>
          </div>

          <div class="section">
            <h2 class="english">Reset Your Password</h2>
            <h2 class="arabic">إعادة تعيين كلمة المرور</h2>
            <p class="english">Click the button below to reset your password (expires in 1 hour).</p>
            <p class="arabic">انقر على الزر أدناه لإعادة تعيين كلمة المرور (تنتهي الصلاحية خلال ساعة).</p>
            <p style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" class="button button-primary">Reset Password / إعادة تعيين كلمة المرور</a>
            </p>
            <p style="word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">${resetUrl}</p>
          </div>

          <div class="section">
            <h2 class="english">Security Notice</h2>
            <h2 class="arabic">تنبيه أمني</h2>
            <div class="english">
              <ul>
                <li>Reset link expires in 1 hour</li>
                <li>If you didn't request this, ignore this email</li>
                <li>Use a strong, unique password</li>
              </ul>
            </div>
            <div class="arabic">
              <ul>
                <li>تنتهي صلاحية الرابط خلال ساعة</li>
                <li>إذا لم تطلب هذا، تجاهل البريد</li>
                <li>استخدم كلمة مرور قوية وفريدة</li>
              </ul>
            </div>
          </div>

          <div class="section">
            <p style="text-align: center;">
              <a href="mailto:support@forsate.com" class="button button-secondary">Contact Support / التواصل مع الدعم</a>
            </p>
          </div>

          <div class="divider"></div>
          <p style="text-align: center; color: #7f8c8d;">
            <span class="english">If you have questions, contact our support team.</span><br>
            <span class="arabic">إذا كان لديك أسئلة، تواصل مع فريق الدعم.</span>
          </p>
        </div>
      `;
    }
  };

  // Generate text version
  const textVersion = language === 'en' 
    ? `Password Reset Request\n\nDear ${orgDisplayNameEn},\n\nWe received a request to reset the password for your organization account on Forsate Platform.\n\nAccount Details:\nOrganization Name: ${organizationName}\nEmail Address: ${email}\nReset Token: ${resetToken}\n\nReset Your Password:\nClick this link to reset your password: ${resetUrl}\n\nThis link expires in 1 hour for security reasons.\n\nSecurity Notice:\n- This reset link expires in 1 hour\n- If you didn't request this reset, please ignore this email\n- Your password won't change until you create a new one\n- For security, we recommend using a strong, unique password\n\nIf you have any questions, please contact our support team at support@forsate.com.`
    : language === 'ar'
    ? `طلب إعادة تعيين كلمة المرور\n\nعزيزي ${orgDisplayName},\n\nتلقينا طلباً لإعادة تعيين كلمة المرور لحساب منظمتكم على منصة فرصتي.\n\nتفاصيل الحساب:\nاسم المنظمة: ${organizationNameAr || organizationName}\nعنوان البريد الإلكتروني: ${email}\nرمز إعادة التعيين: ${resetToken}\n\nإعادة تعيين كلمة المرور:\nانقر على هذا الرابط لإعادة تعيين كلمة المرور: ${resetUrl}\n\nستنتهي صلاحية هذا الرابط خلال ساعة واحدة لأسباب أمنية.\n\nتنبيه أمني:\n- تنتهي صلاحية رابط إعادة التعيين خلال ساعة واحدة\n- إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد\n- لن تتغير كلمة المرور حتى تقوم بإنشاء واحدة جديدة\n- للأمان، ننصح باستخدام كلمة مرور قوية وفريدة\n\nإذا كان لديك أي أسئلة، يرجى التواصل مع فريق الدعم على support@forsate.com.`
    : `Password Reset Request - طلب إعادة تعيين كلمة المرور\n\nDear ${orgDisplayNameEn} - عزيزي ${orgDisplayName}\n\nWe received a password reset request for your organization account.\nتلقينا طلباً لإعادة تعيين كلمة المرور لحساب منظمتكم.\n\nAccount Details - تفاصيل الحساب:\nOrganization / المنظمة: ${organizationName} ${organizationNameAr ? `| ${organizationNameAr}` : ''}\nEmail / البريد الإلكتروني: ${email}\nReset Token / رمز إعادة التعيين: ${resetToken}\n\nReset Your Password - إعادة تعيين كلمة المرور:\nClick this link - انقر على هذا الرابط: ${resetUrl}\n\nThis link expires in 1 hour - تنتهي صلاحية الرابط خلال ساعة\n\nSecurity Notice - تنبيه أمني:\n- Reset link expires in 1 hour - تنتهي صلاحية الرابط خلال ساعة\n- If you didn't request this, ignore this email - إذا لم تطلب هذا، تجاهل البريد\n- Use a strong, unique password - استخدم كلمة مرور قوية وفريدة\n\nIf you have questions, contact our support team - إذا كان لديك أسئلة، تواصل مع فريق الدعم: support@forsate.com`;

  return createEmailTemplate({
    subject,
    htmlContent: getContent(),
    textContent: textVersion
  });
};

export default organizationPasswordResetTemplate;
