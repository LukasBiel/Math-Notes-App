/** Sekcja Games w trybie lekcji: gry pasujące do tematu i Year (najpierw dokładnie, potem sąsiedni Year i tematy pokrewne). */
import { gameTitle, suggestGames, zipUrl, downloadsFor, type GameSuggestion } from '../data/games';
import { useT } from '../i18n';
import { playGame, useGameCatalog, VariantFacts } from './GamesPage';
import { goGame } from './nav';
import { useUI } from './store';

export function LessonGames({ topicId, levelId, relatedIds }: { topicId: string; levelId: string; relatedIds: string[] }) {
  const t = useT();
  const { games, loaded, signedIn } = useGameCatalog();
  const list = loaded ? suggestGames(games, topicId, levelId, relatedIds) : [];

  return (
    <section className="lesson-sec">
      <div className="lesson-sec-head">
        <h2>🎲 {t('lesson.games')}</h2>
        {signedIn && (
          <button className="link-btn" onClick={() => goGame(null)}>
            {t('lesson.games.browse')} →
          </button>
        )}
      </div>
      {!signedIn ? (
        <p className="muted">{t('lesson.games.signIn')}</p>
      ) : !loaded ? (
        <p className="muted">{t('games.loading')}</p>
      ) : list.length ? (
        <div className="lesson-games">
          {list.map((s) => (
            <GameCard key={s.game.id} s={s} />
          ))}
        </div>
      ) : (
        <p className="muted">{t('lesson.games.none')}</p>
      )}
    </section>
  );
}

function GameCard({ s }: { s: GameSuggestion }) {
  const t = useT();
  const lang = useUI((x) => x.lang);
  const { game: g, variant: v } = s;
  const files = downloadsFor(g, v.id).filter((f) => f.canAccess);
  return (
    <div className="lesson-game">
      <div className="lesson-game-head">
        <b>{gameTitle(g, lang)}</b>
        {v.name && <span className="muted-s">{v.name}</span>}
        {s.group > 0 && <span className="badge gray">{t(s.group === 1 ? 'lesson.games.near' : 'lesson.games.related')}</span>}
        {g.status === 'draft' && <span className="badge amber">{t('games.draft')}</span>}
      </div>
      <VariantFacts v={v} />
      <div className="lesson-game-actions">
        {g.playUrl && v.canAccess && (
          <button className="primary small" onClick={() => playGame(g, lang)}>
            ▶ {t('games.play')}
          </button>
        )}
        {files.length > 0 && (
          <a className="button small" href={zipUrl(g, v.id)} download>
            ⬇ {t('games.zip')}
          </a>
        )}
        <button className="link-btn" onClick={() => goGame(g.slug)}>
          {t('lesson.games.details')}
        </button>
      </div>
    </div>
  );
}
