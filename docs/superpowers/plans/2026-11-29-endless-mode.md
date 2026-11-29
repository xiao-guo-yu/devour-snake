# Endless Mode Implementation Plan

1. Replace the square board assumptions with active width/height coordinates while preserving the 45×45 campaign.
2. Add mode state, endless persistence, run statistics, buffs, stored body, and result data.
3. Add the Endless Mode entry to the main menu, endless HUD states, and endless result history.
4. Extend food generation and rendering with normal, energy, blue, purple, green, and red resources.
5. Add the smooth endless director for speed, enemy density, temporary walls, moving obstacles, and rival snakes.
6. Add the ten-boss endless cycle with countdowns, rewards, scaling, and campaign isolation.
7. Adapt all boss and shared combat coordinates to the active 80×45 arena.
8. Add focused debug hooks for deterministic verification.
9. Run syntax checks, desktop/mobile Playwright flows, visual screenshots, and campaign regression checks.
