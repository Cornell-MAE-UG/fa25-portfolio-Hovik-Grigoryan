---
layout: project
title: System Dynamics - Coffee Heater 
order: 5
description: PID control system that heats up coffee
technologies: [MATLAB, System Dynamics, PID control, Laplace transforms, ode45]
image: /assets/images/coffee-heater-plate.jpg
imagealt: A coffee mug on a heating plate
---
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css" integrity="sha384-5TcZemv2l/9On385z///+d7MSYlvIEw9FuZTIdZ14vJLqWphw7e7ZPuOiCHJcFCP" crossorigin="anonymous">
<link rel="stylesheet" href="{{ '/assets/css/fea-wing.css' | relative_url }}">
<link rel="stylesheet" href="{{ '/assets/css/lab-pages.css' | relative_url }}">

For my system dynamics final project, my teammates and I modeled a heating plate that brings a cup of cold coffee to a chosen temperature and holds it there. We derived the plant from an energy balance, closed the loop with a PID controller, and simulated it in MATLAB to choose the gains.

<div class="lab-facts">
  <div><b>144 <small>s</small></b>Time to reach 65 °C from 20 °C</div>
  <div><b>487.5 <small>s</small></b>Settling time, within ±2%</div>
  <div><b>7.9 <small>°C</small></b>Overshoot</div>
  <div><b>360 <small>°C</small></b>Peak plate command</div>
</div>

**Tune the Controller**

These are our equations solved live in your browser. Move a gain and the response redraws. The gray curves stay on our final design, so you can see what each change costs.

<div class="fea" id="ch-lab">
  <div class="fea-card">
    <div class="ch-top">
      <div>
        <svg class="mug" viewBox="0 0 240 230" role="img" aria-label="Coffee mug on the heating plate at the selected time">
          <defs><radialGradient id="ch-glow"><stop offset="0" stop-color="#ff6a30"/><stop offset="1" stop-color="#ff6a30" stop-opacity="0"/></radialGradient></defs>
          <g id="mug-steam" fill="none" stroke="#dbe4f7" stroke-width="4" stroke-linecap="round" opacity="0"><path d="M84 44q-10-11 0-21t0-19"/><path d="M110 44q-10-11 0-21t0-19"/><path d="M136 44q-10-11 0-21t0-19"/></g>
          <ellipse id="mug-glow" cx="110" cy="180" rx="118" ry="34" fill="url(#ch-glow)" opacity="0"/>
          <path d="M166 82h14a24 24 0 0 1 0 60h-16" fill="none" stroke="#e8edf9" stroke-width="11"/>
          <path d="M52 56h116v88a24 24 0 0 1-24 24H76a24 24 0 0 1-24-24z" fill="#e8edf9"/>
          <path id="mug-coffee" d="M61 70h98v72a17 17 0 0 1-17 17H78a17 17 0 0 1-17-17z" fill="#402a1e"/>
          <text class="t" id="mug-t" x="110" y="122">20 °C</text>
          <rect id="mug-plate" x="28" y="172" width="164" height="13" rx="6.5" fill="#3a425c"/>
          <text class="u" id="mug-u" x="110" y="205">Plate</text><text class="u" id="mug-time" x="110" y="225">t = 0 s</text>
        </svg>
      </div>
      <div class="lab-sliders">
        <label><span>Proportional gain, Kp <output id="ch-kp-out">8.0</output></span><input type="range" id="ch-kp" min="0.5" max="20" step="0.5" value="8"></label>
        <label><span>Integral gain, Ki (1/s) <output id="ch-ki-out">0.0090</output></span><input type="range" id="ch-ki" min="0" max="0.03" step="0.0005" value="0.009"></label>
        <label><span>Derivative gain, Kd (s) <output id="ch-kd-out">0.0</output></span><input type="range" id="ch-kd" min="0" max="5" step="0.1" value="0"></label>
        <label><span>Target temperature <output id="ch-ref-out">65 °C</output></span><input type="range" id="ch-ref" min="40" max="85" step="1" value="65"></label>
        <label><span>Plate temperature limit <output id="ch-cap-out">None</output></span><input type="range" id="ch-cap" min="100" max="400" step="10" value="400"></label>
      </div>
    </div>
    <div class="fea-tabs" role="group" aria-label="Example settings">
      <button type="button" data-kp="8" data-ki="0.009" data-kd="0" data-cap="400" aria-pressed="true">Our design (PI)</button>
      <button type="button" data-kp="8" data-ki="0" data-kd="0" data-cap="400" aria-pressed="false">P only</button>
      <button type="button" data-kp="8" data-ki="0.009" data-kd="1" data-cap="400" aria-pressed="false">Full PID</button>
      <button type="button" data-kp="8" data-ki="0.002" data-kd="0" data-cap="400" aria-pressed="false">Gentle integral</button>
      <button type="button" data-kp="8" data-ki="0.009" data-kd="0" data-cap="200" aria-pressed="false">200 °C plate limit</button>
    </div>
    <div class="fea-tiles">
      <div><b id="ch-rise">144 <small>s</small></b>First reaches the target</div>
      <div><b id="ch-settle">486 <small>s</small></b>Settling time, ±2%</div>
      <div><b id="ch-over">7.9 <small>°C</small></b>Overshoot</div>
      <div><b id="ch-peak">360 <small>°C</small></b>Peak plate temperature</div>
    </div>
    <p class="fea-status" id="ch-status"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><span>Settles within ±2% of the target, after overshooting by 7.9 °C.</span></p>
  </div>
  <div class="fea-card" style="margin-top:1rem">
    <h4>Coffee temperature</h4>
    <p class="sub">°C. The dashed line is the target and the band around it is ±2%.</p>
    <div class="fea-plot" id="ch-temp"></div>
    <div class="ch-play"><button type="button" id="ch-play"><i class="bi bi-play-fill"></i> Play</button><input type="range" id="ch-time" min="0" max="1000" step="1" value="144" aria-label="Time in seconds"></div>
  </div>
  <div class="fea-grid">
    <div class="fea-card"><h4>Plate temperature</h4><p class="sub">The control effort, °C.</p><div class="fea-plot" id="ch-plate"></div></div>
    <div class="fea-card"><h4>Closed-loop poles</h4><p class="sub" id="ch-poles-sub">Damping ratio ζ = 0.63.</p><div class="fea-plot" id="ch-poles"></div></div>
  </div>
