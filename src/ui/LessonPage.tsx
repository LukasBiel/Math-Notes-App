/**
 * Tryb lekcji: temat + Year → gry (od Etapu 3) i własne notatki, także z zeszłych lat.
 * Nie ma własnych danych – to widok liczony z notatek. Pamięta tylko ostatnio otwierane lekcje.
 */
import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AREAS, nameOf, useLevels, useTopics } from '../data/catalog';
import { db, type ClassGroup, type Level, type NoteMeta } from '../data/db';
import { copyNoteAsNew, kindInfo, openNote, shortDate, sortClasses } from '../data/notes';
import { useT } from '../i18n';
import { goLesson, goTab } from './nav';
import { openMenu, useUI, type LessonKey } from './store';
import { LessonGames } from './LessonGames';
import { TopicPicker, type TopicPickerHandle, type TopicValue } from './TopicPicker';

function useData() {
  const notes = (useLiveQuery(() => db.notes.toArray(), []) ?? []).filter((n) => !n.deletedAt);
  const classes = sortClasses(useLiveQuery(() => db.classes.toArray(), []) ?? []);
  return { notes, classes, topics: useTopics(), levels: useLevels() };
}

export function LessonPage() {
  const lesson = useUI((s) => s.lesson);
  const data = useData();
  const ok = lesson && data.topics.some((t) => t.id === lesson.topicId) && data.levels.some((l) => l.id === lesson.levelId);
  // listy tematów wczytują się chwilę – nie pokazuj w tym czasie ekranu wyboru
  if (lesson && !data.topics.length) return <div className="page" />;
  return <div className="page">{ok ? <LessonView lesson={lesson} {...data} /> : <LessonPicker {...data} />}</div>;
}

type Data = ReturnType<typeof useData>;

// ---------- wybór tematu i Year ----------

