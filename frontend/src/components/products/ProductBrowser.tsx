import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Product, Category, ProductFilters } from '../../types';
import { apiClient } from '../../services/api';
import ProductGrid from './ProductGrid';
import ProductList from './ProductList';
import SearchFilters from './SearchFilters';
import SortOptions from './SortOptions';
import Pagination from './Pagination';
import ViewToggle from './ViewToggle';
import { ErrorMessage } from '../common';

interface ProductBrowserProps {
  categorySlug?: string;
  searchQuery?: string;
  onAddToCart?: (product: Product) => void;
  className?: string;
}

const ProductBrowser: React.FC<ProductBrowserProps> = ({
  categorySlug,
  searchQuery,
  onAddToCart,
  className = ''
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 10000 });

  // Get filters from URL params
  const getFiltersFromParams = useCallback((): ProductFilters => {
    const filters: ProductFilters = {};
    
    if (categorySlug) filters.category = categorySlug;
    if (searchQuery) filters.search = searchQuery;
    if (searchParams.get('brand')) filters.brand = searchParams.get('brand')!;
    if (searchParams.get('minPrice')) filters.minPrice = Number(searchParams.get('minPrice'));
    if (searchParams.get('maxPrice')) filters.maxPrice = Number(searchParams.get('maxPrice'));
    if (searchParams.get('inStock') === 'true') filters.inStock = true;
    
    return filters;
  }, [categorySlug, searchQuery, searchParams]);

  const [filters, setFilters] = useState<ProductFilters>(getFiltersFromParams());
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance');

  // Update filters when URL params change
  useEffect(() => {
    setFilters(getFiltersFromParams());
  }, [getFiltersFromParams]);

  // Update URL params when filters change
  const updateUrlParams = useCallback((newFilters: ProductFilters, newSort?: string, newPage?: number) => {
    const params = new URLSearchParams();
    
    if (newFilters.brand) params.set('brand', newFilters.brand);
    if (newFilters.minPrice) params.set('minPrice', newFilters.minPrice.toString());
    if (newFilters.maxPrice) params.set('maxPrice', newFilters.maxPrice.toString());
    if (newFilters.inStock) params.set('inStock', 'true');
    if (newSort && newSort !== 'relevance') params.set('sort', newSort);
    if (newPage && newPage > 1) params.set('page', newPage.toString());
    
    setSearchParams(params);
  }, [setSearchParams]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Map frontend sort values to backend parameters
      const getSortParams = (sortValue: string) => {
        switch (sortValue) {
          case 'name_asc':
            return { sort_by: 'name', sort_order: 'ASC' };
          case 'name_desc':
            return { sort_by: 'name', sort_order: 'DESC' };
          case 'price_asc':
            return { sort_by: 'price', sort_order: 'ASC' };
          case 'price_desc':
            return { sort_by: 'price', sort_order: 'DESC' };
          case 'newest':
            return { sort_by: 'created_at', sort_order: 'DESC' };
          case 'oldest':
            return { sort_by: 'created_at', sort_order: 'ASC' };
          case 'relevance':
          default:
            return { sort_by: 'created_at', sort_order: 'DESC' };
        }
      };

      const sortParams = getSortParams(sortBy);
      const params: any = {
        page: currentPage,
        limit: 12,
        ...sortParams,
        ...filters
      };

      // Force fresh data by bypassing cache on first load
      const response: any = await apiClient.get('/products', params, false);

      // The backend returns data directly, not wrapped in ApiResponse
      if (response && response.products && response.pagination) {
        setProducts(response.products);
        setTotalPages(response.pagination.totalPages);
        setTotalProducts(response.pagination.totalCount);
      } else {
        setError('Failed to fetch products');
      }
    } catch (err) {
      setError('Failed to fetch products');
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, sortBy, filters]);

  // Fetch categories and brands for filters
  const fetchFilterData = useCallback(async () => {
    try {
      // Fetch categories from backend
      const categoriesResponse: any = await apiClient.get('/categories');
      
      if (categoriesResponse && categoriesResponse.categories) {
        setCategories(categoriesResponse.categories);
      }

      // Set some default brands and price range for now
      setBrands(['Apple', 'HP', 'Dell', 'Lenovo', 'ASUS']);
      setPriceRange({ min: 0, max: 5000 });
    } catch (err) {
      console.error('Error fetching filter data:', err);
    }
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchFilterData();
  }, [fetchFilterData]);

  // Fetch products when dependencies change
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle filter changes
  const handleFiltersChange = (newFilters: ProductFilters) => {
    setFilters(newFilters);
    setCurrentPage(1);
    updateUrlParams(newFilters, sortBy, 1);
  };

  // Handle sort changes
  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    setCurrentPage(1);
    updateUrlParams(filters, newSort, 1);
  };

  // Handle page changes
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    updateUrlParams(filters, sortBy, newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (error) {
    return <ErrorMessage message={error} className={className} />;
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with results count and view controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="text-sm text-gray-600">
          {loading ? (
            'Loading products...'
          ) : (
            `Showing ${products.length} of ${totalProducts} products`
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <SortOptions
            currentSort={sortBy}
            onSortChange={handleSortChange}
          />
          <ViewToggle
            currentView={currentView}
            onViewChange={setCurrentView}
          />
        </div>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <SearchFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            categories={categories}
            brands={brands}
            priceRange={priceRange}
          />
        </div>

        {/* Products */}
        <div className="lg:col-span-3 space-y-6">
          {currentView === 'grid' ? (
            <ProductGrid
              products={products}
              loading={loading}
              onAddToCart={onAddToCart}
            />
          ) : (
            <ProductList
              products={products}
              loading={loading}
              onAddToCart={onAddToCart}
            />
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductBrowser;