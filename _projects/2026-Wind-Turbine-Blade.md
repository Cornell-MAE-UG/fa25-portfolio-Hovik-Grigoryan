---
layout: project
title: Fluids Lab - Wind Turbine Blade Design
order: 1
description: Design, 3D printing and wind tunnel testing of a small wind turbine rotor
technologies: [Fusion 360, Python, Blade Element Momentum Theory, SLA 3D printing, Wind tunnel testing]
image: /assets/images/wt_cover.jpg
imagealt: Three-blade wind turbine rotor in the wind
---
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css" integrity="sha384-5TcZemv2l/9On385z///+d7MSYlvIEw9FuZTIdZ14vJLqWphw7e7ZPuOiCHJcFCP" crossorigin="anonymous">
<link rel="stylesheet" href="{{ '/assets/css/fea-wing.css' | relative_url }}">
<link rel="stylesheet" href="{{ '/assets/css/lab-pages.css' | relative_url }}">

For my MAE4272 - Fluids and Heat Transfer Laboratory course at Cornell, three teammates and I designed, 3D printed and wind tunnel tested the blades of a small three-blade wind turbine. The project ran through the whole engineering cycle: setting design targets from wind statistics, deriving the blade shape from aerodynamic theory, building the CAD, checking it against structural and size limits, writing a test protocol, measuring the rotor in Cornell's "Big Blue" wind tunnel, and finally comparing what we predicted with what we measured.

<div class="lab-facts">
  <div><b>4.36</b>Design tip-speed ratio</div>
  <div><b>1306 <small>rpm</small></b>Design rotor speed</div>
  <div><b>222 <small>mW</small></b>Best measured power, at 7.1 m/s</div>
  <div><b>27</b>Wind tunnel points plotted below</div>
</div>

**Run the Turbine**

Set the wind and the rotor speed, and follow the operating point along the curve we measured. The rotor turns at the speed you choose, slowed down 40 times. Drag it to look around.

<div class="fea" id="wt-lab">
  <div class="wing3d">
    <div class="w3-stage">
      <img class="w3-poster" src="{{ '/assets/images/wt_cover.jpg' | relative_url }}" alt="">
      <p class="w3-msg" role="status"></p>
      <div class="w3-side">
        <button type="button" data-act="in" aria-label="Zoom in"><i class="bi bi-zoom-in"></i></button>
        <button type="button" data-act="out" aria-label="Zoom out"><i class="bi bi-zoom-out"></i></button>
        <button type="button" data-act="reset" aria-label="Reset view"><i class="bi bi-arrow-counterclockwise"></i></button>
      </div>
      <div class="w3-legend" hidden><div>Angle of attack, ideal inflow estimate</div><div class="w3-bar"></div><div class="w3-ticks"><span style="left:0">−5°</span><span style="left:41%">7.3° design</span><span style="left:100%">25°</span></div></div>
    </div>
    <div class="fea-tabs" role="group" aria-label="View options">
      <button type="button" data-t="run" aria-pressed="true">Spin</button>
      <button type="button" data-t="wind" aria-pressed="true">Wind</button>
      <button type="button" data-t="aero" aria-pressed="false">Angle of attack</button>
    </div>
    <p class="w3-help">Drag to rotate, click and scroll or pinch to zoom. The blade is rebuilt from our chord, twist and airfoil section data. The hub and shaft are simplified.</p>
  </div>
  <div class="fea-card" style="margin-top:1rem">
    <div class="lab-sliders">
      <label class="big"><span>Wind speed <output id="wt-u-out">4.8 <small>m/s</small></output></span><input type="range" id="wt-u" min="3" max="8" step="0.1" value="4.8"></label>
      <label class="big"><span>Rotor speed <output id="wt-n-out">1306 <small>rpm</small></output></span><input type="range" id="wt-n" min="400" max="2500" step="1" value="1306"></label>
    </div>
    <div class="fea-tabs" role="group" aria-label="Example operating points">
      <button type="button" data-u="4.8" data-n="1306" aria-pressed="true">Our design point</button>
      <button type="button" data-u="7.1" data-n="1952" aria-pressed="false">Best test run</button>
      <button type="button" data-u="4.8" data-n="600" aria-pressed="false">Loaded too hard</button>
      <button type="button" data-u="4.8" data-n="2000" aria-pressed="false">Spinning too fast</button>
    </div>
    <div class="fea-tiles">
      <div><b id="wt-p">50 <small>mW</small></b>Shaft power, from the fit</div>
      <div><b id="wt-c">1.03 <small>%</small></b>Power coefficient, C<sub>P</sub></div>
      <div><b id="wt-l">4.34</b>Tip-speed ratio, λ</div>
      <div><b id="wt-t">0.052 <small>oz-in</small></b>Shaft torque</div>
    </div>
    <p class="fea-status" id="wt-status"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><span></span></p>
  </div>
  <div class="fea-card" style="margin-top:1rem">
    <h4>Four wind speeds fall close to one curve</h4>
    <p class="sub">Power coefficient, %. One fit runs through all four speeds, so it sits below the best points at 7.1 m/s.</p>
    <div class="fea-legend"><span><i style="background:#d3ecff"></i>4.9 m/s</span><span><i style="background:#8cc4f5"></i>5.5 m/s</span><span><i style="background:#4f95e0"></i>6.3 m/s</span><span><i style="background:#8b7bff"></i>7.1 m/s</span></div>
    <div class="fea-plot" id="wt-cp"></div>
  </div>
  <div class="fea-grid">
    <div class="fea-card"><h4>Shaft power, mW</h4><p class="sub" id="wt-power-sub">Line: fitted curve. Dots: measured.</p><div class="fea-plot" id="wt-power"></div></div>
    <div class="fea-card"><h4>Average power over the site's wind, mW</h4><p class="sub">Weibull wind, k = 5 and c = 5 m/s, at one fixed rotor speed.</p><div class="fea-plot" id="wt-mean"></div></div>
  </div>
