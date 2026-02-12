import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Clock, Wrench } from 'lucide-react';

interface Store {
  id: number;
  name: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  phone: string;
  email: string;
  hours: {
    [key: string]: string;
  };
  services: string[];
  coordinates: {
    lat: number;
    lng: number;
  };
}

const StoreLocatorPage: React.FC = () => {
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/stores');
      const data = await response.json();
      
      if (data.success) {
        setStores(data.data);
        if (data.data.length > 0) {
          setSelectedStore(data.data[0]);
        }
      } else {
        setError('Failed to load store information');
      }
    } catch (err) {
      setError('Failed to load store information');
      console.error('Error fetching stores:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatAddress = (address: Store['address']) => {
    return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}`;
  };

  const getDirectionsUrl = (store: Store) => {
    const address = formatAddress(store.address);
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  };

  const getDayName = (day: string) => {
    const days: { [key: string]: string } = {
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
      sunday: 'Sunday'
    };
    return days[day] || day;
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchStores}
            className="mt-4 btn btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Store Locator</h1>
        <p className="text-gray-600">
          Find an Enset location near you. Visit us for expert advice, product demonstrations, 
          and technical support.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Store List */}
        <div className="lg:col-span-1">
          <h2 className="text-xl font-semibold mb-4">Our Locations</h2>
          <div className="space-y-4">
            {stores.map((store) => (
              <div
                key={store.id}
                className={`card p-4 cursor-pointer transition-all duration-200 ${
                  selectedStore?.id === store.id 
                    ? 'ring-2 ring-primary-500 bg-primary-50' 
                    : 'hover:shadow-md'
                }`}
                onClick={() => setSelectedStore(store)}
              >
                <h3 className="font-semibold text-lg mb-2">{store.name}</h3>
                <div className="flex items-start space-x-2 text-gray-600 mb-2">
                  <MapPin className="w-4 h-4 mt-1 flex-shrink-0" />
                  <span className="text-sm">{formatAddress(store.address)}</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600 mb-2">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">{store.phone}</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">{store.email}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Store Details */}
        <div className="lg:col-span-2">
          {selectedStore && (
            <div className="space-y-6">
              {/* Map Placeholder */}
              <div className="bg-gray-100 rounded-lg p-8 text-center">
                <MapPin className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">{selectedStore.name}</h3>
                <p className="text-gray-600 mb-4">{formatAddress(selectedStore.address)}</p>
                <a
                  href={getDirectionsUrl(selectedStore)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary inline-flex items-center space-x-2"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Get Directions</span>
                </a>
                <p className="text-sm text-gray-500 mt-4">
                  Interactive map integration would be implemented here using Google Maps or similar service
                </p>
              </div>

              {/* Store Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Contact Information */}
                <div className="card p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                    <Phone className="w-5 h-5" />
                    <span>Contact Information</span>
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-500">Phone</label>
                      <p className="text-gray-800">{selectedStore.phone}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Email</label>
                      <p className="text-gray-800">{selectedStore.email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Address</label>
                      <p className="text-gray-800">{formatAddress(selectedStore.address)}</p>
                    </div>
                  </div>
                </div>

                {/* Business Hours */}
                <div className="card p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                    <Clock className="w-5 h-5" />
                    <span>Business Hours</span>
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(selectedStore.hours).map(([day, hours]) => (
                      <div key={day} className="flex justify-between">
                        <span className="text-gray-600 capitalize">{getDayName(day)}</span>
                        <span className="text-gray-800 font-medium">{hours}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Services */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                  <Wrench className="w-5 h-5" />
                  <span>Available Services</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedStore.services.map((service, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                      <span className="text-gray-700">{service}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoreLocatorPage;