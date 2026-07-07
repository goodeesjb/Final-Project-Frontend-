import type { ApiResponse, CartItem, AddCartItemRequest } from '../types';

const BASE = 'https://api.justmkt.shop/api/v1/user/cart';

export async function fetchCart(): Promise<CartItem[]> {
  const res = await fetch(BASE);
  const json: ApiResponse<CartItem[]> = await res.json();
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function addCartItem(dto: AddCartItemRequest): Promise<void> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json: ApiResponse<null> = await res.json();
  if (!json.success) throw new Error(json.error?.message);
}

export async function updateCartItemQty(productId: number, quantity: number): Promise<void> {
  const res = await fetch(`${BASE}/${productId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
  const json: ApiResponse<null> = await res.json();
  if (!json.success) throw new Error(json.error?.message);
}

export async function deleteCartItem(productId: number): Promise<void> {
  const res = await fetch(`${BASE}/${productId}`, { method: 'DELETE' });
  const json: ApiResponse<null> = await res.json();
  if (!json.success) throw new Error(json.error?.message);
}
