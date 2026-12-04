import { useEffect, useRef, useState, useCallback } from 'react';
import { getItem, getItems } from '../api/client.js';
import { Card } from '../components/Card.jsx';

const PAGE = 60;
const SORTS = [
  { id: 'SortName', label: 'Name', order: 'Ascending' },
  { id: 'DateCreated', label: 'Date added', order: 'Descending' },
  { id: 'PremiereDate', label: 'Release date', order: 'Descending' },
  { id: 'CommunityRating', label: 'Rating', order: 'Descending' },
  { id: 'Random', label: 'Shuffle', order: 'Ascending' },
];

function typesFor(collectionType) {
  switch (collectionType) {
    case 'movies':
      return { includeItemTypes: 'Movie', recursive: true };
    case 'tvshows':
      return { includeItemTypes: 'Series', recursive: true };
    case 'boxsets':
      return { includeItemTypes: 'BoxSet', recursive: true };
    case 'musicvideos':
      return { includeItemTypes: 'MusicVideo', recursive: true };
    case 'music':
      return { includeItemTypes: 'MusicAlbum', recursive: true };
    default:
      return {};
  }
}

export function Library({ id }) {
  const [lib, setLib] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [sort, setSort] = useState(SORTS[0]);
  const [filter, setFilter] = useState('all');
  const loading = useRef(false);
  const sentinel = useRef(null);
  const gen = useRef(0);

  useEffect(() => {
    setLib(null);
    getItem(id).then(setLib).catch(() => setLib({ Name: 'Library' }));
  }, [id]);

  const query = useCallback(
    (start) => ({
      parentId: id,
      startIndex: start,
      limit: PAGE,
      sortBy: sort.id === 'SortName' ? 'SortName' : `${sort.id},SortName`,
      sortOrder: sort.order,
      filters: filter === 'unplayed' ? 'IsUnplayed' : filter === 'favorites' ? 'IsFavorite' : filter === 'resumable' ? 'IsResumable' : undefined,
      enableImageTypes: 'Primary,Thumb,Backdrop',
      ...typesFor(lib?.CollectionType),
    }),
    [id, sort, filter, lib?.CollectionType],
  );

  const loadMore = useCallback(async () => {
    if (loading.current || !lib) return;
    if (total !== null && items.length >= total) return;
    loading.current = true;
    const g = gen.current;
    try {
      const res = await getItems(query(items.length));
      if (g !== gen.current) return;
      setItems((prev) => [...prev, ...(res.Items || [])]);
      setTotal(res.TotalRecordCount ?? 0);
    } finally {
      loading.current = false;
    }
  }, [lib, items.length, total, query]);

  // reset when library/sort/filter changes
  useEffect(() => {
    gen.current++;
    loading.current = false;
    setItems([]);
    setTotal(null);
  }, [id, sort, filter, lib?.CollectionType]);

  useEffect(() => {
    if (lib && total === null && items.length === 0) loadMore();
  }, [lib, total, items.length, loadMore]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: '1200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  const square = lib?.CollectionType === 'music';

  return (
    <div className="page library">
      <div className="library-head">
        <div>
          <h1>{lib?.Name || ' '}</h1>
          <span className="dim">{total != null ? `${total.toLocaleString()} items` : 'Loading…'}</span>
        </div>
        <div className="toolbar">
          <div className="segmented">
            {['all', 'unplayed', 'resumable', 'favorites'].map((f) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                {f === 'all' ? 'All' : f === 'unplayed' ? 'Unwatched' : f === 'resumable' ? 'In progress' : 'Favorites'}
              </button>
            ))}
          </div>
          <select className="select" value={sort.id} onChange={(e) => setSort(SORTS.find((s) => s.id === e.target.value))}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className={`grid ${square ? 'grid-square' : ''}`}>
        {items.map((it) => (
          <Card key={it.Id} item={it} variant={square ? 'square' : 'poster'} />
        ))}
        {total === null &&
          Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="card card-poster skeleton">
              <div className="card-media" />
            </div>
          ))}
      </div>
      {total === 0 && <div className="empty">Nothing here yet.</div>}
      <div ref={sentinel} style={{ height: 1 }} />
    </div>
  );
}
