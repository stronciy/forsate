import React from 'react';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterBarProps {
  filters: {
    [key: string]: string;
  };
  onFilterChange: (key: string, value: string) => void;
  filterOptions: {
    [key: string]: {
      label: string;
      options: FilterOption[];
      type?: 'select' | 'input' | 'range';
      placeholder?: string;
    };
  };
  className?: string;
}

const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onFilterChange,
  filterOptions,
  className = ''
}) => {
  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm p-6 mb-8 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {Object.entries(filterOptions).map(([key, config]) => (
          <div key={key} className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              {config.label}
            </label>
            
            {config.type === 'input' ? (
              <input
                type="text"
                value={filters[key] || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                placeholder={config.placeholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
              />
            ) : config.type === 'range' ? (
              <input
                type="number"
                value={filters[key] || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                placeholder={config.placeholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
              />
            ) : (
              <select
                value={filters[key] || ''}
                onChange={(e) => onFilterChange(key, e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm bg-white"
              >
                <option value="">{config.placeholder || `All ${config.label}`}</option>
                {config.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FilterBar;
