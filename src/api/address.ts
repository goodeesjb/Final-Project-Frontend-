export interface Address {
  addressNo: number;
  recipient: string;
  address: string;
  isDefault: boolean;
}

export interface AddressSaveRequest {
  recipient: string;
  phone: string;
  zipCode: string;
  address: string;
  detailAddress: string;
  isDefault: boolean;
}

const BASE = '/api/addresses';

export async function fetchAddresses(): Promise<Address[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error('주소 조회 실패');
  const data = await res.json();
  if (!data) return [];
  return Array.isArray(data) ? data : [];
}

export async function saveAddress(dto: AddressSaveRequest): Promise<void> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw new Error('주소 저장 실패');
}

export async function deleteAddress(addressNo: number): Promise<void> {
  const res = await fetch(`${BASE}/${addressNo}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('주소 삭제 실패');
}