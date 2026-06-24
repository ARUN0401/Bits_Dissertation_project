import { create } from "zustand";
import { CartItem } from "@/types";

interface CartStore {
  items: CartItem[];
  total: number;
  itemCount: number;
  isOpen: boolean;
  setCart: (items: CartItem[], total: number) => void;
  toggleCart: () => void;
  closeCart: () => void;
}

export const useCartStore = create<CartStore>((set) => ({
  items: [],
  total: 0,
  itemCount: 0,
  isOpen: false,
  setCart: (items, total) =>
    set({ items, total, itemCount: items.reduce((sum, item) => sum + item.quantity, 0) }),
  toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
  closeCart: () => set({ isOpen: false }),
}));
