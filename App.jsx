import React, { useState, useEffect, useContext, createContext, useCallback, useMemo } from 'react';

// Context for authentication and global state
const AppContext = createContext();

// Mock data for initial setup
const mockUsers = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'Administrador' },
  { id: 2, username: 'cajero', password: 'cajero123', role: 'cashier', name: 'Cajero' }
];

const mockProducts = [
  { id: 1, code: '7702004000017', name: 'Coca Cola 600ml', category: 'Bebidas', price: 2500, cost: 1800, stock: 50, minStock: 10, image: 'https://placehold.co/100x100/orange/white?text=Coca+Cola' },
  { id: 2, code: '7702004000024', name: 'Pepsi 600ml', category: 'Bebidas', price: 2400, cost: 1750, stock: 35, minStock: 10, image: 'https://placehold.co/100x100/blue/white?text=Pepsi' },
  { id: 3, code: '7702100000018', name: 'Chocorramo', category: 'Dulces', price: 1800, cost: 1200, stock: 25, minStock: 5, image: 'https://placehold.co/100x100/brown/white?text=Chocorramo' },
  { id: 4, code: '7702100000025', name: 'Mikado', category: 'Dulces', price: 1500, cost: 900, stock: 40, minStock: 8, image: 'https://placehold.co/100x100/yellow/black?text=Mikado' },
  { id: 5, code: '7702200000019', name: 'Fritolay', category: 'Snacks', price: 2000, cost: 1400, stock: 30, minStock: 10, image: 'https://placehold.co/100x100/red/white?text=Fritolay' },
];

const mockSales = [
  { id: 1, date: '2023-12-01', items: [{ productId: 1, name: 'Coca Cola 600ml', quantity: 2, price: 2500, total: 5000 }], total: 5000, cashier: 'Administrador' },
  { id: 2, date: '2023-12-02', items: [{ productId: 3, name: 'Chocorramo', quantity: 1, price: 1800, total: 1800 }], total: 1800, cashier: 'Cajero' },
];

const mockCategories = ['Bebidas', 'Dulces', 'Snacks', 'Lácteos', 'Limpieza', 'Panadería'];

