import { formatDate, formatElapsedTime } from './formatters';
import { FallbackPipe } from './presentation.pipes';

describe('shared formatters', () => {
  it('formats valid ISO dates and rejects malformed or impossible dates', () => {
    expect(formatDate('2024-02-29')).toBe('29/02/2024');
    expect(formatDate('2023-02-29')).toBe('—');
    expect(formatDate('2026-2-03')).toBe('—');
  });

  it('formats elapsed seconds, clamps negative durations, and handles invalid timestamps', () => {
    expect(formatElapsedTime('2026-12-15T10:00:00Z', '2026-12-15T10:01:02Z')).toBe('1 min 2 s');
    expect(formatElapsedTime('2026-12-15T10:00:00Z', '2026-12-15T10:00:59.900Z')).toBe(
      '0 min 59 s',
    );
    expect(formatElapsedTime('2026-12-15T10:01:00Z', '2026-12-15T10:00:00Z')).toBe('0 min 0 s');
    expect(formatElapsedTime('not-a-date', '2026-12-15T10:00:00Z')).toBe('—');
  });

  it('uses the fallback only for missing values', () => {
    const pipe = new FallbackPipe();
    expect(pipe.transform(null, '—')).toBe('—');
    expect(pipe.transform(undefined, '—')).toBe('—');
    expect(pipe.transform(0, '—')).toBe(0);
    expect(pipe.transform('', '—')).toBe('');
  });
});
