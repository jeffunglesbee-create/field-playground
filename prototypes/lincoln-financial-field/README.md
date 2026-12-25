# Lincoln Financial Field — procedural 3D study

An isolated browser-based architectural prototype for FIELD. It is deliberately separate from the main Playground page.

## Open locally

Serve this directory over HTTP(S), then open `index.html`. The page imports Three.js 0.187.0 and OrbitControls from jsDelivr, so an internet connection is required. WebGL2 is required.

## Included

- Parametric stadium massing, seating tiers and instanced seat geometry.
- Twin long-span wing-canopy studies with exposed steel members and cross-bracing.
- Brick/concrete/glass facade elements, concourse bands, scoreboards and field markings.
- Four camera presets: aerial, interior, roof structure and field level.
- Day/night lighting controls and orbit/zoom interaction.
- Procedural surroundings, access roads, parking stripes and tree masses.

## Accuracy and provenance

This is a visual architectural study, not a survey-grade or construction model. The geometry is authored from broad public visual references and proportion targets; exact as-built dimensions, truss profiles, seat counts, facade bays and roof connections have not been verified against architectural drawings, LiDAR or photogrammetry. The canopy and seating geometry are approximations and must not be presented as measured.

The playing surface is a simplified NFL-sized rectangle. Field graphics, signage and scoreboards are generic; there is no live game feed or GIO integration in this first pass.

## Next validation gates

1. Browser-load and console-error check on desktop and iPad Safari.
2. Compare aerial and interior camera silhouettes against current reference photography.
3. Correct the roof profile, bowl rake, facade openings and stadium proportions from measured references.
4. Add detailed end-zone / team branding only after source and trademark treatment are agreed.
5. Add game-state and player layers only after the venue model passes visual review.
