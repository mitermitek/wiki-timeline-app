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

export interface UserGameDetail extends Omit<UserGameHistoryItem, 'dailyGame'> {
  dailyGame: UserGameHistoryItem['dailyGame'] & {
    dateType: number;
    entities: UserGameDetailEntity[];
  };
  entries: UserGameDetailEntry[];
}

export interface UserGameDetailEntity {
  id: number;
  title: string;
  description: string | null;
  year: number | null;
  dateType: number;
  theme: {
    id: number;
    name: string;
  };
}

export interface UserGameDetailEntry {
  id: number;
  entity: UserGameDetailEntity;
  order: number;
}
