export function formatDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return '—';
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return '—';
  }

  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

export function formatElapsedTime(startedAt: string, completedAt: string): string {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.parse(completedAt) - Date.parse(startedAt)) / 1000),
  );
  if (!Number.isFinite(elapsedSeconds)) {
    return '—';
  }

  return `${Math.floor(elapsedSeconds / 60)} min ${elapsedSeconds % 60} s`;
}