// Main App Component
export default function App() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState(mockProducts);
  const [sales, setSales] = useState(mockSales);
  const [categories] = useState(mockCategories);
  const [currentView, setCurrentView] = useState('login');
  const [searchTerm, setSearchTerm] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState([]);
  const [currentSale, setCurrentSale] = useState(null);

  // Login function
  const login = (username, password) => {
    const foundUser = mockUsers.find(u => u.username === username && u.password === password);
    if (foundUser) {
      setUser(foundUser);
      setCurrentView('dashboard');
      return true;
    }
    return false;
  };

  // Logout function
  const logout = () => {
    setUser(null);
    setCurrentView('login');
    setCart([]);
    setCurrentSale(null);
  };

  // Add product to inventory
  const addProduct = (product) => {
    const newProduct = {
      ...product,
      id: Math.max(...products.map(p => p.id), 0) + 1,
      stock: product.stock || 0
    };
    setProducts([...products, newProduct]);
  };

  // Update product
  const updateProduct = (updatedProduct) => {
    setProducts(products.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  };

  // Delete product
  const deleteProduct = (productId) => {
    setProducts(products.filter(p => p.id !== productId));
  };

  // Add item to cart
  const addToCart = (product, quantity = 1) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.productId === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + quantity, total: (item.quantity + quantity) * item.price }
            : item
        );
      } else {
        return [...prevCart, {
          productId: product.id,
          name: product.name,
          quantity,
          price: product.price,
          total: product.price * quantity
        }];
      }
    });
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.productId !== productId));
  };

  // Update cart item quantity
  const updateCartItemQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    
    setCart(prevCart => 
      prevCart.map(item =>
        item.productId === productId
          ? { ...item, quantity, total: item.price * quantity }
          : item
      )
    );
  };

  // Complete sale
  const completeSale = () => {
    if (cart.length === 0) return;
    
    const newSale = {
      id: Math.max(...sales.map(s => s.id), 0) + 1,
      date: new Date().toISOString().split('T')[0],
      items: cart,
      total: cart.reduce((sum, item) => sum + item.total, 0),
      cashier: user.name
    };
    
    setSales([...sales, newSale]);
    
    // Update inventory
    setProducts(prevProducts => 
      prevProducts.map(product => {
        const cartItem = cart.find(item => item.productId === product.id);
        if (cartItem) {
          return { ...product, stock: product.stock - cartItem.quantity };
        }
        return product;
      })
    );
    
    // Reset cart
    setCart([]);
    setCurrentSale(newSale);
    setCurrentView('sale-complete');
  };

  // Search products
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return products;
    
    return products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.code.includes(searchTerm)
    );
  }, [products, searchTerm]);

  // Handle barcode input
  useEffect(() => {
    const handleBarcodeInput = (e) => {
      if (currentView === 'pos' && e.key === 'Enter' && barcodeInput.length > 0) {
        const product = products.find(p => p.code === barcodeInput);
        if (product) {
          addToCart(product);
          setBarcodeInput('');
        }
      }
    };

    window.addEventListener('keypress', handleBarcodeInput);
    return () => window.removeEventListener('keypress', handleBarcodeInput);
  }, [barcodeInput, currentView, products]);

  const contextValue = {
    user,
    products,
    sales,
    categories,
    currentView,
    setCurrentView,
    login,
    logout,
    addProduct,
    updateProduct,
    deleteProduct,
    cart,
    addToCart,
    removeFromCart,
    updateCartItemQuantity,
    completeSale,
    searchTerm,
    setSearchTerm,
    barcodeInput,
    setBarcodeInput,
    currentSale
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-gray-100">
        {user && <Header />}
        <main className="container mx-auto px-4 py-6">
          {currentView === 'login' && <Login />}
          {currentView === 'dashboard' && <Dashboard />}
          {currentView === 'pos' && <POS />}
          {currentView === 'inventory' && <Inventory />}
          {currentView === 'products' && <Products />}
          {currentView === 'sales' && <Sales />}
          {currentView === 'sale-complete' && <SaleComplete />}
          {currentView === 'add-product' && <AddProduct />}
          {currentView === 'edit-product' && <EditProduct />}
        </main>
      </div>
    </AppContext.Provider>
  );
}

