import { useCallback, useEffect, useRef, useState } from 'react';
import { useSceneChat } from './state/store';
import { Rail } from './components/Rail';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { MessageList } from './components/chat/MessageList';
import { Composer } from './components/chat/Composer';
import { Inspector, type InspectorTab } from './components/Inspector';
import { ExportDialog, NewSceneDialog, Toast } from './components/Dialogs';

const isDesktop = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(min-width: 1180px)').matches;

export const App = () => {
  const { state, dispatch, resetDemo } = useSceneChat();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(() => isDesktop() && state.prefs.showInspector);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('look');
  const [exportOpen, setExportOpen] = useState(false);
  const [newSceneOpen, setNewSceneOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(''), 4_200);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const openInspector = (tab: InspectorTab) => {
    setInspectorTab(tab);
    setInspectorOpen(true);
    dispatch({ type: 'prefs/patch', patch: { showInspector: true } });
  };

  const closeInspector = () => {
    setInspectorOpen(false);
    dispatch({ type: 'prefs/patch', patch: { showInspector: false } });
  };

  const reset = () => {
    resetDemo();
    notify('Démo réinitialisée — les conversations de départ sont restaurées.');
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (typing) return;
      if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        setNewSceneOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div
      className={`app-shell ${inspectorOpen ? 'has-inspector' : ''}`}
      data-sidebar={sidebarOpen ? 'open' : 'closed'}
    >
      <Rail
        onNewScene={() => setNewSceneOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        onOpenCharacters={() => openInspector('cast')}
        onOpenAppearance={() => openInspector('look')}
        onToast={notify}
      />

      {sidebarOpen ? (
        <button
          className="mobile-scrim"
          aria-label="Fermer les conversations"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <Sidebar onNewScene={() => setNewSceneOpen(true)} onClose={() => setSidebarOpen(false)} />

      <main className="workspace">
        <ChatHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenInspector={() => (inspectorOpen ? closeInspector() : openInspector(inspectorTab))}
          onOpenExport={() => setExportOpen(true)}
          onToast={notify}
          onReset={reset}
        />
        <MessageList onToast={notify} onOpenExport={() => setExportOpen(true)} />
        <Composer onToast={notify} />
      </main>

      {inspectorOpen ? (
        <Inspector
          tab={inspectorTab}
          onTab={setInspectorTab}
          onClose={closeInspector}
          onOpenExport={() => setExportOpen(true)}
          onReset={reset}
        />
      ) : null}

      {exportOpen ? <ExportDialog onClose={() => setExportOpen(false)} onToast={notify} /> : null}
      {newSceneOpen ? <NewSceneDialog onClose={() => setNewSceneOpen(false)} onToast={notify} /> : null}
      {toastMessage ? <Toast message={toastMessage} onClose={() => setToastMessage('')} /> : null}
    </div>
  );
};