</div>

**Plant Model**

We treat the coffee as one lump at a uniform temperature $$T(t)$$. Heat enters from the plate through the bottom of the cup and leaves to the room through the walls. The energy balance is

$$
C\,\frac{dT}{dt} = G_{bot}\,\bigl(T_{plt}-T\bigr) + G_{cup}\,\bigl(T_{air}-T\bigr)
$$

| Symbol | Meaning | Value |
|---|---|---|
| $$C$$ | Heat capacity of the coffee | 1000 J/°C |
| $$G_{bot}$$ | Conductance of the cup bottom | 80 J/(min·°C) = 1.333 W/°C |
| $$G_{cup}$$ | Conductance of the cup wall | 20 J/(min·°C) = 0.333 W/°C |
| $$T_{air}$$ | Air and initial coffee temperature | 20 °C |
| $$T_{ref}$$ | Target temperature | 65 °C |

**Transfer Functions**

Taking the Laplace transform and solving for the output $$Y(s)$$ separates the effect of the plate, which we control, from the effect of the room, which acts as a disturbance:

$$
Y(s) = \underbrace{\frac{G_{bot}}{Cs+G_{bot}+G_{cup}}}_{G_1(s)}\,T_{plt}(s) \;+\; \underbrace{\frac{G_{cup}}{Cs+G_{bot}+G_{cup}}}_{G_2(s)}\,T_{air}(s)
$$

The plant is first order. Its time constant and steady-state gain are

$$
\tau = \frac{C}{G_{bot}+G_{cup}} = 600\ \text{s}, \qquad G_1(0) = \frac{G_{bot}}{G_{bot}+G_{cup}} = 0.8
$$

With no feedback, the coffee would need about 40 minutes (four time constants) to settle, and it would only ever reach a weighted average of the plate and air temperatures.

**Controller**

The plate temperature is the control effort $$u(t)$$, computed from the error $$e = T_{ref} - T$$:

