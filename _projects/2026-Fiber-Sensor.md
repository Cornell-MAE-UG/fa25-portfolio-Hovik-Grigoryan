---
layout: project
title: Aerospace Adversary Lab Project - Fiber Optic Sensor
order: 2
description: Fiber Optic Based Laser Position Sensing System
technologies: [Fusion 360, MATLAB, 3D Printing]
image: /assets/images/fs_cover.jpg
imagealt: CAD model of the assembled fiber optic sensor with a laser hitting the dome
---
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css" integrity="sha384-5TcZemv2l/9On385z///+d7MSYlvIEw9FuZTIdZ14vJLqWphw7e7ZPuOiCHJcFCP" crossorigin="anonymous">
<link rel="stylesheet" href="{{ '/assets/css/fea-wing.css' | relative_url }}">
<link rel="stylesheet" href="{{ '/assets/css/lab-pages.css' | relative_url }}">

As an undergraduate researcher in Cornell's Aerospace Adversary Lab, I codesigned a fiber-optic sensor that localizes where a laser hits a curved surface, using a 4×4 fiber array paired with camera-based detection. This is an ongoing project aimed at building a low-cost, mechanically simple alternative to traditional position-sensing detectors for laser incidence tracking.

<div class="lab-facts">
  <div><b>16</b>Fibers read by one webcam</div>
  <div><b>6 <small>in</small></b>Radius of the 1/8-sphere dome</div>
  <div><b>5 <small>%</small></b>Brightness that counts as a hit</div>
  <div><b>3</b>Printed parts: dome, stand, camera holder</div>
</div>

**Fire a Laser at the Sensor**

This is our CAD assembly running our beam-center algorithm in your browser. Drag across the dome to move the laser. The nearby fibers light up, the camera view shows what the webcam would see, and the teal ring marks where the algorithm thinks the beam landed.

<div class="fea" id="fs-lab">
  <div class="wing3d" data-src="{{ '/assets/data/fiber-sensor.bin' | relative_url }}">
    <div class="w3-row fea-tabs" role="group" aria-label="View">
      <button type="button" data-t="sweep" aria-pressed="true">Auto sweep</button>
      <button type="button" data-t="explode" aria-pressed="false">Exploded view</button>
      <button type="button" data-t="inside" aria-pressed="false">See inside</button>
      <button type="button" data-t="map" aria-pressed="false">Match fibers to grid</button>
      <button type="button" data-act="below">Camera side</button>
    </div>
    <div class="w3-stage">
      <p class="w3-msg">Loading the 3D model…</p>
      <div class="w3-side">
        <button type="button" data-act="in" aria-label="Zoom in"><i class="bi bi-plus-lg"></i></button>
        <button type="button" data-act="out" aria-label="Zoom out"><i class="bi bi-dash-lg"></i></button>
        <button type="button" data-act="reset" aria-label="Reset view"><i class="bi bi-arrow-counterclockwise"></i></button>
      </div>
    </div>
    <p class="w3-help">Drag on the dome to aim the laser. Drag anywhere else to rotate. The dashed outline joins the outermost lit fibers.</p>
  </div>
  <div class="fea-card fs-panel" style="margin-top:1rem">
    <div>
      <h4>Camera view</h4>
      <p class="sub">Pick a fiber to aim the laser at it.</p>
      <svg id="fs-cam" viewBox="0 0 330 290" role="group" aria-label="The 4 by 4 grid of fiber ends as the camera sees it"></svg>
    </div>
    <div>
      <div class="lab-sliders">
        <label class="big"><span>Laser spot radius <output id="fs-w-out">50 <small>mm</small></output></span><input type="range" id="fs-w" min="20" max="120" step="1" value="50"></label>
        <label class="big"><span>High threshold <output id="fs-c-out">5 <small>%</small></output></span><input type="range" id="fs-c" min="1" max="30" step="1" value="5"></label>
      </div>
      <div class="fea-tiles">
        <div><b id="fs-n">0 <small>of 16</small></b>Fibers above threshold</div>
        <div><b id="fs-e">– <small></small></b>Beam-center error</div>
        <div><b id="fs-b">– <small>mm</small></b>Error if we only took the brightest fiber</div>
        <div><b id="fs-conf">– <small></small></b>Confidence score</div>
      </div>
      <p class="fea-status" id="fs-status"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><span></span></p>
    </div>
  </div>
  <div class="fea-grid">
    <div class="fea-card"><h4>Average position error</h4><p class="sub">mm along the dome. Teal is the beam-center algorithm, gray is the brightest fiber alone.</p><div class="fea-plot" id="fs-err"></div></div>
    <div class="fea-card"><h4>Coverage</h4><p class="sub">Share of the dome, in %, where at least three fibers pass the threshold.</p><div class="fea-plot" id="fs-cov"></div></div>
  </div>
