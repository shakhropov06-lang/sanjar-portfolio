# 3D Asset Directory

This directory contains all GLB/GLTF models used in the portfolio intro scene.

## Directory Structure

```
models/
├── cars/          # Vehicle models (primary scene subject)
├── buildings/     # Architectural / city-block models
├── environment/   # Street props, furniture, decorative elements
└── city/          # Full city scene models (legacy / reference)
```

## Naming Conventions

All files must use **kebab-case** lowercase names, e.g. `sports-car.glb`, `lamp-post.glb`.

Supported formats:

| Format | Extension | Notes |
|--------|-----------|-------|
| GL Transmission Format Binary | `.glb` | Preferred — single self-contained file |
| GL Transmission Format + textures | `.gltf` + `.bin` | Supported, but GLB is simpler to deploy |

## How AssetManager Finds Models

`AssetManager.ts` scans each sub-directory by issuing HTTP `HEAD` requests against a known
candidate list. To register a new model so it is picked up automatically, add its filename to
the `knownFiles` map inside `scanDirectory()` in `AssetManager.ts`.

### Priority-Based Car Selection

When `loadCarModel()` is called without a `preferredModel` argument, the manager picks the
first available file from a priority list:

1. `bmw-m4.glb`
2. `sports-car.glb`
3. `racing.glb`
4. `lamborghini.glb`
5. `ferrari.glb`
6. `porsche.glb`
7. Any other car / vehicle GLB

## Performance Guidelines

- Keep individual model files **under 5 MB**.
- Target **< 100 K polygons** per model (< 30 K for environment props).
- Prefer **Draco-compressed** GLB files — the loader has the Draco decoder pre-configured.
- Use a single texture atlas per model where possible.

## Licenses

Only include models with licenses that allow public web use, such as:

- **CC0** (Public Domain)
- **CC BY 4.0** (Attribution required — add credit to `CREDITS.md`)
- **CC BY-NC 4.0** (Non-commercial use only)

See [Sketchfab](https://sketchfab.com) and [Poly Pizza](https://poly.pizza) for free CC-licensed
3D models.
