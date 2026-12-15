import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameTimelineComponent } from './game-timeline.component';
import { GameEntity } from '../daily-game';

describe('GameTimelineComponent', () => {
  let fixture: ComponentFixture<GameTimelineComponent>;
  const entities: GameEntity[] = [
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
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GameTimelineComponent] }).compileComponents();
    fixture = TestBed.createComponent(GameTimelineComponent);
    fixture.componentRef.setInput('entities', entities);
    fixture.componentRef.setInput('order', [10, 11]);
    fixture.componentRef.setInput('canReorder', true);
    fixture.detectChanges();
  });

  it('exposes keyboard guidance and touch controls that update the bound order', () => {
    const firstItem = fixture.nativeElement.querySelector('ol li') as HTMLLIElement;
    expect(firstItem.getAttribute('aria-describedby')).toBe('reorder-instructions');
    expect(firstItem.getAttribute('aria-keyshortcuts')).toBe('ArrowUp ArrowDown');
    expect(firstItem.getAttribute('tabindex')).toBe('0');

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Descendre Fondation de Rome"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(
      Array.from(fixture.nativeElement.querySelectorAll('ol h3')).map((heading: unknown) =>
        (heading as HTMLHeadingElement).textContent?.trim(),
      ),
    ).toEqual(['Chute de Rome', 'Fondation de Rome']);
    expect(fixture.nativeElement.querySelector('[aria-live="polite"]')?.textContent).toContain(
      'Fondation de Rome déplacé à la position 2 sur 2.',
    );
  });

  it('shows zero and unknown years correctly when the timeline is revealed', () => {
    fixture.componentRef.setInput('entities', [
      { ...entities[0], year: null },
      { ...entities[1], year: 0 },
    ]);
    fixture.componentRef.setInput('showYears', true);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('ol li') as NodeListOf<HTMLLIElement>;
    expect(items[0].textContent).toContain('Année inconnue');
    expect(items[1].textContent).toContain('0');
  });
});