</div>

The light here is simulated as an ideal Gaussian spot with no camera noise, so these errors are a best case and not test results. They do show the main design tradeoff. A narrow spot falls between fibers and gives no estimate, while a very wide one lights the whole dome and pulls the estimate toward its middle. With this fiber spacing the error is lowest for a spot radius near 45 mm, where about 72% of the dome gives an estimate.

**The Real Sensor**

<div class="fs-real">
<video controls muted playsinline preload="none" poster="{{ '/assets/images/fs_poster.jpg' | relative_url }}">
  <source src="{{ '/assets/images/IMG_4773.mp4' | relative_url }}" type="video/mp4">
  Your browser doesn't support embedded videos.
</video>
<div markdown="1">

A phone flashlight stands in for the laser as it moves over the printed dome. On the laptop, our MATLAB dashboard reads the webcam live. The grid on the left shows each fiber's brightness, and the matching openings light up on the CAD model on the right.

<div class="fs-photos">
<img src="{{ '/assets/images/fiber1.JPG' | relative_url }}" alt="The printed dome, stand and blue camera holder before assembly" loading="lazy">
<img src="{{ '/assets/images/fiber2.JPG' | relative_url }}" alt="The assembled sensor with the webcam in its holder" loading="lazy">
</div>

</div>
</div>

**System Overview**

The sensor works by discretizing a curved surface into 16 sampling points, each connected via fiber-optic cable to a camera-based readout grid. When a laser hits the curved surface, nearby fibers pick up light at intensities that depend on proximity to the exact point of incidence. This intensity pattern is what the software later uses to back out a precise location.

**Mechanical Design**

I was responsible for the mechanical side of the system, including:

- Designing the curved detection surface (1/8th of a sphere) in Fusion 360, sized to accommodate the 16-fiber array
- Designing and 3D-printing the fiber grid mount, which holds the fiber bundle in a precise 4×4 arrangement aligned with the camera's field of view
- Designing and printing the camera housing to keep the sensor rigidly positioned relative to the fiber grid
- Designing enclosures to shield the system from ambient light interference
- Iterating on the design across several print revisions to improve fiber alignment and reduce stray light leakage between adjacent channels

| Part | What it does | Key dimensions |
|---|---|---|
| Fiber dome | Holds 16 fibers normal to the surface and gathers them into the readout grid | 6.0 in outer radius, 0.85 in wall, 0.044 in fiber holes |
| Readout grid | Presents all 16 fiber ends to the camera on one flat face | 4×4 holes, 0.2 in apart |
| Stand | Carries the dome on a ledge inside two walls | 7.1 × 7.1 × 9.1 in |
| Camera holder | Grips the dome's frame and keeps the lens centered under the grid | 3.6 × 4.6 × 2.6 in |

**Matching Fibers to the Grid**

Sixteen loose fibers run from the dome to the grid, so a bright circle in the camera image means nothing until the software knows which hole on the dome it came from. The app finds the openings in the CAD mesh, numbers them as mounts, and saves which mount feeds which grid cell in a CSV file. This is that table. Turn on **Match fibers to grid** above to see every pair in its own color.

| | C1 | C2 | C3 | C4 |
|---|---|---|---|---|
| **R1** | Mount 15 | Mount 16 | Mount 11 | Mount 12 |
| **R2** | Mount 14 | Mount 10 | Mount 7 | Mount 8 |
| **R3** | Mount 13 | Mount 6 | Mount 4 | Mount 3 |
| **R4** | Mount 9 | Mount 5 | Mount 2 | Mount 1 |

**From Pixels to Position**

On the software side, I developed a MATLAB script that reads the intensity of all 16 fibers through the camera, maps them back onto the spherical surface, and estimates a continuous position instead of only naming the nearest fiber. The full pipeline has four steps.

**1. Calibrate.** The camera image is searched for 16 circles, which are sorted into rows and columns. Each fiber is then recorded dark and lit, so its raw brightness $$v_i$$ becomes a percentage that no longer depends on how well that fiber was cut or seated:

$$
I_i = 100\,\frac{v_i - v_i^{\text{off}}}{v_i^{\text{on}} - v_i^{\text{off}}}, \qquad 0 \le I_i \le 100
$$

