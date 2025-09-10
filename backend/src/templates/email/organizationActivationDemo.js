/**
 * Демонстрационный файл для показа профессионального email-шаблона активации организации
 * Demo file to showcase the professional organization activation email template
 */

import organizationActivatedProfessionalTemplate from './organizationActivatedProfessional.js';

/**
 * Генерирует демонстрационные данные для тестирования шаблона
 * Generates demo data for template testing
 */
function generateDemoData() {
  return {
    name: 'Tech Solutions Company',
    name_ar: 'شركة الحلول التقنية',
    email: 'contact@techsolutions.com',
    created_at: new Date().toISOString(),
    registration_number: 'REG-2025-001234',
    id: 'demo-org-id-12345'
  };
}

/**
 * Создает демонстрационные версии email для тестирования
 * Creates demo email versions for testing
 */
export function createActivationEmailDemo() {
  const demoData = generateDemoData();
  
  // Генерируем email контент
  const emailContent = organizationActivatedProfessionalTemplate(demoData, 'bilingual');
  
  return {
    // Основная информация
    organizationData: demoData,
    
    // Email контент
    subject: emailContent.subject,
    htmlVersion: emailContent.html,
    textVersion: emailContent.text,
    
    // Метаданные
    metadata: {
      templateVersion: 'professional-v1.0',
      language: 'bilingual',
      generatedAt: new Date().toISOString(),
      features: [
        'Responsive design',
        'Bilingual support (Arabic & English)',
        'Professional styling',
        'Accessible text version',
        'Call-to-action buttons',
        'Support information',
        'Organization details',
        'Feature highlights'
      ]
    }
  };
}

/**
 * Сохраняет демонстрационные файлы для просмотра
 * Saves demo files for preview
 */
export function saveEmailDemoFiles() {
  const demo = createActivationEmailDemo();
  
  // HTML версия для просмотра в браузере
  const htmlPreview = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Organization Activation Email Demo</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .demo-header { background: #333; color: white; padding: 20px; text-align: center; margin-bottom: 20px; }
        .demo-info { background: white; padding: 20px; margin-bottom: 20px; border-radius: 8px; }
        .email-preview { background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    </style>
</head>
<body>
    <div class="demo-header">
        <h1>📧 Organization Activation Email Template Demo</h1>
        <p>Professional bilingual email template for organization activation</p>
    </div>
    
    <div class="demo-info">
        <h2>📋 Template Information</h2>
        <ul>
            <li><strong>Version:</strong> ${demo.metadata.templateVersion}</li>
            <li><strong>Language:</strong> ${demo.metadata.language}</li>
            <li><strong>Generated:</strong> ${demo.metadata.generatedAt}</li>
            <li><strong>Subject:</strong> ${demo.subject}</li>
        </ul>
        
        <h3>✨ Features:</h3>
        <ul>
            ${demo.metadata.features.map(feature => `<li>${feature}</li>`).join('')}
        </ul>
    </div>
    
    <div class="email-preview">
        ${demo.htmlVersion}
    </div>
</body>
</html>`;

  // Текстовая версия для email-клиентов без HTML поддержки
  const textPreview = `
═══════════════════════════════════════════════════════════════
                    EMAIL TEMPLATE DEMO
                   Organization Activation
═══════════════════════════════════════════════════════════════

Template Version: ${demo.metadata.templateVersion}
Language: ${demo.metadata.language}
Generated: ${demo.metadata.generatedAt}

Subject: ${demo.subject}

Features:
${demo.metadata.features.map(feature => `• ${feature}`).join('\n')}

═══════════════════════════════════════════════════════════════
                        TEXT VERSION
═══════════════════════════════════════════════════════════════

${demo.textVersion}

═══════════════════════════════════════════════════════════════
                          END DEMO
═══════════════════════════════════════════════════════════════
`;

  return {
    htmlPreview,
    textPreview,
    demo
  };
}

/**
 * Тестирует шаблон с различными данными
 * Tests template with different data scenarios
 */
export function testTemplateVariations() {
  const testCases = [
    {
      name: 'English Only Organization',
      data: {
        name: 'Global Marketing Solutions',
        name_ar: null,
        email: 'info@globalmarketing.com',
        created_at: new Date().toISOString(),
        registration_number: 'UK-REG-789456',
        id: 'test-org-en-001'
      }
    },
    {
      name: 'Arabic Primary Organization',
      data: {
        name: 'شركة التسويق الرقمي',
        name_ar: 'شركة التسويق الرقمي المتقدم',
        email: 'contact@digitalmarketing.sa',
        created_at: new Date().toISOString(),
        registration_number: 'SA-REG-123789',
        id: 'test-org-ar-001'
      }
    },
    {
      name: 'Minimal Data Organization',
      data: {
        name: 'Startup Inc',
        name_ar: null,
        email: 'hello@startup.com',
        created_at: new Date().toISOString(),
        registration_number: null,
        id: 'test-org-minimal-001'
      }
    }
  ];

  return testCases.map(testCase => {
    const emailContent = organizationActivatedProfessionalTemplate(testCase.data, 'bilingual');
    return {
      testName: testCase.name,
      organizationData: testCase.data,
      subject: emailContent.subject,
      htmlLength: emailContent.html.length,
      textLength: emailContent.text.length,
      hasArabicName: !!testCase.data.name_ar,
      hasRegistrationNumber: !!testCase.data.registration_number
    };
  });
}

// Экспорт для использования в других модулях
export default {
  createActivationEmailDemo,
  saveEmailDemoFiles,
  testTemplateVariations,
  generateDemoData
};