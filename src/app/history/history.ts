export interface PaginationResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UserGameHistoryItem {
  id: number;
  startedAt: string;
  completedAt: string | null;
  score: number | null;
  dailyGame: {
    id: number;
    creationDate: string;
    theme: {
      id: number;
      name: string;
    };
  };
}