</div>

**The Design Problem**

The blades had to meet the following requirements:
- Maximum blade length of 6 inches, measured from root to tip
- Compatible with the standard hub piece, 1 inch in radius, with a strictly dimensioned attachment
- Fixed rotor speed Ω, chosen by our team, but never above 2000 rpm
- Maximum axial distance from the attachment to the furthest downstream point on the blade strictly less than 2 inches, so the blades clear the nacelle
- Blades printed in Accura 25 resin (flexural strength 57 MPa), in one shared batch for the whole class
- Testing has to stay inside the limits of the B5Z magnetic particle brake: 5 oz-in of torque, 3500 rpm and 2 W of heat

The turbine is meant for a site where the wind follows a Weibull distribution with k = 5 and c = 5 m/s. Since the rotor spins at one fixed speed, the goal was not to maximize peak power but to maximize the **time-averaged power** over that wind distribution:

$$
E[P] = \int_0^\infty P(U)\,p(U)\,dU
$$

<img src="{{ 'assets/images/wt_weibull.png' | relative_url }}" alt="Weibull wind distribution with design point" width="552" loading="lazy">

With k = 5 the distribution is narrow. The most probable wind speed is 4.8 m/s, the mean is 4.6 m/s, and because power scales with U³ the wind energy peaks a little higher, at about 5.3 m/s. Almost all of the energy sits between 3.5 and 7 m/s. We chose the most probable wind, **U<sub>d</sub> = 4.8 m/s**, as our design point.

**Blade Design Approach**

We designed the blade with the classical Betz / Blade Element Momentum (BEM) optimum, in five steps:
1. **Design wind:** Weibull mode, U<sub>d</sub> = 4.8 m/s
2. **Tip-speed ratio:** λ<sub>d</sub> ≈ 4.4, which gives Ω<sub>d</sub> = λ<sub>d</sub>U<sub>d</sub>/R ≈ 1300 rpm, safely under the 2000 rpm limit
3. **Inflow angle** at each radius, from the local speed ratio λ<sub>r</sub>
4. **Chord and twist** from the inflow angle
5. **CAD and quality assurance:** loft a cambered section along the span, add the hub attachment, then check size, clearance, torque and stress

Steps 3 and 4 are the equations that set the blade's shape:

$$
\varphi(r) = \tan^{-1}\!\left(\frac{2}{3\lambda_r}\right), \quad \lambda_r = \lambda_d\,\frac{r}{R}, \qquad c(r) = \frac{8\pi r\,(1-\cos\varphi)}{B\,C_L}, \qquad \theta(r) = \varphi - \alpha
$$

