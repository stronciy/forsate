import { Metadata } from 'next';
import OrganizationRegisterForm from '@/components/organizations/OrganizationRegisterForm';

export const metadata: Metadata = {
  title: 'Register Your Organization | Forsate',
  description: 'Register your organization to start creating opportunity competitions on Forsate platform',
};

interface PageProps {
  params: Promise<{
    locale: string;
  }>;
}

export default async function OrganizationRegisterPage({ params }: PageProps) {
  const { locale } = await params;
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow-xl rounded-lg overflow-hidden">
          <div className="px-6 py-8 sm:px-10 sm:py-10">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {locale === 'ar' ? 'تسجيل منظمتك' : 'Register Your Organization'}
              </h1>
              <p className="text-lg text-gray-600">
                {locale === 'ar' 
                  ? 'انضم إلى منصة فرصتي وابدأ في إنشاء مسابقات الفرص'
                  : 'Join Forsate platform and start creating opportunity competitions'
                }
              </p>
            </div>
            
            <OrganizationRegisterForm locale={locale} />
          </div>
        </div>
      </div>
    </div>
  );
}