// Header Component
function Header() {
  const { user, logout, currentView, setCurrentView } = useContext(AppContext);
  
  return (
    <header className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-8">
            <h1 className="text-2xl font-bold">Sistema POS</h1>
            <nav className="hidden md:flex space-x-6">
              <button
                onClick={() => setCurrentView('dashboard')}
                className={`hover:text-blue-200 transition ${currentView === 'dashboard' ? 'text-yellow-300' : ''}`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setCurrentView('pos')}
                className={`hover:text-blue-200 transition ${currentView === 'pos' ? 'text-yellow-300' : ''}`}
              >
                Punto de Venta
              </button>
              <button
                onClick={() => setCurrentView('inventory')}
                className={`hover:text-blue-200 transition ${currentView === 'inventory' ? 'text-yellow-300' : ''}`}
              >
                Inventario
              </button>
              <button
                onClick={() => setCurrentView('sales')}
                className={`hover:text-blue-200 transition ${currentView === 'sales' ? 'text-yellow-300' : ''}`}
              >
                Ventas
              </button>
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="font-semibold">{user.name}</p>
              <p className="text-sm opacity-80">{user.role === 'admin' ? 'Administrador' : 'Cajero'}</p>
            </div>
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition"
            >
              Salir
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

// Login Component
function Login() {
  const { login, setCurrentView } = useContext(AppContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('Por favor ingrese usuario y contraseña');
      return;
    }
    
    if (login(username, password)) {
      // Login successful, handled by context
    } else {
      setError('Usuario o contraseña incorrectos');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 bg-white rounded-lg shadow-lg p-8">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Sistema POS</h2>
        <p className="text-gray-600">Ingrese sus credenciales</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Usuario</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Ingrese su usuario"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Ingrese su contraseña"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
        >
          Iniciar Sesión
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-gray-600">
        <p>Usuarios de prueba:</p>
        <p>Admin: admin / admin123</p>
        <p>Cajero: cajero / cajero123</p>
      </div>
    </div>
  );
}

// Dashboard Component
function Dashboard() {
  const { products, sales, cart, setCurrentView } = useContext(AppContext);
  
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
  const todaySales = sales.filter(s => s.date === new Date().toISOString().split('T')[0])
    .reduce((sum, s) => sum + s.total, 0);
  
  const lowStockProducts = products.filter(p => p.stock <= p.minStock).length;

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-800 mb-8">Dashboard</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Productos</p>
              <p className="text-2xl font-bold text-gray-800">{totalProducts}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Stock Total</p>
              <p className="text-2xl font-bold text-gray-800">{totalStock}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Valor Inventario</p>
              <p className="text-2xl font-bold text-gray-800">${totalValue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Ventas Hoy</p>
              <p className="text-2xl font-bold text-gray-800">${todaySales.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Resumen</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span>Productos en inventario:</span>
              <span className="font-semibold">{totalProducts}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Stock total:</span>
              <span className="font-semibold">{totalStock}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Productos con bajo stock:</span>
              <span className="font-semibold text-red-600">{lowStockProducts}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Valor total inventario:</span>
              <span className="font-semibold">${totalValue.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Ventas hoy:</span>
              <span className="font-semibold">${todaySales.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Acciones Rápidas</h3>
          <div className="space-y-3">
            <button
              onClick={() => setCurrentView('pos')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Ir al Punto de Venta
            </button>
            <button
              onClick={() => setCurrentView('inventory')}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Ver Inventario
            </button>
            <button
              onClick={() => setCurrentView('products')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Gestionar Productos
            </button>
            <button
              onClick={() => setCurrentView('sales')}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Ver Ventas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// POS (Point of Sale) Component
function POS() {
  const { 
    products, 
    cart, 
    addToCart, 
    removeFromCart, 
    updateCartItemQuantity, 
    completeSale, 
    searchTerm, 
    setSearchTerm, 
    barcodeInput, 
    setBarcodeInput,
    setCurrentView
  } = useContext(AppContext);

  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);

  const handleProductClick = (product) => {
    addToCart(product);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && barcodeInput.length > 0) {
      const product = products.find(p => p.code === barcodeInput);
      if (product) {
        addToCart(product);
        setBarcodeInput('');
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Product Search and Display */}
      <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-6">Punto de Venta</h2>
        
        {/* Barcode and Search */}
        <div className="mb-6">
          <div className="flex space-x-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Código de Barras</label>
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xl"
                placeholder="Escanee o ingrese código de barras"
                autoFocus
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Buscar Producto</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Buscar por nombre o código"
              />
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-96 overflow-y-auto">
          {products.filter(product =>
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.code.includes(searchTerm)
          ).map(product => (
            <div
              key={product.id}
              onClick={() => handleProductClick(product)}
              className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:shadow-md transition flex flex-col"
            >
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-24 object-cover rounded mb-2"
              />
              <h3 className="font-semibold text-sm text-gray-800 truncate">{product.name}</h3>
              <p className="text-blue-600 font-bold">${product.price.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Stock: {product.stock}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-xl font-bold mb-4">Carrito ({cart.length} productos)</h3>
        
        {/* Cart Items */}
        <div className="max-h-80 overflow-y-auto mb-4 border-b border-gray-200 pb-4">
          {cart.length === 0 ? (
            <p className="text-gray-500 text-center py-8">El carrito está vacío</p>
          ) : (
            <ul className="space-y-3">
              {cart.map(item => (
                <li key={item.productId} className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-sm text-gray-600">${item.price.toLocaleString()} x {item.quantity}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateCartItemQuantity(item.productId, item.quantity - 1)}
                      className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-semibold">{item.quantity}</span>
                    <button
                      onClick={() => updateCartItemQuantity(item.productId, item.quantity + 1)}
                      className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="ml-2 text-red-500 hover:text-red-700"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Total and Actions */}
        <div className="space-y-4">
          <div className="flex justify-between items-center text-xl font-bold">
            <span>Total:</span>
            <span>${cartTotal.toLocaleString()}</span>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={completeSale}
              disabled={cart.length === 0}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Finalizar Venta
            </button>
            <button
              onClick={() => setCurrentView('dashboard')}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-4 rounded-lg transition"
            >
              Volver al Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Inventory Component
function Inventory() {
  const { products, setCurrentView } = useContext(AppContext);
  
  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  const outOfStockProducts = products.filter(p => p.stock === 0);

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Inventario</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setCurrentView('products')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Gestionar Productos
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Productos</p>
              <p className="text-2xl font-bold text-gray-800">{products.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Bajo Stock</p>
              <p className="text-2xl font-bold text-gray-800">{lowStockProducts.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Sin Stock</p>
              <p className="text-2xl font-bold text-gray-800">{outOfStockProducts.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock Products */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4 text-yellow-700">Productos con Bajo Stock</h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No hay productos con bajo stock</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {lowStockProducts.map(product => (
                <div key={product.id} className="flex items-center justify-between p-3 border border-yellow-200 rounded-lg bg-yellow-50">
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-yellow-700">Stock: {product.stock} (Mín: {product.minStock})</p>
                  </div>
                  <span className="text-sm bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full">
                    Bajo
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Out of Stock Products */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4 text-red-700">Productos Agotados</h3>
          {outOfStockProducts.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No hay productos agotados</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {outOfStockProducts.map(product => (
                <div key={product.id} className="flex items-center justify-between p-3 border border-red-200 rounded-lg bg-red-50">
                  <div>
                    <p className="font-medium">{product.name}</p>
                    <p className="text-sm text-red-700">Stock: 0</p>
                  </div>
                  <span className="text-sm bg-red-200 text-red-800 px-2 py-1 rounded-full">
                    Agotado
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Products Component
function Products() {
  const { 
    products, 
    categories, 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    setCurrentView 
  } = useContext(AppContext);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.code.includes(searchTerm) ||
    product.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Gestión de Productos</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setCurrentView('add-product')}
            className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            + Nuevo Producto
          </button>
          <button
            onClick={() => setCurrentView('dashboard')}
            className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Volver
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Buscar producto por nombre, código o categoría..."
        />
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Imagen</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categoría</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Costo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mínimo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProducts.map(product => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.code}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{product.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.category}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${product.price.toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${product.cost.toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      product.stock <= product.minStock ? 'bg-red-100 text-red-800' :
                      product.stock < product.minStock * 2 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.minStock}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => {
                        // In a real app, you would pass the product ID to edit
                        setCurrentView('edit-product');
                      }}
                      className="text-indigo-600 hover:text-indigo-900 mr-4"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => deleteProduct(product.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No se encontraron productos que coincidan con la búsqueda.
        </div>
      )}
    </div>
  );
}

// Add Product Component
function AddProduct() {
  const { categories, addProduct, setCurrentView } = useContext(AppContext);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    category: categories[0],
    price: '',
    cost: '',
    stock: '',
    minStock: '',
    image: 'https://placehold.co/100x100/gray/white?text=Producto'
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Validate required fields
    if (!formData.code || !formData.name || !formData.price || !formData.cost) {
      setError('Por favor complete todos los campos obligatorios');
      return;
    }

    // Validate numbers
    if (isNaN(formData.price) || isNaN(formData.cost) || isNaN(formData.stock) || isNaN(formData.minStock)) {
      setError('Los valores numéricos deben ser números válidos');
      return;
    }

    const newProduct = {
      ...formData,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost),
      stock: parseInt(formData.stock) || 0,
      minStock: parseInt(formData.minStock) || 0
    };

    addProduct(newProduct);
    setCurrentView('products');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Agregar Producto</h2>
        <button
          onClick={() => setCurrentView('products')}
          className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition"
        >
          Volver
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-8">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Código de Barras *
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ingrese código de barras"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del Producto *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ingrese nombre del producto"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Categoría
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Precio de Venta *
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Costo *
              </label>
              <input
                type="number"
                name="cost"
                value={formData.cost}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock Inicial
              </label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock Mínimo
              </label>
              <input
                type="number"
                name="minStock"
                value={formData.minStock}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imagen (URL)
              </label>
              <input
                type="text"
                name="image"
                value={formData.image}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="URL de la imagen"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-4 pt-6">
            <button
              type="button"
              onClick={() => setCurrentView('products')}
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Guardar Producto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Product Component
function EditProduct() {
  const { products, updateProduct, setCurrentView } = useContext(AppContext);
  // In a real app, you would get the product ID from the route
  const product = products[0]; // Using first product as example
  
  const [formData, setFormData] = useState(product);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Validate required fields
    if (!formData.code || !formData.name || !formData.price || !formData.cost) {
      setError('Por favor complete todos los campos obligatorios');
      return;
    }

    // Validate numbers
    if (isNaN(formData.price) || isNaN(formData.cost) || isNaN(formData.stock) || isNaN(formData.minStock)) {
      setError('Los valores numéricos deben ser números válidos');
      return;
    }

    const updatedProduct = {
      ...formData,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost),
      stock: parseInt(formData.stock) || 0,
      minStock: parseInt(formData.minStock) || 0
    };

    updateProduct(updatedProduct);
    setCurrentView('products');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Editar Producto</h2>
        <button
          onClick={() => setCurrentView('products')}
          className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition"
        >
          Volver
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-8">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Código de Barras *
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ingrese código de barras"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del Producto *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ingrese nombre del producto"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Categoría
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {mockCategories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Precio de Venta *
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Costo *
              </label>
              <input
                type="number"
                name="cost"
                value={formData.cost}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock Actual
              </label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock Mínimo
              </label>
              <input
                type="number"
                name="minStock"
                value={formData.minStock}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imagen (URL)
              </label>
              <input
                type="text"
                name="image"
                value={formData.image}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="URL de la imagen"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-4 pt-6">
            <button
              type="button"
              onClick={() => setCurrentView('products')}
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Actualizar Producto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Sales Component
function Sales() {
  const { sales, setCurrentView } = useContext(AppContext);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredSales = sales.filter(sale => {
    const matchesSearch = !searchTerm || 
      sale.items.some(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      ) ||
      sale.cashier.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDate = !dateFilter || sale.date === dateFilter;
    
    return matchesSearch && matchesDate;
  });

  const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Historial de Ventas</h2>
        <button
          onClick={() => setCurrentView('dashboard')}
          className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-lg transition"
        >
          Volver
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar en Ventas</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Buscar por producto o cajero..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-end">
            <div className="bg-blue-50 p-4 rounded-lg w-full">
              <p className="text-sm text-blue-600">Total Filtrado</p>
              <p className="text-2xl font-bold text-blue-800">${totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sales List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Productos</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cajero</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSales.map(sale => (
                <tr key={sale.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">#{sale.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.date}</td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">
                      {sale.items.map(item => (
                        <div key={item.productId}>
                          {item.name} x{item.quantity}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.cashier}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${sale.total.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredSales.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No se encontraron ventas que coincidan con los filtros.
        </div>
      )}
    </div>
  );
}

// Sale Complete Component
function SaleComplete() {
  const { currentSale, setCurrentView } = useContext(AppContext);

  if (!currentSale) {
    setCurrentView('pos');
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto mt-12">
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h2 className="text-3xl font-bold text-gray-800 mb-4">¡Venta Completada!</h2>
        <p className="text-gray-600 mb-8">La venta ha sido registrada exitosamente.</p>
        
        <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
          <h3 className="font-semibold text-lg mb-4">Detalles de la Venta</h3>
          <div className="space-y-2">
            <p><span className="font-medium">Número:</span> #{currentSale.id}</p>
            <p><span className="font-medium">Fecha:</span> {currentSale.date}</p>
            <p><span className="font-medium">Cajero:</span> {currentSale.cashier}</p>
            <p><span className="font-medium">Total:</span> <span className="text-xl font-bold">${currentSale.total.toLocaleString()}</span></p>
          </div>
          
          <div className="mt-4">
            <h4 className="font-medium mb-2">Productos:</h4>
            <ul className="space-y-1">
              {currentSale.items.map(item => (
                <li key={item.productId} className="text-sm">
                  {item.name} x{item.quantity} - ${item.total.toLocaleString()}
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="flex space-x-4">
          <button
            onClick={() => setCurrentView('pos')}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition"
          >
            Nueva Venta
          </button>
          <button
            onClick={() => setCurrentView('dashboard')}
            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition"
          >
            Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}