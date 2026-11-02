# Illustrated mobile interface

The interface uses warm ivory, midnight ink, muted coral, teal and gold. Mobile
navigation stays at the bottom; larger screens gain wider grids and a split hero.
Role information is presented as illustrated cards, a short action summary,
timing, and expandable interaction notes. The playbook includes an illustrated
night/discussion/vote walkthrough and detailed rule chapters for both modes.
Public game information uses only existing public projections. Private role and
teammate information remains restricted to the player's own private projection.

The owner can close an unstarted lobby and immediately open new game setup.
Guests can release their own lobby seat. During a match, leaving the screen keeps
the player's existing seat and recovery behavior.

## Illustration source

Generated with the built-in image generation tool. Original:
`public/art/mafia-night-editorial.png`. The mobile delivery asset is
`public/art/mafia-night-editorial.jpg` (approximately 490 KB). Role and phase
illustrations are code-native SVG in `src/app/RoleArt.tsx`.

Generation prompt:

> Use case: illustration-story. Asset: original editorial hero illustration for Mafia Night, a premium mobile social-deduction party game. Create a polished landscape illustration (about 3:2) with the visual sophistication of a beautifully printed contemporary board-game cover. A charming moonlit European town, warm glowing windows, three anonymous stylish guests in evening clothes in foreground, one holding a theatrical half-mask beside their face, secretive but inviting, no scary expressions. Oversized luminous cream moon, sculptural cypress and rooftops, subtle art-deco geometry and crisp layered paper-cut forms, delicate grain like premium screenprint. Refined midnight ink/navy and rich petrol teal, warm parchment, muted terracotta coral, small antique gold highlights. Strong graphic silhouettes, beautiful light/dark contrast and depth, tasteful sophisticated colorful details, no muddy monochrome. Composition must read beautifully as a small mobile card, faces stylized, no realistic identifiable people. NO text, letters, logos, numbers, UI, borders, weapons, blood, watermarks. Render a complete finished illustration, not a UI mockup.

## Verification status

113 unit/policy tests and the production build passed before the user's request
to stop testing. No further tests were run after that request. New lobby emulator
cases are included but have not been run; final gameplay acceptance is left to
the user as requested. No paid service or billing configuration was added.
