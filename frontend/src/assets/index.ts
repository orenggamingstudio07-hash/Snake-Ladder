// Backgrounds
import jungleBg from './backgrounds/jungle_game_background.png';
import woodenBg from './backgrounds/start_screen_wooden_background.png';

// Branding
import gameLogo from './branding/start_screen_logo.png';
import tabletopCrest from './branding/tabletop_emblem_v2.png';

// Decorations
import decorativePanel from './decorations/start_screen_decorative_panel.png';
import diceMascot from './decorations/start_screen_dice.png';
import snakeLadderMascot from './decorations/start_screen_snake_ladder_mascot.png';

// Board
import board100Cells from './game-board/board/board_100_cells.png';

// Snakes (PNG & SVG)
import snakeGreenPng from './game-board/snakes/snake_green.png';
import snakeRedPng from './game-board/snakes/snake_red.png';
import snakeBluePng from './game-board/snakes/snake_blue.png';
import snakePurplePng from './game-board/snakes/snake_purple.png';
import snakeGreenSvg from './game-board/snakes/snake_green.svg';
import snakeRedSvg from './game-board/snakes/snake_red.svg';
import snakeBlueSvg from './game-board/snakes/snake_blue.svg';
import snakePurpleSvg from './game-board/snakes/snake_purple.svg';

// Ladders (PNG & SVG)
import ladderWoodenPng from './game-board/ladders/ladder_wooden.png';
import ladderGoldenPng from './game-board/ladders/ladder_golden.png';
import ladderWoodenSvg from './game-board/ladders/ladder_wooden.svg';
import ladderGoldenSvg from './game-board/ladders/ladder_golden.svg';

// Tokens
import tokenRed from './game-board/tokens/token_red.png';
import tokenGreen from './game-board/tokens/token_green.png';
import tokenBlue from './game-board/tokens/token_blue.png';
import tokenYellow from './game-board/tokens/token_yellow.png';

// UI Assets
import panelWooden from './ui/panel_wooden.png';
import panelParchment from './ui/panel_parchment.png';
import buttonPlayNow from './ui/button_play_now.png';
import buttonCancel from './ui/button_cancel.png';
import matchmakingTimer from './ui/matchmaking_timer.png';
import rewardCoins from './ui/reward_coins.png';
import rewardCrown from './ui/reward_crown.png';
import rewardTrophy from './ui/reward_trophy.png';

// Avatars
import avatar1 from './avatars/avatar_01_blue_hoodie_male.png';
import avatar2 from './avatars/avatar_02_pink_dress_female.png';
import avatar3 from './avatars/avatar_03_green_shirt_glasses_male.png';
import avatar4 from './avatars/avatar_04_yellow_shirt_glasses_female.png';

// Configs
import sampleBoardMapping from './game-board/config/sample_board_mapping.json';
import boardLayoutReference from './game-board/config/board_layout_reference.json';

export const GAME_ASSETS = {
  backgrounds: {
    jungle: jungleBg,
    wooden: woodenBg,
  },
  branding: {
    logo: gameLogo,
    crest: tabletopCrest,
  },
  decorations: {
    panel: decorativePanel,
    dice: diceMascot,
    snakeMascot: snakeLadderMascot,
  },
  board: {
    cells100: board100Cells,
    referenceHd: board100Cells,
    sampleMapping: sampleBoardMapping,
    layoutReference: boardLayoutReference,
  },
  snakes: {
    green: snakeGreenPng,
    red: snakeRedPng,
    blue: snakeBluePng,
    purple: snakePurplePng,
    svg: {
      green: snakeGreenSvg,
      red: snakeRedSvg,
      blue: snakeBlueSvg,
      purple: snakePurpleSvg,
    },
  },
  ladders: {
    wooden: ladderWoodenPng,
    golden: ladderGoldenPng,
    svg: {
      wooden: ladderWoodenSvg,
      golden: ladderGoldenSvg,
    },
  },
  tokens: {
    RED: tokenRed,
    GREEN: tokenGreen,
    BLUE: tokenBlue,
    YELLOW: tokenYellow,
  },
  // Legacy / convenience mapping for backwards compatibility
  game: {
    snake: snakeGreenPng,
    ladder: ladderWoodenPng,
    tokens: {
      RED: tokenRed,
      YELLOW: tokenYellow,
      BLUE: tokenBlue,
      GREEN: tokenGreen,
    },
  },
  ui: {
    panelWooden,
    panelParchment,
    buttonPlayNow,
    buttonCancel,
    matchmakingTimer,
    rewardCoins,
    rewardCrown,
    rewardTrophy,
  },
  avatars: {
    avatar1,
    avatar2,
    avatar3,
    avatar4,
    list: [avatar1, avatar2, avatar3, avatar4],
  },
};

export default GAME_ASSETS;
