import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('provides a navigation link to the public leaderboard', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const leaderboardLink = (fixture.nativeElement as HTMLElement).querySelector(
      'nav a[href="/leaderboard"]',
    );
    expect(leaderboardLink?.textContent).toContain('Classement');
  });
});
