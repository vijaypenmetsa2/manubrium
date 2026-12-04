import { memo } from 'react';
import { Img } from './Img.jsx';
import { imageFor } from '../api/client.js';
import { navigate } from '../lib/router.js';
import { episodeLabel, progressOf } from '../lib/format.js';
import { IconCheck, IconPlay } from './Icons.jsx';

export function openItem(item) {
  if (item.Type === 'CollectionFolder' || item.Type === 'UserView') navigate(`/library/${item.Id}`);
  else if (item.Type === 'Season') navigate(`/item/${item.SeriesId}?season=${item.Id}`);
  else navigate(`/item/${item.Id}`);
}

export function playItem(item, fromStart = false) {
  const t = !fromStart && item.UserData?.PlaybackPositionTicks ? item.UserData.PlaybackPositionTicks : 0;
  navigate(`/play/${item.Id}${t ? `?t=${t}` : ''}`);
}

/** Poster art: episodes and seasons always use their show's poster. */
function posterFor(item, width) {
  if ((item.Type === 'Episode' || item.Type === 'Season') && item.SeriesId && item.SeriesPrimaryImageTag) {
    return imageFor({ Id: item.SeriesId, ImageTags: { Primary: item.SeriesPrimaryImageTag }, ImageBlurHashes: item.ImageBlurHashes }, 'Primary', { width });
  }
  return imageFor(item, 'Primary', { width });
}

/** variant: 'poster' (2:3) | 'thumb' (16:9) | 'square' */
export const Card = memo(function Card({ item, variant = 'poster', showTitle = true, onClick }) {
  const isThumb = variant === 'thumb';
  const img = isThumb
    ? imageFor(item, 'Thumb', { width: 560 }) ||
      (item.Type === 'Episode' ? imageFor(item, 'Primary', { width: 560 }) : null) ||
      imageFor(item, 'Backdrop', { width: 560 })
    : posterFor(item, variant === 'square' ? 360 : 300);
  const progress = progressOf(item);
  const played = item.UserData?.Played;
  const unplayed = item.UserData?.UnplayedItemCount;

  const isChild = item.Type === 'Episode' || item.Type === 'Season';
  const title = isChild ? item.SeriesName || item.Name : item.Name;
  const sub =
    item.Type === 'Episode'
      ? `${episodeLabel(item)} · ${item.Name}`
      : item.Type === 'Season'
        ? item.Name
        : item.ProductionYear || (item.Type === 'Series' && item.Status === 'Continuing' ? 'Ongoing' : '');

  return (
    <button className={`card card-${variant}`} onClick={onClick || (() => openItem(item))} title={item.Name}>
      <div className="card-media">
        <Img src={img} alt={item.Name} fallback={<span className="card-fallback">{item.Name}</span>} />
        <div className="card-shine" />
        {isThumb && (
          <div className="card-play" onClick={(e) => { e.stopPropagation(); playItem(item); }}>
            <IconPlay />
          </div>
        )}
        {played && <span className="badge-corner"><IconCheck /></span>}
        {!played && unplayed > 0 && <span className="badge-corner count">{unplayed > 99 ? '99+' : unplayed}</span>}
        {progress > 0 && progress < 100 && (
          <div className="card-progress"><div style={{ width: `${progress}%` }} /></div>
        )}
      </div>
      {showTitle && (
        <div className="card-text">
          <div className="card-title">{title}</div>
          {sub && <div className="card-sub">{sub}</div>}
        </div>
      )}
    </button>
  );
});
