import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product, ProductRequest, ProductPage, Category, Vendor } from '@/types';
import { fetchProducts, createProduct, updateProduct, deleteProduct, restoreProduct } from '@/features/product/api/product';
import { fetchCategoryTreeAdmin } from '@/features/category/api/category';
import { fetchVendors } from '@/features/vendor/api/vendor';

const STATUS_COLOR: Record<string, string> = {
  SALE: 'bg-green-100 text-green-700',
  HOLD: 'bg-yellow-100 text-yellow-700',
  DELETED: 'bg-red-100 text-red-600',
};
const STATUS_LABEL: Record<string, string> = { SALE: '판매중', HOLD: '보류', DELETED: '삭제됨' };
const TYPE_LABEL: Record<number, string> = { 1: '냉장', 2: '냉동', 3: '상온' };

const EMPTY_FORM: ProductRequest = {
  productName: '', productPrice: 0, productType: 1,
  productThumbnail: '', productContent: '',
  categoryCode: null, vendorId: null, tagNames: [],
};

function flattenCategories(nodes: Category[], prefix = ''): { code: number; name: string }[] {
  return nodes.flatMap(n => [
    { code: n.categoryCode, name: prefix + n.categoryName },
    ...flattenCategories(n.children ?? [], prefix + n.categoryName + ' > '),
  ]);
}

