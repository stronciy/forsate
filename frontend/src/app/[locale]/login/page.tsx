'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Layout from '@/components/Layout';
import LoginForm from '@/components/auth/LoginForm';
import { CheckCircleIcon, ShoppingCartIcon } from '@heroicons/react/24/outline';
import { useCart } from '@/contexts/CartContext';
import { useTranslations } from 'next-intl';

export default function LoginPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const { state: cartState } = useCart();
  const t = useTranslations('login');
  const [showVerificationSuccess, setShowVerificationSuccess] = useState(false);
  const [hasCart, setHasCart] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState('');

  useEffect(() => {
    const verified = searchParams.get('verified');
    const hasCartParam = searchParams.get('hasCart');
    const redirect = searchParams.get('redirect');

    if (verified === 'true') {
      setShowVerificationSuccess(true);
      // Hide the message after 10 seconds
      setTimeout(() => setShowVerificationSuccess(false), 10000);
    }

    if (hasCartParam === 'true') {
      setHasCart(true);
    }

    if (redirect) {
      setRedirectUrl(decodeURIComponent(redirect));
    }
  }, [searchParams]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t('title')}
            </h1>
            <h2 className="text-xl font-semibold text-gray-700">
              {t('subtitle')}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {t('or')}{' '}
              <Link 
                href={'/' + locale + '/register'}
                className="font-medium text-red-600 hover:text-red-500"
              >
                {t('createAccount')}
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          {/* Email Verification Success Message */}
          {showVerificationSuccess && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <CheckCircleIcon className="h-5 w-5 text-green-400" />
                <div className="ml-3 rtl:ml-0 rtl:mr-3">
                  <h3 className="text-sm font-medium text-green-800">
                    {t('messages.emailVerified.title')}
                  </h3>
                  <p className="mt-1 text-sm text-green-700">
                    {t('messages.emailVerified.description')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cart Summary for Checkout Flow */}
          {hasCart && cartState.items.length > 0 && (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start">
                <ShoppingCartIcon className="h-5 w-5 text-blue-400 mt-0.5 mr-2 rtl:mr-0 rtl:ml-2" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-blue-800">
                    {t('messages.cartWaiting.title')}
                  </h3>
                  <p className="mt-1 text-sm text-blue-700">
                    {t('messages.cartWaiting.description')}
                  </p>
                  <div className="mt-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-blue-600">
                        {t('messages.cartWaiting.tickets')}
                      </span>
                      <span className="font-medium text-blue-800">{cartState.totalItems}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-blue-600">
                        {t('messages.cartWaiting.total')}
                      </span>
                      <span className="font-semibold text-blue-900">{formatCurrency(cartState.totalAmount)}</span>
                    </div>
                  </div>
                  {redirectUrl && (
                    <p className="mt-2 text-xs text-blue-600">
                      {t('messages.cartWaiting.redirectMessage')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Authentication Required Message */}
          {hasCart && cartState.items.length === 0 && (
            <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <div className="flex">
                <svg className="h-5 w-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                </svg>
                <div className="ml-3 rtl:ml-0 rtl:mr-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    {t('messages.loginRequired.title')}
                  </h3>
                  <p className="mt-1 text-sm text-yellow-700">
                    {t('messages.loginRequired.description')}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <LoginForm locale={locale} redirectTo={redirectUrl || `/${locale}/dashboard`} />
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link 
            href={'/' + locale + ''}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            {t('backToHomepage')}
          </Link>
        </div>
      </div>
    </Layout>
  );
}
