'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getTokenInfo } from '@/utils/auth';
import MenuList from '@/components/menus/MenuList';

export default function MenusPage() {
  const router = useRouter();

  useEffect(() => {
    const tokenInfo = getTokenInfo();
    if (!tokenInfo) {
      window.location.href = 'https://admin.forsate.com';
      return;
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <MenuList />
      </div>
    </div>
  );
}
