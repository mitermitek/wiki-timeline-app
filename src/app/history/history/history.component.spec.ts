import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { HistoryComponent } from './history.component';

describe('HistoryComponent', () => {
  let fixture: ComponentFixture<HistoryComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoryComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('shows the latest games first with their date, theme, status, and score', () => {
    expect(fixture.nativeElement.textContent).toContain('Chargement');

    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=20`).flush({
      items: [
        {
          id: 21,
          startedAt: '2026-12-15T10:00:00Z',
          completedAt: '2026-12-15T10:04:00Z',
          score: 125,
          dailyGame: {
            id: 7,
            creationDate: '2026-12-15',
            theme: { id: 3, name: 'Histoire moderne' },
          },
        },
        {
          id: 20,
          startedAt: '2026-12-14T10:00:00Z',
          completedAt: null,
          score: null,
          dailyGame: {
            id: 6,
            creationDate: '2026-12-14',
            theme: { id: 2, name: 'Sciences' },
          },
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 2,
      totalPages: 1,
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Histoire moderne');
    expect(text).toContain('Sciences');
    expect(text.indexOf('Histoire moderne')).toBeLessThan(text.indexOf('Sciences'));
    expect(text).toContain('15/12/2026');
    expect(text).toContain('14/12/2026');
    expect(text).toContain('Terminée');
    expect(text).toContain('En cours');
    expect(text).toContain('125');
    expect(text).toContain('—');
    expect(fixture.nativeElement.querySelector('a')?.getAttribute('href')).toBe('/history/21');
  });

  it('uses the returned page metadata to enable only valid pagination', () => {
    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=20`).flush({
      items: [
        {
          id: 21,
          startedAt: '2026-12-15T10:00:00Z',
          completedAt: '2026-12-15T10:04:00Z',
          score: 125,
          dailyGame: {
            id: 7,
            creationDate: '2026-12-15',
            theme: { id: 3, name: 'Histoire' },
          },
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 21,
      totalPages: 2,
    });
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'nav button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Page 1 sur 2');

    buttons[1].click();
    fixture.detectChanges();
    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=2&pageSize=20`).flush({
      items: [
        {
          id: 20,
          startedAt: '2026-12-14T10:00:00Z',
          completedAt: null,
          score: null,
          dailyGame: {
            id: 6,
            creationDate: '2026-12-14',
            theme: { id: 2, name: 'Sciences' },
          },
        },
      ],
      page: 2,
      pageSize: 20,
      totalCount: 21,
      totalPages: 2,
    });
    fixture.detectChanges();

    const lastPageButtons = fixture.nativeElement.querySelectorAll(
      'nav button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(fixture.nativeElement.textContent).toContain('Page 2 sur 2');
    expect(lastPageButtons[1].disabled).toBe(true);
    lastPageButtons[1].click();
    httpTestingController.expectNone(`${environment.apiUrl}/user-games?page=3&pageSize=20`);
  });

  it('shows an explicit empty-history state without invalid page controls', () => {
    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=20`).flush({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Vous n’avez pas encore de partie dans votre historique.',
    );
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
  });

  it('shows a recoverable error and retries the failed page', () => {
    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=20`).flush({
      items: [
        {
          id: 21,
          startedAt: '2026-12-15T10:00:00Z',
          completedAt: '2026-12-15T10:04:00Z',
          score: 125,
          dailyGame: {
            id: 7,
            creationDate: '2026-12-15',
            theme: { id: 3, name: 'Histoire' },
          },
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 21,
      totalPages: 2,
    });
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('nav button:last-child') as HTMLButtonElement).click();
    fixture.detectChanges();
    const secondPageRequest = httpTestingController.expectOne(
      `${environment.apiUrl}/user-games?page=2&pageSize=20`,
    );
    secondPageRequest.error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    (fixture.nativeElement.querySelector('[role="alert"] button') as HTMLButtonElement).click();
    fixture.detectChanges();

    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=2&pageSize=20`).flush({
      items: [
        {
          id: 20,
          startedAt: '2026-12-14T10:00:00Z',
          completedAt: null,
          score: null,
          dailyGame: {
            id: 6,
            creationDate: '2026-12-14',
            theme: { id: 2, name: 'Sciences' },
          },
        },
      ],
      page: 2,
      pageSize: 20,
      totalCount: 21,
      totalPages: 2,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Page 2 sur 2');
  });

  it('cancels an older page request when a new page is requested', () => {
    const previousRequest = httpTestingController.expectOne(
      `${environment.apiUrl}/user-games?page=1&pageSize=20`,
    );
    fixture.componentInstance.loadPage(2);
    expect(previousRequest.cancelled).toBe(true);

    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=2&pageSize=20`).flush({
      items: [],
      page: 2,
      pageSize: 20,
      totalCount: 21,
      totalPages: 2,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Page 2 sur 2');
  });
});
