import { apiClient } from '../../../core/api/client';

const BASE = '/api/v1/admin/release/test-simulate';

export interface DecreaseStockSimRequest {
  productId?: number;
  productOptionId?: number;
  quantity: number;
  orderNo?: string;
}

// ⚠️ 임시 출고 시뮬레이션 API 호출
export async function simulateDecreaseStock(params: DecreaseStockSimRequest): Promise<string> {
  return apiClient.post<any, string>(BASE, null, {
    params: {
      productId: params.productId,
      productOptionId: params.productOptionId,
      quantity: params.quantity,
      orderNo: params.orderNo
    }
  });
}
