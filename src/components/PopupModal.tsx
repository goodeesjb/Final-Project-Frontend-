import { useState, useEffect } from 'react';
import type { Popup } from '../types';
import './PopupModal.css';

interface Props {
  popups: Popup[];
}

const STORAGE_KEY = (id: number) => `popup_hidden_v2_${id}`;
const TODAY = new Date().toDateString();

function isHiddenToday(popupId: number): boolean {
  return localStorage.getItem(STORAGE_KEY(popupId)) === TODAY;
}

function hideToday(popupId: number): void {
  localStorage.setItem(STORAGE_KEY(popupId), TODAY);
}

export default function PopupModal({ popups }: Props) {
  const [current, setCurrent] = useState<Popup | null>(null);

  useEffect(() => {
    const visible = popups.find(p => !isHiddenToday(p.popupId));
    setCurrent(visible ?? null);
  }, [popups]);

  if (!current) return null;

  const handleClose = () => setCurrent(null);
  const handleHideToday = () => {
    hideToday(current.popupId);
    setCurrent(null);
  };

  return (
    <div className="popup-overlay" onClick={handleClose}>
      <div
        className="popup-modal"
        style={{ width: current.width > 0 ? current.width : 420 }}
        onClick={e => e.stopPropagation()}
      >
        <button className="popup-close" onClick={handleClose} aria-label="닫기">✕</button>
        {current.linkUrl ? (
          <a href={current.linkUrl} target="_blank" rel="noreferrer">
            <img src={current.imageUrl} alt={current.title} className="popup-img" />
          </a>
        ) : (
          <img src={current.imageUrl} alt={current.title} className="popup-img" />
        )}
        {current.closeType === 'HIDE_TODAY' && (
          <div className="popup-footer">
            <button onClick={handleHideToday}>오늘 하루 안 보기</button>
          </div>
        )}
      </div>
    </div>
  );
}
