import React, { useState, useEffect } from 'react';
import { getImageUrl } from '../../../core/utils/image';


interface ImagePreviewerProps {
  file: File | string | null | undefined;
}

export const ImagePreviewer: React.FC<ImagePreviewerProps> = ({ file }) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setUrl('');
      return;
    }
    if (typeof file === 'string') {
      const isAbsolute = file.startsWith('http://') || file.startsWith('https://');
      setUrl(isAbsolute ? file : getImageUrl(file));
      return;

    }
    if (file instanceof File) {
      if (file.size === 0) {
        setUrl(getImageUrl(file.name));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
  }, [file]);

  if (!file || !url) return null;

  return (
    <img 
      src={url} 
      alt="Zoomed" 
      className="max-w-full max-h-full object-contain rounded-2xl pointer-events-none"
    />
  );
};

export { ImagePreviewer as ImageViewerForPreview };
export default ImagePreviewer;
