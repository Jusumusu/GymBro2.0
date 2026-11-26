# Interactive anatomy rendering investigation

This is an isolated design prototype; the approved app still uses Athletic Atlas until the user selects a 3D treatment. The supplied screenshot guides the full-body silhouette, red muscle/tendon separation and readable surface boundaries. It supplies no licensed mesh data.

| Approach | Fit for the existing application | Decision |
| --- | --- | --- |
| Three.js | Mature loaders, materials and raycasting; useful if the eventual asset pipeline needs glTF, compressed textures, animation or authoring tools. Requires a new vendored/runtime dependency and dependency updates. | Strong future integration option; no such asset pipeline is needed by the original procedural review model. |
| React Three Fiber | Adds a React scene lifecycle on top of Three.js. Gym Bro currently uses native ES modules and direct DOM rendering. | Adds an unrelated UI framework for this scope. |
| Babylon.js | Broad scene, asset and engine facilities; capable picking and performance tools. | More engine infrastructure than this one fixed anatomical scene needs. |
| Native WebGL 1 | Supported indexed 3D geometry, depth testing, real lighting and actual triangle intersection with a small local module. No remote runtime/assets required. | Chosen for the bounded proof of concept. Renderer, picking and cleanup remain explicit and testable. |

These are architecture tradeoffs, not measured cross-engine performance claims. The final approved implementation can adopt a maintained engine if production requirements warrant it.

`renderer.js` imports the original named geometry from `model.js`. Each independent muscle is an indexed finite-volume mesh with normals and UV coordinates. Its positions project through a perspective camera and are depth tested against all other anatomical surfaces. Front, back and side views expose different real surfaces. The renderer never transforms a photograph, SVG card or collection of flat views.

The A shader adds fine longitudinal fibers and a matte red muscle/tendon presentation. B uses a cooler satin anatomical presentation. C removes the surface fiber treatment and uses restrained porcelain shading. Original geometry also varies by concept. Training fill changes the muscle's actual shader material; selection adds a separate surface rim. Neutral, primary, secondary and stabilizing classes remain distinct. Fine regions sharing a canonical muscle group share the existing aggregate; the prototype does not invent separate shoulder-head or trapezius histories.

Scenario counts come from `scenarios.js`, which uses the real completed-set contribution engine. A conventional squat therefore does not invent a hamstring contribution missing from the approved metadata. Relative colors represent classifications, not activation or growth percentages. The viewer accepts actual `muscleSets` counts unchanged.

The orbit camera supports unbounded yaw, bounded vertical angle (±0.62 radians), bounded zoom, two-pointer pinch, wheel zoom and keyboard controls. A seven-pixel movement threshold distinguishes taps from orbit gestures; a pinch never selects a muscle. Picking casts a ray through the current inverse view/projection matrix and finds the nearest actual triangle, including structural occluders.

Rendering is requested only on camera/material/size changes and during brief decaying inertia. Reduced Motion disables inertia. Intersection and document visibility pause frames; device pixel ratio is capped at 1.65. Every observer, event listener, frame, shader, program and GPU buffer is released by `destroy()`. WebGL context loss pauses drawing and restoration rebuilds resources. A capability failure supplies canonical muscle-name controls and leaves training information accessible.

The original procedural model needs no remote asset load or texture decode. Once the modules are loaded, scenarios, orbit, picking and theme changes work offline. The review's own scoped offline cache is responsible for offline reload. Production integration must add approved model/runtime files to the existing digest-verified shell; that integration remains pending selection.

Use `getDiagnostics()` for geometry counts, frame/draw counts, active GPU buffer count, last CPU submission duration, camera bounds and lifecycle state. CPU frame duration does not measure full GPU work. Chromium software-renderer measurements do not certify physical iPhone/WebKit or Android performance.
