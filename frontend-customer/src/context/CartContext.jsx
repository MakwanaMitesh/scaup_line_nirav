import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('nirav_cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('nirav_cart_items', JSON.stringify(items));
  }, [items]);

  const addItem = (item) => {
    // Generate a unique client side key for the selected service item
    const newItem = {
      ...item,
      cartItemId: Date.now() + '-' + Math.random().toString(36).substr(2, 5)
    };
    setItems((prev) => [...prev, newItem]);
  };

  const removeItem = (cartItemId) => {
    setItems((prev) => prev.filter(i => i.cartItemId !== cartItemId));
  };

  const updateItem = (cartItemId, updatedFields) => {
    setItems((prev) => prev.map(i => i.cartItemId === cartItemId ? { ...i, ...updatedFields } : i));
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem('nirav_cart_items');
  };

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateItem, clearCart, itemCount: items.length }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
