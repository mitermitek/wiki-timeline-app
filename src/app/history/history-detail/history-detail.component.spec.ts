import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HistoryDetailComponent } from './history-detail.component';

describe('HistoryDetailComponent', () => {
  let fixture: ComponentFixture<HistoryDetailComponent>;
  let httpTestingController: HttpTestingController;
  let routeParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const gameResponse = {
    id: 21,
    startedAt: '2026-12-15T10:00:00Z',
    completedAt: '2026-12-15T10:04:00Z',
    score: 125,
    dailyGame: {
      id: 7,
      creationDate: '2026-12-15',
      theme: { id: 3, name: 'Histoire' },
      dateType: 0,
      entities: [
        {
          id: 31,
          title: 'Événement de 1900',
          description: 'Le second événement.',
          year: 1900,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
        {
          id: 30,
          title: 'Événement de 1800',
          description: 'Le premier événement.',
          year: 1800,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
      ],
    },
    entries: [
      {
        id: 21,
        order: 1,
        entity: {
          id: 30,
          title: 'Événement de 1800',
          description: 'Le premier événement.',
          year: 1800,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
      },
    ],
  };

  beforeEach(async () => {
    routeParams = new BehaviorSubject(convertToParamMap({ id: '21' }));
    await TestBed.configureTestingModule({
      imports: [HistoryDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: routeParams },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoryDetailComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('shows the final result and the revealed chronology in year order without replay controls', () => {
    expect(fixture.nativeElement.textContent).toContain('Chargement');
    httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`).flush(gameResponse);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('125');
    expect(text).toContain('1 / 5');
    expect(text).toContain('4 min 0 s');
    expect(text).toContain('1800');
    expect(text).toContain('1900');
    expect(text.indexOf('Événement de 1800')).toBeLessThan(text.indexOf('Événement de 1900'));
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).toBeNull();
  });

  it('does not reveal a chronology or offer a replay for an incomplete game', () => {
    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/21`)
      .flush({ ...gameResponse, completedAt: null, score: null });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cette partie n’est pas terminée');
    expect(fixture.nativeElement.textContent).not.toContain('Événement de 1800');
    expect(fixture.nativeElement.textContent).not.toContain('1800');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).toBeNull();
  });

  it('preserves zero scores and distinguishes unknown years', () => {
    httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`).flush({
      ...gameResponse,
      score: 0,
      dailyGame: {
        ...gameResponse.dailyGame,
        entities: [
          { ...gameResponse.dailyGame.entities[0], year: null },
          { ...gameResponse.dailyGame.entities[1], year: 0 },
        ],
      },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.history-result dd').textContent.trim()).toBe('0');
    const years = Array.from(
      fixture.nativeElement.querySelectorAll('.history-chronology li span'),
    ).map((element) => (element as HTMLElement).textContent?.trim());
    expect(years).toEqual(['0', 'Année inconnue']);
  });

  it('shows a not-found state when the game does not exist or is not owned by the player', () => {
    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/21`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Partie introuvable');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('cancels the previous request when the route changes', () => {
    const previousRequest = httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`);
    routeParams.next(convertToParamMap({ id: '22' }));

    expect(previousRequest.cancelled).toBe(true);
    httpTestingController.expectOne(`${environment.apiUrl}/user-games/22`).flush({
      ...gameResponse,
      dailyGame: { ...gameResponse.dailyGame, theme: { id: 4, name: 'Sciences' } },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sciences');
    expect(fixture.nativeElement.textContent).not.toContain('Histoire');
  });

  it('cancels an active request when the route becomes invalid', () => {
    const previousRequest = httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`);
    routeParams.next(convertToParamMap({ id: 'invalid' }));
    fixture.detectChanges();

    expect(previousRequest.cancelled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Partie introuvable');
  });

  it('retries the current game after an error', () => {
    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/21`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[role="alert"] button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chargement de la partie');
    httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`).flush(gameResponse);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Histoire');
  });
});
