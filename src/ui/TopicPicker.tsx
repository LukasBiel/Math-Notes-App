/**
 * Wybór tematu z listy (Settings → Topics), z wyszukiwaniem.
 * Enter wybiera podświetlony temat; tekst spoza listy można od razu dodać jako nowy temat.
 */
import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { addTopic, AREAS, nameOf, useTopics } from '../data/catalog';
import type { Topic } from '../data/db';
import { useUI } from './store';

export interface TopicValue {
  topicId: string | null;
  /** nazwa do wyświetlenia (dla starych notatek: dawny wolny tekst) */
  text: string;
}

interface Props {
  value: TopicValue;
  onChange: (v: TopicValue) => void;
  /** tematy pokazywane jako pierwsze (np. ostatnio używane w tej klasie) */
  recentIds?: string[];
  placeholder?: string;
  className?: string;
  /** Enter po wyborze (np. utwórz notatkę) */
  onEnter?: () => void;
}

export interface TopicPickerHandle {
  focus(): void;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim();

export const TopicPicker = forwardRef<TopicPickerHandle, Props>(function TopicPicker(
  { value, onChange, recentIds = [], placeholder = 'Topic', className, onEnter },
  ref,
) {
  const lang = useUI((s) => s.lang);
  const topics = useTopics();
  const [q, setQ] = useState<string | null>(null); // null = nie piszemy, pokazujemy wybraną wartość
  const [hi, setHi] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }));

  const current = topics.find((t) => t.id === value.topicId);
  const shown = current ? nameOf(current, lang) : value.text;
  const typing = q !== null;
  const query = norm(q ?? '');

  const visible = topics.filter((t) => !t.hidden);
  let list: Topic[];
  let recentCount = 0;
  const menu = useRef<HTMLDivElement>(null);
  // strzałki: podświetlony temat zawsze widoczny w przewijanej liście
  useEffect(() => {
    menu.current?.querySelector('.topic-opt.hi')?.scrollIntoView({ block: 'nearest' });
  }, [hi]);
  if (!query) {
    const recent = recentIds.map((id) => visible.find((t) => t.id === id)).filter(Boolean) as Topic[];
    // pusta wyszukiwarka: ostatnio używane, potem WSZYSTKIE tematy pogrupowane według działów
    const area = (t: Topic) => AREAS.findIndex((a) => a.id === t.area);
    const rest = visible.filter((t) => !recentIds.includes(t.id)).sort((a, b) => area(a) - area(b) || a.sortOrder - b.sortOrder);
    list = [...recent, ...rest];
    recentCount = recent.length;
  } else {
    const score = (t: Topic) => {
      const names = [norm(t.nameEn), norm(t.namePl)];
      if (names.some((n) => n.startsWith(query))) return 0;
      if (names.some((n) => n.split(/\s+/).some((w) => w.startsWith(query)))) return 1;
      if (names.some((n) => n.includes(query))) return 2;
      return 9;
    };
    list = visible.filter((t) => score(t) < 9).sort((a, b) => score(a) - score(b));
  }
  if (query) list = list.slice(0, 12);
  const exact = query && visible.some((t) => norm(t.nameEn) === query || norm(t.namePl) === query);
  const canAdd = !!query && !exact;
  const options = list.length + (canAdd ? 1 : 0);

  const pick = (t: Topic | null) => {
    onChange(t ? { topicId: t.id, text: t.nameEn } : { topicId: null, text: '' });
    setQ(null);
  };
  const addNew = async () => {
    const name = (q ?? '').trim();
    const t = await addTopic({ nameEn: name, area: 'other' });
    pick(t);
  };
  const choose = (i: number) => {
    if (i < list.length) pick(list[i]);
    else if (canAdd) void addNew();
  };

  return (
    <div className={'topic-picker ' + (className ?? '')}>
      <input
        ref={input}
        className="topic-input"
        spellCheck={false}
        autoComplete="off"
        placeholder={placeholder}
        value={typing ? q : shown}
        onFocus={(e) => {
          setQ('');
          setHi(0);
          e.target.select();
        }}
        onChange={(e) => {
          setQ(e.target.value);
          setHi(0);
        }}
        // lista ma preventDefault na pointerdown, więc kliknięcie w nią nie zabiera fokusu – można zamknąć od razu
        onBlur={() => setQ(null)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHi((h) => Math.min(options - 1, h + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHi((h) => Math.max(0, h - 1));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            // pierwszy Enter wybiera temat z listy, kolejny (bez wpisanego tekstu) – np. tworzy notatkę
            if (typing && query) {
              choose(hi);
              return;
            }
            input.current?.blur();
            onEnter?.();
          } else if (e.key === 'Escape') {
            setQ(null);
            input.current?.blur();
          } else if (e.key === 'Backspace' && typing && q === '' && value.text) {
            pick(null); // pusty + Backspace = bez tematu
          }
        }}
      />
      {typing && options > 0 && (
        <div ref={menu} className="topic-menu" onPointerDown={(e) => e.preventDefault()}>
          {list.map((t, i) => (
            <Fragment key={t.id}>
            {!query && i === 0 && recentCount > 0 && <div className="topic-group">Recent</div>}
            {!query && i >= recentCount && (i === recentCount || list[i - 1].area !== t.area) && (
              <div className="topic-group">{(() => { const a = AREAS.find((x) => x.id === t.area); return a ? a[lang] : ''; })()}</div>
            )}
            <button className={'topic-opt' + (i === hi ? ' hi' : '') + (t.id === value.topicId ? ' on' : '')} onClick={() => choose(i)}>
              {nameOf(t, lang)}
            </button>
            </Fragment>
          ))}
          {canAdd && (
            <button className={'topic-opt add' + (hi === list.length ? ' hi' : '')} onClick={() => choose(list.length)}>
              + Add “{(q ?? '').trim()}” as a new topic
            </button>
          )}
          {value.text && !query && (
            <button className="topic-opt clear" onClick={() => pick(null)}>
              No topic
            </button>
          )}
        </div>
      )}
    </div>
  );
});
