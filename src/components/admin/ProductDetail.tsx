import { Package } from 'lucide-react';

export default function ProductDetail() {
  return (
    <div>
      <h2 className="text-xl font-bold text-slate-800 mb-6">상품 디테일</h2>
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Package className="w-16 h-16 mb-4 text-slate-300" />
        <p className="text-lg font-semibold mb-2">상품 관리 준비 중</p>
        <p className="text-sm text-center">상품 API 개발 완료 후 연동 예정입니다.</p>
      </div>
    </div>
  );
}
