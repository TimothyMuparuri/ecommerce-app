import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Laptop, Monitor, Server, Printer, Smartphone } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: React.ReactNode;
  children?: Category[];
  productCount?: number;
}

interface CategorySidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  className?: string;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({ 
  isOpen = true, 
  onClose,
  className = '' 
}) => {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['laptops', 'desktops']));

  // Mock category data - in real app this would come from API
  const categories: Category[] = [
    {
      id: '1',
      name: 'Laptops',
      slug: 'laptops',
      icon: <Laptop size={18} />,
      productCount: 156,
      children: [
        { id: '1-1', name: 'Gaming Laptops', slug: 'laptops/gaming', productCount: 45 },
        { id: '1-2', name: 'Business Laptops', slug: 'laptops/business', productCount: 67 },
        { id: '1-3', name: 'Ultrabooks', slug: 'laptops/ultrabooks', productCount: 34 },
        { id: '1-4', name: 'Workstations', slug: 'laptops/workstations', productCount: 10 }
      ]
    },
    {
      id: '2',
      name: 'Desktops',
      slug: 'desktops',
      icon: <Monitor size={18} />,
      productCount: 89,
      children: [
        { id: '2-1', name: 'Gaming PCs', slug: 'desktops/gaming', productCount: 23 },
        { id: '2-2', name: 'Office PCs', slug: 'desktops/office', productCount: 41 },
        { id: '2-3', name: 'All-in-One', slug: 'desktops/all-in-one', productCount: 15 },
        { id: '2-4', name: 'Workstations', slug: 'desktops/workstations', productCount: 10 }
      ]
    },
    {
      id: '3',
      name: 'Servers',
      slug: 'servers',
      icon: <Server size={18} />,
      productCount: 34,
      children: [
        { id: '3-1', name: 'Rack Servers', slug: 'servers/rack', productCount: 18 },
        { id: '3-2', name: 'Tower Servers', slug: 'servers/tower', productCount: 12 },
        { id: '3-3', name: 'Blade Servers', slug: 'servers/blade', productCount: 4 }
      ]
    },
    {
      id: '4',
      name: 'Printers',
      slug: 'printers',
      icon: <Printer size={18} />,
      productCount: 67,
      children: [
        { id: '4-1', name: 'Laser Printers', slug: 'printers/laser', productCount: 28 },
        { id: '4-2', name: 'Inkjet Printers', slug: 'printers/inkjet', productCount: 25 },
        { id: '4-3', name: '3D Printers', slug: 'printers/3d', productCount: 14 }
      ]
    },
    {
      id: '5',
      name: 'Electronics',
      slug: 'electronics',
      icon: <Smartphone size={18} />,
      productCount: 123,
      children: [
        { id: '5-1', name: 'Smartphones', slug: 'electronics/smartphones', productCount: 45 },
        { id: '5-2', name: 'Tablets', slug: 'electronics/tablets', productCount: 23 },
        { id: '5-3', name: 'Accessories', slug: 'electronics/accessories', productCount: 55 }
      ]
    }
  ];

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const renderCategory = (category: Category, level: number = 0) => {
    const isExpanded = expandedCategories.has(category.slug);
    const hasChildren = category.children && category.children.length > 0;
    const paddingLeft = level * 16;

    return (
      <div key={category.id} className="mb-1">
        <div 
          className={`flex items-center justify-between py-2 px-3 rounded-md hover:bg-gray-50 transition-colors ${
            level > 0 ? 'text-sm' : 'font-medium'
          }`}
          style={{ paddingLeft: `${12 + paddingLeft}px` }}
        >
          <Link 
            to={`/categories/${category.slug}`}
            className="flex items-center space-x-2 flex-1 text-gray-700 hover:text-primary-600"
            onClick={onClose}
          >
            {level === 0 && category.icon && (
              <span className="text-gray-500">{category.icon}</span>
            )}
            <span>{category.name}</span>
            {category.productCount && (
              <span className="text-xs text-gray-400">({category.productCount})</span>
            )}
          </Link>
          
          {hasChildren && (
            <button
              onClick={() => toggleCategory(category.slug)}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="ml-2">
            {category.children!.map(child => renderCategory(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <aside className={`bg-white border-r border-gray-200 ${className}`}>
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Categories</h2>
          {onClose && (
            <button
              onClick={onClose}
              className="md:hidden p-1 text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          )}
        </div>

        {/* All Products Link */}
        <div className="mb-4">
          <Link
            to="/products"
            className="flex items-center py-2 px-3 text-primary-600 font-medium hover:bg-primary-50 rounded-md transition-colors"
            onClick={onClose}
          >
            All Products
          </Link>
        </div>

        {/* Category Tree */}
        <nav className="space-y-1">
          {categories.map(category => renderCategory(category))}
        </nav>

        {/* Popular Brands */}
        <div className="mt-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Popular Brands</h3>
          <div className="space-y-2">
            {['Apple', 'Dell', 'HP', 'Lenovo', 'ASUS', 'Microsoft'].map(brand => (
              <Link
                key={brand}
                to={`/brands/${brand.toLowerCase()}`}
                className="block py-1 px-3 text-sm text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded transition-colors"
                onClick={onClose}
              >
                {brand}
              </Link>
            ))}
          </div>
        </div>

        {/* Price Ranges */}
        <div className="mt-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Price Range</h3>
          <div className="space-y-2">
            {[
              { label: 'Under $500', value: '0-500' },
              { label: '$500 - $1,000', value: '500-1000' },
              { label: '$1,000 - $2,000', value: '1000-2000' },
              { label: '$2,000 - $5,000', value: '2000-5000' },
              { label: 'Over $5,000', value: '5000-' }
            ].map(range => (
              <Link
                key={range.value}
                to={`/products?price=${range.value}`}
                className="block py-1 px-3 text-sm text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded transition-colors"
                onClick={onClose}
              >
                {range.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default CategorySidebar;