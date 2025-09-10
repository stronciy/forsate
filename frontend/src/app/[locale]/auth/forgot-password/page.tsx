import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import Link from 'next/link';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'auth' });
  
  return {
    title: t('forgotPassword.title'),
    description: t('forgotPassword.description'),
  };
}

export default async function ForgotPasswordPage({ params }: { params: { locale: string } }) {
  const t = await getTranslations({ locale: params.locale, namespace: 'auth' });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">
            Dream Draw
          </h1>
          <p className="text-sm text-gray-600">
            {t('forgotPassword.subtitle')}
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <ForgotPasswordForm 
          onSuccess={() => {
            // Redirect handled by the component
          }}
        />
        
        <div className="mt-6 text-center">
          <Link 
            href="/auth/login" 
            className="text-sm text-red-600 hover:text-red-500 transition-colors"
          >
            {t('forgotPassword.backToLogin')}
          </Link>
        </div>
      </div>
    </div>
  );
}