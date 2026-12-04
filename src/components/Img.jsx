import { useEffect, useRef, useState, memo } from 'react';
import { decode } from 'blurhash';

const hashCache = new Map();
function hashToDataUrl(hash) {
  if (hashCache.has(hash)) return hashCache.get(hash);
  try {
    const w = 32, h = 32;
    const pixels = decode(hash, w, h);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const data = ctx.createImageData(w, h);
    data.data.set(pixels);
    ctx.putImageData(data, 0, 0);
    const url = c.toDataURL();
    hashCache.set(hash, url);
    return url;
  } catch {
    return null;
  }
}

/** Image with blurhash placeholder and a soft fade-in once decoded. */
export const Img = memo(function Img({ src, alt = '', className = '', eager = false, fallback = null, style }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);
  const url = src?.url;
  const blur = src?.blurhash ? hashToDataUrl(src.blurhash) : null;

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    const el = ref.current;
    if (el && el.complete && el.naturalWidth) setLoaded(true);
  }, [url]);

  if (!url || failed) return <div className={`img ${className} img-empty`} style={style}>{fallback}</div>;
  return (
    <div className={`img ${className}`} style={{ ...style, backgroundImage: blur ? `url(${blur})` : undefined }}>
      <img
        ref={ref}
        src={url}
        alt={alt}
        draggable={false}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={loaded ? 'loaded' : ''}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
});
