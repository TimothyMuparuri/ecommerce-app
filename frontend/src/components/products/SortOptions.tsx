import React from 'react';
import { ChevronDown } from 'lucide-react';
import { SortOption } from '../../types';

interface SortOptionsProps {
  currentSort: string;
  onSortChange: (sort: string) => void;
  className?: string;
}

const SortOptions: React.FC<SortOptionsProps> = ({
  currentSort,
  onSortChange,
  className = ''
}) => {
  const sortOptions: SortOption[] = [
    { value: 'relevance', label: 'Relevance' },
    { value: 'name_asc', label: 'Name: A to Z' },
    { value: 'name_desc', label: 'Name: Z to A' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' }
  ];

  const getCurrentSortLabel = () => {
    const option = sortOptions.find(opt => opt.value === currentSort);
    return option ? option.label : 'Sort by';
  };

  return (
    <div className={`relative ${className}`}>
      <select
        value={currentSort}
        onChange={(e) => onSortChange(e.target.value)}
        className="appearance-none bg-white border border-gray-300 rounded-md px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown 
        size={16} 
        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
      />
    </div>
  );
};

export default SortOptions;