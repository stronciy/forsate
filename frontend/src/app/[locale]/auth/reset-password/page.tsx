import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm';
import Link from 'next/link';

interface ResetPasswordPageProps {
  params: { locale: string };
  searchParams: { token?: string };
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'auth' });
  
  return {
    title: t('resetPassword.title'),
    description: t('resetPassword.description'),
  };
}

export default async function ResetPasswordPage({ params, searchParams }: ResetPasswordPageProps) {
  const t = await getTranslations({ locale: params.locale, namespace: 'auth' });
  const token = searchParams.token;

  if (!token) {
    redirect('/auth/forgot-password');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">
            Dream Draw
          </h1>
          <p className="text-sm text-gray-600">
            {t('resetPassword.subtitle')}
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <ResetPasswordForm 
          token={token}
          onSuccess={() => {
            // Redirect to login page after successful reset
            window.location.href = '/auth/login?message=passwordReset';
          }}
        />
        
        <div className="mt-6 text-center">
          <Link 
            href="/auth/login" 
            className="text-sm text-red-600 hover:text-red-500 transition-colors"
          >
            {t('resetPassword.backToLogin')}
          </Link>
        </div>
      </div>
    </div>
  );
}