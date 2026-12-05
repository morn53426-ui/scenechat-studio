import { useState } from 'react';
import {
  Check,
  Clapperboard,
  Download,
  Palette,
  RotateCcw,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import { ACCENTS, DENSITIES, FONTS, WALLPAPERS, type FontId, type WallpaperId } from '../types';
import { useSceneChat } from '../state/store';
import { initialState } from '../data/seed';
import { sanitizeInitials } from '../lib/format';
import { Avatar, SimBadge } from './ui';

export type InspectorTab = 'scene' | 'look' | 'cast';

interface InspectorProps {
  tab: InspectorTab;
  onTab: (tab: InspectorTab) => void;
  onClose: () => void;
  onOpenExport: () => void;
  onReset: () => void;
}

export const Inspector = ({ tab, onTab, onClose, onOpenExport, onReset }: InspectorProps) => {
  const { state, dispatch, activeConversation } = useSceneChat();
  const [previewMood, setPreviewMood] = useState<'receive' | 'send'>('receive');
  const people = activeConversation.participants
    .map((id) => state.characters.find((character) => character.id === id))
    .filter((character): character is NonNullable<typeof character> => Boolean(character));

  return (
    <aside className="inspector" aria-label="Direction artistique">
      <header className="inspector-head">
        <div>
          <span className="inspector-eyebrow">
            <Sparkles size={12} /> Direction artistique
          </span>
          <h2>Atelier de scène</h2>
        </div>
        <button className="icon-btn" aria-label="Fermer la direction artistique" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      <div className="inspector-tabs" role="tablist" aria-label="Réglages de la scène">
        <button role="tab" aria-selected={tab === 'scene'} className={tab === 'scene' ? 'is-active' : ''} onClick={() => onTab('scene')}>
          <Clapperboard size={14} /> Scène
        </button>
        <button role="tab" aria-selected={tab === 'look'} className={tab === 'look' ? 'is-active' : ''} onClick={() => onTab('look')}>
          <Palette size={14} /> Apparence
        </button>
        <button role="tab" aria-selected={tab === 'cast'} className={tab === 'cast' ? 'is-active' : ''} onClick={() => onTab('cast')}>
          <UsersRound size={14} /> Casting
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'scene' ? (
          <>
            <section className="panel-section">
              <div className="panel-title">
                <h3>Identité de la scène</h3>
                <span>modifiable</span>
              </div>
              <label className="field">
                <span>Titre de la conversation</span>
                <input
                  value={activeConversation.title}
                  onChange={(event) =>
                    dispatch({ type: 'conversation/update', id: activeConversation.id, patch: { title: event.target.value } })
                  }
                />
              </label>
              <label className="field">
                <span>Projet</span>
                <input
                  value={activeConversation.project}
                  onChange={(event) =>
                    dispatch({ type: 'conversation/update', id: activeConversation.id, patch: { project: event.target.value } })
                  }
                />
              </label>
              <label className="field">
                <span>Slug de scène</span>
                <input
                  value={activeConversation.scene}
                  onChange={(event) =>
                    dispatch({ type: 'conversation/update', id: activeConversation.id, patch: { scene: event.target.value } })
                  }
                />
              </label>
              <div className="scene-mini">
                <span>
                  <Clapperboard size={12} /> SCÈNE
                </span>
                <strong>{activeConversation.title}</strong>
                <small>{activeConversation.project}</small>
              </div>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Simulation</h3>
              </div>
              <label className="switch-row">
                <span>
                  <strong>Réponse automatique</strong>
                  <small>Le personnage répond après un envoi, en mode fictif.</small>
                </span>
                <input
                  type="checkbox"
                  className="switch"
                  checked={state.prefs.autoReply}
                  onChange={(event) => dispatch({ type: 'prefs/patch', patch: { autoReply: event.target.checked } })}
                />
              </label>
              <label className="switch-row">
                <span>
                  <strong>Horodatages</strong>
                  <small>Afficher l’heure sur chaque message.</small>
                </span>
                <input
                  type="checkbox"
                  className="switch"
                  checked={state.prefs.showTimestamps}
                  onChange={(event) => dispatch({ type: 'prefs/patch', patch: { showTimestamps: event.target.checked } })}
                />
              </label>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Intégrité de la maquette</h3>
                <SimBadge compact />
              </div>
              <p className="panel-copy">
                Chaque aperçu et export conserve le filigrane « SIMULATION FICTIVE ». Les logos officiels ne sont jamais
                utilisés.
              </p>
              <button className="panel-link danger" onClick={onReset}>
                <RotateCcw size={14} /> Réinitialiser la démo
              </button>
            </section>
          </>
        ) : null}

        {tab === 'look' ? (
          <>
            <section className="panel-section">
              <div className="panel-title">
                <h3>Thème graphique</h3>
                <span>{state.prefs.theme === 'cinema' ? 'Cinéma' : 'Papier'}</span>
              </div>
              <div className="theme-cards">
                <button
                  className={`theme-card cinema ${state.prefs.theme === 'cinema' ? 'is-active' : ''}`}
                  onClick={() => dispatch({ type: 'prefs/patch', patch: { theme: 'cinema' } })}
                >
                  <span className="theme-thumb" />
                  <strong>Cinéma</strong>
                  <small>Nuit de plateau</small>
                  {state.prefs.theme === 'cinema' ? <Check size={13} /> : null}
                </button>
                <button
                  className={`theme-card papier ${state.prefs.theme === 'papier' ? 'is-active' : ''}`}
                  onClick={() => dispatch({ type: 'prefs/patch', patch: { theme: 'papier' } })}
                >
                  <span className="theme-thumb" />
                  <strong>Papier</strong>
                  <small>Scénario imprimé</small>
                  {state.prefs.theme === 'papier' ? <Check size={13} /> : null}
                </button>
              </div>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Accent</h3>
                <span>{ACCENTS.find((accent) => accent.id === state.prefs.accent)?.label}</span>
              </div>
              <div className="swatch-row" role="radiogroup" aria-label="Couleur d’accent">
                {ACCENTS.map((accent) => (
                  <button
                    key={accent.id}
                    role="radio"
                    aria-checked={state.prefs.accent === accent.id}
                    aria-label={accent.label}
                    title={accent.label}
                    className={`swatch ${state.prefs.accent === accent.id ? 'is-active' : ''}`}
                    style={{ background: accent.swatch }}
                    onClick={() => dispatch({ type: 'prefs/patch', patch: { accent: accent.id } })}
                  >
                    {state.prefs.accent === accent.id ? <Check size={12} /> : null}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Fond de conversation</h3>
              </div>
              <div className="wallpaper-grid">
                {WALLPAPERS.map((wallpaper) => (
                  <button
                    key={wallpaper.id}
                    className={`wallpaper-thumb ${state.prefs.wallpaper === wallpaper.id ? 'is-active' : ''}`}
                    data-thumb={wallpaper.id satisfies WallpaperId}
                    aria-pressed={state.prefs.wallpaper === wallpaper.id}
                    onClick={() => dispatch({ type: 'prefs/patch', patch: { wallpaper: wallpaper.id } })}
                  >
                    <span className="wallpaper-art" />
                    <span>{wallpaper.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Typographie</h3>
              </div>
              <div className="font-list">
                {FONTS.map((font) => (
                  <button
                    key={font.id}
                    className={`font-btn font-${font.id} ${state.prefs.font === font.id ? 'is-active' : ''}`}
                    onClick={() => dispatch({ type: 'prefs/patch', patch: { font: font.id satisfies FontId } })}
                  >
                    <span>Aa</span>
                    <span>
                      <strong>{font.label}</strong>
                      <small>{font.hint}</small>
                    </span>
                    {state.prefs.font === font.id ? <Check size={13} /> : null}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Densité & bulles</h3>
                <span>confort</span>
              </div>
              <div className="segmented">
                {DENSITIES.map((density) => (
                  <button
                    key={density.id}
                    className={state.prefs.density === density.id ? 'is-active' : ''}
                    onClick={() => dispatch({ type: 'prefs/patch', patch: { density: density.id } })}
                  >
                    {density.label}
                  </button>
                ))}
              </div>
              <label className="range-field">
                <span>
                  Taille du texte <b>{Math.round(state.prefs.bubbleScale * 100)} %</b>
                </span>
                <input
                  type="range"
                  min="0.9"
                  max="1.15"
                  step="0.01"
                  value={state.prefs.bubbleScale}
                  onChange={(event) => dispatch({ type: 'prefs/patch', patch: { bubbleScale: Number(event.target.value) } })}
                />
              </label>
              <label className="range-field">
                <span>
                  Rayon des bulles <b>{state.prefs.radius} px</b>
                </span>
                <input
                  type="range"
                  min="10"
                  max="26"
                  step="1"
                  value={state.prefs.radius}
                  onChange={(event) => dispatch({ type: 'prefs/patch', patch: { radius: Number(event.target.value) } })}
                />
              </label>
            </section>

            <section className="panel-section">
              <div className="panel-title">
                <h3>Aperçu</h3>
                <div className="preview-toggle">
                  <button className={previewMood === 'receive' ? 'is-active' : ''} onClick={() => setPreviewMood('receive')}>
                    Reçu
                  </button>
                  <button className={previewMood === 'send' ? 'is-active' : ''} onClick={() => setPreviewMood('send')}>
                    Envoyé
                  </button>
                </div>
              </div>
              <div className={`bubble-preview ${previewMood === 'send' ? 'out' : 'in'}`}>
                {previewMood === 'receive' ? (
                  <span className="preview-author">
                    {people.find((character) => character.role === 'contact')?.name ?? 'Personnage'}
                  </span>
                ) : null}
                <p>
                  {previewMood === 'receive'
                    ? 'Le silence avant ta réplique est trop beau pour être coupé.'
                    : 'On garde le plan large. Le travelling démarre sur le signal.'}
                </p>
                <small>09:41 · {previewMood === 'send' ? 'Lu' : 'reçu'}</small>
              </div>
              <button
                className="panel-link"
                onClick={() =>
                  dispatch({
                    type: 'prefs/patch',
                    patch: {
                      ...initialState.prefs,
                      showInspector: state.prefs.showInspector,
                      autoReply: state.prefs.autoReply,
                    },
                  })
                }
              >
                <RotateCcw size={14} /> Réinitialiser l’apparence
              </button>
            </section>
          </>
        ) : null}

        {tab === 'cast' ? (
          <>
            <section className="panel-section">
              <div className="panel-title">
                <h3>Casting fictif</h3>
                <span>{people.length} personnages</span>
              </div>
              <p className="panel-copy">
                Noms, initiales et dégradés d’avatar sont modifiables. Aucun visage réel n’est utilisé.
              </p>
              <div className="cast-list">
                {people.map((character) => (
                  <article className="cast-card" key={character.id}>
                    <div className="cast-card-head">
                      <Avatar character={character} size={40} />
                      <div>
                        <strong>{character.name}</strong>
                        <small>{character.role === 'me' ? 'Votre personnage' : (character.note ?? 'Personnage')}</small>
                      </div>
                      <span className="cast-tag">{character.role === 'me' ? 'MOI' : 'FICTIF'}</span>
                    </div>
                    <div className="cast-fields">
                      <label className="field compact">
                        <span>Nom</span>
                        <input
                          value={character.name}
                          onChange={(event) =>
                            dispatch({ type: 'character/update', id: character.id, patch: { name: event.target.value } })
                          }
                        />
                      </label>
                      <label className="field compact initials">
                        <span>Initiales</span>
                        <input
                          value={character.initials}
                          maxLength={2}
                          onChange={(event) =>
                            dispatch({
                              type: 'character/update',
                              id: character.id,
                              patch: { initials: sanitizeInitials(event.target.value) },
                            })
                          }
                        />
                      </label>
                    </div>
                    <div className="hue-fields">
                      <label className="range-field">
                        <span>
                          Teinte A <b>{character.hue}°</b>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="360"
                          value={character.hue}
                          onChange={(event) =>
                            dispatch({ type: 'character/update', id: character.id, patch: { hue: Number(event.target.value) } })
                          }
                        />
                      </label>
                      <label className="range-field">
                        <span>
                          Teinte B <b>{character.hue2}°</b>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="360"
                          value={character.hue2}
                          onChange={(event) =>
                            dispatch({ type: 'character/update', id: character.id, patch: { hue2: Number(event.target.value) } })
                          }
                        />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <section className="panel-section">
              <div className="panel-title">
                <h3>Direction</h3>
              </div>
              <p className="panel-copy">
                Le casting complet se retrouve dans la scène active. Créez une nouvelle scène pour ajouter un personnage.
              </p>
            </section>
          </>
        ) : null}
      </div>

      <footer className="inspector-foot">
        <button className="export-btn wide" onClick={onOpenExport}>
          <Download size={15} /> Exporter la scène
        </button>
        <p>
          <SimBadge compact /> Filigrane verrouillé dans les exports.
        </p>
      </footer>
    </aside>
  );
};
