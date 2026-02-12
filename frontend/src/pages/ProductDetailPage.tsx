import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Product } from '../types';
import { apiClient } from '../services/api';
import { useCart } from '../hooks';
import { LoadingSpinner, ErrorMessage } from '../components/common';

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) {
        setError('Product ID is required');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await apiClient.get<Product>(`/products/${id}`);
        
        if (response.success && response.data) {
          setProduct(response.data);
        } else {
          setError(response.error?.message || 'Failed to load product');
        }
      } catch (err) {
        setError('Failed to load product details');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;

    setAddingToCart(true);
    const success = await addToCart(product, quantity, selectedVariant);
    setAddingToCart(false);
    
    // The useCart hook already handles the toast notifications
  };

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
  };

  const handleVariantChange = (variantType: string, value: string) => {
    setSelectedVariant(prev => ({
      ...prev,
      [variantType]: value
    }));
  };

  const getDisplayPrice = () => {
    if (!product) return 0;
    
    // Apply variant pricing if applicable
    let basePrice = parseFloat(String(product.price)) || 0;
    
    // This would be enhanced based on actual variant pricing logic
    return basePrice;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorMessage message={error || 'Product not found'} />
        <button
          onClick={() => navigate('/products')}
          className="mt-4 btn btn-primary"
        >
          Back to Products
        </button>
      </div>
    );
  }

  const apiBaseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3002';
  const images = product.images && product.images.length > 0 
    ? product.images.map((img: string) => img.startsWith('/') ? `${apiBaseUrl}${img}` : img)
    : ['data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"%3E%3Crect fill="%23f3f4f6" width="300" height="300"/%3E%3Ctext fill="%239ca3af" font-family="sans-serif" font-size="14" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E'];
  const specifications = product.specifications || {};

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image Gallery */}
        <div className="space-y-4">
          {/* Main Image */}
          <div className="aspect-square bg-white rounded-lg border overflow-hidden">
            <img
              src={images[selectedImageIndex]}
              alt={product.name}
              className="w-full h-full object-contain cursor-zoom-in hover:scale-105 transition-transform duration-300"
              onClick={() => {
                // Could implement zoom modal here
              }}
            />
          </div>
          
          {/* Thumbnail Gallery */}
          {images.length > 1 && (
            <div className="flex space-x-2 overflow-x-auto">
              {images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => handleImageClick(index)}
                  className={`flex-shrink-0 w-20 h-20 rounded border-2 overflow-hidden ${
                    selectedImageIndex === index
                      ? 'border-primary-500'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            {product.brand && (
              <p className="text-lg text-gray-600">by {product.brand}</p>
            )}
            {product.model && (
              <p className="text-sm text-gray-500">Model: {product.model}</p>
            )}
          </div>

          {/* Price */}
          <div className="text-3xl font-bold text-primary-600">
            ${getDisplayPrice().toFixed(2)}
          </div>

          {/* Stock Status */}
          <div className="flex items-center space-x-2">
            <div
              className={`w-3 h-3 rounded-full ${
                product.stock_quantity > 0 ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span className={product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'}>
              {product.stock_quantity > 0
                ? `In Stock (${product.stock_quantity} available)`
                : 'Out of Stock'
              }
            </span>
          </div>

          {/* Product Variants (if any) */}
          {Object.keys(specifications).length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Configuration</h3>
              {Object.entries(specifications).map(([key, value]) => {
                if (Array.isArray(value)) {
                  return (
                    <div key={key} className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700 capitalize">
                        {key.replace('_', ' ')}
                      </label>
                      <select
                        value={selectedVariant[key] || value[0]}
                        onChange={(e) => handleVariantChange(key, e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        {value.map((option: string) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                return null;
              })}
            </div>
          )}

          {/* Quantity Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Quantity</label>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                disabled={quantity <= 1}
              >
                -
              </button>
              <span className="text-lg font-medium w-12 text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                disabled={quantity >= product.stock_quantity}
              >
                +
              </button>
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0 || addingToCart}
            className="w-full btn btn-primary py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addingToCart ? 'Adding to Cart...' : 'Add to Cart'}
          </button>

          {/* Product Description */}
          {product.description && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Description</h3>
              <p className="text-gray-700 leading-relaxed">{product.description}</p>
            </div>
          )}

          {/* Specifications */}
          {Object.keys(specifications).length > 0 && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Specifications</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <dl className="space-y-2">
                  {Object.entries(specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <dt className="text-sm font-medium text-gray-600 capitalize">
                        {key.replace('_', ' ')}:
                      </dt>
                      <dd className="text-sm text-gray-900">
                        {Array.isArray(value) ? value.join(', ') : String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;