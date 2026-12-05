import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { SceneChatProvider } from './state/store';

const renderApp = () => {
  const user = userEvent.setup();
  render(
    <SceneChatProvider>
      <App />
    </SceneChatProvider>,
  );
  return user;
};

const messageCard = (id: string) => screen.getByTestId(`message-${id}`);

describe('premium chat interface', () => {
  it('renders the scene introduction and every message type with a visible fictional watermark', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Le Dernier Métro', level: 1 })).toBeInTheDocument();
    expect(screen.getAllByText('Scène 07 · Quai de la ligne 2 — 00:41').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('simulation-badge').length).toBeGreaterThan(0);
    expect(screen.getByText(/SIMULATION FICTIVE — les conversations ne sont jamais transmises/)).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'Rame vide, lumière chaude au bout du quai' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lire la vidéo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Écouter Note vocale de 0:14/ })).toBeInTheDocument();
    expect(screen.getByText('storyboard_quai_v4.pdf')).toBeInTheDocument();
    expect(screen.getByText('Dossier de production — Les heures creuses')).toBeInTheDocument();
    expect(
      screen.getByText('Garder le plan large. Le travelling commence quand le signal sonore retentit — pas avant.'),
    ).toBeInTheDocument();

    const reply = messageCard('m5');
    expect(within(reply).getByText(/Je le garde\. On coupe juste après/)).toBeInTheDocument();
    expect(within(messageCard('m11')).getByTitle('Lu')).toBeInTheDocument();
    expect(within(messageCard('m4')).getByRole('button', { name: '🔥' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets the user react, change a reaction and remove it', async () => {
    const user = renderApp();
    const card = messageCard('m1');

    await user.click(within(card).getByRole('button', { name: 'Réagir au message' }));
    expect(screen.getByRole('menu', { name: 'Choisir une réaction' })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Réagir 🔥' }));

    const fire = within(card).getByRole('button', { name: /🔥/ });
    expect(fire).toHaveAttribute('aria-pressed', 'true');

    await user.click(within(card).getByRole('button', { name: 'Réagir au message' }));
    await user.click(screen.getByRole('menuitem', { name: 'Réagir ❤️' }));
    expect(within(card).queryByText('🔥')).not.toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /❤️/ })).toHaveAttribute('aria-pressed', 'true');

    await user.click(within(card).getByRole('button', { name: /❤️/ }));
    expect(within(card).queryByText('❤️')).not.toBeInTheDocument();
  });

  it('quotes a message, sends the answer and reports delivery status', async () => {
    const user = renderApp();
    const source = messageCard('m3');

    await user.click(within(source).getByRole('button', { name: 'Répondre au message' }));
    expect(screen.getByText('Réponse à Camille')).toBeInTheDocument();

    const composer = screen.getByLabelText('Écrire un message');
    await user.type(composer, 'Bien reçu, on garde le silence.');
    await user.keyboard('{Enter}');

    expect(composer).toHaveValue('');
    const answer = screen.getByText('Bien reçu, on garde le silence.').closest('article');
    expect(answer).not.toBeNull();
    expect(within(answer as HTMLElement).getByText(/Je le garde\. On coupe juste après/)).toBeInTheDocument();
    expect(within(answer as HTMLElement).getByTitle('Envoyé')).toBeInTheDocument();
    expect(screen.queryByText('Réponse à Camille')).not.toBeInTheDocument();
  });

  it('keeps drafts, inserts emojis and sends a special production note', async () => {
    const user = renderApp();
    const composer = screen.getByLabelText('Écrire un message');

    await user.type(composer, 'Version de travail');
    expect(screen.getByText('Brouillon enregistré')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Choisir un emoji' }));
    expect(screen.getByRole('dialog', { name: 'Emojis' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Insérer ✨' }));
    expect(composer).toHaveValue('Version de travail✨');

    await user.click(screen.getByRole('button', { name: 'Insérer une note de production' }));
    expect(screen.getByText(/Note de production — elle apparaîtra comme une carte spéciale/)).toBeInTheDocument();

    await user.clear(composer);
    await user.type(composer, 'Prévoir un plan de coupe sur la valise.');
    await user.click(screen.getByRole('button', { name: 'Envoyer le message' }));

    const note = screen.getByText('Prévoir un plan de coupe sur la valise.').closest('article');
    expect(note).not.toBeNull();
    expect(within(note as HTMLElement).getByText('NOTE')).toBeInTheDocument();
    expect(within(note as HTMLElement).getByText('Note de production')).toBeInTheDocument();
  });

  it('simulates a voice recording, previews it and sends the audio bubble', async () => {
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: 'Enregistrer une note vocale fictive' }));
    expect(screen.getByText('Enregistrement fictif')).toBeInTheDocument();
    expect(screen.getByText(/aucun micro n’est activé/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Terminer' }));
    expect(screen.getByText('Note vocale · 0:01')).toBeInTheDocument();
    const pending = screen.getByText('Note vocale · 0:01').closest('.pending-attachment');
    expect(pending).not.toBeNull();
    expect(within(pending as HTMLElement).getByText('FICTIF')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Envoyer le message' }));
    expect(screen.getByRole('button', { name: /Écouter Note vocale de 0:01/ })).toBeInTheDocument();
    expect(screen.queryByText('Note vocale · 0:01')).not.toBeInTheDocument();
  });

  it('opens the export dialog and downloads the locked HTML deliverable', async () => {
    const user = renderApp();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const exportButton = screen
      .getAllByRole('button', { name: 'Exporter la scène' })
      .find((element) => element.classList.contains('export-btn'));
    expect(exportButton).toBeDefined();
    await user.click(exportButton as HTMLElement);
    expect(screen.getByRole('dialog', { name: /Exporter la scène/ })).toBeInTheDocument();
    expect(screen.getByText('Filigrane verrouillé.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Page HTML/ }));
    await user.click(screen.getByRole('button', { name: 'Exporter en HTML' }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent('Export HTML prêt — filigrane fictif verrouillé.');
  });

  it('creates a new fictional scene with its own cast and greeting', async () => {
    const user = renderApp();

    await user.click(screen.getAllByRole('button', { name: 'Nouvelle scène' })[0]);
    expect(screen.getByRole('dialog', { name: /Ouvrir une scène/ })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Titre de la scène'), 'Rappel de nuit');
    await user.type(screen.getByLabelText('Slug de scène'), 'Scène 04 · Parking');
    await user.type(screen.getByLabelText('Personnage fictif'), 'Lou');
    await user.click(screen.getByRole('button', { name: 'Ouvrir la scène' }));

    expect(screen.getByRole('heading', { name: 'Rappel de nuit', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('La scène est ouverte. On commence quand tu veux.')).toBeInTheDocument();
    expect(screen.getByText(/Scène « Rappel de nuit » créée/)).toBeInTheDocument();
    expect(screen.getByText(/Avec Lou/)).toBeInTheDocument();
  });

  it('customises theme, accent and typography from the art department', async () => {
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: 'Direction artistique' }));
    expect(screen.getByRole('complementary', { name: 'Direction artistique' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Apparence' }));
    const papier = screen
      .getAllByRole('button', { name: /Papier/ })
      .find((element) => element.classList.contains('theme-card'));
    expect(papier).toBeDefined();
    await user.click(papier as HTMLElement);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('papier'));

    await user.click(screen.getByRole('radio', { name: 'Menthe studio' }));
    await waitFor(() => expect(document.documentElement.dataset.accent).toBe('menthe'));

    await user.click(screen.getByRole('button', { name: /Technique/ }));
    await waitFor(() => expect(document.documentElement.dataset.font).toBe('technique'));

    await user.click(screen.getByRole('button', { name: 'Fermer la direction artistique' }));
    expect(screen.queryByRole('complementary', { name: 'Direction artistique' })).not.toBeInTheDocument();
  });

  it('hides timestamps when the scene preference is disabled', async () => {
    const user = renderApp();
    expect(messageCard('m1').querySelector('time')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Direction artistique' }));
    await user.click(screen.getByRole('tab', { name: 'Scène' }));
    await user.click(screen.getByRole('checkbox', { name: /Horodatages/ }));

    expect(messageCard('m1').querySelector('time')).toBeNull();
  });

  it('closes the mobile conversations drawer from its scrim', async () => {
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: 'Ouvrir les conversations' }));
    expect(screen.getByRole('complementary', { name: 'Conversations' })).toBeInTheDocument();
    expect(document.querySelector('.app-shell')).toHaveAttribute('data-sidebar', 'open');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer les conversations' }));
    expect(screen.queryByRole('button', { name: 'Fermer les conversations' })).not.toBeInTheDocument();
    expect(document.querySelector('.app-shell')).toHaveAttribute('data-sidebar', 'closed');
  });

  it('copies a message and exposes the non official clipboard toast', async () => {
    renderApp();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const card = messageCard('m1');

    fireEvent.click(within(card).getByRole('button', { name: 'Copier le message' }));
    expect(writeText).toHaveBeenCalledWith('Tu es bien rentrée ?');
    expect(await screen.findByRole('status')).toHaveTextContent('Message copié dans le presse-papiers.');
  });
});
