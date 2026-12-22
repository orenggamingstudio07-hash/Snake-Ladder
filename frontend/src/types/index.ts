export interface HealthResponse {
  status: string;
  message: string;
  timestamp: string;
  version: string;
  environment: string;
}

export type ConnectionState = 'idle' | 'checking' | 'connected' | 'disconnected';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  isGuest: boolean;
  availableBalance: number;
  reservedBalance: number;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserProfile;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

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

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  path?: string;
  timestamp?: string;
  details?: string[];
}

export type TokenColor = 'RED' | 'GREEN' | 'BLUE' | 'YELLOW';

export interface MatchPlayerDto {
  id: string;
  playerId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isBot: boolean;
  bot?: boolean;
  tokenColor: TokenColor;
  position: number;
  turnOrder: number;
}

export interface SettlementDto {
  id: string;
  matchId: string;
  winnerId: string;
  winnerName: string;
  winnerIsBot?: boolean;
  entryFee?: number;
  totalPool: number;
  commissionAmount: number;
  prizeAmount: number;
  runnerUpId?: string | null;
  runnerUpName?: string | null;
  runnerUpPrizeAmount?: number | null;
  operatorBalance?: number | null;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERTED';
}

export interface GameMatchDto {
  id: string;
  roomId: string;
  roomName: string;
  entryFee: number;
  totalPool: number;
  winUpTo: number;
  maxPlayers: number;
  status: 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  currentTurnPlayerId: string;
  currentTurnPlayerName: string;
  winnerId: string | null;
  winnerName: string | null;
  boardVersion: number;
  snakes: Record<number, number>;
  ladders: Record<number, number>;
  players: MatchPlayerDto[];
  startedAt: string;
  completedAt: string | null;
  settlement: SettlementDto | null;
  lastRollResult?: DiceRollResultDto | null;
  diceRollCount?: number;
  autoRollsUsed?: Record<string, number>;
  operatorBalance?: number | null;
}

export interface DiceRollResultDto {
  matchId: string;
  playerId: string;
  playerName: string;
  tokenColor: TokenColor;
  roll: number;
  fromPosition: number;
  toPosition: number;
  eventType: 'NORMAL' | 'SNAKE' | 'LADDER' | 'WIN';
  message: string;
  nextTurnPlayerId: string | null;
  nextTurnPlayerName: string | null;
  isGameOver: boolean;
  winnerId: string | null;
  winnerName: string | null;
  settlement: SettlementDto | null;
  updatedPlayers: MatchPlayerDto[];
}

export interface CreateMatchRequest {
  roomId?: string;
  preferredColor: TokenColor;
  entryFee?: number;
  maxPlayers?: number;
  playerId?: string;
  playerName?: string;
  waitSeconds?: number;
  operatorToken?: string;
  partnerCode?: string;
  gid?: string;
  gameCode?: string;
  operatorUserId?: string | null;
  extsess?: string | null;
}

export type MatchmakingStatus = 'QUEUED' | 'MATCHED' | 'CANCELLED' | 'EXPIRED';

export interface MatchmakingResponseDto {
  ticketId: string;
  playerId: string;
  status: MatchmakingStatus;
  entryFee: number;
  maxPlayers: number;
  queuedPlayersCount: number;
  realPlayersCount: number;
  botsCount: number;
  remainingWaitMs: number;
  operatorBalance?: number | null;
  match: GameMatchDto | null;
}

export interface OperatorWalletResponse {
  status: boolean;
  configured: boolean;
  balance: number | null;
  errorCode: string | null;
  message: string | null;
  sessionExpired: boolean;
}

export interface WalletTransactionDto {
  id: string;
  walletId: string;
  matchId?: string;
  transactionType: 'CREDIT' | 'DEBIT' | 'ENTRY_FEE' | 'WINNING_PRIZE' | 'REFUND' | 'RESERVATION' | 'RELEASE';
  amount: number;
  referenceId: string;
  createdAt: string;
}

export interface MatchHistoryItemDto {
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
}

