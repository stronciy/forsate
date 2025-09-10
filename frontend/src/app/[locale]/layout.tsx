import "../globals.css";
import type { Metadata } from 'next';
import { Inter, Poppins, Rubik } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { CartProvider } from '@/contexts/CartContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { AuthModalProvider } from '@/contexts/AuthModalContext';
import SessionProvider from '@/components/providers/SessionProvider';
import ProfileCompletionGuard from '@/components/auth/ProfileCompletionGuard';
import CartRecoveryNotification from '@/components/CartRecoveryNotification';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const rubik = Rubik({
  subsets: ['latin', 'arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rubik',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Forsate - فرصتي | Your Chance to Win Your Dreams',
  description: 'Forsate - The premier opportunity platform in Jordan. Win luxury cars, premium real estate, and massive cash prizes. Your chance to make dreams come true.',
};

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <body className={`${inter.variable} ${poppins.variable} ${rubik.variable} ${locale === 'ar' ? 'font-arabic' : 'font-body'}`} suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <SessionProvider>
            <AuthProvider>
              <AuthModalProvider locale={locale}>
                <CartProvider>
                  <ProfileCompletionGuard>
                    {children}
                    <CartRecoveryNotification locale={locale} />
                  </ProfileCompletionGuard>
                </CartProvider>
              </AuthModalProvider>
            </AuthProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
