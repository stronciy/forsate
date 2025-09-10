// Simple in-memory notification system
// In production, this should be replaced with a proper notification service

let notifications = [];

export const createNotification = (type, title, message, actionRequired = false, titleAr = null, messageAr = null) => {
  const notification = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    type, // 'info', 'warning', 'success', 'error'
    title,
    message,
    titleAr: titleAr || getArabicTitle(title),
    messageAr: messageAr || getArabicMessage(message),
    timestamp: new Date().toISOString(),
    read: false,
    actionRequired
  };

  notifications.unshift(notification); // Add to beginning
  
  // Keep only last 100 notifications
  if (notifications.length > 100) {
    notifications = notifications.slice(0, 100);
  }

  console.log(`📢 New notification: ${title}`);
  return notification;
};

// Helper function to get Arabic title
const getArabicTitle = (title) => {
  const titleMap = {
    'System Started': 'تم تشغيل النظام',
    'New Organization Registration': 'تسجيل منظمة جديدة',
    'Competition Management Enhanced': 'تحسين إدارة المسابقات',
    'Arabic Language Support': 'دعم اللغة العربية',
    'Organization Approved': 'تمت الموافقة على المنظمة',
    'Organization Blocked': 'تم حظر المنظمة',
    'Organization Reactivated': 'تم إعادة تفعيل المنظمة',
    'Competition Paused': 'تم إيقاف المسابقة مؤقتاً',
    'Competition Stopped': 'تم إيقاف المسابقة',
    'Competition Resumed': 'تم استئناف المسابقة'
  };
  return titleMap[title] || title + ' (عربي)';
};

// Helper function to get Arabic message
const getArabicMessage = (message) => {
  if (message.includes('system has been started')) {
    return 'تم تشغيل نظام دريم درو الإداري بنجاح.';
  }
  if (message.includes('awaiting approval')) {
    return message.replace('has registered and is awaiting approval', 'قامت بالتسجيل وتنتظر الموافقة');
  }
  if (message.includes('enhanced with bilingual support')) {
    return 'تم تحسين ميزات إدارة المسابقات مع دعم ثنائي اللغة ومعالجة المبالغ المستردة.';
  }
  if (message.includes('Arabic language support has been added')) {
    return 'تم إضافة دعم اللغة العربية لإدارة المنظمات والمسابقات.';
  }
  if (message.includes('has been approved')) {
    return message.replace('has been approved and can now start creating competitions', 'تمت الموافقة عليها ويمكنها الآن بدء إنشاء المسابقات');
  }
  if (message.includes('has been blocked')) {
    return message.replace('has been blocked and cannot create new competitions', 'تم حظرها ولا يمكنها إنشاء مسابقات جديدة');
  }
  if (message.includes('has been reactivated')) {
    return message.replace('has been reactivated and can now operate normally', 'تم إعادة تفعيلها ويمكنها الآن العمل بشكل طبيعي');
  }
  if (message.includes('has been paused')) {
    return message.replace('has been paused. Ticket sales are temporarily suspended', 'تم إيقافها مؤقتاً. تم تعليق بيع التذاكر مؤقتاً');
  }
  if (message.includes('has been permanently stopped')) {
    return message.replace('has been permanently stopped', 'تم إيقافها نهائياً');
  }
  if (message.includes('has been resumed')) {
    return message.replace('has been resumed and is now active', 'تم استئنافها وهي نشطة الآن');
  }
  return message + ' - محتوى باللغة العربية';
};

export const getNotifications = (filters = {}) => {
  let filtered = [...notifications];

  if (filters.unread) {
    filtered = filtered.filter(n => !n.read);
  }

  if (filters.actionRequired) {
    filtered = filtered.filter(n => n.actionRequired);
  }

  if (filters.type) {
    filtered = filtered.filter(n => n.type === filters.type);
  }

  return filtered;
};

export const markNotificationAsRead = (notificationId) => {
  const notification = notifications.find(n => n.id === notificationId);
  if (notification) {
    notification.read = true;
    return true;
  }
  return false;
};

export const markAllNotificationsAsRead = () => {
  notifications.forEach(n => n.read = true);
  return notifications.length;
};

export const deleteNotification = (notificationId) => {
  const index = notifications.findIndex(n => n.id === notificationId);
  if (index !== -1) {
    notifications.splice(index, 1);
    return true;
  }
  return false;
};

// No initial demo notifications - system will show only real notifications
