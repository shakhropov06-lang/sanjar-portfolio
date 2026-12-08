# Building Models

This directory holds architectural and city-block GLB models used to populate the background
of the intro scene.

## What belongs here

- City blocks, skylines, and multi-building scenes
- Individual building / skyscraper models
- Bridges, overpasses, and large structural elements

## Naming Convention

Use kebab-case and be descriptive:

```
city-block.glb
skyscraper-glass.glb
bridge-suspension.glb
downtown-block.glb
```

## Currently Available

| File | Description |
|------|-------------|
| `box.glb` | Placeholder geometry used during development |

## Adding New Models

1. Export your model as GLB (preferred) or GLTF from your DCC tool (Blender, Maya, etc.).
2. Drop the file into this directory.
3. Register the filename in the `knownFiles.buildings` array inside
   `components/intro/managers/AssetManager.ts` so the manager can discover it.

```ts
// AssetManager.ts — scanDirectory()
buildings: ['city-block.glb', 'skyscraper-glass.glb'],
```

## Recommended Sources

- [Sketchfab — CC-licensed architecture](https://sketchfab.com/search?features=downloadable&q=city+building&type=models)
- [Poly Pizza — low-poly city packs](https://poly.pizza)
- Export from Blender using the built-in glTF 2.0 exporter

## Performance Notes

- Buildings are loaded via `AssetManager.loadBuildingModels()` — all files in the candidate
  list are fetched in parallel.
- Keep building models **< 10 MB** each; complex city scenes can be up to **20 MB** if
  Draco-compressed.
- Aim for **< 200 K polygons** per building model.
- Use baked ambient occlusion and lightmaps to reduce real-time lighting cost.
