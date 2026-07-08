import { fetchWithAuth } from './apiClient'; // 🚨 우리가 방금 만든 똑똑한 함수 가져오기

const BASE = 'https://api.justmkt.shop/api/addresses';

// getHeaders() 함수 싹 다 지움. apiClient에서 fetchWithAuth가 알아서 다 해줌!

export interface AddressItem {
    addressNo: number;
    recipient: string;
    phone: string;
    address: string;
    detailAddress: string;
    isDefault: boolean;
}

export async function getAddressList(): Promise<AddressItem[]> {
    // 💡 fetch 대신 fetchWithAuth 사용! 헤더 챙길 필요 없음!
    const res = await fetchWithAuth(BASE);
    if (!res.ok) throw new Error('배송지 목록을 불러오지 못했습니다.');

    const json = await res.json();
    return json.data;
}

export async function saveAddress(data: any): Promise<void> {
    const res = await fetchWithAuth(BASE, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await res.text());
}

export async function deleteAddress(addressNo: number): Promise<void> {
    const res = await fetchWithAuth(`${BASE}/${addressNo}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error(await res.text());
}

export async function setDefaultAddress(addressNo: number): Promise<void> {
    const res = await fetchWithAuth(`${BASE}/${addressNo}/default`, {
        method: 'PATCH',
    });
    if (!res.ok) throw new Error(await res.text());
}
