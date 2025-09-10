import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  variant?: 'primary' | 'secondary' | 'accent' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  backgroundPattern?: boolean;
  children?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  description,
  variant = 'primary',
  size = 'lg',
  backgroundPattern = true,
  children
}) => {
  // Unified color schemes
  const variants = {
    primary: 'from-red-500 via-red-600 to-red-700',
    secondary: 'from-blue-500 via-blue-600 to-blue-700',
    accent: 'from-purple-500 via-purple-600 to-purple-700',
    success: 'from-green-500 via-green-600 to-green-700'
  };

  // Фиксированная высота для всех заголовков
  const sizes = {
    sm: 'h-72',
    md: 'h-72',
    lg: 'h-72',
    xl: 'h-72'
  };

  // Унифицированные размеры шрифтов
  const titleSizes = {
    sm: 'text-4xl md:text-5xl',
    md: 'text-4xl md:text-5xl',
    lg: 'text-4xl md:text-5xl lg:text-6xl',
    xl: 'text-4xl md:text-5xl lg:text-6xl'
  };

  // Унифицированные размеры подзаголовков
  const subtitleSizes = {
    sm: 'text-xl md:text-2xl',
    md: 'text-xl md:text-2xl',
    lg: 'text-xl md:text-2xl lg:text-3xl',
    xl: 'text-xl md:text-2xl lg:text-3xl'
  };

  return (
    <section className={`relative bg-gradient-to-br ${variants[variant]} text-white ${sizes[size]} overflow-hidden flex items-center`}>
      {/* Background Pattern */}
      {backgroundPattern && (
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>
      )}

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="text-center">
          {/* Subtitle */}
          {subtitle && (
            <p className={`${subtitleSizes[size]} font-medium text-white/90 mb-4 tracking-wide uppercase`}>
              {subtitle}
            </p>
          )}

          {/* Main Title */}
          <h1 className={`${titleSizes[size]} font-bold mb-6 tracking-tight`}>
            {title}
          </h1>

          {/* Description */}
          {description && (
            <p className="text-lg md:text-xl text-white/80 max-w-3xl mx-auto mb-8 leading-relaxed">
              {description}
            </p>
          )}

          {/* Custom Content */}
          {children && (
            <div className="mt-8">
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default PageHeader;
