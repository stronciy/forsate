'use client';

import Link from 'next/link';
import { ClockIcon, ShieldCheckIcon, CreditCardIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface HeroSectionProps {
  locale: string;
}

export default function HeroSection({ locale }: HeroSectionProps) {
  return (
    <section className="relative bg-gradient-to-br from-blue-50 to-amber-50 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-amber-500/10"></div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          {/* Current Lot Display */}
          <div className="mb-8">
            <p className="text-gray-600 text-lg mb-2">{locale === 'ar' ? 'القرعة الحالية' : 'Current Draw'}</p>
            <div className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4 animate-pulse">
              Land Rover Sport 2025
            </div>
            <div className="text-lg text-gray-600 mb-2">
              {locale === 'ar' ? 'مقدم من بنك الاتحاد' : 'Presented by Union Bank'}
            </div>
            <div className="flex justify-center items-center space-x-4 rtl:space-x-reverse text-gray-600">
              <ClockIcon className="w-5 h-5" />
              <span>{locale === 'ar' ? 'السحب القادم: 2 أيام، 14 ساعة، 23 دقيقة' : 'Next Draw: 2 days, 14 hours, 23 minutes'}</span>
            </div>
          </div>

          {/* Hero Content */}
          <h1 className="text-4xl md:text-6xl font-bold text-gray-800 mb-6">
            {locale === 'ar' ? 'أحلامك في متناول يدك' : 'Your Dreams Within Reach'}
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            {locale === 'ar' 
              ? 'انضم إلى آلاف الفائزين في منصة الفرص الأردنية الأكثر موثوقية. سحوبات شفافة، فائزون موثقون، وجوائز تغير الحياة في انتظارك.'
              : 'Join thousands of winners on Jordan\'s most trusted opportunity platform. Transparent draws, verified winners, and life-changing prizes await you.'
            }
          </p>

          {/* Primary CTA */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Link href={`/${locale}/opportunities`} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-lg transition-colors duration-200 text-lg animate-pulse">
              🎫 {locale === 'ar' ? 'اشتر تذكرة أحلامك' : 'Buy Your Dream Ticket'}
            </Link>
            <button className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-4 px-8 rounded-lg transition-colors duration-200 text-lg">
              {locale === 'ar' ? 'شاهد السحب المباشر' : 'Watch Live Draw'}
            </button>
          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-gray-500">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <ShieldCheckIcon className="w-5 h-5 text-green-500" />
              <span>{locale === 'ar' ? 'مرخص ومنظم' : 'Licensed & Regulated'}</span>
            </div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <CreditCardIcon className="w-5 h-5 text-green-500" />
              <span>{locale === 'ar' ? 'مدفوعات آمنة' : 'Secure Payments'}</span>
            </div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <CheckCircleIcon className="w-5 h-5 text-green-500" />
              <span>{locale === 'ar' ? '1,247+ فائز موثق' : '1,247+ Verified Winners'}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
