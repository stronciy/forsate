'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Globe } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';

export function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const t = useTranslations('navigation');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLanguage = () => {
    const newLocale = locale === 'ar' ? 'en' : 'ar';
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.push(newPath);
  };

  return (
    <nav className="bg-white shadow-soft sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 rtl:space-x-reverse">
              <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z"/>
                <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" fill="none"/>
              </svg>
              <span className="font-bold text-xl text-gray-800">
                {locale === 'ar' ? 'مركز الفرص الأردني' : 'Jordan Opportunity Hub'}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8 rtl:space-x-reverse">
            <Link
              href={'/' + locale + ''}
              className="text-blue-600 font-medium border-b-2 border-blue-600 pb-1"
            >
              {t('home')}
            </Link>
            <Link
              href={'/' + locale + '/competitions'}
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t('competitions')}
            </Link>
            <Link
              href={'/' + locale + '/under-draw'}
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t('underDraw')}
            </Link>
            <Link
              href={'/' + locale + '/winners'}
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t('winners')}
            </Link>
            <Link
              href={'/' + locale + '/how-it-works'}
              className="text-gray-600 hover:text-blue-600 transition-colors"
            >
              {t('howItWorks')}
            </Link>
          </div>

          {/* CTA Buttons */}
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="flex items-center space-x-1 rtl:space-x-reverse text-gray-600 hover:text-blue-600 transition-colors"
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-medium">
                {locale === 'ar' ? 'EN' : 'ع'}
              </span>
            </button>

            <Link
              href={'/' + locale + '/org/login'}
              className="text-gray-600 hover:text-blue-600 font-medium transition-colors"
            >
              {t('orgLogin')}
            </Link>

            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200">
              {t('buyTickets')}
            </button>
            
            {/* Mobile menu button */}
            <button 
              className="md:hidden text-secondary-600"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="flex flex-col space-y-4">
              <Link 
                href={'/' + locale + ''} 
                className="text-primary font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('home')}
              </Link>
              <Link 
                href={'/' + locale + '/competitions'} 
                className="text-secondary-600"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('competitions')}
              </Link>
              <Link 
                href={'/' + locale + '/under-draw'} 
                className="text-secondary-600"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('underDraw')}
              </Link>
              <Link 
                href={'/' + locale + '/winners'} 
                className="text-secondary-600"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('winners')}
              </Link>
              <Link 
                href={'/' + locale + '/how-it-works'} 
                className="text-secondary-600"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('howItWorks')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
