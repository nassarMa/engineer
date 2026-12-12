"use client";

import { createContext, useContext, useEffect, useReducer, type Dispatch } from "react";
import { CATALOG } from "@/lib/catalog";
import { STORAGE_KEY, makeReducer, sanitize, type Cart, type CartAction } from "@/lib/cart";

type Ctx = { cart: Cart; dispatch: Dispatch<CartAction>; ready: boolean; dropped: number };
const CartContext = createContext<Ctx | null>(null);
const cartReducer = makeReducer(CATALOG);

type State = { cart: Cart; ready: boolean; dropped: number };
type Action = CartAction | { type: "hydrate"; raw: unknown };

function reducer(state: State, action: Action): State {
  if (action.type === "hydrate") {
    const { cart, dropped } = sanitize(CATALOG, action.raw);
    return { cart, ready: true, dropped };
  }
  return { ...state, cart: cartReducer(state.cart, action) };
}

function readStorage(): unknown {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // Storage can be blocked or hold junk; start empty.
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { cart: { lines: [] }, ready: false, dropped: 0 });

  // Load after hydration so server and client markup match.
  useEffect(() => {
    dispatch({ type: "hydrate", raw: readStorage() });
  }, []);

  useEffect(() => {
    if (!state.ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Private mode or full storage: the cart still works for this visit.
    }
  }, [state.cart, state.ready]);

  return (
    <CartContext.Provider value={{ cart: state.cart, dispatch, ready: state.ready, dropped: state.dropped }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): Ctx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart outside CartProvider");
  return ctx;
}