<div class="lab-code" markdown="1">
<header><span>analyze_fiber_camera_frame.m</span><button type="button">Copy</button></header>

```matlab
intensityPct = 100 * (rawValues - lowValues) ./ intensityRange;
intensityPct = min(100, max(0, intensityPct));
highMask = intensityPct >= p.Results.HighThresholdPct;
```

</div>

**2. Weight.** A noise floor $$I_0$$ is subtracted, set to a quarter of the threshold (1.25% by default). What remains is the weight of each fiber, placed at its hole $$\mathbf p_i$$ on the CAD model:

$$
w_i = \max(I_i - I_0,\,0), \qquad \mathbf c = \frac{\sum_i w_i\,\mathbf p_i}{\sum_i w_i}
$$

**3. Project.** The average of points on a sphere lies inside it, so $$\mathbf c$$ is moved to the closest point on the CAD surface. That point is the reported beam center. At least three fibers that are not in a line must pass the threshold, or the software reports no position at all.

<div class="lab-code" markdown="1">
<header><span>estimate_beam_center_on_cad.m</span><button type="button">Copy</button></header>

```matlab
correctedSignal = max(intensityPct - opts.NoiseFloorPct, 0);
weights = zeros(numberOfCells, 1);
weights(assignedMask) = correctedSignal(assignedMask) .^ ...
    opts.WeightExponent;

% ...

normalizedWeights = weights / sum(weights);
estimate.WeightsByCell = normalizedWeights;
estimate.UnprojectedPoint = sum( ...
    cellPoints(assignedMask, :) .* normalizedWeights(assignedMask), 1);

[estimate.Point, estimate.TriangleID, estimate.Barycentric, ...
    estimate.ProjectionDistance] = projectPointToSurface( ...
    estimate.UnprojectedPoint, surface.Faces, surface.Vertices);
```

</div>

**4. Score.** Each estimate carries a confidence from 0 to 100%, built from how many fibers are lit, how evenly they share the light, and how far the estimate sits inside the outline they form:

$$
S = 0.35\,S_{\text{count}} + 0.25\,S_{\text{balance}} + 0.40\,S_{\text{outline}}, \qquad N_{\text{eff}} = \frac{\left(\sum w_i\right)^2}{\sum w_i^2}
$$

<div class="lab-code" markdown="1">
<header><span>estimate_beam_center_on_cad.m</span><button type="button">Copy</button></header>

```matlab
activeWeights = weights(activeMask);
estimate.EffectiveApertureCount = ...
    sum(activeWeights)^2 / max(sum(activeWeights.^2), eps);
estimate.CountScore = min(1, max(0, ...
    (estimate.ActiveCount - opts.MinimumActive + 1) / 4));
targetEffectiveCount = min(estimate.ActiveCount, 6);
if targetEffectiveCount <= 1
    estimate.IntensitySupportScore = 0;
else
    estimate.IntensitySupportScore = min(1, max(0, ...
        (estimate.EffectiveApertureCount - 1) / ...
        (targetEffectiveCount - 1)));
end

estimate.ConfidenceScore = min(1, max(0, ...
    0.35 * estimate.CountScore + ...
    0.25 * estimate.IntensitySupportScore + ...
    0.40 * estimate.HullMarginScore));
```

</div>

**Real-Time Visualization**

I also contributed to a MATLAB-based user interface, built around the CAD model of the sensor. It overlays the estimated hit location on the 3D model as the camera streams, which let the team check the algorithm interactively during testing.

<figure class="fs-shot">
<img src="{{ '/assets/images/fs_dashboard.jpg' | relative_url }}" alt="MATLAB dashboard with the camera grid on the left and the beam center on the CAD model on the right" loading="lazy">
<figcaption>The dashboard on a test frame with four fibers set to 90, 75, 60 and 45%. It reports a beam center with 52% confidence. The simulation above gives the same score for the same input.</figcaption>
</figure>

**Portion of Code I Developed**

<details class="fs-more" markdown="1">
<summary>Show the full grid detection script</summary>

<div class="lab-code" markdown="1">
<header><span>grid_detection.m</span><button type="button">Copy</button></header>

