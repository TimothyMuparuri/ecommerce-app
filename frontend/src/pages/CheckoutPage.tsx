import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { apiClient } from '../services/api';
import useAuth from '../hooks/useAuth';
import { useCart } from '../hooks';
import { Address, CartItem, CreateOrderResponse } from '../types';
import { formatPrice } from '../utils/formatters';

interface CheckoutFormData {
  shippingAddress: Address;
  billingAddress: Address;
  sameAsShipping: boolean;
  paymentMethod: 'ecocash' | 'card';
  ecocashNumber: string;
}

const CheckoutForm: React.FC = () => {

  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { cart, clearCart } = useCart();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<CheckoutFormData>({
    shippingAddress: {
      street: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'US',
    },
    billingAddress: {
      street: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'US',
    },
    sameAsShipping: true,
    paymentMethod: 'ecocash',
    ecocashNumber: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    // Auth protection is handled by ProtectedRoute at the router level.
    // Here we only ensure the user has items in their cart.
    if (cart && cart.items.length === 0) {
      toast.error('Your cart is empty');
      navigate('/cart');
      return;
    }
  }, [cart, navigate]);

  const validateStep = (step: number): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (step === 1) {
      // Validate shipping address
      if (!formData.shippingAddress.street) {
        newErrors.shippingStreet = 'Street address is required';
      }
      if (!formData.shippingAddress.city) {
        newErrors.shippingCity = 'City is required';
      }
      if (!formData.shippingAddress.state) {
        newErrors.shippingState = 'State is required';
      }
      if (!formData.shippingAddress.postal_code) {
        newErrors.shippingPostalCode = 'Postal code is required';
      }

      // Validate billing address if different from shipping
      if (!formData.sameAsShipping) {
        if (!formData.billingAddress.street) {
          newErrors.billingStreet = 'Street address is required';
        }
        if (!formData.billingAddress.city) {
          newErrors.billingCity = 'City is required';
        }
        if (!formData.billingAddress.state) {
          newErrors.billingState = 'State is required';
        }
        if (!formData.billingAddress.postal_code) {
          newErrors.billingPostalCode = 'Postal code is required';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    section: 'shippingAddress' | 'billingAddress',
    field: keyof Address,
    value: string
  ) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));

    // Clear error when user starts typing
    const errorKey = `${section === 'shippingAddress' ? 'shipping' : 'billing'}${field.charAt(0).toUpperCase() + field.slice(1)}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: '' }));
    }
  };

  const handleSameAsShippingChange = (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      sameAsShipping: checked,
      billingAddress: checked ? prev.shippingAddress : {
        street: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'US',
      },
    }));
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePreviousStep = () => {
    setCurrentStep(prev => prev - 1);
  };

  const validateEcocashNumber = (number: string): boolean => {
    // Remove any spaces, dashes, or plus signs
    const cleanNumber = number.replace(/[\s\-\+]/g, '');
    
    // Check if it's a valid Zimbabwean mobile number
    // Format: 263XXXXXXXXX (country code + 9 digits) or 07XXXXXXXX (local format)
    const zimbabweanMobileRegex = /^(263[0-9]{9}|07[0-9]{8})$/;
    
    return zimbabweanMobileRegex.test(cleanNumber);
  };

  const handleSubmitOrder = async () => {
    if (!cart) {
      console.error('Cart is required for checkout');
      return;
    }

    // Validate EcoCash number if EcoCash payment method is selected
    if (formData.paymentMethod === 'ecocash') {
      if (!formData.ecocashNumber) {
        setErrors(prev => ({ ...prev, ecocashNumber: 'EcoCash number is required' }));
        toast.error('Please enter your EcoCash number');
        return;
      }
      
      if (!validateEcocashNumber(formData.ecocashNumber)) {
        setErrors(prev => ({ ...prev, ecocashNumber: 'Please enter a valid Zimbabwean mobile number' }));
        toast.error('Please enter a valid EcoCash number (e.g., 0771234567 or 263771234567)');
        return;
      }
    }

    console.log('Starting checkout process with EcoCash...');
    setIsLoading(true);

    try {
      // Create order on backend
      const orderData = {
        items: cart.items.map((item: CartItem) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.product_price,
        })),
        shipping_address: formData.shippingAddress,
        billing_address: formData.sameAsShipping ? formData.shippingAddress : formData.billingAddress,
        payment_method: formData.paymentMethod,
        phone_number: formData.paymentMethod === 'ecocash' ? formData.ecocashNumber : undefined,
      };

      console.log('Creating order with data:', orderData);
      const orderResponse = await apiClient.post<CreateOrderResponse>('/orders', orderData);
      console.log('Order response:', orderResponse);

      if (!orderResponse.success || !orderResponse.data) {
        throw new Error(orderResponse.error?.message || 'Failed to create order');
      }

      const { order } = orderResponse.data;

      if (formData.paymentMethod === 'ecocash') {
        // Process EcoCash payment
        console.log('Processing EcoCash payment...');
        
        const paymentData = {
          order_id: order.id,
          customer_msisdn: formData.ecocashNumber,
          // Use a defensively computed total to ensure we never send 0.00 when there is a real order
          amount: getCartTotal(),
          currency: 'USD'
        };

        const paymentResponse = await apiClient.post('/orders/ecocash-payment', paymentData);

        if (paymentResponse.success) {
          console.log('EcoCash payment initiated successfully');
          toast.success('Payment request sent to your EcoCash number. Please complete the payment on your phone.');
          
          // Show payment instructions
          toast.info('Check your phone for the EcoCash payment prompt and enter your PIN to complete the payment.', {
            autoClose: 8000
          });
          
          // Navigate to confirmation page
          navigate(`/order-confirmation/${order.id}`);
          
          // Clear cart after successful order creation
          setTimeout(async () => {
            try {
              const token = localStorage.getItem('auth_token');
              if (token && isAuthenticated) {
                console.log('Clearing cart after successful order...');
                await clearCart();
                console.log('Cart cleared successfully');
              }
            } catch (cartError) {
              console.error('Error clearing cart after order:', cartError);
            }
          }, 1000);
        } else {
          throw new Error(paymentResponse.error?.message || 'EcoCash payment failed');
        }
      } else {
        // For other payment methods (fallback)
        console.log('Processing alternative payment method...');
        toast.success('Order placed successfully!');
        navigate(`/order-confirmation/${order.id}`);
        
        setTimeout(async () => {
          try {
            const token = localStorage.getItem('auth_token');
            if (token && isAuthenticated) {
              console.log('Clearing cart after successful order...');
              await clearCart();
              console.log('Cart cleared successfully');
            }
          } catch (cartError) {
            console.error('Error clearing cart after order:', cartError);
          }
        }, 1000);
      }
    } catch (error: any) {
      console.error('Order submission error:', error);
      toast.error(error.message || 'Failed to place order. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Derive the total on the frontend to avoid any issues with a missing/incorrect total_amount from the API
  const getCartTotal = () => {
    if (!cart) return 0;
    const subtotal = Number(cart.subtotal) || 0;
    const shipping = Number(cart.calculations?.shipping_amount) || 0;
    const tax = Number(cart.calculations?.tax_amount) || 0;
    return subtotal + shipping + tax;
  };

  if (!cart || cart.items.length === 0) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center">
          <div className={`flex items-center ${currentStep >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              currentStep >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              1
            </div>
            <span className="ml-2 font-medium">Shipping & Billing</span>
          </div>
          <div className="flex-1 h-1 mx-4 bg-gray-200">
            <div className={`h-full ${currentStep >= 2 ? 'bg-primary-600' : 'bg-gray-200'}`} />
          </div>
          <div className={`flex items-center ${currentStep >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              currentStep >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              2
            </div>
            <span className="ml-2 font-medium">Payment</span>
          </div>
          <div className="flex-1 h-1 mx-4 bg-gray-200">
            <div className={`h-full ${currentStep >= 3 ? 'bg-primary-600' : 'bg-gray-200'}`} />
          </div>
          <div className={`flex items-center ${currentStep >= 3 ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              currentStep >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-200'
            }`}>
              3
            </div>
            <span className="ml-2 font-medium">Review</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Street Address</label>
                    <input
                      type="text"
                      value={formData.shippingAddress.street}
                      onChange={(e) => handleInputChange('shippingAddress', 'street', e.target.value)}
                      className={`mt-1 block w-full px-3 py-2 border ${
                        errors.shippingStreet ? 'border-red-300' : 'border-gray-300'
                      } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                    {errors.shippingStreet && (
                      <p className="mt-1 text-sm text-red-600">{errors.shippingStreet}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">City</label>
                    <input
                      type="text"
                      value={formData.shippingAddress.city}
                      onChange={(e) => handleInputChange('shippingAddress', 'city', e.target.value)}
                      className={`mt-1 block w-full px-3 py-2 border ${
                        errors.shippingCity ? 'border-red-300' : 'border-gray-300'
                      } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                    {errors.shippingCity && (
                      <p className="mt-1 text-sm text-red-600">{errors.shippingCity}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">State</label>
                    <input
                      type="text"
                      value={formData.shippingAddress.state}
                      onChange={(e) => handleInputChange('shippingAddress', 'state', e.target.value)}
                      className={`mt-1 block w-full px-3 py-2 border ${
                        errors.shippingState ? 'border-red-300' : 'border-gray-300'
                      } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                    {errors.shippingState && (
                      <p className="mt-1 text-sm text-red-600">{errors.shippingState}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Postal Code</label>
                    <input
                      type="text"
                      value={formData.shippingAddress.postal_code}
                      onChange={(e) => handleInputChange('shippingAddress', 'postal_code', e.target.value)}
                      className={`mt-1 block w-full px-3 py-2 border ${
                        errors.shippingPostalCode ? 'border-red-300' : 'border-gray-300'
                      } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                    {errors.shippingPostalCode && (
                      <p className="mt-1 text-sm text-red-600">{errors.shippingPostalCode}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Country</label>
                    <select
                      value={formData.shippingAddress.country}
                      onChange={(e) => handleInputChange('shippingAddress', 'country', e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="US">United States</option>
                      <option value="CA">Canada</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow">
                <div className="flex items-center mb-4">
                  <input
                    type="checkbox"
                    id="sameAsShipping"
                    checked={formData.sameAsShipping}
                    onChange={(e) => handleSameAsShippingChange(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="sameAsShipping" className="ml-2 text-sm font-medium text-gray-700">
                    Billing address is the same as shipping address
                  </label>
                </div>

                {!formData.sameAsShipping && (
                  <>
                    <h2 className="text-xl font-semibold mb-4">Billing Address</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">Street Address</label>
                        <input
                          type="text"
                          value={formData.billingAddress.street}
                          onChange={(e) => handleInputChange('billingAddress', 'street', e.target.value)}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            errors.billingStreet ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {errors.billingStreet && (
                          <p className="mt-1 text-sm text-red-600">{errors.billingStreet}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">City</label>
                        <input
                          type="text"
                          value={formData.billingAddress.city}
                          onChange={(e) => handleInputChange('billingAddress', 'city', e.target.value)}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            errors.billingCity ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {errors.billingCity && (
                          <p className="mt-1 text-sm text-red-600">{errors.billingCity}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">State</label>
                        <input
                          type="text"
                          value={formData.billingAddress.state}
                          onChange={(e) => handleInputChange('billingAddress', 'state', e.target.value)}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            errors.billingState ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {errors.billingState && (
                          <p className="mt-1 text-sm text-red-600">{errors.billingState}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Postal Code</label>
                        <input
                          type="text"
                          value={formData.billingAddress.postal_code}
                          onChange={(e) => handleInputChange('billingAddress', 'postal_code', e.target.value)}
                          className={`mt-1 block w-full px-3 py-2 border ${
                            errors.billingPostalCode ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {errors.billingPostalCode && (
                          <p className="mt-1 text-sm text-red-600">{errors.billingPostalCode}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Country</label>
                        <select
                          value={formData.billingAddress.country}
                          onChange={(e) => handleInputChange('billingAddress', 'country', e.target.value)}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="US">United States</option>
                          <option value="CA">Canada</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleNextStep}
                  className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Payment Method</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="ecocash"
                        checked={formData.paymentMethod === 'ecocash'}
                        onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as 'ecocash' }))}
                        className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                      />
                      <div className="ml-3 flex items-center">
                        <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center mr-3">
                          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                          </svg>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-900">EcoCash Mobile Payment</span>
                          <p className="text-xs text-gray-500">Pay securely with your EcoCash mobile wallet</p>
                        </div>
                      </div>
                    </label>
                  </div>

                  <div>
                    <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer opacity-50">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card"
                        checked={formData.paymentMethod === 'card'}
                        onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as 'card' }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        disabled
                      />
                      <div className="ml-3 flex items-center">
                        <div className="w-8 h-8 bg-gray-400 rounded-lg flex items-center justify-center mr-3">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                          </svg>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500">Credit/Debit Card</span>
                          <p className="text-xs text-gray-400">Coming soon</p>
                        </div>
                      </div>
                    </label>
                  </div>

                  {formData.paymentMethod === 'ecocash' && (
                    <div className="mt-4 p-4 border border-green-200 rounded-lg bg-green-50">
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="ecocashNumber" className="block text-sm font-medium text-gray-700 mb-2">
                            EcoCash Mobile Number
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </div>
                            <input
                              id="ecocashNumber"
                              name="ecocashNumber"
                              type="tel"
                              placeholder="e.g., 0771234567 or 263771234567"
                              value={formData.ecocashNumber}
                              onChange={(e) => {
                                setFormData(prev => ({ ...prev, ecocashNumber: e.target.value }));
                                if (errors.ecocashNumber) {
                                  setErrors(prev => ({ ...prev, ecocashNumber: '' }));
                                }
                              }}
                              className={`block w-full pl-10 pr-3 py-3 border ${
                                errors.ecocashNumber ? 'border-red-300' : 'border-gray-300'
                              } rounded-lg shadow-sm placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500`}
                            />
                          </div>
                          {errors.ecocashNumber && (
                            <p className="mt-1 text-sm text-red-600">{errors.ecocashNumber}</p>
                          )}
                        </div>
                        
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex">
                            <svg className="h-5 w-5 text-blue-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            <div className="ml-3">
                              <h4 className="text-sm font-medium text-blue-800">Payment Instructions</h4>
                              <div className="mt-1 text-sm text-blue-700">
                                <ul className="list-disc list-inside space-y-1">
                                  <li>You will receive a payment prompt on your phone</li>
                                  <li>Enter your EcoCash PIN to complete the payment</li>
                                  <li>Payment amount: <strong>{formatPrice(cart.calculations.total_amount)} USD</strong></li>
                                </ul>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={handlePreviousStep}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Back
                </button>
                <button
                  onClick={handleNextStep}
                  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Review Order
                </button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">Order Review</h2>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium text-gray-900">Shipping Address</h3>
                    <p className="text-gray-600">
                      {formData.shippingAddress.street}<br />
                      {formData.shippingAddress.city}, {formData.shippingAddress.state} {formData.shippingAddress.postal_code}<br />
                      {formData.shippingAddress.country}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-medium text-gray-900">Billing Address</h3>
                    <p className="text-gray-600">
                      {formData.sameAsShipping ? (
                        <>Same as shipping address</>
                      ) : (
                        <>
                          {formData.billingAddress.street}<br />
                          {formData.billingAddress.city}, {formData.billingAddress.state} {formData.billingAddress.postal_code}<br />
                          {formData.billingAddress.country}
                        </>
                      )}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-medium text-gray-900">Payment Method</h3>
                    <p className="text-gray-600">
                      {formData.paymentMethod === 'ecocash' ? (
                        <span className="flex items-center">
                          <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                          EcoCash Mobile Payment ({formData.ecocashNumber})
                        </span>
                      ) : (
                        'Credit/Debit Card'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={handlePreviousStep}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmitOrder}
                  disabled={isLoading}
                  className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Processing...' : 'Place Order'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow sticky top-4">
            <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
            
            <div className="space-y-4">
              {cart.items.map((item: CartItem) => (
                <div key={item.id} className="flex justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{item.product_name}</p>
                    <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-medium text-gray-900">
                    {formatCurrency(item.line_total)}
                  </p>
                </div>
              ))}
              
              <hr className="my-4" />
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-medium">{formatCurrency(cart.calculations.shipping_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-medium">{formatCurrency(cart.calculations.tax_amount)}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(getCartTotal())}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CheckoutPage: React.FC = () => {
  return <CheckoutForm />;
};

export default CheckoutPage;