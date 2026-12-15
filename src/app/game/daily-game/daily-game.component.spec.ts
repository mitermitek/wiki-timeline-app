import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { DailyGameService } from '../daily-game.service';
import { DailyGameComponent } from './daily-game.component';
import { UserGame } from '../daily-game';

describe('DailyGameComponent', () => {
  let fixture: ComponentFixture<DailyGameComponent>;
  let service: {
    openDailyGame: ReturnType<typeof vi.fn>;
    submitAttempt: ReturnType<typeof vi.fn>;
  };

  const game: UserGame = {
    id: 12,
    startedAt: '2026-12-15T10:00:00',
    completedAt: null,
    score: null,
    dailyGame: {
      id: 5,
      creationDate: '2026-12-15',
      theme: { id: 3, name: 'Histoire' },
      dateType: 0,
      entities: [
        {
          id: 10,
          title: 'Fondation de Rome',
          description: 'Une ville antique.',
          year: 753,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
        {
          id: 11,
          title: 'Chute de Rome',
          description: null,
          year: 476,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
        {
          id: 12,
          title: 'Révolution française',
          description: null,
          year: 1789,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
      ],
    },
    entries: [],
  };

  async function createComponent(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [DailyGameComponent],
      providers: [provideRouter([]), { provide: DailyGameService, useValue: service }],
    }).compileComponents();
    fixture = TestBed.createComponent(DailyGameComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    service = { openDailyGame: vi.fn(), submitAttempt: vi.fn() };
  });

  it('shows the game entities without revealing their years', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain('Fondation de Rome');
    expect(fixture.nativeElement.textContent).toContain('Une ville antique.');
    expect(fixture.nativeElement.textContent).not.toContain('753');
  });

  it('restores attempts and keeps an in-progress game playable with a deterministic fallback order', async () => {
    const entities = [
      game.dailyGame.entities[2],
      game.dailyGame.entities[0],
      game.dailyGame.entities[1],
    ];
    service.openDailyGame.mockReturnValue(
      of({
        ...game,
        dailyGame: { ...game.dailyGame, entities },
        entries: [
          { id: 1, entity: entities[0], order: 1 },
          { id: 2, entity: entities[1], order: 2 },
          { id: 3, entity: entities[2], order: 3 },
          { id: 4, entity: entities[1], order: 1 },
          { id: 5, entity: entities[2], order: 2 },
          { id: 6, entity: entities[0], order: 3 },
        ].reverse(),
      }),
    );
    service.submitAttempt.mockReturnValue(NEVER);
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain('Tentatives restantes : 3');
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map((heading: unknown) =>
        String((heading as HTMLHeadingElement).textContent),
      ),
    ).toEqual(['Fondation de Rome', 'Chute de Rome', 'Révolution française']);
    expect(fixture.nativeElement.textContent).not.toContain('753');

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(service.submitAttempt).toHaveBeenCalledWith(game.id, [10, 11, 12]);
  });

  it('reveals years for a completed game', async () => {
    service.openDailyGame.mockReturnValue(
      of({
        ...game,
        completedAt: '2026-12-15T10:05:00',
        score: 970,
        entries: game.dailyGame.entities.map((entity, index) => ({
          id: index + 1,
          entity,
          order: index + 1,
        })),
      }),
    );
    await createComponent();

    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol li')).map((item: unknown) =>
        String((item as HTMLLIElement).textContent),
      ),
    ).toEqual([
      expect.stringContaining('476'),
      expect.stringContaining('753'),
      expect.stringContaining('1789'),
    ]);
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('dl dd')).map((value: unknown) =>
        String((value as HTMLElement).textContent),
      ),
    ).toEqual(['970', '1 / 5', '5 min 0 s']);
  });

  it('explains the unknown outcome when a completed game has no ordered-attempt data', async () => {
    service.openDailyGame.mockReturnValue(
      of({
        ...game,
        completedAt: '2026-12-15T10:05:00',
        score: 170,
        entries: [],
      }),
    );
    await createComponent();

    expect(String(fixture.nativeElement.textContent).replace(/\s+/g, ' ')).toContain(
      'L’API ne permet pas de déterminer si cette partie s’est terminée par une réussite ou par l’épuisement des tentatives.',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Réponse correcte');
    expect(fixture.nativeElement.textContent).not.toContain('Tentatives épuisées');
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('dl dd')).map((value: unknown) =>
        String((value as HTMLElement).textContent),
      ),
    ).toEqual(['170', '— / 5', '5 min 0 s']);
    expect(fixture.nativeElement.textContent).toContain('476');
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Valider mon ordre"]'),
    ).toBeNull();
  });

  it('explains that today has no published challenge and allows retrying', async () => {
    service.openDailyGame.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain(
      'Aucun défi n’est publié pour aujourd’hui.',
    );
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('Réessayer');
  });

  it('shows a recoverable message when the network is unavailable', async () => {
    service.openDailyGame.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain('Vérifiez votre connexion');
    expect(fixture.nativeElement.querySelector('button')).not.toBeNull();
  });

  it('surfaces a conflict when the existing daily game cannot be found', async () => {
    service.openDailyGame.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain(
      'Le défi du jour existe déjà, mais il n’a pas pu être retrouvé.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('announces the loading state while the challenge request is pending', async () => {
    service.openDailyGame.mockReturnValue(NEVER);
    await createComponent();

    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Chargement du défi',
    );
  });

  it('retries the request after a recoverable error', async () => {
    service.openDailyGame
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })))
      .mockReturnValueOnce(of(game));
    await createComponent();

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(service.openDailyGame).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Fondation de Rome');
  });

  it('reorders entities with the touch-friendly controls', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    await createComponent();

    const downButton = fixture.nativeElement.querySelector(
      'button[aria-label="Descendre Fondation de Rome"]',
    ) as HTMLButtonElement;
    downButton.click();
    fixture.detectChanges();

    const titles = Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map(
      (heading: unknown) => String((heading as HTMLHeadingElement).textContent),
    );
    expect(titles).toEqual(['Chute de Rome', 'Fondation de Rome', 'Révolution française']);
  });

  it('reorders entities by dropping one item onto another', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    await createComponent();

    const items = fixture.nativeElement.querySelectorAll('ol li');
    items[0].dispatchEvent(new Event('dragstart', { bubbles: true }));
    items[1].dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const titles = Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map(
      (heading: unknown) => String((heading as HTMLHeadingElement).textContent),
    );
    expect(titles).toEqual(['Chute de Rome', 'Fondation de Rome', 'Révolution française']);
  });

  it('reorders the focused entity with keyboard arrow keys', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    await createComponent();

    const firstItem = fixture.nativeElement.querySelector('ol li') as HTMLLIElement;
    firstItem.focus();
    expect(document.activeElement).toBe(firstItem);
    firstItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();

    expect(document.activeElement).toBe(firstItem);
    const titles = Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map(
      (heading: unknown) => String((heading as HTMLHeadingElement).textContent),
    );
    expect(titles).toEqual(['Chute de Rome', 'Fondation de Rome', 'Révolution française']);
  });

  it('submits the complete reordered permutation and keeps it for an incorrect retry', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    const incorrectAttempt: UserGame = {
      ...game,
      entries: [
        { id: 1, entity: game.dailyGame.entities[2], order: 1 },
        { id: 2, entity: game.dailyGame.entities[0], order: 2 },
        { id: 3, entity: game.dailyGame.entities[1], order: 3 },
      ],
    };
    service.submitAttempt.mockReturnValue(of(incorrectAttempt));
    await createComponent();

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Descendre Fondation de Rome"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(service.submitAttempt).toHaveBeenNthCalledWith(1, game.id, [11, 10, 12]);
    expect(fixture.nativeElement.textContent).toContain('Tentatives restantes : 4');
    expect(fixture.nativeElement.textContent).not.toContain('753');
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map((heading: unknown) =>
        String((heading as HTMLHeadingElement).textContent),
      ),
    ).toEqual(['Chute de Rome', 'Fondation de Rome', 'Révolution française']);

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(service.submitAttempt).toHaveBeenNthCalledWith(2, game.id, [11, 10, 12]);
  });

  it('finishes a correct attempt and shows its result in chronological order', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    service.submitAttempt.mockReturnValue(
      of({
        ...game,
        completedAt: '2026-12-15T10:05:00',
        score: 970,
        entries: [
          { id: 1, entity: game.dailyGame.entities[1], order: 1 },
          { id: 2, entity: game.dailyGame.entities[0], order: 2 },
          { id: 3, entity: game.dailyGame.entities[2], order: 3 },
        ],
      }),
    );
    await createComponent();

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Monter Chute de Rome"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Réponse correcte');
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('dl dd')).map((value: unknown) =>
        String((value as HTMLElement).textContent),
      ),
    ).toEqual(['970', '1 / 5', '5 min 0 s']);
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol li')).map((item: unknown) =>
        String((item as HTMLLIElement).textContent),
      ),
    ).toEqual([
      expect.stringContaining('476'),
      expect.stringContaining('753'),
      expect.stringContaining('1789'),
    ]);
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Valider mon ordre"]'),
    ).toBeNull();
  });

  it('finishes after the fifth incorrect attempt without treating historical entries as the answer', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    service.submitAttempt.mockReturnValue(
      of({
        ...game,
        completedAt: '2026-12-15T10:05:00',
        score: 170,
        entries: Array.from({ length: 5 }, (_, attemptIndex) =>
          [game.dailyGame.entities[0], game.dailyGame.entities[1], game.dailyGame.entities[2]].map(
            (entity, index) => ({
              id: attemptIndex * 3 + index + 1,
              entity,
              order: index + 1,
            }),
          ),
        ).flat(),
      }),
    );
    await createComponent();

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(service.submitAttempt).toHaveBeenCalledWith(game.id, [10, 11, 12]);
    expect(fixture.nativeElement.textContent).toContain('Tentatives épuisées');
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('dl dd')).map((value: unknown) =>
        String((value as HTMLElement).textContent),
      ),
    ).toEqual(['170', '5 / 5', '5 min 0 s']);
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol li')).map((item: unknown) =>
        String((item as HTMLLIElement).textContent),
      ),
    ).toEqual([
      expect.stringContaining('476'),
      expect.stringContaining('753'),
      expect.stringContaining('1789'),
    ]);
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Valider mon ordre"]'),
    ).toBeNull();
  });

  it('announces submission loading and prevents duplicate attempts while pending', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    service.submitAttempt.mockReturnValue(NEVER);
    await createComponent();

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Envoi de votre réponse',
    );
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Valider mon ordre"]').disabled,
    ).toBe(true);
  });

  it('shows a retryable submission error without changing the order', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    service.submitAttempt.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    await createComponent();

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Descendre Fondation de Rome"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Valider mon ordre"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Vérifiez votre connexion',
    );
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map((heading: unknown) =>
        String((heading as HTMLHeadingElement).textContent),
      ),
    ).toEqual(['Chute de Rome', 'Fondation de Rome', 'Révolution française']);
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Valider mon ordre"]').disabled,
    ).toBe(false);
  });
});
