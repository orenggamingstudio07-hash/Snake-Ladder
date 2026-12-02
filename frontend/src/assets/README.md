# Snake & Ladder Game Assets (React)

## Install
Copy the CONTENTS of this ZIP's folder into: `E:\Snake&Ladder\frontend\src\assets\`.
The existing project must not be overwritten or regenerated.

## Main file paths
- `game-board/board/board_100_cells.png` 1200x1200 static numbered board; squares 1-100 zigzag correct.
- `game-board/snakes/` standalone transparent snake PNGs + SVGs.
- `game-board/ladders/` standalone transparent ladder PNGs + SVGs.
- `game-board/tokens/` four individual transparent player tokens.
- `game-board/config/sample_board_mapping.json` illustrative sample mappings, NOT extracted from the supplied reference and NOT validated for overlay visual alignment.
- `game-board/config/board_layout_reference.json` approximate board artwork pixel geometry.
- `backgrounds/` full-bleed images (NOT transparent).
- `branding/`, `decorations/`, `avatars/`, `ui/` separate assets for screens.

## Important implementation notes
1. Always use server-provided board mapping for live games; sample mapping is local visual development only.
2. Build a square board container using aspect-ratio: 1 / 1. Put the numbered board image and SVG overlays inside the same exact 1200x1200 reference coordinate system.
3. Render token position separately from snakes/ladders. Position 0 is off-board (start area), 100 is top-left.
4. A single PNG snake may not visually align head and tail after a simple rotation; create an SVG path/mask or transform the object with tested anchors if needed. Do not pretend a straight-rotated image can connect arbitrary squares.
5. Accurate token movement and collision follow backend state, not picture placement.
6. Buttons and forms must be actual accessible React elements; PNGs are decorative skins.
7. Some assets might have edge glow / semitransparent pixels. Avoid trimming too aggressively.

See `ANTIGRAVITY_PROMPT.txt` for complete integration instructions.
