---
name: celestial-rendering
description: Use when shading planets and stars, enlarging bodies for visibility, handling day/night boundaries, or adding rings and atmospheres.
---

# Celestial appearance

Treat meshes as views of a read-only snapshot. Check `threejs-materials-lighting` for the installed Three.js release and `astronomical-scale` for origin changes.

| Quantity | Purpose |
|---|---|
| `radiusM` | Physical contact, reported size and physical calculations |
| `radiusM * displayFactor / metresPerUnit` | Mesh, visual selection and atmosphere shell scale |
| Albedo, emissive colour maps | `THREE.SRGBColorSpace` for sRGB images |
| Normal, roughness, masks | `THREE.NoColorSpace` |

Example: enlarging an Earth-sized mesh 100× leaves its physical radius at 6,371,000 m. Label enhanced visibility and make true scale use factor 1. Toggle both modes at a frozen tick and compare the snapshot byte-for-byte.

Use a separate light at the stellar centre: emissive material alone does not light nearby objects. Verify the terminator faces the star before adding bloom. Output colour conversion happens once. Dispose owned buffers, materials and textures on removal, keeping shared textures alive until the last user releases them.
