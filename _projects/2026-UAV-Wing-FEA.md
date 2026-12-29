---
layout: project
title: Finite Element Analysis - UAV Wing
order: 0
description: Finite element model of a balsa and carbon fiber UAV wing, from flight loads to the speed at which it first fails
technologies: [Python, Gmsh, AeroSandbox, Finite Element Analysis, Vortex Lattice Method, Tet10 elements]
image: /assets/images/fea_cover.jpg
imagealt: Von Mises stress on the deformed UAV wing at 50 m/s
---
<link rel="stylesheet" href="{{ '/assets/css/fea-wing.css' | relative_url }}">

For my MAE4700 - Finite Element Analysis course at Cornell, two teammates and I built a finite element model of a real UAV wing: balsa ribs and stringers glued around two carbon fiber spars. We computed the flight loads, meshed every part of the CAD assembly, solved for deflection and stress, and found the airspeed at which the wing first reaches a material limit: **45.8 m/s** at a 5° angle of attack. We then hung a weight from the tip of the real wing to see how far off the model was.

**Fly the Wing**

This is our actual solution: the 121,114 surface triangles of the 234,772-element model. Rotate it, zoom in, and drag the airspeed to watch it bend and light up. The angle of attack stays at 5°, and the deformation is exaggerated five times to start.

<div class="fea" id="fea-explorer">
  <div class="wing3d" data-src="{{ '/assets/data/wing-fea.bin' | relative_url }}" data-label="Rotatable 3D model of the half-wing, colored by the selected result">
    <div class="fea-tabs" role="group" aria-label="Result shown">
      <button type="button" data-view="stress" aria-pressed="true">Stress</button>
      <button type="button" data-view="disp" aria-pressed="false">Displacement</button>
      <button type="button" data-view="fos" aria-pressed="false">Factor of safety</button>
      <button type="button" data-view="parts" aria-pressed="false">Materials</button>
    </div>
    <div class="w3-stage">
      <img class="w3-poster" src="{{ '/assets/images/fea_vonmises.jpg' | relative_url }}" alt="Von Mises stress on the deformed wing at 50 m/s">
      <p class="w3-msg" role="status"></p>
      <div class="w3-side">
        <button type="button" data-act="in" aria-label="Zoom in"><i class="bi bi-zoom-in"></i></button>
        <button type="button" data-act="out" aria-label="Zoom out"><i class="bi bi-zoom-out"></i></button>
        <button type="button" data-act="reset" aria-label="Reset view"><i class="bi bi-arrow-counterclockwise"></i></button>
        <button type="button" data-act="full" aria-label="Full screen"><i class="bi bi-arrows-fullscreen"></i></button>
      </div>
      <div class="w3-legend"></div>
      <div class="w3-spot" hidden><i></i><span></span></div>
      <div class="w3-tip" hidden></div>
    </div>
    <div class="w3-row">
      <div class="fea-tabs" role="group" aria-label="View options">
        <button type="button" data-toggle="mesh" aria-pressed="false">Mesh</button>
        <button type="button" data-toggle="explode" aria-pressed="false">Explode parts</button>
        <button type="button" data-toggle="ghost" aria-pressed="true">Unloaded shape</button>
        <button type="button" data-toggle="spin" aria-pressed="true">Spin</button>
        <button type="button" data-act="critical">Zoom to the weakest spot</button>
      </div>
      <label class="w3-range">Deformation <input type="range" data-range="scale" min="1" max="10" step="1" value="5"> <b class="w3-scale">5×</b></label>
    </div>
    <p class="w3-help">Drag to rotate, click and scroll or pinch to zoom, Shift-drag to pan. Hover over any part to read its values.</p>
  </div>
  <div class="fea-card" style="margin-top:1rem">
    <div class="fea-control">
      <div class="fea-speed" id="fea-v-out">50.0 <small>m/s</small></div>
      <input type="range" id="fea-v" min="27" max="50" step="0.1" value="50" aria-label="Airspeed in metres per second">
      <div class="fea-tabs" role="group" aria-label="Analyzed flight cases">
        <button type="button" data-v="27" aria-pressed="false">27 m/s</button>
        <button type="button" data-v="45" aria-pressed="false">45 m/s</button>
        <button type="button" data-v="50" aria-pressed="true">50 m/s</button>
        <button type="button" id="fea-play"><i class="bi bi-play-fill"></i> Sweep</button>
      </div>
    </div>
    <div class="fea-tiles">
      <div><b id="t-tip">32.1 <small>mm</small></b>Mean spar-tip rise</div>
      <div><b id="t-max">40.0 <small>mm</small></b>Largest displacement</div>
      <div><b id="t-vm">209.2 <small>MPa</small></b>Peak von Mises stress</div>
      <div><b id="t-fos">0.84</b>Minimum factor of safety</div>
    </div>
    <p class="fea-status over" id="fea-status"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><span>Over the limit: the peak shear in rib Body111 passes the balsa allowable.</span></p>
  </div>
  <div class="fea-card" style="margin-top:1rem">
    <h4>The factor of safety falls below 1 at 45.8 m/s</h4>
    <p class="sub">Minimum factor of safety. Green dots are the three speeds we solved, the white dot is your airspeed.</p>
    <div class="fea-plot" id="fea-fos"></div>
  </div>
  <div class="fea-grid">
    <div class="fea-card">
      <h4>Spar deflection</h4>
      <p class="sub">Upward, mm. Gray lines are 27, 45 and 50 m/s.</p>
      <div class="fea-plot" id="fea-defl"></div>
    </div>
    <div class="fea-card">
      <h4>Main spar axial stress</h4>
      <p class="sub">Upper ledge, MPa. Negative is compression.</p>
      <div class="fea-plot" id="fea-stress"></div>
    </div>
  </div>
