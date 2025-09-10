'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import CartIcon from './CartIcon';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
  locale: string;
}

export default function Header({ locale }: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations('header');

  const { user, isAuthenticated, logout } = useAuth();

  // Function to check if a menu item is active
  const isActiveLink = (path: string) => {
    if (path === `/${locale}`) {
      return pathname === `/${locale}` || pathname === '/';
    }
    return pathname.startsWith(path);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href={'/' + locale + ''} className="flex items-center space-x-2 rtl:space-x-reverse">
              <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z"/>
                <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" fill="none"/>
              </svg>
              <span className="font-bold text-xl text-gray-800">
                {t('logo')}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8 rtl:space-x-reverse">
            <Link
              href={'/' + locale + ''}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.home')}
            </Link>
            <Link
              href={'/' + locale + '/opportunities'}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}/opportunities`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.opportunities')}
            </Link>
            <Link
              href={'/' + locale + '/under-draw'}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}/under-draw`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.underDraw')}
            </Link>
            <Link
              href={'/' + locale + '/winners'}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}/winners`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.winners')}
            </Link>
            <Link
              href={'/' + locale + '/history'}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}/history`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.history')}
            </Link>
            <Link
              href={'/' + locale + '/how-it-works'}
              className={`font-medium pb-1 transition-colors ${
                isActiveLink(`/${locale}/how-it-works`)
                  ? 'text-red-500 border-b-2 border-red-500'
                  : 'text-gray-600 hover:text-red-500'
              }`}
            >
              {t('navigation.howItWorks')}
            </Link>
          </div>

          {/* Cart, Language Switcher & CTA Button */}
          <div className="flex items-center space-x-2 sm:space-x-4 rtl:space-x-reverse">
            {/* Cart Icon */}
            <CartIcon locale={locale} />

            {/* Language Toggle - Compact on mobile */}
            <Link
              href={`/${locale === 'ar' ? 'en' : 'ar'}`}
              className="flex items-center space-x-1 sm:space-x-2 rtl:space-x-reverse bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-red-500 px-2 sm:px-3 py-2 rounded-lg transition-all duration-200"
            >
              <span className="text-lg">🌐</span>
              <span className="font-medium text-sm hidden sm:block">
                {t('language.switchTo')}
              </span>
            </Link>

            {/* Authentication Section */}
            {isAuthenticated ? (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2 rtl:space-x-reverse bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg transition-all duration-200"
                >
                  <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {user?.first_name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <span className="font-medium text-sm hidden sm:block">
                    {user?.first_name} {user?.last_name}
                  </span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/>
                  </svg>
                </button>

                {/* User Dropdown Menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                    <Link
                      href={'/' + locale + '/dashboard'}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      {t('userMenu.dashboard')}
                    </Link>
                    <Link
                      href={'/' + locale + '/profile'}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      {t('userMenu.profile')}
                    </Link>
                    <Link
                      href={'/' + locale + '/profile/tickets'}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      {t('userMenu.myTickets')}
                    </Link>
                    <Link
                      href={'/' + locale + '/profile/history'}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      {t('userMenu.transactions')}
                    </Link>
                    <hr className="my-1" />
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      {t('auth.signOut')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center space-x-2 rtl:space-x-reverse">
                <Link
                  href={'/' + locale + '/login'}
                  className="text-gray-700 hover:text-red-500 font-medium px-3 py-2 rounded-lg transition-colors duration-200"
                >
                  {t('auth.signIn')}
                </Link>
                <Link
                  href={'/' + locale + '/register'}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-4 py-2 rounded-lg transition-colors duration-200"
                >
                  {t('auth.signUp')}
                </Link>
              </div>
            )}



            {/* Mobile menu button */}
            <button 
              className="md:hidden text-gray-600 hover:text-red-500 transition-colors"
              onClick={toggleMobileMenu}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
              <Link
                href={'/' + locale + ''}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.home')}
              </Link>
              <Link
                href={'/' + locale + '/opportunities'}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}/opportunities`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.opportunities')}
              </Link>
              <Link
                href={'/' + locale + '/under-draw'}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}/under-draw`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.underDraw')}
              </Link>
              <Link
                href={'/' + locale + '/winners'}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}/winners`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.winners')}
              </Link>
              <Link
                href={'/' + locale + '/history'}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}/history`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.history')}
              </Link>
              <Link
                href={'/' + locale + '/how-it-works'}
                className={`block px-3 py-2 font-medium transition-colors ${
                  isActiveLink(`/${locale}/how-it-works`)
                    ? 'text-red-500 border-l-4 border-red-500'
                    : 'text-gray-600 hover:text-red-500'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t('navigation.howItWorks')}
              </Link>

              {/* Mobile Authentication Links */}
              <div className="border-t border-gray-200 pt-3 mt-3">
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center px-3 py-2 text-gray-700">
                      <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white font-semibold text-sm mr-3">
                        {user?.first_name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <span className="font-medium text-sm">
                        {user?.first_name} {user?.last_name}
                      </span>
                    </div>
                    <Link
                      href={'/' + locale + '/profile'}
                      className="block px-3 py-2 text-gray-600 hover:text-red-500 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {t('userMenu.profile')}
                    </Link>
                    <Link
                      href={'/' + locale + '/profile/tickets'}
                      className="block px-3 py-2 text-gray-600 hover:text-red-500 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {t('userMenu.myTickets')}
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMobileMenuOpen(false);
                      }}
                      className="block w-full text-left px-3 py-2 text-red-600 hover:text-red-700 transition-colors"
                    >
                      {t('auth.signOut')}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href={'/' + locale + '/login'}
                      className="block px-3 py-2 text-gray-600 hover:text-red-500 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {t('auth.signIn')}
                    </Link>
                    <Link
                      href={'/' + locale + '/register'}
                      className="block px-3 py-2 text-gray-600 hover:text-red-500 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {t('auth.signUp')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
