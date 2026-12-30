# FormFrames

Every move, frame by frame. FormFrames is an animated, searchable library of exercises, built with React and Fluent UI React v9. Everything runs in the browser.

## Run it

```bash
npm install
npm run dev
```

To build a static site into `dist/`, run `npm run build`. The output works from any folder or static host.

## Where things live

- `src/data/exercises.ts` holds the exercise list: names, sections, equipment tags, steps, tips and safety notes. A variant can carry its own steps and tips.
- `src/anim/animations.ts` defines each animation as keyframe poses plus its equipment.
- `src/anim/engine.ts` is the small skeletal animation engine (forward and inverse kinematics). Poses are written in real 3D: x forward, y up, z out to the side, with the floor at 0. Hands and feet get a target plus the direction the elbow or knee points.
- `src/anim/kit.ts` describes equipment as shapes that render as SVG in the cards and as meshes in 3D.
- `src/anim/Viewer3D.tsx` is the rotatable three.js viewer in the details panel. It loads on demand, so the card grid stays light.
- `src/components/` contains the cards, table view and details drawer.

In dev mode, open `/?sheet` to see every keyframe of every animation. Use `/?sheet=leg,curl` to filter by exercise id.

## Deploy

Every push to `main` builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml`.