export default function ProductManagement() {
  const [page, setPage] = useState<ProductPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchName, setSearchName] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [searchType, setSearchType] = useState('');
  const [currentPage, setCurrentPage] = useState(0);

  const [categories, setCategories] = useState<{ code: number; name: string }[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);

  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductRequest>(EMPTY_FORM);
  const [tagInput, setTagInput] = useState('');
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  useEffect(() => {
    fetchCategoryTreeAdmin().then(tree => setCategories(flattenCategories(tree))).catch(() => {});
    fetchVendors().then(setVendors).catch(() => {});
  }, []);

  async function load(p = currentPage) {
    setLoading(true); setError('');
    try {
      const params: Record<string, string | number> = { page: p, size: 10 };
      if (searchName) params.productName = searchName;
      if (searchStatus) params.productStatus = searchStatus;
      if (searchType) params.productType = searchType;
      setPage(await fetchProducts(params));
    } catch (e: any) { setError(e.message ?? '조회 실패'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [currentPage]);

  function openCreate() {
    setForm(EMPTY_FORM); setTagInput(''); setFormError(''); setModal('create');
  }

  function openEdit(p: Product) {
    setForm({
      productName: p.productName,
      productPrice: p.productPrice,
      productType: p.productType,
      productThumbnail: p.productThumbnail ?? '',
      productContent: p.productContent ?? '',
      categoryCode: categories.find(c => c.name === p.categoryName)?.code ?? null,
      vendorId: vendors.find(v => v.vendorName === p.vendorName)?.vendorId ?? null,
      tagNames: p.tags ?? [],
    });
    setTagInput((p.tags ?? []).join(', '));
    setEditTarget(p);
    setFormError('');
    setModal('edit');
  }

  async function handleSubmit() {
    const dto = { ...form, tagNames: tagInput.split(',').map(t => t.trim()).filter(Boolean) };
    try {
      if (modal === 'create') await createProduct(dto);
      else if (modal === 'edit' && editTarget) await updateProduct(editTarget.productId, dto);
      setModal(null);
      load();
    } catch (e: any) { setFormError(e.message ?? '저장 실패'); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try { await deleteProduct(deleteTarget.productId); setDeleteTarget(null); load(); }
    catch (e: any) { alert(e.message); setDeleteTarget(null); }
  }

  async function handleRestore(p: Product) {
    if (!confirm(`"${p.productName}" 상품을 복구하시겠습니까?`)) return;
    try { await restoreProduct(p.productId); load(); }
    catch (e: any) { alert(e.message); }
  }

  function handleSearch() {
    setCurrentPage(0);
    load(0);
  }

  const products = page?.content ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">상품 관리</h2>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-semibold hover:bg-sky-600">
          <Plus className="w-4 h-4" /> 상품 등록
        </button>
      </div>

      {/* 검색 필터 */}
      <div className="mb-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-500 mb-1">상품명</label>
          <input
            className="border border-slate-300 rounded px-2 py-1.5 text-sm w-44"
            placeholder="상품명 검색"
            value={searchName}
            onChange={e => setSearchName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">상태</label>
          <select className="border border-slate-300 rounded px-2 py-1.5 text-sm" value={searchStatus} onChange={e => setSearchStatus(e.target.value)}>
            <option value="">전체</option>
            <option value="1">판매중</option>
            <option value="0">보류</option>
            <option value="-1">삭제됨</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">타입</label>
          <select className="border border-slate-300 rounded px-2 py-1.5 text-sm" value={searchType} onChange={e => setSearchType(e.target.value)}>
            <option value="">전체</option>
            <option value="1">냉장</option>
            <option value="2">냉동</option>
            <option value="3">상온</option>
          </select>
        </div>
        <button onClick={handleSearch} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">검색</button>
      </div>

      {loading && <p className="text-slate-400 text-sm">불러오는 중...</p>}
      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      {/* 상품 테이블 */}
      {!loading && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">ID</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">상품명</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">가격</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">타입</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">카테고리</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">업체</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">태그</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">상태</th>
                  <th className="text-left px-4 py-3 text-slate-600 font-semibold">관리</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.productId} className={`border-b border-slate-100 hover:bg-slate-50 ${p.status === 'DELETED' ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3 text-slate-400 text-xs">{p.productId}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-[160px]">
                      <div className="flex items-center gap-2">
                        {p.productThumbnail && (
                          <img src={p.productThumbnail} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0" onError={e => (e.currentTarget.style.display = 'none')} />
                        )}
                        <span className="truncate">{p.productName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.productPrice?.toLocaleString()}원</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{TYPE_LABEL[p.productType] ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{p.categoryName ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{p.vendorName ?? '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(p.tags ?? []).slice(0, 3).map(t => (
                          <span key={t} className="px-1.5 py-0.5 bg-sky-50 text-sky-600 rounded text-xs">{t}</span>
                        ))}
                        {(p.tags ?? []).length > 3 && <span className="text-slate-400 text-xs">+{p.tags.length - 3}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLOR[p.status] ?? 'bg-slate-100 text-slate-500'}`}>
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(p)} className="p-1.5 text-sky-600 hover:bg-sky-50 rounded" title="수정">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {p.status !== 'DELETED' ? (
                          <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-red-500 hover:bg-red-50 rounded" title="삭제">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button onClick={() => handleRestore(p)} className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="복구">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">상품이 없습니다.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          {page && page.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                disabled={currentPage === 0}
                className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(page.totalPages, 10) }, (_, i) => i).map(i => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i)}
                  className={`w-7 h-7 rounded text-sm ${currentPage === i ? 'bg-sky-500 text-white' : 'hover:bg-slate-100 text-slate-600'}`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(page.totalPages - 1, p + 1))}
                disabled={currentPage >= page.totalPages - 1}
                className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          {page && (
            <p className="text-xs text-slate-400 text-center mt-2">
              전체 {page.totalElements}개 중 {currentPage * 10 + 1}–{Math.min((currentPage + 1) * 10, page.totalElements)}번째
            </p>
          )}
        </>
      )}

      {/* 등록/수정 모달 */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">{modal === 'create' ? '상품 등록' : '상품 수정'}</h3>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-500" /></button>
            </div>
            {formError && <p className="text-red-500 text-sm mb-3">{formError}</p>}
            <div className="space-y-3">
              <Field label="상품명 *">
                <input className="input-base" value={form.productName} onChange={e => setForm(f => ({ ...f, productName: e.target.value }))} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="가격 *">
                  <input type="number" min={0} className="input-base" value={form.productPrice} onChange={e => setForm(f => ({ ...f, productPrice: +e.target.value }))} />
                </Field>
                <Field label="타입 *">
                  <select className="input-base" value={form.productType} onChange={e => setForm(f => ({ ...f, productType: +e.target.value }))}>
                    <option value={1}>냉장</option>
                    <option value={2}>냉동</option>
                    <option value={3}>상온</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="카테고리">
                  <select className="input-base" value={form.categoryCode ?? ''} onChange={e => setForm(f => ({ ...f, categoryCode: e.target.value ? +e.target.value : null }))}>
                    <option value="">선택 안 함</option>
                    {categories.map(c => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="업체">
                  <select className="input-base" value={form.vendorId ?? ''} onChange={e => setForm(f => ({ ...f, vendorId: e.target.value ? +e.target.value : null }))}>
                    <option value="">선택 안 함</option>
                    {vendors.map(v => (
                      <option key={v.vendorId} value={v.vendorId}>{v.vendorName}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="썸네일 URL">
                <input className="input-base" placeholder="/product-image.jpg" value={form.productThumbnail} onChange={e => setForm(f => ({ ...f, productThumbnail: e.target.value }))} />
              </Field>
              <Field label="태그 (쉼표로 구분)">
                <input className="input-base" placeholder="유기농, 신선, 국내산" value={tagInput} onChange={e => setTagInput(e.target.value)} />
              </Field>
              <Field label="상품 설명">
                <textarea className="input-base resize-none h-20" value={form.productContent} onChange={e => setForm(f => ({ ...f, productContent: e.target.value }))} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleSubmit} className="px-4 py-2 text-sm rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold">
                {modal === 'create' ? '등록' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 shadow-xl w-80">
            <h3 className="font-bold text-lg mb-2">상품 삭제</h3>
            <p className="text-slate-600 text-sm mb-1">"{deleteTarget.productName}"을 삭제하시겠습니까?</p>
            <p className="text-slate-400 text-xs mb-4">상품 상태가 삭제됨으로 변경됩니다. (복구 가능)</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleDelete} className="px-4 py-2 text-sm rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold">삭제</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
