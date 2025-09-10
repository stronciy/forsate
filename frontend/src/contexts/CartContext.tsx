'use client';

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useAuth } from './AuthContext';

export interface CartItem {
  opportunityId: string;
  opportunityTitle: string;
  ticketPrice: number;
  quantity: number;
  maxTickets: number;
  remainingTickets: number;
  prizeTitle: string;
  prizeValue: number;
  prizeImage?: string;
  organizationName: string;
  endDate: string;
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
    };
  };
}

interface CartState {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  isOpen: boolean;
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: CartItem }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { opportunityId: string; quantity: number } }
  | { type: 'CLEAR_CART' }
  | { type: 'TOGGLE_CART' }
  | { type: 'OPEN_CART' }
  | { type: 'CLOSE_CART' }
  | { type: 'LOAD_CART'; payload: CartItem[] }
  | { type: 'MERGE_GUEST_CART'; payload: CartItem[] };

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItemIndex = state.items.findIndex(
        item => item.opportunityId === action.payload.opportunityId
      );

      let newItems: CartItem[];
      
      if (existingItemIndex >= 0) {
        // Update existing item quantity
        newItems = state.items.map((item, index) => {
          if (index === existingItemIndex) {
            const newQuantity = Math.min(
              item.quantity + action.payload.quantity,
              item.remainingTickets
            );
            return { ...item, quantity: newQuantity };
          }
          return item;
        });
      } else {
        // Add new item
        newItems = [...state.items, action.payload];
      }

      const totalItems = newItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = newItems.reduce((sum, item) => sum + (item.ticketPrice * item.quantity), 0);

      return {
        ...state,
        items: newItems,
        totalItems,
        totalAmount,
      };
    }

    case 'REMOVE_ITEM': {
      const newItems = state.items.filter(item => item.opportunityId !== action.payload);
      const totalItems = newItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = newItems.reduce((sum, item) => sum + (item.ticketPrice * item.quantity), 0);

      return {
        ...state,
        items: newItems,
        totalItems,
        totalAmount,
      };
    }

    case 'UPDATE_QUANTITY': {
      const newItems = state.items.map(item => {
        if (item.opportunityId === action.payload.opportunityId) {
          const newQuantity = Math.max(0, Math.min(action.payload.quantity, item.remainingTickets));
          return { ...item, quantity: newQuantity };
        }
        return item;
      }).filter(item => item.quantity > 0);

      const totalItems = newItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = newItems.reduce((sum, item) => sum + (item.ticketPrice * item.quantity), 0);

      return {
        ...state,
        items: newItems,
        totalItems,
        totalAmount,
      };
    }

    case 'CLEAR_CART':
      return {
        ...state,
        items: [],
        totalItems: 0,
        totalAmount: 0,
      };

    case 'TOGGLE_CART':
      return {
        ...state,
        isOpen: !state.isOpen,
      };

    case 'OPEN_CART':
      return {
        ...state,
        isOpen: true,
      };

    case 'CLOSE_CART':
      return {
        ...state,
        isOpen: false,
      };

    case 'LOAD_CART':
      const totalItems = action.payload.reduce((sum, item) => sum + item.quantity, 0);
      const totalAmount = action.payload.reduce((sum, item) => sum + (item.ticketPrice * item.quantity), 0);

      return {
        ...state,
        items: action.payload,
        totalItems,
        totalAmount,
      };

    case 'MERGE_GUEST_CART': {
      // Merge guest cart items with existing cart
      const existingItems = [...state.items];
      const guestItems = action.payload;

      guestItems.forEach(guestItem => {
        const existingIndex = existingItems.findIndex(item => item.opportunityId === guestItem.opportunityId);

        if (existingIndex >= 0) {
          // Update existing item quantity (don't exceed remaining tickets)
          existingItems[existingIndex] = {
            ...existingItems[existingIndex],
            quantity: Math.min(
              existingItems[existingIndex].quantity + guestItem.quantity,
              existingItems[existingIndex].remainingTickets
            )
          };
        } else {
          // Add new item from guest cart
          existingItems.push(guestItem);
        }
      });

      const mergedTotalItems = existingItems.reduce((sum, item) => sum + item.quantity, 0);
      const mergedTotalAmount = existingItems.reduce((sum, item) => sum + (item.ticketPrice * item.quantity), 0);

      return {
        ...state,
        items: existingItems,
        totalItems: mergedTotalItems,
        totalAmount: mergedTotalAmount,
      };
    }

    default:
      return state;
  }
};

