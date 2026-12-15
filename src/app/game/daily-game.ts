export interface GameTheme {
  id: number;
  name: string;
}

export interface GameEntity {
  id: number;
  title: string;
  description: string | null;
  year: number | null;
  dateType: number;
  theme: GameTheme;
}

export interface DailyGameDefinition {
  id: number;
  creationDate: string;
  theme: GameTheme;
  dateType: number;
  entities: GameEntity[];
}

export interface UserGameEntry {
  id: number;
  entity: GameEntity;
  order: number;
}

export interface UserGame {
  id: number;
  startedAt: string;
  completedAt: string | null;
  score: number | null;
  dailyGame: DailyGameDefinition;
  entries: UserGameEntry[];
}

export interface UserGamesPage {
  items: UserGame[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
