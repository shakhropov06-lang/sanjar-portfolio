# Car Models

## How to add a real car model:

### Option 1: Download from Sketchfab (Free & Legal)
1. Go to https://sketchfab.com/search?features=downloadable&licenses=322a749bcfa841b29dff1e8a1bb74b0b&licenses=b9ddc40b93e34cdca1fc152f39b9f375&q=sports+car&type=models
2. Find a car model with "CC Attribution" or "CC0" license
3. Click "Download 3D Model" → Choose "glTF Binary (.glb)"
4. Save the .glb file to this directory
5. Name it something like: `sports-car.glb` or `bmw-m4.glb`

### Option 2: Use These Direct Links (Free CC-BY Licensed Models)

**BMW M4 Competition** (Highly Recommended!)
- Link: https://sketchfab.com/3d-models/bmw-m4-competition-m-package-2f5795fc31ab4a84bfd11fec3b6f12a7
- Download GLB and save as: `bmw-m4.glb`
- License: CC Attribution
- Credit: SRT Performance™

**Lamborghini Terzo Millennio**
- Link: https://sketchfab.com/3d-models/free-lamborghini-terzo-millennio-7ad3dffa9d344c3c978eafcc220cb709
- Download GLB and save as: `lamborghini.glb`
- License: Free to download
- Credit: SDC PERFORMANCE™️

### Option 3: Simple Race Car (Smaller file)
- Search Sketchfab for: "Low poly race car"
- Filter by: Downloadable + CC licenses
- Choose one with < 50K polygons for better performance

## After adding a new car model:

The AssetManager will automatically detect and load it! Priority order:
1. `sports-car.glb`
2. `racing-car.glb`
3. `bmw-m4.glb`
4. `lamborghini.glb`
5. Any other .glb file in this folder

## Performance Tips:
- Keep file size under 5MB
- Prefer models with < 100K polygons
- GLB format is compressed and faster than GLTF