const initialState: CartState = {
  items: [],
  totalItems: 0,
  totalAmount: 0,
  isOpen: false,
};

interface CartContextType {
  state: CartState;
  addItem: (item: CartItem) => void;
  removeItem: (opportunityId: string) => void;
  updateQuantity: (opportunityId: string, quantity: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  mergeGuestCart: (guestItems: CartItem[]) => void;
  getCartStorageKey: () => string;
  saveCartToStorage: () => void;
  loadCartFromStorage: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const { isAuthenticated, user, isLoading } = useAuth();

  // Get storage key based on authentication status
  const getCartStorageKey = () => {
    if (isAuthenticated && user) {
      return `forsate_cart_user_${user.id}`;
    }
    return 'forsate_cart_guest';
  };

  // Save cart to localStorage
  const saveCartToStorage = () => {
    if (typeof window !== 'undefined') {
      const storageKey = getCartStorageKey();
      localStorage.setItem(storageKey, JSON.stringify(state.items));
    }
  };

  // Load cart from localStorage
  const loadCartFromStorage = () => {
    if (typeof window !== 'undefined') {
      const storageKey = getCartStorageKey();
      const savedCart = localStorage.getItem(storageKey);
      if (savedCart) {
        try {
          const cartItems = JSON.parse(savedCart);
          dispatch({ type: 'LOAD_CART', payload: cartItems });
        } catch (error) {
          console.error('Error loading cart from localStorage:', error);
        }
      }
    }
  };

  // Load cart from localStorage on mount and when auth status changes
  useEffect(() => {
    if (!isLoading) {
      loadCartFromStorage();
    }
  }, [isLoading, isAuthenticated, user?.id]);

  // Handle authentication state changes
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      // User just logged in - merge guest cart with user cart
      const guestCartKey = 'forsate_cart_guest';
      const userCartKey = `forsate_cart_user_${user.id}`;

      if (typeof window !== 'undefined') {
        const guestCart = localStorage.getItem(guestCartKey);
        const userCart = localStorage.getItem(userCartKey);

        if (guestCart) {
          try {
            const guestItems = JSON.parse(guestCart);

            if (guestItems.length > 0) {
              if (userCart) {
                // Load user cart first, then merge guest cart
                const userItems = JSON.parse(userCart);
                dispatch({ type: 'LOAD_CART', payload: userItems });
                setTimeout(() => {
                  dispatch({ type: 'MERGE_GUEST_CART', payload: guestItems });
                }, 100);
              } else {
                // No user cart, just load guest cart as user cart
                dispatch({ type: 'LOAD_CART', payload: guestItems });
              }

              // Mark that guest cart was merged for notification
              localStorage.setItem(guestCartKey + '_merged', 'true');

              // Clear guest cart after merging
              localStorage.removeItem(guestCartKey);
            }
          } catch (error) {
            console.error('Error merging guest cart:', error);
          }
        }
      }
    }
  }, [isLoading, isAuthenticated, user?.id]);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (!isLoading) {
      saveCartToStorage();
    }
  }, [state.items, isLoading, isAuthenticated, user?.id]);

  const addItem = (item: CartItem) => {
    dispatch({ type: 'ADD_ITEM', payload: item });
  };

  const removeItem = (opportunityId: string) => {
    dispatch({ type: 'REMOVE_ITEM', payload: opportunityId });
  };

  const updateQuantity = (opportunityId: string, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { opportunityId, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  const toggleCart = () => {
    dispatch({ type: 'TOGGLE_CART' });
  };

  const openCart = () => {
    dispatch({ type: 'OPEN_CART' });
  };

  const closeCart = () => {
    dispatch({ type: 'CLOSE_CART' });
  };

  const mergeGuestCart = (guestItems: CartItem[]) => {
    dispatch({ type: 'MERGE_GUEST_CART', payload: guestItems });
  };

  return (
    <CartContext.Provider
      value={{
        state,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        toggleCart,
        openCart,
        closeCart,
        mergeGuestCart,
        getCartStorageKey,
        saveCartToStorage,
        loadCartFromStorage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
