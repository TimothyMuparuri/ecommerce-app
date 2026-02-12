import React, { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import CategorySidebar from './CategorySidebar';
import useAuth from '../../hooks/useAuth';
import { useConditionalCart } from '../../hooks/useConditionalCart';

interface LayoutProps {
  children: React.ReactNode;
  showSidebar?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ 
  children, 
  showSidebar = false
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  
  // Use conditional cart hook that only fetches when safe
  const { cartItemCount } = useConditionalCart();
  
  // Show 0 cart count when not authenticated or still loading auth
  const displayCartCount = (isAuthenticated && !authLoading) ? cartItemCount : 0;

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        cartItemCount={displayCartCount}
        onMenuToggle={toggleSidebar}
      />
      
      <div className="flex flex-1">
        {/* Sidebar */}
        {showSidebar && (
          <>
            {/* Desktop Sidebar */}
            <div className="hidden md:block w-64 flex-shrink-0">
              <CategorySidebar />
            </div>
            
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
              <div className="md:hidden fixed inset-0 z-40 flex">
                <div 
                  className="fixed inset-0 bg-black bg-opacity-50"
                  onClick={() => setIsSidebarOpen(false)}
                />
                <div className="relative w-64 bg-white shadow-xl">
                  <CategorySidebar 
                    isOpen={true}
                    onClose={() => setIsSidebarOpen(false)}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
      
      <Footer />
    </div>
  );
};

export default Layout;