import React from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { ProductBrowser } from '../components/products';

const ProductsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  
  // Extract category from URL path (e.g., /categories/laptops) or query params (?category=laptops)
  const pathMatch = location.pathname.match(/^\/categories\/(.+)/);
  const categorySlug = pathMatch ? pathMatch[1] : (searchParams.get('category') || undefined);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {categorySlug ? `Products in ${categorySlug}` : 'All Products'}
        </h1>
        <p className="text-gray-600">
          Browse our extensive collection of technology products
        </p>
      </div>

      <ProductBrowser
        categorySlug={categorySlug}
      />
    </div>
  );
};

export default ProductsPage;