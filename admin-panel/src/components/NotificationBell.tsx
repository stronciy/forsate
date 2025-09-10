'use client';

import LocalizedNotificationBell from './LocalizedNotificationBell';

interface NotificationBellProps {
  token?: string | null;
  locale?: 'en' | 'ar';
}

export default function NotificationBell({ token, locale = 'en' }: NotificationBellProps = {}) {
  return <LocalizedNotificationBell token={token} locale={locale} />;
}
