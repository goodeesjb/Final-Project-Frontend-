import { useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { fetchProductOptions } from '@/api/product';
import { addCartItem } from '@/api/cart';
import type { Product, ProductOption } from '@/types';
import OptionSelectModal from '@/components/OptionSelectModal';

interface Props {
  product: Product;
  onAdded?: () => void;
  className?: string;
  children?: ReactNode;
}

export default function AddToCartButton({ product, onAdded, className, children }: Props) {
  const [optionModal, setOptionModal] = useState<{ product: Product; options: ProductOption[] } | null>(null);
  const soldOut = product.totalStock <= 0;

  async function addWithOption(target: Product, option: ProductOption | null) {
    try {
      await addCartItem({
        productId: target.productId,
        productOptionId: option?.productOptionId ?? null,
        productName: target.productName,
        optionName: option?.optionName ?? null,
        price: target.productPrice,
        quantity: 1,
      });
      onAdded?.();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '장바구니 추가 실패');
    }
  }

  async function handleClick(e: MouseEvent) {
    e.stopPropagation();
    try {
      const options = await fetchProductOptions(product.productId) as any;
      if (options.length > 1) {
        setOptionModal({ product, options });
        return;
      }
      const selectedOption = options.length === 1 ? options[0] as any : null;
      await addWithOption(product, selectedOption);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '장바구니 추가 실패');
    }
  }

  function handleOptionConfirm(option: ProductOption) {
    if (!optionModal) return;
    const { product: target } = optionModal;
    setOptionModal(null);
    void addWithOption(target, option);
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={soldOut}
        className={
          soldOut
            ? "w-full bg-slate-200 text-slate-400 py-2 rounded-lg font-semibold cursor-not-allowed text-xs md:text-sm"
            : className ?? "w-full bg-sky-500 hover:bg-sky-600 text-white py-2 rounded-lg font-semibold transition-all duration-150 active:scale-95 text-xs md:text-sm"
        }
      >
        {soldOut ? '품절' : (children ?? '장바구니 추가')}
      </button>
      {optionModal && (
        <OptionSelectModal
          productName={optionModal.product.productName}
          options={optionModal.options}
          onConfirm={handleOptionConfirm}
          onClose={() => setOptionModal(null)}
        />
      )}
    </>
  );
}
