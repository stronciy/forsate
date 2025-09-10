'use client';

import React from 'react';
import { getImageUrl } from '@/lib/api';

interface OrganizationLogoProps {
  logoUrl?: string | null;
  organizationName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
}

const OrganizationLogo: React.FC<OrganizationLogoProps> = ({
  logoUrl,
  organizationName,
  size = 'md',
  className = '',
  fallbackClassName = ''
}) => {
  const sizeClasses = {
    xs: 'w-4 h-4 text-xs',
    sm: 'w-6 h-6 text-xs',
    md: 'w-10 h-10 text-lg',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-20 h-20 text-2xl'
  };

  const fallbackClasses = `${sizeClasses[size]} rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center ${className} ${fallbackClassName}`;

  // Always return fallback component with organization initials
  return (
    <div className={fallbackClasses}>
      <span className="text-white font-bold">
        {organizationName?.charAt(0)?.toUpperCase() || 'O'}
      </span>
    </div>
  );
};

export default OrganizationLogo;
