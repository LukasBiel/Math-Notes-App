/** "To tidy up": stare notatki bez tematu z listy, bez Year i roku szkolnego. */
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { nameOf, useLevels, useTopics } from '../data/catalog';
import { db, type NoteMeta, type Topic } from '../data/db';
import { openNote, shortDate, sortClasses } from '../data/notes';
import {
  applyOldTopic, applyYear, hasOldTopic, needsTopic, needsYear, setTopicForNotes, suggestTopic, suggestYear, type TopicChoice,
} from '../data/tidy';
import { useT } from '../i18n';
import { goTab } from './nav';
import { useUI } from './store';
import { TopicPicker, type TopicValue } from './TopicPicker';

export function TidyPage() {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const notes = (useLiveQuery(() => db.notes.toArray(), []) ?? []).filter((n) => !n.deletedAt);
  const classes = sortClasses(useLiveQuery(() => db.classes.toArray(), []) ?? []);
  const topics = useTopics();
  const levels = useLevels();

  // 1. stare tematy (wolny tekst), pogrupowane po tekście
  const oldTopics = new Map<string, NoteMeta[]>();
  for (const n of notes.filter(hasOldTopic)) {
    const k = n.topic.trim().toLowerCase();
    if (!oldTopics.has(k)) oldTopics.set(k, []);
    oldTopics.get(k)!.push(n);
  }

  // 2. bez Year i roku szkolnego, pogrupowane po klasie
  const yearGroups = [...classes.map((c) => ({ cls: c as (typeof classes)[number] | undefined, id: c.id })), { cls: undefined, id: null as string | null }]
    .map((g) => ({ ...g, notes: notes.filter((n) => needsYear(n) && (n.classId ?? null) === g.id) }))
    .filter((g) => g.notes.length);

  // 3. bez tematu
  const noTopic = notes.filter(needsTopic).sort((a, b) => b.createdAt - a.createdAt);

  const empty = !oldTopics.size && !yearGroups.length && !noTopic.length;
  const levelName = (id: string | null | undefined) => {
    const l = levels.find((x) => x.id === id);
    return l ? nameOf(l, lang) : '';
  };

  return (
    <div className="page">
      <div className="page-inner">
        <h1>{t('tidy.title')}</h1>
        {empty ? (
          <p className="tidy-done">✅ {t('tidy.done')}</p>
        ) : (
          <p className="muted">{t('tidy.help')}</p>
        )}

        {oldTopics.size > 0 && (
          <>
            <h2 className="set-h2">{t('tidy.topics')}</h2>
            <p className="muted set-help">{t('tidy.topics.help')}</p>
            <div className="tidy-list">
              {[...oldTopics.values()].map((ns) => (
                <OldTopicRow key={ns[0].topic.toLowerCase()} text={ns[0].topic.trim()} count={ns.length} topics={topics} />
              ))}
            </div>
          </>
        )}

        {yearGroups.length > 0 && (
          <>
            <h2 className="set-h2">{t('tidy.years')}</h2>
            <p className="muted set-help">{t('tidy.years.help')}</p>
            <div className="tidy-list">
              {yearGroups.map((g) => {
                // np. "Year 8 · 2026/27 (12), Year 7 · 2025/26 (3)"
                const counts = new Map<string, number>();
                for (const n of g.notes) {
                  const s = suggestYear(n, g.cls);
                  const label = (g.cls ? (levelName(s.levelId) || '?') + ' · ' : '') + s.schoolYear;
                  counts.set(label, (counts.get(label) ?? 0) + 1);
                }
                const summary = [...counts].map(([l, c]) => (counts.size > 1 ? `${l} (${c})` : l)).join(', ');
                const missingYear = g.cls && !g.cls.levelId;
                return (
                  <div key={g.id ?? 'unsorted'} className="tidy-row">
                    <span className="tidy-what">
                      {g.cls ? <span className="class-dot" style={{ background: g.cls.color }} /> : null}
                      <b>{g.cls?.name ?? 'Unsorted'}</b>
                      <span className="muted-s">
                        {g.notes.length} {g.notes.length === 1 ? 'note' : 'notes'}
                      </span>
                    </span>
                    {missingYear ? (
                      <span className="tidy-arrow">
                        {t('tidy.years.setClass')}{' '}
                        <button className="link-btn" onClick={() => goTab('settings')}>
                          {t('tab.settings')} →
                        </button>
                      </span>
                    ) : (
                      <>
                        <span className="tidy-arrow">
                          → {summary}
                        </span>
                        <button className="primary small" onClick={() => void applyYear(g.notes, classes)}>
                          {t('tidy.apply')}
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {noTopic.length > 0 && (
          <>
            <h2 className="set-h2">{t('tidy.noTopic')}</h2>
            <p className="muted set-help">{t('tidy.noTopic.help')}</p>
            <NoTopicList notes={noTopic} classes={classes} />
          </>
        )}
      </div>
    </div>
  );
}

function OldTopicRow({ text, count, topics }: { text: string; count: number; topics: Topic[] }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const suggestion = suggestTopic(text, topics);
  const [choice, setChoice] = useState<string>(suggestion ? 'topic:' + suggestion.id : 'new');
  const apply = () => {
    const c: TopicChoice = choice === 'new' ? { kind: 'new' } : choice === 'keep' ? { kind: 'keep' } : { kind: 'topic', topicId: choice.slice(6) };
    void applyOldTopic(text, c);
  };
  return (
    <div className="tidy-row">
      <span className="tidy-what">
        <b>“{text}”</b>
        <span className="muted-s">
          {count} {count === 1 ? 'note' : 'notes'}
        </span>
      </span>
      <span className="tidy-arrow">
        →{' '}
        <select value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="new">{t('tidy.topics.new')}</option>
          <option value="keep">{t('tidy.topics.keep')}</option>
          <optgroup label={t('settings.topics')}>
            {topics
              .filter((x) => !x.hidden)
              .map((x) => (
                <option key={x.id} value={'topic:' + x.id}>
                  {nameOf(x, lang)}
                  {x.id === suggestion?.id ? ` (${t('tidy.suggested')})` : ''}
                </option>
              ))}
          </optgroup>
        </select>
      </span>
      <button className="primary small" onClick={apply}>
        {t('tidy.apply')}
      </button>
    </div>
  );
}

function NoTopicList({ notes, classes }: { notes: NoteMeta[]; classes: { id: string; name: string; color: string }[] }) {
  const t = useT();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [topic, setTopic] = useState<TopicValue>({ topicId: null, text: '' });
  const toggle = (id: string) => {
    const s = new Set(sel);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSel(s);
  };
  return (
    <>
      <div className="tidy-bulk">
        <label className="check">
          <input
            type="checkbox"
            checked={sel.size === notes.length}
            onChange={(e) => setSel(e.target.checked ? new Set(notes.map((n) => n.id)) : new Set())}
          />
          {t('tidy.selectAll')}
        </label>
        <TopicPicker value={topic} onChange={setTopic} placeholder={t('tidy.pickTopic')} />
        <button
          className="primary small"
          disabled={!sel.size || !topic.text}
          onClick={() => {
            void setTopicForNotes([...sel], topic.topicId, topic.text);
            setSel(new Set());
          }}
        >
          {t('tidy.setTopic')} ({sel.size})
        </button>
      </div>
      <div className="tidy-list">
        {notes.map((n) => {
          const c = classes.find((x) => x.id === n.classId);
          return (
            <label key={n.id} className="tidy-row tidy-note">
              <input type="checkbox" checked={sel.has(n.id)} onChange={() => toggle(n.id)} />
              <span className="tidy-what">
                {c && <span className="class-dot" style={{ background: c.color }} />}
                <span>{n.title}</span>
                <span className="muted-s">
                  {c?.name ?? 'Unsorted'} · {shortDate(n.createdAt)}
                </span>
              </span>
              <button className="link-btn" onClick={() => void openNote(n.id)}>
                {t('tidy.open')}
              </button>
            </label>
          );
        })}
      </div>
    </>
  );
}
