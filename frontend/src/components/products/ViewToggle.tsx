import React from 'react';
import { Grid, List } from 'lucide-react';

interface ViewToggleProps {
  currentView: 'grid' | 'list';
  onViewChange: (view: 'grid' | 'list') => void;
  className?: string;
}

const ViewToggle: React.FC<ViewToggleProps> = ({
  currentView,
  onViewChange,
  className = ''
}) => {
  return (
    <div className={`flex items-center border border-gray-300 rounded-md ${className}`}>
      <button
        onClick={() => onViewChange('grid')}
        className={`flex items-center justify-center p-2 transition-colors ${
          currentView === 'grid'
            ? 'bg-primary-600 text-white'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
        }`}
        title="Grid view"
      >
        <Grid size={18} />
      </button>
      <button
        onClick={() => onViewChange('list')}
        className={`flex items-center justify-center p-2 transition-colors ${
          currentView === 'list'
            ? 'bg-primary-600 text-white'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
        }`}
        title="List view"
      >
        <List size={18} />
      </button>
    </div>
  );
};

export default ViewToggle;