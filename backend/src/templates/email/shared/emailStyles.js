/**
 * Shared email styling utility for consistent business email templates
 * Provides standardized styling with quiet colors and professional appearance
 */

export const getEmailStyles = () => {
  return `
    <style>
      body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        line-height: 1.6;
        margin: 0;
        padding: 0;
        background-color: #f5f7fa;
        color: #2c3e50;
      }
      .arabic {
        font-family: 'Tahoma', 'Arial Unicode MS', sans-serif;
        direction: rtl;
        text-align: right;
      }
      .english {
        direction: ltr;
        text-align: left;
      }
      .container {
        max-width: 600px;
        margin: 20px auto;
        background-color: #ffffff;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
        border: 1px solid #e1e8ed;
      }
      .header {
        background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%);
        color: white;
        padding: 30px;
        text-align: center;
      }
      .header h1 {
        margin: 0;
        font-size: 24px;
        font-weight: 600;
      }
      .content {
        padding: 30px;
      }
      .section {
        margin-bottom: 25px;
      }
      .section h2 {
        color: #34495e;
        font-size: 18px;
        margin-bottom: 15px;
        border-bottom: 2px solid #ecf0f1;
        padding-bottom: 8px;
      }
      .info-box {
        background-color: #f8f9fa;
        border-left: 4px solid #95a5a6;
        padding: 15px;
        margin: 15px 0;
        border-radius: 0 4px 4px 0;
      }
      .success-box {
        background-color: #d5f4e6;
        border-left: 4px solid #27ae60;
        padding: 15px;
        margin: 15px 0;
        border-radius: 0 4px 4px 0;
      }
      .warning-box {
        background-color: #fef9e7;
        border-left: 4px solid #f39c12;
        padding: 15px;
        margin: 15px 0;
        border-radius: 0 4px 4px 0;
      }
      .error-box {
        background-color: #fdf2f2;
        border-left: 4px solid #e74c3c;
        padding: 15px;
        margin: 15px 0;
        border-radius: 0 4px 4px 0;
      }
      .button {
        display: inline-block;
        padding: 12px 24px;
        background-color: #34495e;
        color: white;
        text-decoration: none;
        border-radius: 4px;
        font-weight: 500;
        margin: 10px 5px;
        transition: background-color 0.3s ease;
      }
      .button:hover {
        background-color: #2c3e50;
      }
      .button-secondary {
        background-color: #95a5a6;
      }
      .button-secondary:hover {
        background-color: #7f8c8d;
      }
      .details-table {
        width: 100%;
        border-collapse: collapse;
        margin: 15px 0;
      }
      .details-table td {
        padding: 8px 12px;
        border-bottom: 1px solid #ecf0f1;
      }
      .details-table td:first-child {
        font-weight: 500;
        color: #34495e;
        width: 30%;
      }
      .footer {
        background-color: #ecf0f1;
        padding: 20px;
        text-align: center;
        font-size: 12px;
        color: #7f8c8d;
        border-top: 1px solid #bdc3c7;
      }
      .footer-logo {
        font-weight: 600;
        color: #34495e;
        margin-bottom: 8px;
      }
      .divider {
        height: 1px;
        background-color: #ecf0f1;
        margin: 20px 0;
      }
      @media only screen and (max-width: 600px) {
        .container {
          margin: 10px;
          border-radius: 4px;
        }
        .header, .content {
          padding: 20px;
        }
        .button {
          display: block;
          text-align: center;
          margin: 10px 0;
        }
      }
    </style>
  `;
};

export const getEmailFooter = () => {
  return `
    <div class="footer">
      <div class="footer-logo">Forsate.com</div>
      <div>© 2024-2025. All Rights Reserved.</div>
    </div>
  `;
};

export const getEmailHeader = (title, titleAr = null) => {
  return `
    <div class="header">
      <h1 class="english">${title}</h1>
      ${titleAr ? `<h1 class="arabic">${titleAr}</h1>` : ''}
    </div>
  `;
};

export const createEmailTemplate = (content, styles = null) => {
  return `
    <!DOCTYPE html>
    <html lang="en" dir="ltr">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Forsate - Email Notification</title>
        ${styles || getEmailStyles()}
    </head>
    <body>
        <div class="container">
            ${content}
            ${getEmailFooter()}
        </div>
    </body>
    </html>
  `;
};