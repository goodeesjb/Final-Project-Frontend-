interface Props {
  totalStock: number;
}

export default function StockOverlay({ totalStock }: Props) {
  if (totalStock <= 0) {
    return (
      <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-10">
        <span className="text-white font-bold text-sm md:text-base tracking-wide border border-white/70 rounded-full px-3 py-1">
          품절
        </span>
      </div>
    );
  }

  return null;
}
