import React from 'react';

interface ContentSectionProps {
  title?: string;
  subtitle?: string;
  description?: string;
  background?: 'white' | 'gray' | 'dark' | 'gradient';
  padding?: 'sm' | 'md' | 'lg' | 'xl';
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '7xl' | 'full';
  textAlign?: 'left' | 'center' | 'right';
  children: React.ReactNode;
  className?: string;
}

const ContentSection: React.FC<ContentSectionProps> = ({
  title,
  subtitle,
  description,
  background = 'white',
  padding = 'lg',
  maxWidth = '7xl',
  textAlign = 'center',
  children,
  className = ''
}) => {
  // Unified background styles
  const backgrounds = {
    white: 'bg-white',
    gray: 'bg-gray-50',
    dark: 'bg-gray-900 text-white',
    gradient: 'bg-gradient-to-br from-purple-500 via-purple-600 to-purple-700 text-white'
  };

  // Unified padding
  const paddings = {
    sm: 'py-8',
    md: 'py-12',
    lg: 'py-16',
    xl: 'py-20'
  };

  // Max width classes
  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-full'
  };

  // Text alignment
  const textAlignments = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  };

  return (
    <section className={`${backgrounds[background]} ${paddings[padding]} ${className}`}>
      <div className={`${maxWidths[maxWidth]} mx-auto px-4 sm:px-6 lg:px-8`}>
        {/* Section Header */}
        {(title || subtitle || description) && (
          <div className={`mb-12 ${textAlignments[textAlign]}`}>
            {/* Subtitle */}
            {subtitle && (
              <p className="text-sm font-semibold text-red-600 uppercase tracking-wide mb-3">
                {subtitle}
              </p>
            )}

            {/* Title */}
            {title && (
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 text-gray-900 dark:text-white">
                {title}
              </h2>
            )}

            {/* Description */}
            {description && (
              <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
                {description}
              </p>
            )}
          </div>
        )}

        {/* Content */}
        <div>
          {children}
        </div>
      </div>
    </section>
  );
};

export default ContentSection;
