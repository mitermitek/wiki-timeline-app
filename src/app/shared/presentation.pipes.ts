import { Pipe, PipeTransform } from '@angular/core';
import { formatDate, formatElapsedTime } from './formatters';

@Pipe({ name: 'gameDate' })
export class GameDatePipe implements PipeTransform {
  transform(date: string): string {
    return formatDate(date);
  }
}

@Pipe({ name: 'elapsedTime' })
export class ElapsedTimePipe implements PipeTransform {
  transform(startedAt: string, completedAt: string): string {
    return formatElapsedTime(startedAt, completedAt);
  }
}

@Pipe({ name: 'fallback' })
export class FallbackPipe implements PipeTransform {
  transform(value: number | string | null | undefined, fallback: string): number | string {
    return value ?? fallback;
  }
}

@Pipe({ name: 'leaderboardScore' })
export class LeaderboardScorePipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  transform(score: number): string {
    return this.formatter.format(score);
  }
}