function LessonPicker({ notes, classes, topics, levels }: Data) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const recent = useUI((s) => s.recentLessons);
  const lastClass = classes.find((c) => c.id === useUI.getState().lastClassId);
  const [topic, setTopic] = useState<TopicValue>({ topicId: null, text: '' });
  // Year na start: z ostatniej lekcji albo z ostatnio używanej klasy
  // (liczone na bieżąco – klasy wczytują się chwilę po pokazaniu ekranu)
  const [picked, setLevelId] = useState<string | null>(null);
  const levelId = picked ?? recent[0]?.levelId ?? lastClass?.levelId ?? null;
  const pickerRef = useRef<TopicPickerHandle>(null);

  const visibleLevels = levels.filter((l) => !l.hidden || l.id === levelId);
  const withYear = classes.filter((c) => c.levelId);
  const open = (topicId = topic.topicId, lvl = levelId) => {
    if (topicId && lvl) goLesson({ topicId, levelId: lvl });
  };
  const count = (k: LessonKey) => notes.filter((n) => n.topicId === k.topicId && n.levelId === k.levelId).length;
  const recentOk = recent.filter((k) => topics.some((x) => x.id === k.topicId) && levels.some((l) => l.id === k.levelId));

  return (
    <div className="page-inner">
      <h1>{t('lesson.title')}</h1>

      <div className="lesson-pick">
        <div className="field">
          <label>{t('lesson.topic')}</label>
          <TopicPicker
            ref={pickerRef}
            className="big"
            placeholder={t('lesson.topic.placeholder')}
            value={topic}
            onChange={(v) => {
              setTopic(v);
              // temat i Year wybrane → od razu otwórz
              if (v.topicId && levelId) open(v.topicId, levelId);
            }}
            recentIds={recentOk.map((k) => k.topicId)}
            onEnter={() => open()}
          />
        </div>

        <div className="field">
          <label>{t('lesson.year')}</label>
          <div className="chips">
            {visibleLevels.map((l) => (
              <button key={l.id} className={'chip' + (levelId === l.id ? ' active' : '')} onClick={() => setLevelId(l.id)}>
                {nameOf(l, lang)}
              </button>
            ))}
          </div>
          {withYear.length > 0 && (
            <div className="chips small lesson-classes">
              <span className="muted">{t('lesson.fromClass')}</span>
              {withYear.map((c) => (
                <button
                  key={c.id}
                  className={'chip' + (levelId === c.levelId ? ' active' : '')}
                  style={{ borderColor: c.color + '99' }}
                  onClick={() => setLevelId(c.levelId!)}
                  title={nameOf(levels.find((l) => l.id === c.levelId) ?? { nameEn: '', namePl: '' }, lang)}
                >
                  <span className="class-dot" style={{ background: c.color }} /> {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button className="primary" disabled={!topic.topicId || !levelId} onClick={() => open()}>
          {t('lesson.open')}
        </button>
      </div>

      {recentOk.length > 0 && (
        <div className="lesson-recent-box">
          <div className="lesson-recent-head">
            <h2>{t('lesson.recent')}</h2>
            <span className="muted-s">{t('lesson.recent.help')}</span>
          </div>
          <div className="lesson-recent">
            {recentOk.map((k) => (
              <div key={k.topicId + k.levelId} className="lesson-card">
                <button className="lesson-card-open" onClick={() => goLesson(k)}>
                  <b>{nameOf(topics.find((x) => x.id === k.topicId)!, lang)}</b>
                  <span>
                    {nameOf(levels.find((l) => l.id === k.levelId)!, lang)} · {t('lesson.notesCount', { n: count(k) })}
                  </span>
                </button>
                <button
                  className="lesson-card-x"
                  title={t('lesson.recent.remove')}
                  onClick={() => useUI.setState({ recentLessons: recent.filter((r) => r !== k) })}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- otwarta lekcja ----------

function LessonView({ lesson, notes, classes, topics, levels }: Data & { lesson: LessonKey }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const topic = topics.find((x) => x.id === lesson.topicId)!;
  const level = levels.find((l) => l.id === lesson.levelId)!;

  const onTopic = notes.filter((n) => n.topicId === topic.id);
  const mine = onTopic.filter((n) => n.levelId === level.id).sort((a, b) => b.createdAt - a.createdAt);
  // ten sam temat, inne Years: najbliższe najpierw, bez Year na końcu
  const dist = (n: NoteMeta) => {
    const l = levels.find((x) => x.id === n.levelId);
    return l ? Math.abs(l.sortOrder - level.sortOrder) : 1e9;
  };
  const other = onTopic.filter((n) => n.levelId !== level.id).sort((a, b) => dist(a) - dist(b) || b.createdAt - a.createdAt);

  const newNote = () => {
    // klasa na start: ostatnio używana, jeśli ma ten Year; inaczej pierwsza klasa z tym Year
    const last = classes.find((c) => c.id === useUI.getState().lastClassId);
    const cls = last?.levelId === level.id ? last : (classes.find((c) => c.levelId === level.id) ?? last);
    useUI.setState({ newNote: { open: true, topicId: topic.id, classId: cls ? cls.id : null } });
  };

  const area = AREAS.find((a) => a.id === topic.area);
  const related = topics.filter((x) => !x.hidden && x.id !== topic.id && (topic.relatedIds.includes(x.id) || x.area === topic.area));
  const countAt = (topicId: string) => notes.filter((n) => n.topicId === topicId && n.levelId === level.id).length;

  return (
    <div className="page-inner lesson">
      <div className="lesson-head">
        <div className="lesson-title">
          <TopicPicker
            className="lesson-topic"
            value={{ topicId: topic.id, text: topic.nameEn }}
            onChange={(v) => v.topicId && v.topicId !== topic.id && goLesson({ topicId: v.topicId, levelId: level.id })}
          />
          <select value={level.id} onChange={(e) => goLesson({ topicId: topic.id, levelId: e.target.value })} title={t('lesson.year')}>
            {levels.filter((l) => !l.hidden || l.id === level.id).map((l) => (
              <option key={l.id} value={l.id}>
                {nameOf(l, lang)}
              </option>
            ))}
          </select>
          <button className="link-btn" onClick={() => goLesson(null)}>
            {t('lesson.recentLink')}
          </button>
        </div>
        <button className="primary" onClick={newNote}>
          + {t('lesson.newNote')}
        </button>
      </div>

      <LessonGames topicId={topic.id} levelId={level.id} relatedIds={topic.relatedIds} />

      <section className="lesson-sec">
        <h2>📝 {t('lesson.myNotes')}</h2>
        {mine.length ? (
          <div className="tidy-list">
            {mine.map((n) => (
              <NoteRow key={n.id} n={n} classes={classes} levels={levels} level={level} />
            ))}
          </div>
        ) : (
          <div className="lesson-empty">
            <span className="muted">{t('lesson.myNotes.empty')}</span>
            <button className="primary small" onClick={newNote}>
              + {t('lesson.newNote')}
            </button>
          </div>
        )}
      </section>

      {other.length > 0 && (
        <section className="lesson-sec">
          <h3>{t('lesson.otherYears')}</h3>
          <div className="tidy-list">
            {other.map((n) => (
              <NoteRow key={n.id} n={n} classes={classes} levels={levels} level={level} showYear />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <details className="lesson-related">
          <summary>{t('lesson.related', { area: area ? area[lang] : '' })}</summary>
          <div className="chips small">
            {related.map((x) => {
              const c = countAt(x.id);
              return (
                <button key={x.id} className="chip" onClick={() => goLesson({ topicId: x.id, levelId: level.id })}>
                  {nameOf(x, lang)}
                  {c > 0 && <span className="lesson-count">{c}</span>}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

function NoteRow({ n, classes, levels, level, showYear }: { n: NoteMeta; classes: ClassGroup[]; levels: Level[]; level: Level; showYear?: boolean }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const cls = classes.find((c) => c.id === n.classId);
  const yr = levels.find((l) => l.id === n.levelId);
  // np. "7B, 2025/26" (+ Year, gdy inny niż lekcja)
  const label = [showYear ? (yr ? nameOf(yr, lang) : t('lesson.noYear')) : null, cls?.name ?? t('lesson.unsorted'), n.schoolYear]
    .filter(Boolean)
    .join(', ');

  const open = async () => {
    await openNote(n.id);
    goTab('notes');
  };
  const copy = (e: React.MouseEvent) => {
    e.stopPropagation();
    // klasy z Year tej lekcji najpierw
    const sorted = [...classes.filter((c) => c.levelId === level.id), ...classes.filter((c) => c.levelId !== level.id)];
    openMenu(e, [
      { label: t('lesson.copyFor'), header: true },
      ...sorted.map((c) => ({ label: c.name, swatch: c.color, onClick: () => void copyNoteAsNew(n.id, c.id) })),
      { label: t('lesson.unsorted'), onClick: () => void copyNoteAsNew(n.id, null) },
    ]);
  };

  return (
    <div className="tidy-row lesson-note" onClick={open}>
      <span className="tidy-what">
        <span>{kindInfo(n.kind).icon}</span>
        <b>{n.title}</b>
        <span className="muted-s">
          {cls && <span className="class-dot" style={{ background: cls.color }} />} {label}
        </span>
      </span>
      <span className="muted-s">{shortDate(n.createdAt)}</span>
      <button className="link-btn" onClick={copy} title={t('lesson.copy.help')}>
        {t('lesson.copy')}
      </button>
    </div>
  );
}