```matlab
clear; clc; close all;

%% --- USER SETTINGS ---
gridSize    = 4;        % 4x4 grid
threshold   = [];       % leave empty to auto-calibrate; or set 0-255 manually
intensityThresholdPct = 5;  % any intensity above this % counts as a "yes"/high signal

% Blob-detection tuning (used only during corner calibration)
diffSensitivity = 0.5;   % adaptive threshold sensitivity for the on/off diff image
minAreaPx       = 15;    % ignore diff blobs smaller than this (noise)

%% --- CONNECT TO CAMERA ---
camList = webcamlist;
if isempty(camList)
    error('No webcam detected. Check connection/drivers.');
end
cam = webcam(2);              % change index if you have multiple cameras
cam.Resolution = '1280x720';  % set to a resolution your camera supports

pause(3); % let camera warm up / auto-exposure settle

% Live preview so you can see the camera feed while calibrating
preview(cam);
disp('Live preview open -- watch it while you flip signals on/off during calibration.');

%% --- STEP 1: BASELINE (ALL OFF) ---
disp('Turn ALL 16 signals OFF, then press Enter to capture the baseline.');
pause;
frameOff = snapshot(cam);
grayOff  = rgb2gray(frameOff);

%% --- STEP 2: CORNER CALIBRATION (ONE CORNER AT A TIME) ---
cornerNames = {'Top-Left', 'Top-Right', 'Bottom-Right', 'Bottom-Left'};
corners     = zeros(4,2);
cornerRadii = zeros(4,1);
cornerHigh  = zeros(4,1);   % ON brightness at each corner (captured here)
cornerLow   = zeros(4,1);   % OFF brightness at each corner (from baseline)

for i = 1:4
    fprintf('Turn ON ONLY the %s corner signal (all others OFF), then press Enter.\n', ...
        cornerNames{i});
    pause;

    [pt, r, onVal] = detectSinglePoint(cam, grayOff, diffSensitivity, minAreaPx);
    corners(i,:)   = pt;
    cornerRadii(i) = r;
    cornerHigh(i)  = onVal;
    cornerLow(i)   = mean(samplePatch(grayOff, pt, r), 'all');

    fprintf('  -> %s detected at (%.0f, %.0f), radius %.1f px, ON=%.1f OFF=%.1f\n', ...
        cornerNames{i}, pt(1), pt(2), r, onVal, cornerLow(i));
end

TL = corners(1,:); TR = corners(2,:);
BR = corners(3,:); BL = corners(4,:);
patchRadius = max(3, round(mean(cornerRadii) * 0.7));

%% --- STEP 3: INTERPOLATE THE 16 GRID POINTS FROM THE 4 CORNERS ---
points = zeros(gridSize*gridSize, 2);
idx = 1;
for row = 0:gridSize-1
    v = row / (gridSize-1);           % 0 -> top, 1 -> bottom
    leftEdge  = TL + v*(BL - TL);
    rightEdge = TR + v*(BR - TR);
    for col = 0:gridSize-1
        u = col / (gridSize-1);       % 0 -> left, 1 -> right
        pt = leftEdge + u*(rightEdge - leftEdge);
        points(idx,:) = pt;
        idx = idx + 1;
    end
end

closePreview(cam);

% Sanity-check overlay
figure('Name','Calibrated Grid Points');
imshow(frameOff); hold on;
plot(corners(:,1), corners(:,2), 'ms', 'MarkerSize', 16, 'LineWidth', 2);
plot(points(:,1), points(:,2), 'c+', 'MarkerSize', 12, 'LineWidth', 2);
for i = 1:size(points,1)
    text(points(i,1)+8, points(i,2), num2str(i), 'Color','y','FontWeight','bold');
end
title('Magenta squares = detected corners, cyan = interpolated grid. Close to continue.');
disp('Detected corners and interpolated grid shown in figure. Close it to continue.');
waitfor(gcf);

%% --- STEP 4: THRESHOLD & INTENSITY SCALE (from the 4 corner samples) ---
if isempty(threshold)
    threshold = mean( (cornerLow + cornerHigh) / 2 );
    fprintf('Auto-calibrated threshold (from corners): %.1f\n', threshold);
end

% Intensity scale: corner ON brightness = 100% (maximum intensity),
% baseline OFF brightness = 0% (minimum intensity).
maxIntensityRaw = mean(cornerHigh);
minIntensityRaw = mean(cornerLow);
fprintf('Intensity scale: OFF (0%%) = %.1f raw, ON (100%%) = %.1f raw\n', ...
    minIntensityRaw, maxIntensityRaw);

%% --- MAIN LOOP ---
fig = figure('Name','Live Grid Detection');
disp('Running... close the figure window to stop.');

while ishandle(fig)
    frame = snapshot(cam);
    gray = rgb2gray(frame);

    vals = sampleAllPoints(gray, points, patchRadius);

    % Convert raw brightness to a 0-100% intensity using the scale
    % established from the corner calibration (OFF=0%, ON=100%).
    intensity = 100 * (vals - minIntensityRaw) / (maxIntensityRaw - minIntensityRaw);
    intensity = min(100, max(0, intensity));   % clamp to [0, 100]

    % Decision is based on intensity, not raw brightness: anything
    % above intensityThresholdPct counts as a "yes"/high signal.
    state = intensity > intensityThresholdPct;

    stateGrid     = reshape(state, gridSize, gridSize)';     % row-major 4x4
    valGrid       = reshape(vals, gridSize, gridSize)';
    intensityGrid = reshape(intensity, gridSize, gridSize)';

    % --- Display overlay ---
    imshow(frame); hold on;
    for i = 1:size(points,1)
        c = points(i,:);
        if state(i)
            plot(c(1), c(2), 'go', 'MarkerSize', 16, 'LineWidth', 2);
            text(c(1)+10, c(2), sprintf('%.0f%%', intensity(i)), ...
                'Color', 'g', 'FontWeight', 'bold', 'FontSize', 10);
        else
            plot(c(1), c(2), 'ro', 'MarkerSize', 16, 'LineWidth', 2);
        end
    end
    title(sprintf('Signal = intensity > %.0f%%  (green = yes, red = no; %% = intensity)', ...
        intensityThresholdPct));
    hold off;
    drawnow;

    % Print the 4x4 signal matrix and intensity matrix to the console
    disp('Signal (1 = yes, 0 = no):');
    disp(stateGrid);
    disp('Intensity (%, only meaningful where signal = 1):');
    disp(round(intensityGrid));
    fprintf('---\n');
end

clear cam;

%% --- HELPER FUNCTIONS ---

function patch = samplePatch(grayImg, pt, r)
    [h, w] = size(grayImg);
    cx = round(pt(1)); cy = round(pt(2));
    xr = max(1,cx-r):min(w,cx+r);
    yr = max(1,cy-r):min(h,cy+r);
    patch = grayImg(yr, xr);
end

function vals = sampleAllPoints(grayImg, points, r)
    n = size(points,1);
    vals = zeros(n,1);
    for i = 1:n
        patch = samplePatch(grayImg, points(i,:), r);
        vals(i) = mean(patch(:), 'all');
    end
end

function [pt, radius, onVal] = detectSinglePoint(cam, grayOff, sensitivity, minAreaPx)
% Grabs a frame, diffs it against the "all off" baseline, and returns
% the centroid/radius/ON-brightness of the single largest new bright
% blob (i.e. the one signal the user just turned on). Retries a
% couple of times with looser settings if nothing is found.

    attemptsSensitivity = [sensitivity, sensitivity*0.7, sensitivity*1.4];

    for attempt = 1:numel(attemptsSensitivity)
        frame = snapshot(cam);
        gray = rgb2gray(frame);

        diffImg = imsubtract(gray, grayOff);  % positive where it got brighter
        diffImg(diffImg < 0) = 0;

        bw = imbinarize(diffImg, 'adaptive', 'Sensitivity', attemptsSensitivity(attempt), ...
            'ForegroundPolarity', 'bright');
        bw = imopen(bw, strel('disk', 1));
        bw = bwareaopen(bw, minAreaPx);

        props = regionprops(bw, 'Centroid', 'Area', 'EquivDiameter');

        if ~isempty(props)
            [~, biggest] = max([props.Area]);
            pt = props(biggest).Centroid;
            radius = max(3, round(props(biggest).EquivDiameter / 2 * 0.7));
            onVal = mean(samplePatch(gray, pt, radius), 'all');
            return;
        end
    end

    error(['Could not detect a new lit point. Make sure exactly one signal is ON ' ...
        'and it is visibly brighter than the dark baseline, then try again.']);
end
end
```

</div>

</details>

<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js" integrity="sha384-cMkvdD8LoxVzGF/RPUKAcvmm49FQ0oxwDF3BGKtDXcEc+T1b2N+teh/OJfpU0jr6" crossorigin="anonymous" defer></script>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/contrib/auto-render.min.js" integrity="sha384-hCXGrW6PitJEwbkoStFjeJxv+fSOOQKOPbJxSfM6G5sWZjAyWhXiTIIAmQqnlLlh" crossorigin="anonymous" defer onload="renderMathInElement(document.querySelector('.project-body'))"></script>
<script src="{{ '/assets/js/plot-kit.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/fiber-sensor.js' | relative_url }}" defer></script>
