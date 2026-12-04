import { useEffect, useRef, useState } from 'react';
import { Card } from './Card.jsx';
import { IconBack, IconNext } from './Icons.jsx';

export function Row({ title, items, variant = 'poster', action, children }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(update, [items]);

  if (!children && (!items || !items.length)) return null;
  const scroll = (dir) => {
    const el = ref.current;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <section className="row">
      <div className="row-head">
        <h2>{title}</h2>
        {action}
      </div>
      <div className="row-wrap">
        {!edges.start && <button className="row-arrow left" onClick={() => scroll(-1)} aria-label="Scroll left"><IconBack /></button>}
        <div className={`row-scroll row-${variant}`} ref={ref} onScroll={update}>
          {children || items.map((it) => <Card key={it.Id} item={it} variant={variant} />)}
        </div>
        {!edges.end && <button className="row-arrow right" onClick={() => scroll(1)} aria-label="Scroll right"><IconNext /></button>}
      </div>
    </section>
  );
}
