# Environment Props

This directory holds small-scale environmental props used to dress the intro scene — street
furniture, decorations, and other supporting elements.

## What belongs here

- Street lamps and light poles
- Traffic lights and road signs
- Benches, bins, and bollards
- Trees, bushes, and planters
- Barriers, fences, and barriers
- Any other scene dressing that is **not** a vehicle or a full building

## Naming Convention

Use kebab-case and group by category with a prefix when helpful:

```
lamp-post.glb
street-bench.glb
traffic-light.glb
road-barrier.glb
tree-oak.glb
planter-box.glb
```

## Currently Available

_(No models yet — add GLB files and register them in AssetManager.ts)_

## Adding New Props

1. Export your prop as a GLB file (single binary, textures embedded).
2. Drop the file into this directory.
3. Register the filename in the `knownFiles.environment` array inside
   `components/intro/managers/AssetManager.ts`:

```ts
// AssetManager.ts — scanDirectory()
environment: ['lamp-post.glb', 'traffic-light.glb', 'street-bench.glb'],
```

`AssetManager.loadEnvironmentProps()` loads up to **5 props** to keep the scene performant.
Add higher-priority props earlier in the list.

## Recommended Sources

- [Kenney.nl — free CC0 city pack](https://kenney.nl/assets/city-kit-commercial)
- [Poly Pizza — low-poly props](https://poly.pizza)
- [Sketchfab — CC-licensed street furniture](https://sketchfab.com/search?features=downloadable&q=street+lamp&type=models)

## Performance Notes

- Environment props are the most numerous objects in the scene — keep them **lightweight**.
- Target **< 5 K polygons** per prop and **< 512 KB** per file.
- Share a single texture atlas across a whole prop set to reduce draw calls.
- Use `THREE.InstancedMesh` in code for repeated props (lamp posts, trees, etc.) rather than
  placing multiple copies of the same GLB model.
