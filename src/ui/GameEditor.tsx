/**
 * Panel gier (tylko admin): opis, warianty, pliki przeciągane z dysku, lista gotowości i dziennik testów.
 * Każda zmiana zapisuje się od razu (pole: po wyjściu z niego).
 */
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { nameOf, useLevels, useTopics } from '../data/catalog';
import { db } from '../data/db';
import {
  addTest, addVariant, deleteGame, deleteGameFile, deleteTest, deleteVariant, FILE_ROLES, GROUP_SIZES, loadTests, NOISES, readiness,
  updateGame, updateGameFile, updateVariant, uploadGameFile, type Game, type GameTest, type GameVariant, type Noise,
} from '../data/games';
import { showToast, sortClasses } from '../data/notes';
import { useT, type TKey } from '../i18n';
import { useUI } from './store';
import { TopicPicker } from './TopicPicker';

/** Błąd z serwera jako komunikat na dole ekranu (zamiast cichej porażki). */
const safe = (p: Promise<unknown>) => p.catch((e: Error) => showToast(e.message));

/** Pole tekstowe zapisywane po wyjściu z niego (Enter też). */
function Field({ value, onSave, multiline, placeholder, type = 'text' }: {
  value: string; onSave: (v: string) => void; multiline?: boolean; placeholder?: string; type?: string;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const save = () => v !== value && onSave(v);
  return multiline ? (
    <textarea value={v} placeholder={placeholder} rows={3} onChange={(e) => setV(e.target.value)} onBlur={save} />
  ) : (
    <input
      type={type}
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  );
}

export function GameEditor({ game: g, onDeleted }: { game: Game; onDeleted: () => void }) {
  const t = useT();
  const save = (patch: Parameters<typeof updateGame>[1]) => void safe(updateGame(g.id, patch));
  const checks = readiness(g);
  const missing = checks.filter((c) => c.required && !c.ok).length;

  return (
    <div className="game-editor">
      <section className="ed-card">
        <div className="ed-grid">
          <label>{t('games.ed.titleEn')}</label>
          <Field value={g.titleEn} onSave={(v) => save({ titleEn: v })} />
          <label>{t('games.ed.titlePl')}</label>
          <Field value={g.titlePl} onSave={(v) => save({ titlePl: v })} />
          <label>{t('games.ed.summaryEn')}</label>
          <Field multiline value={g.summaryEn} onSave={(v) => save({ summaryEn: v })} />
          <label>{t('games.ed.summaryPl')}</label>
          <Field multiline value={g.summaryPl} onSave={(v) => save({ summaryPl: v })} />
          <label>{t('games.ed.video')}</label>
          <Field value={g.videoUrl ?? ''} placeholder="https://youtu.be/…" onSave={(v) => save({ videoUrl: v })} />
          <label>{t('games.ed.language')}</label>
          <select value={g.language} onChange={(e) => save({ language: e.target.value })}>
            <option value="en">English</option>
            <option value="pl">Polski</option>
            <option value="en,pl">English + Polski</option>
          </select>
          {g.kind === 'print' && (
            <>
              <label>{t('games.ed.link')}</label>
              <span className="ed-slug">
                /games/
                <Field value={g.slug} onSave={(v) => save({ slug: v })} />
              </span>
            </>
          )}
        </div>
      </section>

      <section className="ed-card">
        <h2>{t('games.ed.status')}</h2>
        <div className="chips">
          {(['draft', 'ready'] as const).map((s) => (
            <button key={s} className={'chip' + (g.status === s ? ' active' : '')} onClick={() => save({ status: s })}>
              {t(s === 'draft' ? 'games.draft' : 'games.ready')}
            </button>
          ))}
        </div>
        <label className="ed-check">
          <input type="checkbox" checked={g.published} onChange={(e) => save({ published: e.target.checked })} />
          {t('games.ed.published')}
        </label>
        {g.kind === 'print' && (
          <div className="ready-list">
            <p className="muted-s">{missing ? t('games.ed.missing', { n: missing }) : '✅ ' + t('games.ed.allReady')}</p>
            {checks.map((c) => (
              <span key={c.key} className={'ready-item' + (c.ok ? ' ok' : '') + (c.required ? '' : ' optional')}>
                {c.ok ? '✓' : '○'} {t(('games.check.' + c.key) as TKey)}
                {!c.required && <i> ({t('games.optional')})</i>}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="ed-card">
        <div className="ed-head">
          <h2>{t('games.ed.variants')}</h2>
          <button className="small" onClick={() => void safe(addVariant(g.id, g.variants[g.variants.length - 1]?.id))}>
            + {t('games.ed.addVariant')}
          </button>
        </div>
        <p className="muted-s">{t('games.ed.variantsHelp')}</p>
        {g.variants.map((v) => (
          <VariantEditor key={v.id} v={v} canDelete={g.variants.length > 1} />
        ))}
      </section>

      <FilesEditor g={g} />

      <TestLog g={g} />

      {g.kind === 'print' ? (
        <button
          className="danger-btn"
          onClick={() => {
            if (confirm(t('games.ed.deleteConfirm'))) void safe(deleteGame(g.id).then(onDeleted));
          }}
        >
          {t('games.ed.delete')}
        </button>
      ) : (
        <p className="muted-s">{t('games.ed.onlineNote')}</p>
      )}
    </div>
  );
}

// ---------- wariant ----------

function VariantEditor({ v, canDelete }: { v: GameVariant; canDelete: boolean }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const levels = useLevels().filter((l) => !l.hidden || v.levelIds.includes(l.id));
  const topics = useTopics();
  const save = (patch: Parameters<typeof updateVariant>[1]) => void safe(updateVariant(v.id, patch));
  const toggleLevel = (id: string) =>
    save({ levelIds: v.levelIds.includes(id) ? v.levelIds.filter((x) => x !== id) : [...v.levelIds, id] });

  return (
    <div className="variant-ed">
      <div className="variant-ed-row">
        <Field value={v.name} placeholder={t('games.ed.variantName')} onSave={(name) => save({ name })} />
        <select value={v.access} onChange={(e) => save({ access: e.target.value as 'free' | 'pro' })} title={t('games.ed.access')}>
          <option value="pro">Pro</option>
          <option value="free">Free</option>
        </select>
        {canDelete && (
          <button
            className="link-btn danger"
            title={t('games.ed.deleteVariant')}
            onClick={() => confirm(t('games.ed.deleteVariantConfirm')) && void safe(deleteVariant(v.id))}
          >
            ×
          </button>
        )}
      </div>
      <div className="chips small">
        {levels.map((l) => (
          <button key={l.id} className={'chip' + (v.levelIds.includes(l.id) ? ' active' : '')} onClick={() => toggleLevel(l.id)}>
            {nameOf(l, lang)}
          </button>
        ))}
      </div>
      <div className="chips small variant-topics">
        {v.topicIds.map((id) => {
          const tp = topics.find((x) => x.id === id);
          return (
            <span key={id} className="chip active">
              {tp ? nameOf(tp, lang) : id}
              <button className="chip-x" onClick={() => save({ topicIds: v.topicIds.filter((x) => x !== id) })}>
                ×
              </button>
            </span>
          );
        })}
        <TopicPicker
          className="variant-topic-add"
          placeholder={'+ ' + t('games.ed.addTopic')}
          value={{ topicId: null, text: '' }}
          onChange={(x) => x.topicId && !v.topicIds.includes(x.topicId) && save({ topicIds: [...v.topicIds, x.topicId] })}
        />
      </div>
      <div className="variant-ed-row">
        <label>
          ⏱ <Field type="number" value={v.durationMin ? String(v.durationMin) : ''} placeholder="min" onSave={(x) => save({ durationMin: Number(x) || null })} />
        </label>
        <select value={v.groupSize ?? ''} onChange={(e) => save({ groupSize: (e.target.value || null) as GameVariant['groupSize'] })}>
          <option value="">👥 …</option>
          {GROUP_SIZES.map((s) => (
            <option key={s} value={s}>
              👥 {t(('games.group.' + s) as TKey)}
            </option>
          ))}
        </select>
        <select value={v.noise ?? ''} onChange={(e) => save({ noise: (e.target.value || null) as Noise | null })}>
          <option value="">🔉 …</option>
          {NOISES.map((s) => (
            <option key={s} value={s}>
              {t(('games.noise.' + s) as TKey)}
            </option>
          ))}
        </select>
        <Field value={v.difficulty ?? ''} placeholder={t('games.ed.difficulty')} onSave={(difficulty) => save({ difficulty })} />
      </div>
    </div>
  );
}

// ---------- pliki ----------

function FilesEditor({ g }: { g: Game }) {
  const t = useT();
  const [target, setTarget] = useState<string>(''); // '' = cała gra
  const [busy, setBusy] = useState(0);
  const [over, setOver] = useState(false);

  const upload = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      setBusy((b) => b + 1);
      // zły plik nie przerywa wgrywania pozostałych
      await uploadGameFile(g.id, file, { variantId: target || null })
        .catch((e: Error) => showToast(`${file.name}: ${e.message}`))
        .finally(() => setBusy((b) => b - 1));
    }
  };

  const variantLabel = (v: GameVariant, i: number) => v.name || `${t('games.variant')} ${i + 1}`;

  return (
    <section
      className={'ed-card files-ed' + (over ? ' over' : '')}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void upload(e.dataTransfer.files);
      }}
    >
      <div className="ed-head">
        <h2>{t('games.ed.files')}</h2>
        {g.variants.length > 1 && (
          <select value={target} onChange={(e) => setTarget(e.target.value)} title={t('games.ed.uploadTo')}>
            <option value="">{t('games.ed.wholeGame')}</option>
            {g.variants.map((v, i) => (
              <option key={v.id} value={v.id}>
                {variantLabel(v, i)}
              </option>
            ))}
          </select>
        )}
        <label className="button small">
          {t('games.ed.choose')}
          <input type="file" multiple hidden onChange={(e) => e.target.files && void upload(e.target.files).then(() => (e.target.value = ''))} />
        </label>
      </div>
      <p className="muted-s">
        {t('games.ed.dropHelp')} <b>{t('games.ed.noStudents')}</b>
      </p>
      {busy > 0 && <p className="muted-s">{t('games.ed.uploading', { n: busy })}</p>}
      <div className="tidy-list">
        {g.files.map((f) => (
          <div key={f.id} className={'tidy-row file-ed' + (f.role === 'key' ? ' key' : '')}>
            <span className="game-file-name" title={f.name}>
              {f.name}
            </span>
            <span className="file-ed-selects">
              <select value={f.role} onChange={(e) => void safe(updateGameFile(f.id, { role: e.target.value as typeof f.role }))}>
                {FILE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(('games.role.' + r) as TKey)}
                  </option>
                ))}
              </select>
              <select value={f.lang ?? ''} onChange={(e) => void safe(updateGameFile(f.id, { lang: (e.target.value || null) as typeof f.lang }))}>
                <option value="">EN/PL</option>
                <option value="en">EN</option>
                <option value="pl">PL</option>
              </select>
              {g.variants.length > 1 && (
                <select value={f.variantId ?? ''} onChange={(e) => void safe(updateGameFile(f.id, { variantId: e.target.value || null }))}>
                  <option value="">{t('games.ed.wholeGame')}</option>
                  {g.variants.map((v, i) => (
                    <option key={v.id} value={v.id}>
                      {variantLabel(v, i)}
                    </option>
                  ))}
                </select>
              )}
            </span>
            <button className="link-btn danger" title={t('games.ed.deleteFile')} onClick={() => void safe(deleteGameFile(f.id))}>
              ×
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------- dziennik testów ----------

const today = () => new Date().toISOString().slice(0, 10);

function TestLog({ g }: { g: Game }) {
  const t = useT();
  const classes = sortClasses(useLiveQuery(() => db.classes.toArray(), []) ?? []);
  const [tests, setTests] = useState<GameTest[] | null>(null);
  const [adding, setAdding] = useState(false);
  const reload = () => void loadTests(g.id).then(setTests).catch(() => setTests([]));
  useEffect(reload, [g.id]);

  const empty = (): Omit<GameTest, 'id'> => ({
    variantId: g.variants.length === 1 ? g.variants[0].id : null, date: today(), className: null, studentsCount: null,
    realDurationMin: null, actualNoise: null, questionsAsked: null, whatBroke: null, fixNext: null, playAgain: null,
  });
  const [form, setForm] = useState(empty);
  const set = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }));
  const num = (s: string) => (s === '' ? null : Math.max(0, Math.round(Number(s))) || 0);

  return (
    <section className="ed-card">
      <div className="ed-head">
        <h2>
          {t('games.tests')} {tests && tests.length > 0 && <span className="tidy-count">{tests.length}</span>}
        </h2>
        {!adding && (
          <button className="small" onClick={() => (setForm(empty()), setAdding(true))}>
            + {t('games.tests.add')}
          </button>
        )}
      </div>
      <p className="muted-s">{t('games.tests.help')}</p>

      {adding && (
        <div className="test-form">
          <label>
            {t('games.tests.date')}
            <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
          </label>
          <label>
            {t('games.tests.class')}
            <select value={form.className ?? ''} onChange={(e) => set({ className: e.target.value || null })}>
              <option value="">—</option>
              {classes.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {g.variants.length > 1 && (
            <label>
              {t('games.variant')}
              <select value={form.variantId ?? ''} onChange={(e) => set({ variantId: e.target.value || null })}>
                <option value="">—</option>
                {g.variants.map((v, i) => (
                  <option key={v.id} value={v.id}>
                    {v.name || `${t('games.variant')} ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {t('games.tests.students')}
            <input type="number" min={0} value={form.studentsCount ?? ''} onChange={(e) => set({ studentsCount: num(e.target.value) })} />
          </label>
          <label>
            {t('games.tests.duration')}
            <input type="number" min={0} value={form.realDurationMin ?? ''} onChange={(e) => set({ realDurationMin: num(e.target.value) })} />
          </label>
          <label>
            {t('games.tests.noise')}
            <select value={form.actualNoise ?? ''} onChange={(e) => set({ actualNoise: (e.target.value || null) as Noise | null })}>
              <option value="">—</option>
              {NOISES.map((s) => (
                <option key={s} value={s}>
                  {t(('games.noise.' + s) as TKey)}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            {t('games.tests.questions')}
            <textarea rows={2} value={form.questionsAsked ?? ''} onChange={(e) => set({ questionsAsked: e.target.value })} />
          </label>
          <label className="wide">
            {t('games.tests.broke')}
            <textarea rows={2} value={form.whatBroke ?? ''} onChange={(e) => set({ whatBroke: e.target.value })} />
          </label>
          <label className="wide">
            {t('games.tests.fix')}
            <textarea rows={2} value={form.fixNext ?? ''} onChange={(e) => set({ fixNext: e.target.value })} />
          </label>
          <div className="wide chips">
            <span>{t('games.tests.again')}</span>
            {[true, false].map((b) => (
              <button key={String(b)} className={'chip' + (form.playAgain === b ? ' active' : '')} onClick={() => set({ playAgain: b })}>
                {t(b ? 'games.yes' : 'games.no')}
              </button>
            ))}
          </div>
          <div className="wide test-form-actions">
            <button onClick={() => setAdding(false)}>{t('games.cancel')}</button>
            <button
              className="primary"
              onClick={() =>
                void safe(
                  addTest(g.id, form).then(() => {
                    setAdding(false);
                    reload();
                  }),
                )
              }
            >
              {t('games.save')}
            </button>
          </div>
        </div>
      )}

      {tests?.map((x) => (
        <div key={x.id} className="test-row">
          <div className="test-row-head">
            <b>{x.date}</b>
            {x.className && <span>{x.className}</span>}
            {x.studentsCount !== null && <span>👥 {x.studentsCount}</span>}
            {x.realDurationMin !== null && <span>⏱ {x.realDurationMin} min</span>}
            {x.actualNoise && <span>{t(('games.noise.' + x.actualNoise) as TKey)}</span>}
            {x.playAgain !== null && <span>{x.playAgain ? '👍' : '👎'}</span>}
            <button
              className="link-btn danger"
              onClick={() => confirm(t('games.tests.deleteConfirm')) && void safe(deleteTest(g.id, x.id).then(reload))}
            >
              ×
            </button>
          </div>
          {x.questionsAsked && <p><i>{t('games.tests.questions')}:</i> {x.questionsAsked}</p>}
          {x.whatBroke && <p><i>{t('games.tests.broke')}:</i> {x.whatBroke}</p>}
          {x.fixNext && <p><i>{t('games.tests.fix')}:</i> {x.fixNext}</p>}
        </div>
      ))}
    </section>
  );
}
