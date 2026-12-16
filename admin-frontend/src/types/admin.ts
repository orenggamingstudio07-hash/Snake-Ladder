export interface GameRoom {
  id: string;
  name: string;
  roomCode: string;
  maxPlayers: number;
  entryFee: number;
  totalPool: number;
  commissionRate: number;
  commissionAmount: number;
  winUpTo: number;
  secondPrizePercent?: number;
  enabled: boolean;
  createdAt?: string;
}

export interface MatchPlayerDto {
  id: string;
  playerId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isBot?: boolean;
  bot?: boolean;
  tokenColor: 'RED' | 'BLUE' | 'YELLOW' | 'GREEN';
  position: number;
  turnOrder: number;
}

export interface AdminLoginResponse {
  accessToken: string;
  username: string;
  role: string;
  expiresInSeconds: number;
}

export interface AdminMatchSummaryDto {
  id: string;
  roundId: string;
  roomName: string;
  status: 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  entryFee: number;
  maxPlayers: number;
  currentPlayersCount: number;
  humanPlayersCount: number;
  botPlayersCount: number;
  totalPool: number;
  winnerId: string | null;
  winnerName: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface AdminSettlementDto {
  id: string;
  matchId: string;
  roundId: string;
  winnerId: string;
  winnerName: string;
  prizeAmount: number;
  commissionAmount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
}

export interface AdminOverviewDto {
  totalPlayers: number;
  humanPlayers: number;
  guestPlayers: number;
  botPlayers: number;
  totalRooms: number;
  activeRooms: number;
  totalMatches: number;
  completedMatches: number;
  activeMatches: number;
  cancelledMatches: number;
  onlineMatches?: number;
  botMatches?: number;
  totalPoolVolume: number;
  totalCommissionEarned: number;
  totalPrizesPaid: number;
  totalWalletBalance: number;
  commissionRate: number;
  gamotechConfigured: boolean;
  gamotechOperationsUrl: string;
  roomBreakdown?: {
    roomName: string;
    matchesCount: number;
    poolVolume: number;
    commissionEarned: number;
  }[];
  recentMatches: AdminMatchSummaryDto[];
  recentSettlements: AdminSettlementDto[];
  generatedAt: string;
}

export interface AdminRoomRequest {
  name: string;
  roomCode: string;
  entryFee: number;
  maxPlayers: number;
  winUpTo?: number;
  secondPrizePercent?: number;
  enabled: boolean;
}

export interface AdminMatchDetailDto {
  id: string;
  roundId: string;
  roomName: string;
  status: 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  entryFee: number;
  maxPlayers: number;
  totalPool: number;
  winnerId: string | null;
  winnerName: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  players: MatchPlayerDto[];
  settlement: AdminSettlementDto | null;
  events: {
    id: string;
    sequenceNumber: number;
    eventType: string;
    payloadJson: string;
    createdAt: string;
  }[];
}

export interface AdminPlayerDto {
  id: string;
  username: string;
  displayName: string;
  email: string;
  guest: boolean;
  bot: boolean;
  availableBalance: number;
  reservedBalance: number;
  matchesPlayed: number;
  matchesWon: number;
  createdAt: string;
}

export interface AdminWalletAdjustRequest {
  type: 'CREDIT' | 'DEBIT';
  amount: number;
  note?: string;
}

export interface AdminPlayerDetailDto {
  player: AdminPlayerDto;
  recentMatches: {
    matchId: string;
    roundId: string;
    roomName: string;
    playersCount: number;
    mode: 'Online' | 'Bot';
    completedAt: string;
    result: 'won' | 'lost';
    bet: number;
    win: number;
    profitLoss: number;
  }[];
  transactions: {
    id: string;
    matchId: string | null;
    transactionType: string;
    amount: number;
    referenceId: string | null;
    createdAt: string;
  }[];
}

export interface AdminBoardConfigDto {
  version: number;
  snakes: Record<string, number>;
  ladders: Record<string, number>;
  commissionRate?: number;
  gamotechConfigured?: boolean;
  gamotechOperationsUrl?: string;
}
