import centralizedEmailService from './centralizedEmailService.js';
import fs from 'fs';
import path from 'path';
import userPasswordResetTemplate from '../templates/email/userPasswordReset.js';

// Email templates for different types of notifications
const templates = {
  emailVerification: {
    ar: {
      subject: 'تأكيد البريد الإلكتروني - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">مرحباً بك في دريم درو!</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.name || 'عزيزي المستخدم'},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">شكراً لك على التسجيل في دريم درو. لإكمال عملية التسجيل، يرجى تأكيد بريدك الإلكتروني بالنقر على الرابط أدناه:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.verificationUrl}" style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">تأكيد البريد الإلكتروني</a>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">إذا لم تتمكن من النقر على الرابط، يمكنك نسخ ولصق الرابط التالي في متصفحك:</p>
            <p style="color: #3498db; word-break: break-all; font-size: 14px;">${data.verificationUrl}</p>
            <p style="color: #e74c3c; font-size: 14px; margin-top: 20px;">هذا الرابط صالح لمدة 24 ساعة فقط.</p>
          </div>
        </div>
      `
    },
    en: {
      subject: 'Email Verification - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">Welcome to Dream Draw!</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.name || 'Dear User'},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Thank you for registering with Dream Draw. To complete your registration, please verify your email address by clicking the link below:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.verificationUrl}" style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Verify Email</a>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">If you can't click the link, copy and paste the following URL into your browser:</p>
            <p style="color: #3498db; word-break: break-all; font-size: 14px;">${data.verificationUrl}</p>
            <p style="color: #e74c3c; font-size: 14px; margin-top: 20px;">This link is valid for 24 hours only.</p>
          </div>
        </div>
      `
    }
  },

  passwordReset: {
    ar: {
      subject: 'إعادة تعيين كلمة المرور - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">إعادة تعيين كلمة المرور</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.name || 'عزيزي المستخدم'},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك. انقر على الرابط أدناه لإعادة تعيين كلمة المرور:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.resetUrl}" style="background-color: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">إعادة تعيين كلمة المرور</a>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذا البريد الإلكتروني.</p>
            <p style="color: #e74c3c; font-size: 14px; margin-top: 20px;">هذا الرابط صالح لمدة ساعة واحدة فقط.</p>
          </div>
        </div>
      `
    },
    en: {
      subject: 'Password Reset - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">Password Reset</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.name || 'Dear User'},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">We received a request to reset your password. Click the link below to reset your password:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${data.resetUrl}" style="background-color: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">If you didn't request a password reset, you can ignore this email.</p>
            <p style="color: #e74c3c; font-size: 14px; margin-top: 20px;">This link is valid for 1 hour only.</p>
          </div>
        </div>
      `
    }
  },

  ticketPurchase: {
    ar: {
      subject: 'تأكيد شراء التذكرة - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #27ae60; text-align: center; margin-bottom: 30px;">🎫 تم شراء التذكرة بنجاح!</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">تم شراء تذكرتك بنجاح للمسابقة: <strong>${data.competitionTitle}</strong></p>
            <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p><strong>رقم التذكرة:</strong> ${data.ticketNumber}</p>
              <p><strong>المبلغ المدفوع:</strong> ${data.amount} ${data.currency}</p>
              <p><strong>تاريخ الشراء:</strong> ${data.purchaseDate}</p>
            </div>
            <p style="color: #27ae60; font-weight: bold;">حظاً موفقاً في السحب!</p>
          </div>
        </div>
      `
    },
    en: {
      subject: 'Ticket Purchase Confirmation - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #27ae60; text-align: center; margin-bottom: 30px;">🎫 Ticket Purchase Successful!</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Your ticket has been successfully purchased for: <strong>${data.competitionTitle}</strong></p>
            <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p><strong>Ticket Number:</strong> ${data.ticketNumber}</p>
              <p><strong>Amount Paid:</strong> ${data.amount} ${data.currency}</p>
              <p><strong>Purchase Date:</strong> ${data.purchaseDate}</p>
            </div>
            <p style="color: #27ae60; font-weight: bold;">Good luck in the draw!</p>
          </div>
        </div>
      `
    }
  },

  winnerNotification: {
    ar: {
      subject: '🎉 مبروك! لقد فزت! - دريم درو',
      text: (data) => `🎉 مبروك! لقد فزت! 🎉

عزيزي ${data.winnerName},

نهنئك بفوزك في مسابقة: ${data.competitionTitle}

--- تفاصيل الجائزة ---
قيمة الجائزة: ${data.prizeAmount} ${data.currency}
رقم التذكرة الفائزة: ${data.winningTicket}
الأرقام الفائزة: ${data.winningNumbers}

--- الخطوات التالية ---
• سيتم التواصل معك خلال 48 ساعة لترتيب استلام الجائزة
• يرجى الاحتفاظ برقم التذكرة الفائزة للمراجعة
• تأكد من صحة بياناتك الشخصية في حسابك

شكراً لك على مشاركتك في دريم درو!`
    },
    en: {
      subject: '🎉 Congratulations! You Won! - Dream Draw',
      text: (data) => `🎉 Congratulations! You Won! 🎉

Dear ${data.winnerName},

Congratulations on winning the competition: ${data.competitionTitle}

--- Prize Details ---
Prize Amount: ${data.prizeAmount} ${data.currency}
Winning Ticket: ${data.winningTicket}
Winning Numbers: ${data.winningNumbers}

--- Next Steps ---
• We will contact you within 48 hours to arrange prize collection
• Please keep your winning ticket number for reference
• Ensure your personal information in your account is up to date

Thank you for participating in Dream Draw!`
    }
  },

  ticketDetails: {
    ar: {
      subject: 'تفاصيل تذكرتك - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">🎫 تفاصيل تذكرتك</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">إليك تفاصيل تذكرتك للمسابقة: <strong>${data.competitionTitle}</strong></p>
            <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p><strong>رقم التذكرة:</strong> ${data.ticketNumber}</p>
              <p><strong>الأرقام المختارة:</strong> ${data.selectedNumbers}</p>
              <p><strong>تاريخ الشراء:</strong> ${data.purchaseDate}</p>
              <p><strong>تاريخ السحب:</strong> ${data.drawDate}</p>
            </div>
            <p style="color: #27ae60; font-weight: bold;">حظاً موفقاً!</p>
          </div>
        </div>
      `
    },
    en: {
      subject: 'Your Ticket Details - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #2c3e50; text-align: center; margin-bottom: 30px;">🎫 Your Ticket Details</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Here are your ticket details for: <strong>${data.competitionTitle}</strong></p>
            <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <p><strong>Ticket Number:</strong> ${data.ticketNumber}</p>
              <p><strong>Selected Numbers:</strong> ${data.selectedNumbers}</p>
              <p><strong>Purchase Date:</strong> ${data.purchaseDate}</p>
              <p><strong>Draw Date:</strong> ${data.drawDate}</p>
            </div>
            <p style="color: #27ae60; font-weight: bold;">Good luck!</p>
          </div>
        </div>
      `
    },
    bilingual: {
      subject: 'تفاصيل تذكرتك - Your Ticket Details | Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <!-- Arabic Section -->
            <div dir="rtl" style="margin-bottom: 40px; border-bottom: 2px solid #ecf0f1; padding-bottom: 30px;">
              <h2 style="color: #2c3e50; text-align: center; margin-bottom: 20px;">🎫 تفاصيل تذكرتك</h2>
              <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.userName},</p>
              <p style="color: #34495e; font-size: 16px; line-height: 1.6;">إليك تفاصيل تذكرتك للمسابقة: <strong>${data.competitionTitle}</strong></p>
              <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <p><strong>رقم التذكرة:</strong> ${data.ticketNumber}</p>
                <p><strong>الأرقام المختارة:</strong> ${data.selectedNumbers}</p>
                <p><strong>تاريخ الشراء:</strong> ${data.purchaseDate}</p>
                <p><strong>تاريخ السحب:</strong> ${data.drawDate}</p>
                <p><strong>المبلغ المدفوع:</strong> ${data.amount} ${data.currency}</p>
              </div>
              <p style="color: #27ae60; font-weight: bold; text-align: center;">حظاً موفقاً في السحب! 🍀</p>
            </div>
            
            <!-- English Section -->
            <div dir="ltr">
              <h2 style="color: #2c3e50; text-align: center; margin-bottom: 20px;">🎫 Your Ticket Details</h2>
              <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.userName},</p>
              <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Here are your ticket details for: <strong>${data.competitionTitle}</strong></p>
              <div style="background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <p><strong>Ticket Number:</strong> ${data.ticketNumber}</p>
                <p><strong>Selected Numbers:</strong> ${data.selectedNumbers}</p>
                <p><strong>Purchase Date:</strong> ${data.purchaseDate}</p>
                <p><strong>Draw Date:</strong> ${data.drawDate}</p>
                <p><strong>Amount Paid:</strong> ${data.amount} ${data.currency}</p>
              </div>
              <p style="color: #27ae60; font-weight: bold; text-align: center;">Good luck in the draw! 🍀</p>
            </div>
            
            <!-- Footer -->
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ecf0f1; text-align: center;">
              <p style="color: #7f8c8d; font-size: 14px; margin: 5px 0;">شكراً لك على مشاركتك في دريم درو</p>
              <p style="color: #7f8c8d; font-size: 14px; margin: 5px 0;">Thank you for participating in Dream Draw</p>
              <p style="color: #3498db; font-size: 14px; margin: 10px 0;">
                <a href="${data.websiteUrl || 'https://forsate.com'}" style="color: #3498db; text-decoration: none;">www.forsate.com</a>
              </p>
            </div>
          </div>
        </div>
      `
    }
  },

  refundConfirmation: {
    ar: {
      subject: 'تأكيد استرداد التذكرة - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #e74c3c; text-align: center; margin-bottom: 30px;">💰 تأكيد الاسترداد</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">مرحباً ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">تم استرداد مبلغ تذكرتك بنجاح.</p>
            <div style="background-color: #fee; padding: 20px; border-radius: 5px; margin: 20px 0; border-right: 4px solid #e74c3c;">
              <p><strong>رقم التذكرة:</strong> ${data.ticketNumber}</p>
              <p><strong>المبلغ المسترد:</strong> ${data.refundAmount} ${data.currency}</p>
              <p><strong>تاريخ الاسترداد:</strong> ${data.refundDate}</p>
              <p><strong>سبب الاسترداد:</strong> ${data.reason}</p>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">سيتم إيداع المبلغ في حسابك خلال 3-5 أيام عمل.</p>
          </div>
        </div>
      `
    },
    en: {
      subject: 'Ticket Refund Confirmation - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #e74c3c; text-align: center; margin-bottom: 30px;">💰 Refund Confirmation</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Hello ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Your ticket refund has been processed successfully.</p>
            <div style="background-color: #fee; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #e74c3c;">
              <p><strong>Ticket Number:</strong> ${data.ticketNumber}</p>
              <p><strong>Refund Amount:</strong> ${data.refundAmount} ${data.currency}</p>
              <p><strong>Refund Date:</strong> ${data.refundDate}</p>
              <p><strong>Reason:</strong> ${data.reason}</p>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">The amount will be credited to your account within 3-5 business days.</p>
          </div>
        </div>
      `
    }
  },

  competitionCancellation: {
    ar: {
      subject: '⚠️ إلغاء المسابقة واسترداد المبلغ - دريم درو',
      html: (data) => `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-top: 4px solid #f39c12;">
            <h2 style="color: #f39c12; text-align: center; margin-bottom: 30px;">⚠️ إشعار إلغاء المسابقة</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">عزيزي ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">نأسف لإبلاغك بأنه تم إلغاء المسابقة التالية:</p>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #856404; margin-top: 0;">تفاصيل المسابقة الملغاة</h3>
              <p><strong>اسم المسابقة:</strong> ${data.competitionTitle}</p>
              <p><strong>تاريخ السحب المقرر:</strong> ${data.scheduledDrawDate}</p>
              <p><strong>سبب الإلغاء:</strong> ${data.cancellationReason}</p>
            </div>
            
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #155724; margin-top: 0;">معلومات الاسترداد</h3>
              <p><strong>رقم التذكرة:</strong> ${data.ticketNumber}</p>
              <p><strong>المبلغ المسترد:</strong> ${data.refundAmount} ${data.currency}</p>
              <p><strong>حالة الاسترداد:</strong> <span style="color: #27ae60; font-weight: bold;">تم المعالجة</span></p>
            </div>
            
            <div style="background-color: #e8f4f8; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-size: 14px;">
                <strong>ملاحظة:</strong> سيتم إيداع المبلغ المسترد في حسابك خلال 3-5 أيام عمل. 
                إذا كان لديك أي استفسارات، يرجى التواصل مع فريق الدعم.
              </p>
            </div>
            
            <p style="color: #7f8c8d; font-size: 14px; text-align: center; margin-top: 30px;">
              نعتذر عن أي إزعاج قد يسببه هذا الإلغاء ونتطلع إلى مشاركتك في مسابقاتنا القادمة.
            </p>
          </div>
        </div>
      `
    },
    en: {
      subject: '⚠️ Competition Cancelled & Refund Processed - Dream Draw',
      html: (data) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-top: 4px solid #f39c12;">
            <h2 style="color: #f39c12; text-align: center; margin-bottom: 30px;">⚠️ Competition Cancellation Notice</h2>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">Dear ${data.userName},</p>
            <p style="color: #34495e; font-size: 16px; line-height: 1.6;">We regret to inform you that the following competition has been cancelled:</p>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #856404; margin-top: 0;">Cancelled Competition Details</h3>
              <p><strong>Competition Name:</strong> ${data.competitionTitle}</p>
              <p><strong>Scheduled Draw Date:</strong> ${data.scheduledDrawDate}</p>
              <p><strong>Cancellation Reason:</strong> ${data.cancellationReason}</p>
            </div>
            
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #155724; margin-top: 0;">Refund Information</h3>
              <p><strong>Ticket Number:</strong> ${data.ticketNumber}</p>
              <p><strong>Refund Amount:</strong> ${data.refundAmount} ${data.currency}</p>
              <p><strong>Refund Status:</strong> <span style="color: #27ae60; font-weight: bold;">Processed</span></p>
            </div>
            
            <div style="background-color: #e8f4f8; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0; font-size: 14px;">
                <strong>Note:</strong> The refund amount will be credited to your account within 3-5 business days. 
                If you have any questions, please contact our support team.
              </p>
            </div>
            
            <p style="color: #7f8c8d; font-size: 14px; text-align: center; margin-top: 30px;">
              We apologize for any inconvenience this cancellation may cause and look forward to your participation in our upcoming competitions.
            </p>
          </div>
        </div>
      `
    }
  },

  organizationEmailVerification: {
    bilingual: {
      subject: 'Email Verification Required - تأكيد البريد الإلكتروني مطلوب',
      html: (data) => {
        const organizationName = data.organizationName || 'المنظمة';
        const organizationEmail = data.organizationEmail || '';
        const registrationDate = data.registrationDate || new Date().toLocaleDateString('ar-SA');
        const registrationDateEn = data.registrationDateEn || new Date().toLocaleDateString('en-US');
        const registrationNumber = data.registrationNumber || 'N/A';
        const verificationUrl = data.verificationUrl || '#';
        const verificationUrlAr = data.verificationUrlAr || data.verificationUrl || '#';
        const expiryHours = data.expiryHours || '24';
        const expirationDate = data.expirationDate || new Date(Date.now() + 24*60*60*1000).toLocaleString('ar-SA');
        const expirationDateEn = data.expirationDateEn || new Date(Date.now() + 24*60*60*1000).toLocaleString('en-US');
        const supportEmail = data.supportEmail || 'support@forsate.com';
        
        return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تأكيد البريد الإلكتروني - Email Verification | Forsate</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif, 'Arial', sans-serif;
            line-height: 1.6;
            color: #2c3e50;
            background: #f5f5f5;
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            overflow: hidden;
            position: relative;
            border: 1px solid #e0e0e0;
        }
        .container::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: #000000;
        }
        .header {
            background: #2c2c2c;
            color: white;
            padding: 50px 40px;
            text-align: center;
            position: relative;
            border-bottom: 3px solid #000000;
        }
        .header-content {
            position: relative;
            z-index: 2;
        }
        .logo {
            width: 80px;
            height: 80px;
            background: #ffffff;
            border-radius: 50%;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36px;
            border: 2px solid #cccccc;
        }
        .header h1 {
            font-size: 36px;
            margin-bottom: 15px;
            font-weight: 700;
        }
        .header p {
            font-size: 18px;
            color: #cccccc;
            font-weight: 300;
        }
        .content {
            padding: 50px 40px;
            background: #ffffff;
        }
        .section-card {
            background: #ffffff;
            border-radius: 16px;
            padding: 30px;
            margin: 25px 0;
            box-shadow: 0 8px 25px rgba(0,0,0,0.08);
            border: 1px solid #f1f3f4;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .section-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 35px rgba(0,0,0,0.12);
        }
        .success-card {
            background: linear-gradient(135deg, #e8f5e8 0%, #f0fff0 100%);
            border: 2px solid #28a745;
        }
        .warning-card {
            background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
            border: 2px solid #ffc107;
            border-radius: 12px;
            padding: 25px;
            margin: 25px 0;
            box-shadow: 0 4px 15px rgba(255, 193, 7, 0.2);
        }
        .danger-card {
            background: linear-gradient(135deg, #f8d7da 0%, #fff5f5 100%);
            border: 2px solid #dc3545;
        }
        .info-card {
            background: #f8f8f8;
            border: 1px solid #d0d0d0;
        }
        .arabic {
            direction: rtl;
            text-align: right;
        }
        .english {
            direction: ltr;
            text-align: left;
        }
        .divider {
            height: 3px;
            background: linear-gradient(90deg, transparent, #667eea, #764ba2, #4facfe, transparent);
            margin: 50px 0;
            border-radius: 2px;
            position: relative;
        }
        .divider::after {
            content: '✦';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            color: #667eea;
            padding: 8px 12px;
            border-radius: 50%;
            font-size: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .icon-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 50px;
            height: 50px;
            border-radius: 50%;
            font-size: 24px;
            margin-bottom: 20px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.3);
        }
        h2 {
            color: #2c3e50;
            margin-bottom: 25px;
            font-size: 32px;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 15px;
        }
        h3 {
            color: #34495e;
            margin-bottom: 20px;
            font-size: 22px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        p {
            margin-bottom: 18px;
            line-height: 1.8;
            font-size: 16px;
            color: #555;
        }
        .cta-container {
            text-align: center;
            margin: 40px 0;
            padding: 30px;
            background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
            border-radius: 16px;
            border: 2px dashed #dee2e6;
        }
        .button {
            display: inline-block;
            background: #2c2c2c;
            color: white;
            text-decoration: none;
            padding: 20px 50px;
            border-radius: 6px;
            font-weight: 600;
            font-size: 18px;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            border: 2px solid #2c2c2c;
            cursor: pointer;
        }
        .button:hover {
            background: #ffffff;
            color: #2c2c2c;
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
        }
        .button:active {
            transform: translateY(-1px) scale(1.02);
        }
        .footer {
            background: #2c2c2c;
            color: #ffffff;
            padding: 40px;
            text-align: center;
            border-top: 3px solid #000000;
            font-size: 14px;
        }
        .footer p {
            margin-bottom: 10px;
            opacity: 0.9;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background: white;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
        }
        .data-table td {
            padding: 16px 20px;
            border-bottom: 1px solid #f1f3f4;
            font-size: 16px;
            transition: background-color 0.3s ease;
        }
        .data-table tr:hover td {
            background-color: #f8f9fa;
        }
        .data-table td:first-child {
            font-weight: 600;
            width: 40%;
            color: #2c3e50;
            background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
        }
        .data-table tr:last-child td {
            border-bottom: none;
        }
        .support-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 25px;
            margin: 30px 0;
        }
        .support-item {
            background: white;
            padding: 25px;
            border-radius: 16px;
            border: 2px solid #e9ecef;
            text-align: center;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
        }
        .support-item::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 4px;
            background: linear-gradient(90deg, #28a745, #17a2b8);
        }
        .support-item:hover {
            transform: translateY(-5px);
            box-shadow: 0 15px 35px rgba(0,0,0,0.1);
            border-color: #667eea;
        }
        .list-styled {
            list-style: none;
            padding: 0;
        }
        .list-styled li {
            padding: 12px 0;
            border-bottom: 1px solid #f1f3f4;
            position: relative;
            padding-left: 30px;
        }
        .list-styled li::before {
            content: '✓';
            position: absolute;
            left: 0;
            top: 12px;
            color: #28a745;
            font-weight: bold;
            font-size: 16px;
        }
        .list-styled li:last-child {
            border-bottom: none;
        }
        .warning {
            background: linear-gradient(135deg, #fff3cd 0%, #fffbf0 100%);
            border: 2px solid #ffc107;
            border-radius: 16px;
            padding: 30px;
            margin: 25px 0;
            color: #856404;
            box-shadow: 0 8px 25px rgba(255, 193, 7, 0.15);
        }
        .warning strong {
            display: block;
            margin-bottom: 20px;
            font-size: 20px;
            color: #856404;
        }
        .warning ul {
            margin: 20px 0;
            padding-right: 30px;
        }
        .warning li {
            margin-bottom: 12px;
            line-height: 1.6;
            font-size: 16px;
        }
        @media (max-width: 768px) {
            .container {
                margin: 10px;
                border-radius: 15px;
            }
            .header {
                padding: 40px 25px;
            }
            .header h1 {
                font-size: 28px;
            }
            .content {
                padding: 30px 25px;
            }
            .section-card {
                padding: 20px;
            }
            h2 {
                font-size: 26px;
            }
            .button {
                padding: 16px 35px;
                font-size: 16px;
            }
            .data-table td {
                padding: 12px 15px;
                font-size: 14px;
            }
            .support-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="header-content">
                <div class="logo">✓</div>
                <h1>فرصتي - Forsate</h1>
                <p>منصة المسابقات والجوائز الرائدة - Leading Competitions & Prizes Platform</p>
            </div>
        </div>

        <div class="content">
            <div class="arabic">
                <div class="section-card">
                    <div class="icon-badge">🔐</div>
                    <h2>تأكيد البريد الإلكتروني</h2>
                    <p>مرحباً <strong>${organizationName}</strong>،</p>
                    <p>شكراً لك على التسجيل في منصة فرصتي! تم إنشاء حساب منظمتك بنجاح ونحن بحاجة إلى تأكيد عنوان بريدك الإلكتروني لإكمال عملية التسجيل.</p>
                </div>

                <div class="section-card success-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0;">📋</span> تفاصيل التسجيل</h3>
                    <table class="data-table">
                        <tr>
                            <td>اسم المنظمة:</td>
                            <td>${organizationName}</td>
                        </tr>
                        <tr>
                            <td>البريد الإلكتروني:</td>
                            <td>${organizationEmail}</td>
                        </tr>
                        <tr>
                            <td>تاريخ التسجيل:</td>
                            <td>${registrationDate}</td>
                        </tr>
                        <tr>
                            <td>رقم التسجيل:</td>
                            <td>${registrationNumber}</td>
                        </tr>
                    </table>
                </div>

                <div class="section-card warning-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0; background: linear-gradient(135deg, #ffc107, #ff8c00);">📝</span> تعليمات التأكيد</h3>
                    <p>لتأكيد عنوان بريدك الإلكتروني وتفعيل حساب منظمتك، يرجى اتباع الخطوات التالية:</p>
                    <ul class="list-styled" style="direction: rtl; text-align: right;">
                        <li>انقر على زر "تأكيد البريد الإلكتروني" أدناه</li>
                        <li>ستتم إعادة توجيهك إلى صفحة التأكيد</li>
                        <li>بعد التأكيد، ستتغير حالة حسابك إلى "في انتظار الموافقة"</li>
                        <li>سيقوم فريقنا بمراجعة طلبك خلال 24-48 ساعة</li>
                    </ul>
                </div>

                <div class="cta-container">
                    <a href="${verificationUrlAr}" class="button">✅ تأكيد البريد الإلكتروني</a>
                    <p style="margin-top: 20px; color: #6c757d; font-size: 14px;">انقر على الزر أعلاه لتأكيد عنوان بريدك الإلكتروني</p>
                </div>

                <div class="section-card danger-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0; background: linear-gradient(135deg, #dc3545, #c82333);">🔒</span> إشعار أمني</h3>
                    <p><strong>إذا تلقيت هذا البريد الإلكتروني بالخطأ:</strong></p>
                    <ul class="list-styled" style="direction: rtl; text-align: right;">
                        <li>يرجى حذف هذا البريد الإلكتروني فوراً</li>
                        <li>لا تنقر على أي روابط في هذا البريد</li>
                        <li>إذا كنت قد سجلت فعلاً لحساب منظمة، يرجى تأكيد بريدك الإلكتروني بالنقر على الرابط أعلاه</li>
                    </ul>
                </div>

                <div class="warning">
                    <strong>⚠️ مهم - انتبه لانتهاء الصلاحية:</strong>
                    <ul>
                        <li>🕐 هذا الرابط صالح لمدة ${expiryHours} ساعة فقط من وقت الإرسال</li>
                        <li>📅 تاريخ انتهاء الصلاحية: ${expirationDate}</li>
                        <li>🔄 إذا انتهت صلاحية الرابط، يمكنك طلب رابط جديد من صفحة إعادة الإرسال</li>
                        <li>✅ بعد تأكيد البريد الإلكتروني، ستحتاج إلى انتظار موافقة الإدارة</li>
                        <li>📧 سيتم إشعارك عبر البريد الإلكتروني عند الموافقة على طلبك</li>
                    </ul>
                </div>
            </div>

            <div class="divider"></div>

            <div class="english">
                <div class="section-card">
                    <div class="icon-badge">🔐</div>
                    <h2>Email Verification</h2>
                    <p>Hello <strong>${organizationName}</strong>,</p>
                    <p>Thank you for registering with Forsate! Your organization account has been successfully created and we need to verify your email address to complete the registration process.</p>
                </div>

                <div class="section-card success-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0;">📋</span> Registration Details</h3>
                    <table class="data-table">
                        <tr>
                            <td>Organization Name:</td>
                            <td>${organizationName}</td>
                        </tr>
                        <tr>
                            <td>Email Address:</td>
                            <td>${organizationEmail}</td>
                        </tr>
                        <tr>
                            <td>Registration Date:</td>
                            <td>${registrationDateEn}</td>
                        </tr>
                        <tr>
                            <td>Registration Number:</td>
                            <td>${registrationNumber}</td>
                        </tr>
                    </table>
                </div>

                <div class="section-card warning-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0; background: linear-gradient(135deg, #ffc107, #ff8c00);">📝</span> Verification Instructions</h3>
                    <p>To verify your email address and activate your organization account, please follow these steps:</p>
                    <ul class="list-styled">
                        <li>Click the "Verify Email Address" button below</li>
                        <li>You will be redirected to the verification page</li>
                        <li>After verification, your account status will change to "Pending Approval"</li>
                        <li>Our team will review your application within 24-48 hours</li>
                    </ul>
                </div>

                <div class="cta-container">
                    <a href="${verificationUrl}" class="button">✅ Verify Email Address</a>
                    <p style="margin-top: 20px; color: #6c757d; font-size: 14px;">Click the button above to verify your email address</p>
                </div>

                <div class="section-card danger-card">
                    <h3><span class="icon-badge" style="width: 30px; height: 30px; font-size: 16px; margin: 0 10px 0 0; background: linear-gradient(135deg, #dc3545, #c82333);">🔒</span> Security Notice</h3>
                    <p><strong>If you received this email by mistake:</strong></p>
                    <ul class="list-styled">
                        <li>Please delete this email immediately</li>
                        <li>Do not click on any links in this email</li>
                        <li>If you did register for an organization account, please confirm your email by clicking the link above</li>
                    </ul>
                </div>

                <div class="warning">
                    <strong>⚠️ Important - Expiration Notice:</strong>
                    <ul>
                        <li>🕐 This link is valid for ${expiryHours} hours only from the time of sending</li>
                        <li>📅 Expiration date: ${expirationDateEn}</li>
                        <li>🔄 If the link expires, you can request a new one from the resend verification page</li>
                        <li>✅ After email verification, you'll need to wait for admin approval</li>
                        <li>📧 You'll be notified via email when your application is approved</li>
                    </ul>
                </div>
            </div>

            <div class="divider"></div>
            <div class="section-card info-card">
                <div style="text-align: center;">
                    <div class="icon-badge" style="background: linear-gradient(135deg, #17a2b8, #138496); margin: 0 auto 20px;">🆘</div>
                    <h3 style="margin-top: 0; color: #0c5460;">Need Help? تحتاج مساعدة؟</h3>
                </div>

                <div class="support-grid">
                    <div class="support-item">
                        <div class="icon-badge" style="width: 40px; height: 40px; font-size: 20px; margin: 0 auto 15px; background: linear-gradient(135deg, #28a745, #20c997);">📧</div>
                        <h4 style="margin: 0 0 10px 0; color: #28a745;">Email Support</h4>
                        <p style="margin: 5px 0; color: #6c757d;">English & العربية</p>
                        <a href="mailto:${supportEmail}" style="color: #28a745; text-decoration: none; font-weight: bold; font-size: 16px;">${supportEmail}</a>
                    </div>

                    <div class="support-item">
                        <div class="icon-badge" style="width: 40px; height: 40px; font-size: 20px; margin: 0 auto 15px; background: linear-gradient(135deg, #17a2b8, #138496);">🕐</div>
                        <h4 style="margin: 0 0 10px 0; color: #17a2b8;">Response Time</h4>
                        <p style="margin: 5px 0; color: #6c757d;">وقت الاستجابة</p>
                        <span style="color: #17a2b8; font-weight: bold; font-size: 16px;">24-48 hours / ساعة</span>
                    </div>
                </div>

                <div style="margin-top: 30px; padding: 25px; background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%); border-radius: 12px; border: 2px dashed #dee2e6;">
                    <h4 style="margin-top: 0; color: #495057; text-align: center;">📋 Common Issues / المشاكل الشائعة</h4>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-top: 20px;">
                        <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; border: 1px solid #e9ecef;">
                            <div style="font-size: 24px; margin-bottom: 10px;">📬</div>
                            <p style="margin: 0; font-size: 14px; color: #6c757d;">Email not received<br>لم أستلم البريد الإلكتروني</p>
                        </div>
                        <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; border: 1px solid #e9ecef;">
                            <div style="font-size: 24px; margin-bottom: 10px;">⏰</div>
                            <p style="margin: 0; font-size: 14px; color: #6c757d;">Verification link expired<br>انتهت صلاحية رابط التأكيد</p>
                        </div>
                        <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; border: 1px solid #e9ecef;">
                            <div style="font-size: 24px; margin-bottom: 10px;">✅</div>
                            <p style="margin: 0; font-size: 14px; color: #6c757d;">Account approval status<br>حالة موافقة الحساب</p>
                        </div>
                        <div style="text-align: center; padding: 15px; background: white; border-radius: 8px; border: 1px solid #e9ecef;">
                            <div style="font-size: 24px; margin-bottom: 10px;">🔧</div>
                            <p style="margin: 0; font-size: 14px; color: #6c757d;">Technical support<br>الدعم الفني</p>
                        </div>
                    </div>
                </div>

                <div style="text-align: center; margin-top: 25px; padding: 20px; background: linear-gradient(135deg, #e9ecef 0%, #f8f9fa 100%); border-radius: 12px;">
                    <p style="margin: 0; color: #495057; font-size: 14px; line-height: 1.6;">
                        <strong>🕒 Support Hours / ساعات الدعم</strong><br>
                        Our support team is available Monday to Friday, 9 AM to 6 PM (Jordan Time)<br>
                        فريق الدعم متاح من الاثنين إلى الجمعة، 9 صباحاً إلى 6 مساءً (توقيت الأردن)
                    </p>
                </div>
            </div>
        </div>

        <div class="footer">
            <p>© 2025 Forsate - فرصتي. All rights reserved. جميع الحقوق محفوظة.</p>
            <p>This is an automated message, please do not reply to this email.</p>
            <p>هذه رسالة تلقائية، يرجى عدم الرد على هذا البريد الإلكتروني.</p>
        </div>
    </div>
</body>
</html>`;
      }
    }
  },

  userPasswordReset: {
    ar: {
      subject: '🔐 طلب إعادة تعيين كلمة المرور - فرصتي',
      html: (data) => userPasswordResetTemplate(data, 'ar').html
    },
    en: {
      subject: '🔐 Password Reset Request - Forsate',
      html: (data) => userPasswordResetTemplate(data, 'en').html
    },
    bilingual: {
      subject: '🔐 Password Reset Request - طلب إعادة تعيين كلمة المرور | Forsate',
      html: (data) => userPasswordResetTemplate(data, 'bilingual').html
    }
  }
};

// Main email sending function using centralized service
export const sendEmail = async ({ to, subject, template, data, language = 'ar', organizationId = null }) => {
  try {
    console.log(`📧 Sending email via centralized service: ${to}, template: ${template}, language: ${language}`);

    let emailContent = {
      subject,
      text: data?.text || data?.html
    };

    // Use template if provided
    if (template && templates[template] && templates[template][language]) {
      const templateData = templates[template][language];
      emailContent = {
        subject: subject || templateData.subject,
        text: templateData.text ? templateData.text(data) : templateData.html(data)
      };
      console.log(`📧 Using template: ${template} (${language})`);
    } else if (language === 'bilingual' && template && templates[template]?.bilingual) {
      // Handle bilingual templates
      const templateData = templates[template].bilingual;
      emailContent = {
        subject: subject || templateData.subject,
        text: templateData.text ? templateData.text(data) : templateData.html(data)
      };
      console.log(`📧 Using bilingual template: ${template}`);
    }

    // Send via centralized email service
    const result = await centralizedEmailService.sendEmail({
      organizationId,
      to,
      subject: emailContent.subject,
      text: emailContent.text,
      template,
      data,
      language
    });

    console.log('✅ Email sent successfully via centralized service!');
    return result;
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    throw error;
  }
};

// Send bulk emails using centralized service
export const sendBulkEmails = async (emails) => {
  try {
    console.log(`📧 Sending ${emails.length} bulk emails via centralized service`);
    const results = [];

    for (const email of emails) {
      try {
        const result = await sendEmail(email);
        results.push({ success: true, email: email.to, messageId: result.messageId });
      } catch (error) {
        results.push({ success: false, email: email.to, error: error.message });
      }
    }

    console.log(`📧 Bulk email results: ${results.filter(r => r.success).length} successful, ${results.filter(r => !r.success).length} failed`);
    return results;
  } catch (error) {
    console.error('❌ Bulk email sending failed:', error);
    throw error;
  }
};

// Export templates for use by centralized service
export { templates };

// Backward compatibility function
export const sendEmailCompat = sendEmail;
