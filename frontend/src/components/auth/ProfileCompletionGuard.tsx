'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

interface ProfileCompletionGuardProps {
  children: React.ReactNode;
}

export default function ProfileCompletionGuard({ children }: ProfileCompletionGuardProps) {
  const { data: session, status } = useSession();
  const { needsProfileCompletion, isAuthenticated, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Don't redirect if still loading
    if (status === 'loading') return;

    // Don't redirect if not authenticated
    if (!isAuthenticated && !session) return;

    // Don't redirect if already on profile completion page
    if (pathname.includes('/complete-profile')) return;

    // Don't redirect if on auth pages
    if (pathname.includes('/auth/')) return;

    // Extract locale from pathname
    const locale = pathname.split('/')[1] || 'ar';

    // Check if profile completion is needed
    const shouldRedirectToCompleteProfile = (
      // User is authenticated
      (isAuthenticated || session?.user) &&
      // AuthContext indicates completion is needed
      needsProfileCompletion &&
      // Session doesn't show profile as complete (for NextAuth users)
      !session?.profileComplete &&
      // AuthContext user doesn't show profile as complete
      (!user?.profile_complete) &&
      // User exists
      session?.user &&
      // Don't redirect OAuth users (they have complete profiles automatically)
      !user?.social_provider
    );

    // Redirect to profile completion if needed
    if (shouldRedirectToCompleteProfile) {
      console.log('ProfileCompletionGuard: Redirecting to complete-profile', {
        sessionNeedsCompletion: session?.needsProfileCompletion,
        contextNeedsCompletion: needsProfileCompletion,
        sessionProfileComplete: session?.profileComplete,
        hasUser: !!session?.user,
        isAuthenticated
      });
      router.push('/' + locale + '/complete-profile');
    }
  }, [session, needsProfileCompletion, isAuthenticated, router, pathname, status]);

  return <>{children}</>;
}
