/** Ustawienia: język, poziomy (Years) i tematy. */
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { renameTopic, setClassLevel, setClassSchoolYear, sortClasses } from '../data/notes';
import { AREAS, addLevel, addTopic, nameOf, updateLevel, updateTopic, useLevels, useTopics } from '../data/catalog';
import type { TopicArea } from '../data/db';
import { useT, type Lang } from '../i18n';
import { useUI } from './store';

/** Pole tekstowe zapisywane po wyjściu z niego (albo Enter). */
function Field({ value, placeholder, onSave, className }: { value: string; placeholder?: string; className?: string; onSave: (v: string) => void }) {
  const [v, setV] = useState<string | null>(null);
  return (
    <input
      className={'set-field ' + (className ?? '')}
      value={v ?? value}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onFocus={() => setV(value)}
      onBlur={() => {
        if (v !== null && v.trim() !== value) onSave(v.trim());
        setV(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setV(value);
          setTimeout(() => (e.target as HTMLInputElement).blur());
        }
      }}
    />
  );
}

function Eye({ hidden, onToggle, t }: { hidden?: boolean; onToggle: () => void; t: ReturnType<typeof useT> }) {
  return (
    <button className="icon-btn set-eye" title={hidden ? t('settings.show') : t('settings.hide')} onClick={onToggle}>
      {hidden ? '🙈' : '👁'}
    </button>
  );
}

function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form
      className="set-add"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onAdd(v.trim());
        setV('');
      }}
    >
      <input className="set-field" value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
      <button className="link-btn" disabled={!v.trim()}>
        + Add
      </button>
    </form>
  );
}

export function SettingsPage() {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const levels = useLevels();
  const topics = useTopics();
  const classes = sortClasses(useLiveQuery(() => db.classes.toArray(), []) ?? []);
  const [q, setQ] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const match = (x: { nameEn: string; namePl: string }) =>
    !q.trim() || (x.nameEn + ' ' + x.namePl).toLowerCase().includes(q.trim().toLowerCase());
  const hiddenCount = topics.filter((x) => x.hidden).length + levels.filter((x) => x.hidden).length;

  return (
    <div className="page">
      <div className="page-inner">
        <h1>{t('settings.title')}</h1>

        <section className="settings-row">
          <span>{t('settings.language')}</span>
          <select value={lang} onChange={(e) => useUI.setState({ lang: e.target.value as Lang })}>
            <option value="en">English</option>
            <option value="pl">Polski</option>
          </select>
        </section>

        <h2 className="set-h2">{t('settings.classes')}</h2>
        <p className="muted set-help">{t('settings.classes.help')}</p>
        {classes.length ? (
          <div className="set-classes">
            {classes.map((c) => (
              <div key={c.id} className={'set-class' + (c.levelId ? '' : ' needs-year')}>
                <span className="class-dot" style={{ background: c.color }} />
                <span className="set-class-name">{c.name}</span>
                <select value={c.levelId ?? ''} onChange={(e) => void setClassLevel(c.id, e.target.value || null)}>
                  <option value="">{t('settings.classes.noYear')}</option>
                  {levels
                    .filter((l) => !l.hidden || l.id === c.levelId)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {nameOf(l, lang)}
                      </option>
                    ))}
                </select>
                <Field className="set-class-sy" value={c.schoolYear ?? ''} placeholder="2026/27" onSave={(v) => void setClassSchoolYear(c.id, v)} />
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">{t('settings.classes.empty')}</p>
        )}

        <h2 className="set-h2">{t('settings.levels')}</h2>
        <p className="muted set-help">{t('settings.levels.help')}</p>
        <div className="set-levels">
          {levels
            .filter((l) => showHidden || !l.hidden)
            .map((l) => (
              <div key={l.id} className={'set-level' + (l.hidden ? ' is-hidden' : '')}>
                <Field value={l.nameEn} onSave={(v) => v && updateLevel(l.id, { nameEn: v })} />
                <Eye hidden={l.hidden} t={t} onToggle={() => updateLevel(l.id, { hidden: !l.hidden })} />
              </div>
            ))}
        </div>
        <AddRow placeholder={t('settings.levels.add')} onAdd={(n) => void addLevel(n)} />

        <h2 className="set-h2">{t('settings.topics')}</h2>
        <p className="muted set-help">{t('settings.topics.help')}</p>
        <div className="set-tools">
          <input className="set-field set-search" placeholder={t('settings.topics.search')} value={q} onChange={(e) => setQ(e.target.value)} />
          {hiddenCount > 0 && (
            <label className="check">
              <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
              {t('settings.showHidden')} ({hiddenCount})
            </label>
          )}
        </div>

        {AREAS.map((a) => {
          const list = topics.filter((x) => x.area === a.id && (showHidden || !x.hidden) && match(x));
          if (!list.length && q.trim()) return null;
          return (
            <div key={a.id} className="set-area">
              <h3>{lang === 'pl' ? a.pl : a.en}</h3>
              <div className="set-topic set-topic-head muted-s">
                <span>English</span>
                <span>Polski</span>
              </div>
              {list.map((x) => (
                <div key={x.id} className={'set-topic' + (x.hidden ? ' is-hidden' : '')}>
                  <Field value={x.nameEn} onSave={(v) => v && renameTopic(x.id, { nameEn: v })} />
                  <Field value={x.namePl} placeholder={nameOf(x, 'en')} onSave={(v) => updateTopic(x.id, { namePl: v })} />
                  <select className="set-area-select" value={x.area} title={t('settings.topics.area')} onChange={(e) => updateTopic(x.id, { area: e.target.value as TopicArea })}>
                    {AREAS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {lang === 'pl' ? o.pl : o.en}
                      </option>
                    ))}
                  </select>
                  <Eye hidden={x.hidden} t={t} onToggle={() => updateTopic(x.id, { hidden: !x.hidden })} />
                </div>
              ))}
              <AddRow placeholder={t('settings.topics.add')} onAdd={(n) => void addTopic({ nameEn: n, area: a.id })} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
