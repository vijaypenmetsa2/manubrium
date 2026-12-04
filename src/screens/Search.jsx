import { useEffect, useRef, useState } from 'react';
import { search } from '../api/client.js';
import { Card } from '../components/Card.jsx';
import { IconSearch } from '../components/Icons.jsx';

export function Search() {
  const [term, setTerm] = useState(sessionStorage.getItem('manubrium.search') || '');
  const [results, setResults] = useState(null);
  const ctrl = useRef(null);

  useEffect(() => {
    sessionStorage.setItem('manubrium.search', term);
    if (term.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      search(term.trim(), ctrl.current.signal)
        .then((r) => setResults(r.Items || []))
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [term]);

  const groups = results
    ? [
        ['Movies', results.filter((i) => i.Type === 'Movie'), 'poster'],
        ['Shows', results.filter((i) => i.Type === 'Series'), 'poster'],
        ['Collections', results.filter((i) => i.Type === 'BoxSet'), 'poster'],
        ['Episodes', results.filter((i) => i.Type === 'Episode'), 'thumb'],
      ].filter(([, list]) => list.length)
    : [];

  return (
    <div className="page search">
      <div className="search-box glass">
        <IconSearch />
        <input autoFocus placeholder="Search movies, shows, episodes…" value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>
      {results && !groups.length && <div className="empty">No results for “{term}”.</div>}
      {groups.map(([title, list, variant]) => (
        <section key={title} className="row">
          <div className="row-head">
            <h2>{title}</h2>
          </div>
          <div className={`grid ${variant === 'thumb' ? 'grid-thumb' : ''}`}>
            {list.map((i) => (
              <Card key={i.Id} item={i} variant={variant} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
