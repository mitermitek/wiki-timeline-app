import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { DailyGameService } from './daily-game.service';
import { DailyGameComponent } from './daily-game.component';
import { UserGame } from './daily-game';

describe('DailyGameComponent', () => {
  let fixture: ComponentFixture<DailyGameComponent>;
  let service: { openDailyGame: ReturnType<typeof vi.fn> };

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
          id: 1,
          title: 'Fondation de Rome',
          description: 'Une ville antique.',
          year: 753,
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
    service = { openDailyGame: vi.fn() };
  });

  it('shows the game entities without revealing their years', async () => {
    service.openDailyGame.mockReturnValue(of(game));
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain('Fondation de Rome');
    expect(fixture.nativeElement.textContent).toContain('Une ville antique.');
    expect(fixture.nativeElement.textContent).not.toContain('753');
  });

  it('reveals years for a completed game', async () => {
    service.openDailyGame.mockReturnValue(
      of({ ...game, completedAt: '2026-12-15T10:05:00', score: 800 }),
    );
    await createComponent();

    expect(fixture.nativeElement.textContent).toContain('753');
    expect(fixture.nativeElement.textContent).toContain('Score : 800');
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
});