The working assumptions behind this were: ideal Betz inflow (axial induction a = 1/3, wake rotation neglected), a cambered section holding C<sub>L</sub> ≈ 1.0 at α ≈ 7°, and three blades with low solidity.

A few of the key trade-offs:
- **Why λ ≈ 4.4 and not higher?** A higher tip-speed ratio gives narrower, flatter blades, but needs more rpm. At 2000 rpm the rotor would sit at λ = 6.7 at the design wind and would hit the brake's 2 W heat limit earlier in the high-wind tail of the distribution.
- **Why three blades and C<sub>L</sub> ≈ 1?** Three blades keep each chord printable (14 mm at the tip) while total solidity stays around 13%. A cambered section at α ≈ 7° gives high lift with a small chord.

After printing, we sliced the final STL at 40 radial stations and measured the chord and pitch angle of every section. A Betz-optimum inflow angle with **λ<sub>d</sub> = 4.36** and a constant **α = 7.3°** reproduces the twist to within 0.44° RMS, and the BEM chord formula with **C<sub>L</sub> = 1.06** reproduces the chord to about 0.1 mm RMS. This confirmed that the printed blade really is a near-exact Betz optimum for its design point, which corresponds to **Ω<sub>d</sub> ≈ 1306 rpm** at 4.8 m/s.

<img src="{{ 'assets/images/wt_chord_twist.png' | relative_url }}" alt="Chord and twist distributions compared with Betz-optimum curves" width="552" loading="lazy">

**Blade Geometry and CAD**

The resulting blade is wide and highly twisted at the root and thin and nearly flat at the tip:
- Chord: 53 mm at the root down to 14 mm at the tip
- Pitch angle: 34° at the root down to 1° at the tip
- Thickness ratio t/c: 14–17%
- Rotor solidity: 13.5%
- Rotor radius: R = 6 in (0.1524 m), made of the 1 in hub plus the 5 in blade

The airfoil is a cambered section (about 4% camber), with the same shape scaled along the span. The thickness ratio rises toward the tip because we kept a minimum printable thickness and a blunt trailing edge, which turned out to matter later.

<div class="lab-pair">
<figure><img src="{{ '/assets/images/wt_rotor.jpg' | relative_url }}" alt="Rendered three-blade rotor" loading="lazy">Assembled rotor</figure>
<figure><img src="{{ '/assets/images/wt_blade.jpg' | relative_url }}" alt="Rendered single blade with its hub attachment" loading="lazy">Single blade with its attachment</figure>
</div>

<img src="{{ 'assets/images/wt_sections.png' | relative_url }}" alt="Root, mid and tip airfoil sections" width="552" loading="lazy">

**Quality Assurance and Structural Checks**

Before printing, we submitted a quality assurance report showing the design met every requirement. The blade length is 5.00 in (limit 6 in) and the maximum axial distance is 1.66 in (limit 2 in). We also checked the twist orientation by looking at the blade head-on from the tip, verified that the blade is fully joined to the attachment piece, matched the attachment to the course dimensions, and engraved our group number, 161, on it for sorting after the batch print.

<img src="{{ 'assets/images/wt_blade_length.png' | relative_url }}" alt="CAD measurement of blade length, 5.00 inches" width="275" loading="lazy">
<img src="{{ 'assets/images/wt_blade_twist.png' | relative_url }}" alt="Blade twist viewed head-on from the tip" width="275" loading="lazy">

<img src="{{ 'assets/images/wt_hub_attachment.png' | relative_url }}" alt="Attachment piece with 0.325 inch neck dimension" width="275" loading="lazy">
<img src="{{ 'assets/images/wt_hub_radius.png' | relative_url }}" alt="Attachment piece root diameter, 0.49 inch" width="275" loading="lazy">