</div>

We solved three cases directly. At a fixed angle of attack and air density the loads grow with V², and the model is linear, so deflections and stresses follow V² too while the factor of safety follows 1/V². That is how the slider fills in the speeds between them.

| Airspeed | Mean spar-tip rise | Max displacement | Max von Mises | Min factor of safety |
|---|---|---|---|---|
| 27 m/s | 9.36 mm | 11.66 mm | 61.00 MPa | 2.883 |
| 45 m/s | 25.99 mm | 32.39 mm | 169.45 MPa | 1.038 |
| 50 m/s | 32.08 mm | 39.98 mm | 209.19 MPa | 0.841 |

**Where It Fails First**

The highest stress and the first failure are in different places. The peak von Mises stress is always on the aft carbon fiber spar, 0.79 mm outboard of the clamp, but the spars still have a factor of safety above 3 there. The part that reaches its limit first is a balsa rib near the leading edge, in shear between the grain direction and the radial direction of the wood.

<div class="fea fea-card">
  <h4>At 50 m/s both critical ribs pass the balsa shear allowable</h4>
  <p class="sub">Peak longitudinal-radial shear stress, MPa</p>
  <div class="fea-legend"><span><i style="background:#0f6e4f"></i>27 m/s</span><span><i style="background:#199e70"></i>45 m/s</span><span><i style="background:#7fe0bd"></i>50 m/s</span></div>
  <div class="fea-plot" id="fea-shear"></div>
</div>

Setting the factor of safety to 1 gives the critical speed from any single case:

V<sub>crit</sub> = V √FS = 27 m/s × √2.883 = **45.8 m/s**

At 50 m/s, 21 elements in the two critical ribs are over the limit, with a combined volume of only 3.2 mm³. This is the predicted start of local shear failure in the balsa. A small crack in that spot would most likely not bring the whole wing down.

**How It Vibrates**

We also reused the model, on the 151,686-element mesh, to find the natural frequencies of the clamped half-wing. These are its first bending modes in each direction and its first twisting mode, slowed down so they can be seen. The motion is exaggerated, and color shows how much each point moves relative to the largest motion.

<div class="fea">
  <div class="wing3d" data-kind="modes" data-src="{{ '/assets/data/wing-fea.bin' | relative_url }}" data-label="Rotatable 3D animation of the selected vibration mode">
    <div class="fea-tabs" role="group" aria-label="Vibration mode">
      <button type="button" data-mode="0" aria-pressed="true">Up and down, 35.1 Hz</button>
      <button type="button" data-mode="1" aria-pressed="false">Fore and aft, 37.8 Hz</button>
      <button type="button" data-mode="2" aria-pressed="false">Twist, 68.3 Hz</button>
      <button type="button" data-toggle="play" aria-pressed="true">Animate</button>
    </div>
    <div class="w3-stage">
      <p class="w3-msg" role="status"></p>
      <div class="w3-side">
        <button type="button" data-act="in" aria-label="Zoom in"><i class="bi bi-zoom-in"></i></button>
        <button type="button" data-act="out" aria-label="Zoom out"><i class="bi bi-zoom-out"></i></button>
        <button type="button" data-act="reset" aria-label="Reset view"><i class="bi bi-arrow-counterclockwise"></i></button>
        <button type="button" data-act="full" aria-label="Full screen"><i class="bi bi-arrows-fullscreen"></i></button>
      </div>
    </div>
  </div>
