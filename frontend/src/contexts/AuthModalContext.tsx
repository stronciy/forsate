'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import AuthModal from '@/components/AuthModal';

interface AuthModalContextType {
  showAuthModal: (redirectPath?: string) => void;
  hideAuthModal: () => void;
  isAuthModalOpen: boolean;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

interface AuthModalProviderProps {
  children: ReactNode;
  locale: string;
}

export function AuthModalProvider({ children, locale }: AuthModalProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | undefined>();

  const showAuthModal = (path?: string) => {
    setRedirectPath(path);
    setIsOpen(true);
  };

  const hideAuthModal = () => {
    setIsOpen(false);
    setRedirectPath(undefined);
  };

  // Listen for auth errors from API interceptor
  useEffect(() => {
    const handleAuthError = (event: CustomEvent) => {
      const { redirectPath: errorRedirectPath } = event.detail;
      showAuthModal(errorRedirectPath);
    };

    window.addEventListener('authError', handleAuthError as EventListener);
    
    return () => {
      window.removeEventListener('authError', handleAuthError as EventListener);
    };
  }, []);

  return (
    <AuthModalContext.Provider value={{
      showAuthModal,
      hideAuthModal,
      isAuthModalOpen: isOpen
    }}>
      {children}
      <AuthModal 
        isOpen={isOpen}
        onClose={hideAuthModal}
        locale={locale}
        redirectPath={redirectPath}
      />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);
  if (context === undefined) {
    throw new Error('useAuthModal must be used within an AuthModalProvider');
  }
  return context;
}