import { useState } from 'react';
import { Check, Download, FileCode2, Image as ImageIcon, LoaderCircle, Lock, X } from 'lucide-react';
import { useSceneChat } from '../state/store';
import { buildExportFileName, exportHtml, exportPng } from '../lib/export';
import { SIMULATION_LABEL, SIMULATION_LONG } from '../types';
import { SimBadge } from './ui';

interface ExportDialogProps {
  onClose: () => void;
  onToast: (message: string) => void;
}

export const ExportDialog = ({ onClose, onToast }: ExportDialogProps) => {
  const { state, activeConversation, activeMessages } = useSceneChat();
  const [format, setFormat] = useState<'png' | 'html'>('png');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const runExport = async () => {
    setBusy(true);
    try {
      const input = {
        conversation: activeConversation,
        messages: activeMessages,
        characters: state.characters,
        prefs: state.prefs,
      };
      if (format === 'html') {
        exportHtml(input);
        setDone(true);
        onToast('Export HTML prêt — filigrane fictif verrouillé.');
      } else {
        await exportPng(input);
        setDone(true);
        onToast('Export PNG prêt — filigrane fictif inclus dans l’image.');
      }
    } catch {
      onToast('L’export a échoué. Réessayez avec un autre format.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal export-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <span className="modal-eyebrow">Livrable de production</span>
            <h2 id="export-title">Exporter la scène</h2>
          </div>
          <button className="icon-btn" aria-label="Fermer l’export" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="export-preview">
          <span className="export-preview-badge">{SIMULATION_LABEL}</span>
          <span className="export-preview-project">{activeConversation.project}</span>
          <strong>{activeConversation.title}</strong>
          <span className="export-preview-scene">{activeConversation.scene}</span>
          <div className="export-preview-bubbles" aria-hidden="true">
            <span className="ex-bubble in">On garde le plan large ?</span>
            <span className="ex-bubble out">Jusqu’au signal sonore, pas avant.</span>
            <span className="ex-bubble in short">Parfait.</span>
          </div>
          <span className="export-preview-watermark">{SIMULATION_LONG}</span>
        </div>

        <div className="export-formats" role="radiogroup" aria-label="Format d’export">
          <button
            role="radio"
            aria-checked={format === 'png'}
            className={`format-card ${format === 'png' ? 'is-active' : ''}`}
            onClick={() => {
              setFormat('png');
              setDone(false);
            }}
          >
            <ImageIcon size={20} />
            <strong>Image PNG</strong>
            <small>Haute définition 2× · idéal pour un moodboard</small>
            {format === 'png' ? <Check size={15} className="format-check" /> : null}
          </button>
          <button
            role="radio"
            aria-checked={format === 'html'}
            className={`format-card ${format === 'html' ? 'is-active' : ''}`}
            onClick={() => {
              setFormat('html');
              setDone(false);
            }}
          >
            <FileCode2 size={20} />
            <strong>Page HTML</strong>
            <small>Document autonome · filigrane fixe à l’écran et à l’impression</small>
            {format === 'html' ? <Check size={15} className="format-check" /> : null}
          </button>
        </div>

        <div className="export-lock">
          <Lock size={14} />
          <span>
            <strong>Filigrane verrouillé.</strong> « {SIMULATION_LABEL} » est incrusté dans le fichier exporté et ne peut
            être ni retiré ni rogné.
          </span>
        </div>

        <footer className="modal-foot">
          <span className="export-filename">
            {buildExportFileName(activeConversation, format)}
          </span>
          <div className="modal-actions">
            <button className="btn ghost" onClick={onClose}>
              Annuler
            </button>
            <button className="btn primary" onClick={runExport} disabled={busy}>
              {busy ? <LoaderCircle size={15} className="spin" /> : done ? <Check size={15} /> : <Download size={15} />}
              {busy ? 'Préparation…' : done ? 'Exporter à nouveau' : `Exporter en ${format.toUpperCase()}`}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

interface NewSceneDialogProps {
  onClose: () => void;
  onToast: (message: string) => void;
}

export const NewSceneDialog = ({ onClose, onToast }: NewSceneDialogProps) => {
  const { state, dispatch } = useSceneChat();
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('Nouveau projet');
  const [scene, setScene] = useState('Scène 01 · À définir');
  const [contactName, setContactName] = useState('');
  const [initials, setInitials] = useState('');
  const [hue, setHue] = useState(146);
  const [error, setError] = useState('');
  const me = state.characters.find((character) => character.role === 'me') ?? state.characters[0];

  const previewCharacter = {
    id: 'preview',
    name: contactName || 'Personnage',
    role: 'contact' as const,
    initials: initials || contactName.slice(0, 2).toUpperCase() || 'XX',
    hue,
    hue2: (hue + 30) % 360,
  };

  const create = () => {
    if (!title.trim()) {
      setError('Donnez un titre à la scène.');
      return;
    }
    if (!contactName.trim()) {
      setError('Nommez le personnage avec qui la conversation se déroule.');
      return;
    }
    const stamp = Date.now();
    const characterId = `contact_${stamp.toString(36)}`;
    const conversationId = `scene_${stamp.toString(36)}`;
    dispatch({
      type: 'conversation/create',
      conversation: {
        id: conversationId,
        title: title.trim(),
        project: project.trim() || 'Nouveau projet',
        scene: scene.trim() || 'Scène 01 · À définir',
        participants: [me?.id ?? 'camille', characterId],
        updatedAt: stamp,
      },
      character: {
        id: characterId,
        name: contactName.trim(),
        role: 'contact',
        initials: (initials || contactName.trim().slice(0, 2)).toUpperCase(),
        hue,
        hue2: (hue + 34) % 360,
        note: 'Personnage créé pour la scène',
      },
      greeting: {
        id: `msg_${stamp.toString(36)}`,
        conversationId,
        authorId: characterId,
        kind: 'text',
        text: 'La scène est ouverte. On commence quand tu veux.',
        reactions: [],
        at: stamp,
        status: 'read',
      },
    });
    onToast(`Scène « ${title.trim()} » créée — simulation fictive.`);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal new-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-scene-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <span className="modal-eyebrow">Nouvelle simulation</span>
            <h2 id="new-scene-title">Ouvrir une scène</h2>
          </div>
          <button className="icon-btn" aria-label="Fermer la création de scène" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="new-scene-body">
          <div className="new-scene-form">
            <label className="field">
              <span>Titre de la scène</span>
              <input
                autoFocus
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError('');
                }}
                placeholder="Le Dernier Métro"
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Projet</span>
                <input value={project} onChange={(event) => setProject(event.target.value)} />
              </label>
              <label className="field">
                <span>Slug de scène</span>
                <input value={scene} onChange={(event) => setScene(event.target.value)} />
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Personnage fictif</span>
                <input
                  value={contactName}
                  onChange={(event) => {
                    setContactName(event.target.value);
                    setError('');
                  }}
                  placeholder="Noah"
                />
              </label>
              <label className="field initials-field">
                <span>Initiales</span>
                <input
                  value={initials}
                  maxLength={2}
                  onChange={(event) => setInitials(event.target.value.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase())}
                  placeholder="NO"
                />
              </label>
            </div>
            <label className="range-field">
              <span>
                Teinte de l’avatar <b>{hue}°</b>
              </span>
              <input type="range" min="0" max="360" value={hue} onChange={(event) => setHue(Number(event.target.value))} />
            </label>
            {error ? <p className="form-error">{error}</p> : null}
          </div>

          <div className="new-scene-aside">
            <span className="aside-label">Aperçu du casting</span>
            <div className="new-avatar-preview" style={{ ['--hue' as string]: hue }}>
              <span
                className="preview-avatar"
                style={{ background: `linear-gradient(145deg, hsl(${hue} 58% 58%), hsl(${(hue + 34) % 360} 52% 36%))` }}
              >
                {previewCharacter.initials}
              </span>
              <strong>{previewCharacter.name}</strong>
              <small>Personnage fictif · {project}</small>
            </div>
            <div className="new-scene-lock">
              <SimBadge compact />
              <p>La scène restera identifiée comme fictive dans l’interface et dans chaque export.</p>
            </div>
          </div>
        </div>

        <footer className="modal-foot">
          <span className="modal-note">Création locale · aucune donnée envoyée</span>
          <div className="modal-actions">
            <button className="btn ghost" onClick={onClose}>
              Annuler
            </button>
            <button className="btn primary" onClick={create}>
              Ouvrir la scène
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export const Toast = ({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) => (
  <div className="toast" role="status" aria-live="polite">
    <span className="toast-dot" />
    <span>{message}</span>
    <button aria-label="Fermer la notification" onClick={onClose}>
      <X size={14} />
    </button>
  </div>
);