</div>

**From CAD to Loads**

The wing uses a NACA 4412 airfoil and spans about 6 ft. The half-wing we analyzed has 30 balsa solids and two hollow carbon fiber tubes. We left the flaps and ailerons out of the structural mesh.

<img src="{{ '/assets/images/fea_cad.jpg' | relative_url }}" alt="CAD assembly of the wing, assembled and exploded by body group" width="552" loading="lazy">

We estimated the lift with the vortex lattice method in AeroSandbox, using both halves of the wing so that their interaction was included. We then moved the panel loads onto the structure:
1. Keep the aerodynamic panels that act on the fixed part of the half-wing
2. Assign their forces and moments to the neighboring ribs
3. Spread them over the upper face of each rib so that all three force and all three moment components are reproduced
4. Integrate with the quadratic shape functions to get the nodal forces

This keeps both the bending and the twisting effect of the lift. The spar roots are clamped where the wing meets the body.

<img src="{{ '/assets/images/fea_loads.jpg' | relative_url }}" alt="Panel pressure, planform partition and spanwise line load at 27 m/s" width="552" loading="lazy">

**Mesh and Glue Joints**

We meshed the balsa parts in Gmsh with 10-node quadratic tetrahedra (Tet10), which capture bending much better than linear ones. The spars got their own structured mesh, with control over the elements through the tube wall and around it.

- **Stiffness:** K<sub>e</sub> = ∫ BᵀDB dΩ for each element, with four-point quadrature, assembled into a sparse global matrix
- **Materials:** both are orthotropic. The balsa grain follows the chord in the ribs and the length of the spanwise parts, and the carbon fiber axes follow the tube
- **Glue joints:** the parts are meshed separately, so their nodes do not line up. We tied each joint by interpolating displacements from the neighboring part, which recovered 111 wood-to-wood joints and both spar connections at all nine ribs

<img src="{{ '/assets/images/fea_joints.jpg' | relative_url }}" alt="Grain directions, joint ties with load patches, and the tube wall mesh" width="552" loading="lazy">

**Is the Mesh Fine Enough?**

<div class="fea fea-card">
  <h4>The last refinement changed the peak stress by only 1%</h4>
  <p class="sub">Maximum von Mises stress at 27 m/s, MPa. The axis starts at 57.</p>
  <div class="fea-plot" id="fea-mesh"></div>
</div>

| Mesh | Tet10 elements | Balsa element size |
|---|---|---|
| Coarse | 66,156 | 13 mm |
| Medium | 87,329 | 9 mm |
| Fine | 151,686 | 7 mm |
| Extra fine | 234,772 | 5.25 mm |

Going from fine to extra fine added 54.8% more elements and moved the peak stress from 60.39 to 61.00 MPa. We used the extra-fine mesh for the final results.

**Testing the Real Wing**

We rested one half of the assembled wing on a table, let the other half hang past the edge, and hung 10 lbf (44.48 N) from the tip.

<img src="{{ '/assets/images/fea_tip_test.jpg' | relative_url }}" alt="Static tip load test of the assembled wing on a workshop table" width="552" loading="lazy">

| | Tip deflection |
|---|---|
| FEM prediction | 0.784 in |
| Measured | 0.66 in |
| Difference | 0.124 in (15.8% of the prediction) |

The real wing was stiffer than the model, and the gap missed our 10% target. The most likely sources are:
- **Balsa properties:** the supplier gave no values, so we used averages from the literature, and balsa varies a lot between suppliers
- **Loads:** our vortex lattice analysis gave lift but no drag
- **Boundary conditions:** the model assumes rigid clamps and perfect glue joints, and a table edge is only an approximation of a clamp

**What We Would Do Next**

- Measure the directional properties of our actual balsa, then repeat the tip test
- Add drag to the aerodynamic loads

The biggest lesson for me was that the part with the highest stress is not necessarily the part that breaks first. In a wing made of two very different materials, each stress has to be compared with the strength of its own material in its own direction.

<script src="{{ '/assets/js/fea-viewer.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/fea-wing.js' | relative_url }}" defer></script>