For the structural checks we used deliberately conservative upper bounds:
- **Maximum torque:** taken at U = 10 m/s (the Weibull probability of exceeding it is exp(−32), effectively zero) with the Betz limit C<sub>P</sub> = 16/27. This gives P = 26.5 W and T = 0.126 N·m at 2000 rpm. The brake's 5 oz-in limit is only reached above about 8.7 m/s, and the chance of that wind is about 10⁻⁷. The largest torque we actually measured was 0.19 oz-in.
- **Maximum bending stress:** using a thrust coefficient C<sub>T</sub> = 1 at 10 m/s, the thrust is 4.47 N in total, or 1.49 N per blade. Treating the blade as a cantilever under uniform load over the 127 mm span gives a root moment of 0.095 N·m. With the root section's I = 604 mm⁴ and extreme fiber distance of 3.61 mm, the bending stress is σ = Mc/I = 0.57 MPa, against 57 MPa flexural strength for Accura 25. That is a safety factor of about 100.

**Experimental Protocol**

Each group had 60 minutes of exclusive time in the wind tunnel, so the test plan had to be efficient. The rotor was mounted on a magnetic particle brake: increasing the brake current adds load torque and slows the rotor, and at every step we recorded wind speed, rpm, torque and power.

1. Mount the rotor, zero all sensors and log the free-spin speed with 0 mA of brake current
2. Run the tunnel at 4.9, 5.5, 6.3 and 7.1 m/s (measured with a pitot tube), bracketing both the design wind and the energy peak
3. At each speed, step the brake current from 0 to about 35 mA until the rotor stalls
4. In total we recorded 32 operating points, all inside the brake's torque, rpm and heat limits

Our original protocol planned to hold the rotor at the design rpm while varying the wind speed. In the tunnel we switched to a full brake sweep at every wind speed instead, because one sweep gives the whole dimensionless C<sub>P</sub>–λ curve, and from that curve the power at any fixed rotor speed can be computed afterwards.

The data were reduced with:

$$
P = T\,\Omega, \qquad \lambda = \frac{\Omega R}{U}, \qquad C_P = \frac{P}{\tfrac12\,\rho\,\pi R^2 U^3}, \qquad \rho = 1.2\ \text{kg/m}^3
$$

**Results**

As expected, power increases strongly with wind speed. The best measured shaft power rose from 55 mW at 4.9 m/s to 222 mW at 7.1 m/s. Each wind speed in the power chart at the top of the page is one brake sweep, from free spin on the right down to just before stall on the left. An interesting observation is that, unloaded, the rotor spins past the 2000 rpm limit above about 6 m/s (2081 rpm at 6.3 m/s and 2446 rpm at 7.1 m/s), so at a fixed rotor speed a load must always be connected to hold it down.

The key result of the project is the power coefficient against tip-speed ratio. Data from all four wind speeds fall close to one curve, and **the best measured points sit near the design tip-speed ratio**: λ = 4.35–4.44 at the three higher wind speeds and 3.97 at the lowest, against our design value λ<sub>d</sub> = 4.36. The curve fitted through all the data peaks a little lower, near λ = 3.8, but we have no points between λ ≈ 2.3 and 4 to pin the peak down. This supports the blade design method. The magnitude, however, was much lower than expected: the peak C<sub>P</sub> was 1.1–1.4%, against about 26% in our estimate. The peak C<sub>P</sub> also rises steadily with wind speed, from 1.07% at 4.9 m/s to 1.38% at 7.1 m/s, which points to a Reynolds number effect.

| Tunnel speed | Best power | λ at best | C<sub>P</sub> at best | Uncertainty |
|---|---|---|---|---|
| 4.9 m/s | 55 mW | 3.97 | 1.07% | ±9% |
| 5.5 m/s | 79 mW | 4.40 | 1.07% | ±8% |
| 6.3 m/s | 121 mW | 4.44 | 1.09% | ±6% |
| 7.1 m/s | 222 mW | 4.35 | 1.38% | ±5% |

From the fitted C<sub>P</sub>–λ curve we built the fixed-speed power curve, P(U) = C<sub>P</sub>(ΩR/U) · ½ρπR²U³, and integrated it against the Weibull distribution. At the design speed of 1306 rpm, the rotor averages **45 mW** over the Weibull wind, with a cut-in speed of 3.8 m/s.

<img src="{{ 'assets/images/wt_power_curve.png' | relative_url }}" alt="Fixed-speed power curves from the measured Cp-lambda fit" width="552" loading="lazy">

Repeating that integral for every possible fixed rotor speed shows that the measured curve favors a slightly lower speed:

| Fixed Ω | Weibull-mean power | vs. best |
|---|---|---|
| 1125 rpm (optimum) | 48.6 mW | — |
| 1306 rpm (our design) | 45.3 mW | −7% |
| 2000 rpm (limit) | 5.9 mW | −88% |

C<sub>P</sub> falls off steeply above λ ≈ 4.6, so running a bit too slow costs little while running too fast costs a lot. Our design speed was within 7% of the optimum, while running at the 2000 rpm limit would have lost almost all of the energy.

**Why the Power Was Lower Than Predicted**

The shape of the curve matched the design, but the measured power was roughly 20 times below our estimate (for example 55 mW at 4.9 m/s against 1.2 W predicted). We identified four likely causes:

<img src="{{ 'assets/images/wt_pred_vs_meas.png' | relative_url }}" alt="Predicted power, Betz limit and measured peak power versus wind speed" width="552" loading="lazy">

- **Low Reynolds number:** the chord Reynolds number was only about 1.7–2.0×10⁴. At these conditions thick cambered sections (ours are 14–17%) tend to suffer laminar separation and their lift-to-drag ratio collapses. The rise of C<sub>P</sub> with wind speed supports this.
- **Unmeasured friction:** the brake only measures the torque it absorbs, not bearing losses, and we never did a friction tare.
- **Torque calibration:** the measured torques were only about 4% of the brake's range. If the torque channel were actually in lb-in instead of oz-in, the peak C<sub>P</sub> would be 22%, close to our estimate. We could not confirm this, so we present the data as recorded.
- **Idealized estimate:** our 26% prediction assumed ideal Betz inflow, with no profile drag, tip loss or hub loss.

**Scorecard**

| Requirement | Result | Status |
|---|---|---|
| Blade ≤ 6 in, axial < 2 in | 5.00 in and 1.66 in | Met |
| Fits standard hub and prints | Printed, mounted and tested | Met |
| Fixed Ω ≤ 2000 rpm | Ω<sub>d</sub> ≈ 1300 rpm (needs load above 6 m/s) | Met |
| Brake limits | ≤ 0.19 oz-in, ≤ 2446 rpm, ≤ 0.22 W | Met |
| Structure (Accura 25) | 0.57 MPa vs 57 MPa | Met |
| Peak C<sub>P</sub> near design λ | Best points at λ = 3.97–4.44 vs λ<sub>d</sub> = 4.36 | Met |
| Power at design wind | 55 mW at 4.9 m/s vs 1.2 W predicted | Not met |
| Weibull-mean power | 45 mW at Ω<sub>d</sub> | Not met |

**What We Would Change in a Second Iteration**

- Use a thin (5–8%) cambered low-Reynolds airfoil with a sharp trailing edge, chosen from polars at Re ≈ 2×10⁴
- Retune the operating point to λ ≈ 4 and run at about 1100–1200 rpm, the Weibull optimum of our measured curve
- Replace the ideal Betz estimate with a full BEM prediction that includes drag, Prandtl tip and hub losses and the airfoil's low-Re polars
- Improve the test plan: 1 mA steps near the peak (our coarse steps left a gap in the data between λ ≈ 2.3 and 4), repeated points, up and down current sweeps to check hysteresis, a spin-down friction tare, and logging air temperature and pressure

The biggest lesson from this project was that an ideal-theory estimate can hide large real-world losses: the design method put the peak close to where we wanted it, but at this small scale the low Reynolds number dominated the efficiency.

**My Contributions**

Within the team, my personal contributions included the following:
- Fully designed and made the CAD model for the blades
- Created all the plots and tables presented above
- Participated in structural calculations, wind tunnel testing, data analysis
- Presented the design rationale, overview and results sections

<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js" integrity="sha384-cMkvdD8LoxVzGF/RPUKAcvmm49FQ0oxwDF3BGKtDXcEc+T1b2N+teh/OJfpU0jr6" crossorigin="anonymous" defer></script>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/contrib/auto-render.min.js" integrity="sha384-hCXGrW6PitJEwbkoStFjeJxv+fSOOQKOPbJxSfM6G5sWZjAyWhXiTIIAmQqnlLlh" crossorigin="anonymous" defer onload="renderMathInElement(document.querySelector('.project-body'))"></script>
<script src="{{ '/assets/js/plot-kit.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/wind-turbine.js' | relative_url }}" defer></script>
