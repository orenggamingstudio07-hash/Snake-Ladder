-- V2__game_entities.sql
-- Incremental migration: Game entities, Wallets, Matchmaking, Settlements, and Board Definitions

-- 1. Safely extend existing game_rooms table
ALTER TABLE game_rooms ALTER COLUMN room_code DROP NOT NULL;
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS entry_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS win_up_to NUMERIC(12, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS enabled BOOLEAN NOT NULL DEFAULT TRUE;

-- Add check constraints to game_rooms
ALTER TABLE game_rooms ADD CONSTRAINT chk_entry_fee_non_negative CHECK (entry_fee >= 0);
ALTER TABLE game_rooms ADD CONSTRAINT chk_win_up_to_non_negative CHECK (win_up_to >= 0);
ALTER TABLE game_rooms ADD CONSTRAINT chk_max_players_range CHECK (max_players >= 2 AND max_players <= 4);

-- 2. Wallets Table (One-to-One with players, optimistic locking with version)
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
    available_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    reserved_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_available_balance_non_negative CHECK (available_balance >= 0),
    CONSTRAINT chk_reserved_balance_non_negative CHECK (reserved_balance >= 0)
);

CREATE INDEX IF NOT EXISTS idx_wallets_player_id ON wallets(player_id);

-- 3. Game Matches Table (Individual match session belonging to a room)
CREATE TABLE IF NOT EXISTS game_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES game_rooms(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'WAITING',
    current_turn_player_id UUID REFERENCES players(id) ON DELETE SET NULL,
    winner_id UUID REFERENCES players(id) ON DELETE SET NULL,
    board_version INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_game_matches_room_id ON game_matches(room_id);
CREATE INDEX IF NOT EXISTS idx_game_matches_status ON game_matches(status);

-- 4. Match Players Table (Players participating in a specific match)
CREATE TABLE IF NOT EXISTS match_players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES game_matches(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    token_color VARCHAR(20) NOT NULL,
    position INT NOT NULL DEFAULT 0,
    turn_order INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_match_player UNIQUE (match_id, player_id),
    CONSTRAINT uq_match_token_color UNIQUE (match_id, token_color),
    CONSTRAINT chk_position_range CHECK (position >= 0 AND position <= 100)
);

CREATE INDEX IF NOT EXISTS idx_match_players_match_id ON match_players(match_id);
CREATE INDEX IF NOT EXISTS idx_match_players_player_id ON match_players(player_id);

-- 5. Matchmaking Entries Table
CREATE TABLE IF NOT EXISTS matchmaking_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES game_rooms(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_player ON matchmaking_entries(player_id);
CREATE INDEX IF NOT EXISTS idx_matchmaking_room_status ON matchmaking_entries(room_id, status);

-- 6. Wallet Transactions Table (Audit ledger of balance changes)
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    match_id UUID REFERENCES game_matches(id) ON DELETE SET NULL,
    transaction_type VARCHAR(30) NOT NULL,
    amount NUMERIC(14, 2) NOT NULL,
    reference_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_wallet_id ON wallet_transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_match_id ON wallet_transactions(match_id);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_ref ON wallet_transactions(reference_id);

-- 7. Wallet Reservations Table (Escrow / entry-fee lock for matchmaking)
CREATE TABLE IF NOT EXISTS wallet_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    match_id UUID NOT NULL REFERENCES game_matches(id) ON DELETE CASCADE,
    amount NUMERIC(14, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_reservation_amount_positive CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_wallet_reservations_player_match ON wallet_reservations(player_id, match_id);
CREATE INDEX IF NOT EXISTS idx_wallet_reservations_status ON wallet_reservations(status);

-- 8. Settlements Table (Match prize payout and rake / commission ledger)
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL UNIQUE REFERENCES game_matches(id) ON DELETE CASCADE,
    winner_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    prize_amount NUMERIC(14, 2) NOT NULL,
    commission_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_prize_amount_non_negative CHECK (prize_amount >= 0),
    CONSTRAINT chk_commission_non_negative CHECK (commission_amount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_settlements_match_id ON settlements(match_id);
CREATE INDEX IF NOT EXISTS idx_settlements_winner_id ON settlements(winner_id);

-- 9. Game Events Table (Immutable event store for gameplay history & audit)
CREATE TABLE IF NOT EXISTS game_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES game_matches(id) ON DELETE CASCADE,
    sequence_number BIGINT NOT NULL,
    player_id UUID REFERENCES players(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL,
    event_payload TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_match_sequence UNIQUE (match_id, sequence_number)
);

CREATE INDEX IF NOT EXISTS idx_game_events_match_seq ON game_events(match_id, sequence_number);

-- 10. Board Definitions Table (Snakes and ladders layout specifications)
CREATE TABLE IF NOT EXISTS board_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INT NOT NULL UNIQUE,
    snakes_json TEXT NOT NULL,
    ladders_json TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_board_definitions_version ON board_definitions(version);

-- 11. Initial Sample Data Seeding
-- Seed default classic board definition (version 1)
INSERT INTO board_definitions (id, version, snakes_json, ladders_json)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    1,
    '{"16": 6, "47": 26, "49": 11, "56": 53, "62": 19, "64": 60, "87": 24, "93": 73, "95": 75, "98": 78}',
    '{"1": 38, "4": 14, "9": 31, "21": 42, "28": 84, "36": 44, "51": 67, "71": 91, "80": 100}'
)
ON CONFLICT (version) DO NOTHING;

-- Seed three demo-credit game rooms
INSERT INTO game_rooms (id, name, room_code, max_players, entry_fee, win_up_to, enabled)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'Beginner', 'BEGINNER', 2, 20.00, 38.00, TRUE),
    ('22222222-2222-2222-2222-222222222222', 'Classic', 'CLASSIC', 3, 50.00, 142.50, TRUE),
    ('33333333-3333-3333-3333-333333333333', 'Pro', 'PRO', 4, 100.00, 380.00, TRUE)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    max_players = EXCLUDED.max_players,
    entry_fee = EXCLUDED.entry_fee,
    win_up_to = EXCLUDED.win_up_to,
    enabled = EXCLUDED.enabled;

