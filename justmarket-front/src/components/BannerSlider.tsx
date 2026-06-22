import { useState, useEffect } from 'react';
import type { Banner } from '../types';
import './BannerSlider.css';

interface Props {
  banners: Banner[];
}

export default function BannerSlider({ banners }: Props) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setIdx(i => (i + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const prev = () => setIdx(i => (i - 1 + banners.length) % banners.length);
  const next = () => setIdx(i => (i + 1) % banners.length);

  if (banners.length === 0) {
    return (
      <div className="banner-placeholder">
        <p>등록된 배너가 없습니다.</p>
      </div>
    );
  }

  const banner = banners[idx];

  return (
    <div className="banner-slider">
      <a
        href={banner.linkUrl ?? '#'}
        target={banner.linkUrl ? '_blank' : '_self'}
        rel="noreferrer"
        className="banner-link"
      >
        <img src={banner.imageUrl} alt={banner.title} className="banner-img" />
      </a>

      {banners.length > 1 && (
        <>
          <button className="banner-btn banner-prev" onClick={prev} aria-label="이전">‹</button>
          <button className="banner-btn banner-next" onClick={next} aria-label="다음">›</button>
          <div className="banner-dots">
            {banners.map((_, i) => (
              <button
                key={i}
                className={`dot${i === idx ? ' active' : ''}`}
                onClick={() => setIdx(i)}
                aria-label={`배너 ${i + 1}`}
              />
            ))}
          </div>
          <div className="banner-counter">{idx + 1} / {banners.length}</div>
        </>
      )}
    </div>
  );
}
