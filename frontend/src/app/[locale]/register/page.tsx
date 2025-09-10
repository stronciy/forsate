'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Layout from '@/components/Layout';
import RegisterForm from '@/components/auth/RegisterForm';
import { useTranslations } from 'next-intl';

export default function RegisterPage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations('register');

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
                href={'/' + locale + '/login'}
                className="font-medium text-red-600 hover:text-red-500"
              >
                {t('signInToAccount')}
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-2xl">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <RegisterForm locale={locale} />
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
