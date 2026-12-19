---
name: astronomical-scale
description: Use when mapping SI positions into Three.js, rebasing the camera, zooming between scales, or diagnosing distant jitter and depth clipping.
---

# Camera-relative coordinates

Subtract the same floating origin in double precision from every position before scaling or uploading float buffers. Physics uses right-handed XY orbits, +Z up. The right-handed Three.js mapping is `(x, z, -y)`; scale by `1 / 149597870700` for one scene unit per AU in the system view.

| Data | Conversion |
|---|---|
| Body, trail, light, camera, target | `map(positionM - originM) / metresPerUnit` |
| Direction | `map(direction)` only |
| Picked point | `(X,-Z,Y)*metresPerUnit + originM` |

Example: camera at `(1 AU,0,0)`, body at `(1 AU + 1 m,0,0)`. The camera-relative result is `(6.68459e-12,0,0)` scene units. Casting both absolute positions to float32 first would give zero. Test this and the inverse transform. Avoid subtracting camera translation twice.

Keep trail samples in SI. Reproject all samples on rebase; update clipping planes for visible distances and the projection matrix after zoom. Rebase only the view, leaving the physics snapshot unchanged.