$$
u(t) = K_p\left[\,e(t) + K_i\!\int_0^t\! e\,dt' + K_d\,\bigl(e-e_f\bigr)\right], \qquad \dot e_f = e - e_f
$$

The state $$e_f$$ is the error passed through a 1 s low-pass filter, so $$e - e_f$$ acts as a filtered derivative with transfer function $$s/(s+1)$$. That gives a realizable controller and a complete loop:

$$
G_c(s) = K_p\left(1+\frac{K_i}{s}+\frac{K_d\,s}{s+1}\right)
$$

<div class="lab-diagram">
<svg viewBox="0 0 980 250" role="img" aria-label="Block diagram: the error between the target and the coffee temperature enters the PID controller, whose output is the plate temperature. The plant converts it to coffee temperature, with the air temperature added as a disturbance, and the result is fed back.">
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9fb0d6"/></marker></defs>
<path class="wire" d="M20 135H92"/><path class="wire" d="M128 135H195"/><path class="wire" d="M425 135H500"/><path class="wire" d="M730 135H802"/><path class="wire" d="M838 135H960"/><path class="wire" d="M820 82V117"/><path class="wire" d="M900 135V225H110V153"/><path class="wire" d="M600 56H705"/>
<circle class="box" cx="110" cy="135" r="18"/><circle class="box" cx="820" cy="135" r="18"/>
<rect class="box" x="195" y="101" width="230" height="68" rx="8"/><rect class="box" x="500" y="101" width="230" height="68" rx="8"/><rect class="box" x="705" y="30" width="230" height="52" rx="8"/>
<text x="310" y="140">Kp (1 + Ki/s + Kd s/(s+1))</text><text x="615" y="140">Gbot / (Cs + Gbot + Gcup)</text><text x="820" y="61">Gcup / (Cs + Gbot + Gcup)</text>
<text class="cap" x="310" y="190">PID controller</text><text class="cap" x="615" y="190">Plant, G₁(s)</text><text class="cap" x="820" y="19">Disturbance, G₂(s)</text>
<text class="sig" x="44" y="123">T ref</text><text class="sig" x="160" y="123">E(s)</text><text class="sig" x="460" y="123">T plt</text><text class="sig" x="640" y="46">T air</text><text class="sig" x="930" y="123">Y(s)</text>
<text x="84" y="127">+</text><text x="128" y="170">−</text><text x="794" y="127">+</text><text x="836" y="111">+</text>
</svg>
</div>

**Closed-Loop Poles**

With $$K_d = 0$$, the closed loop is second order:

$$
C\,s^2 + \bigl(G_{bot}+G_{cup}+G_{bot}K_p\bigr)\,s + G_{bot}K_pK_i = 0
$$

Matching this to $$s^2 + 2\zeta\omega_n s + \omega_n^2$$ with our gains, $$K_p = 8$$ and $$K_i = 0.009$$, gives

$$
\omega_n = \sqrt{\frac{G_{bot}K_pK_i}{C}} = 0.0098\ \text{rad/s}, \qquad \zeta = \frac{G_{bot}+G_{cup}+G_{bot}K_p}{2\,C\,\omega_n} = 0.63
$$

The poles sit at $$s = -0.0062 \pm 0.0076\,j$$. The PI controller also adds a zero at $$s = -K_i$$, which is why the overshoot is larger than the damping ratio alone would suggest.

**Results**

| Quantity | Our PI design |
|---|---|
| Gains | $$K_p = 8,\; K_i = 0.009,\; K_d = 0$$ |
| Time to first reach 65 °C | 144 s |
| Settling time, ±2% of 65 °C | 487.5 s |
| Peak coffee temperature | 72.9 °C |
| Peak plate command, at t = 0 | 360 °C |
| Plate temperature to hold 65 °C | 76 °C |

These come from the MATLAB simulation. The interactive version solves the same equations with its own integrator and lands within 2 s of them.

**Why PI and Not Full PID**

- **Proportional only leaves a permanent error.** The cup keeps losing heat to the room, so the plate needs a steady offset. With $$K_i = 0$$ the coffee levels off near 57 °C instead of 65 °C.
- **Integral action removes it.** The integral keeps growing until the plate supplies exactly the lost heat, at the cost of some overshoot.
- **Derivative action spikes the plate.** The error jumps by 45 °C at the start, so the first command is $$K_p(1+K_d)\cdot 45$$. Setting $$K_d = 1$$ doubles it from 360 to 720 °C, and the plant is too slow for the derivative term to give much back.

PI was the best balance of response time and control effort. The plate command starts at 360 °C, but it falls below 100 °C within about four minutes.

**What the Model Leaves Out**

- **Plate limits:** 360 °C is more than a real mug warmer would reach. The plate limit slider above, which was not in our MATLAB script, shows the effect: with a 200 °C limit the coffee first reaches 65 °C after about 260 s instead of 144 s. It also pauses the integral while the plate is at its limit, so the error does not build up.
- **Plate dynamics:** the plate is assumed to reach its commanded temperature instantly.
- **Uniform temperature:** real coffee is warmer near the bottom, and it also loses heat by evaporation.

**MATLAB Code**

The state vector holds the coffee temperature, the integral of the error and the filtered error, and `ode45` integrates all three together.

<div class="lab-code" markdown="1">
<header><span>coffee_pid.m</span><button type="button">Copy</button></header>

```matlab
function [t, T, e, u] = coffee_pid(C, Gbot_min, Gcup_min, Kp, Ki, Kd, ...
                                T_init, Tref, Tair, tf)
% PID-controlled coffee heater system
% Gbot_min, Gcup_min are given in J/min*C

    % Convert J/min*C --> J/s*C
    Gbot = Gbot_min / 60;
    Gcup = Gcup_min / 60;

    tspan = [0 tf];

    % State vector:
    % x(1) = T  (coffee temperature)
    % x(2) = I  (integral of error)
    % x(3) = e_prev (for derivative)

    x0 = [T_init; 0; 0];

    function dx = dynamics(t, x)
        T = x(1);
        I = x(2);
        e_prev = x(3);

        e = Tref - T;

        d_e = (e - e_prev);
        inner_sum = Ki*I + e + Kd * d_e;
        u = Kp * inner_sum;
        dT = ( Gbot*(u - T) + Gcup*(Tair - T) ) / C;
        dI = e;
        d_e_prev = d_e;

        dx = [dT; dI; d_e_prev];
    end

    [t, X] = ode45(@dynamics, tspan, x0);

    T = X(:,1);
    I = X(:,2);
    e_prev = X(:,3);
    e = Tref - T;

    % Compute derivative of error using stored state
    d_e = e - e_prev;

    % Compute control effort u(t) for plotting
    u = Kp * ( Ki*I + e + Kd * d_e );

end
```
</div>

<div class="lab-code" markdown="1">
<header><span>run_coffee_heater.m</span><button type="button">Copy</button></header>

```matlab
clc; clear; close all;
C     = 1000;     % J/C
G_bot = 80;      % J/min*C
G_cup = 20;      % J/min*C


Kp = 8;
Ki = 0.009;
Kd = 0;

T_init = 20;   % initial coffee temperature
T_ref  = 65;   % reference
T_air  = 20;   % ambient

tf = 1000;      % 16.6 minutes

[t, T, e, u] = coffee_pid(C, G_bot, G_cup, Kp, Ki, Kd, ...
                       T_init, T_ref, T_air, tf);


% Coffee Temperature 
figure;
plot(t, T, 'LineWidth', 2);
grid on;
xlabel('Time (s)');
ylabel('Temperature T(t) [°C]');
title('PID-Controlled Coffee Temperature');

% Error
figure;
plot(t, e, 'LineWidth', 2);
grid on;
xlabel('Time (s)');
ylabel('Error = T_{ref} - T(t)');
title('Tracking Error Over Time');

% Control Effort
figure;
plot(t, u, 'LineWidth', 2);
grid on;
xlabel('Time (s)');
ylabel('Plate Temperature Command u(t) [°C]');
title('Control Effort (Heater Plate Temperature)');
```
</div>

**My Contributions**

- Wrote the MATLAB script that runs the simulation and creates the plots
- Helped my teammates derive and check the system equations

<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js" integrity="sha384-cMkvdD8LoxVzGF/RPUKAcvmm49FQ0oxwDF3BGKtDXcEc+T1b2N+teh/OJfpU0jr6" crossorigin="anonymous" defer></script>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/contrib/auto-render.min.js" integrity="sha384-hCXGrW6PitJEwbkoStFjeJxv+fSOOQKOPbJxSfM6G5sWZjAyWhXiTIIAmQqnlLlh" crossorigin="anonymous" defer onload="renderMathInElement(document.querySelector('.project-body'))"></script>
<script src="{{ '/assets/js/plot-kit.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/coffee-heater.js' | relative_url }}" defer></script>
