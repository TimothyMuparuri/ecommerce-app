import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductBrowser } from '../components/products';
import { Product } from '../types';

const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';

  const handleAddToCart = (product: Product) => {
    // TODO: Implement add to cart functionality
    console.log('Adding to cart:', product);
    // This would typically dispatch to a cart context or state management
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Search Results
        </h1>
        {searchQuery && (
          <p className="text-gray-600">
            Results for: <span className="font-medium">"{searchQuery}"</span>
          </p>
        )}
      </div>

      <ProductBrowser
        searchQuery={searchQuery}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
};

export default SearchPage;