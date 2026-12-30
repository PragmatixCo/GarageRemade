(() => {
  const canvas = document.querySelector("#garage-canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const options = document.querySelector("#garage-options");
  const controls = document.querySelector("#garage-controls");
  const detail = document.querySelector("#garage-detail");
  const viewState = document.querySelector("#garage-view-state");
  const garageSection = document.querySelector("#garage");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const cameraPitch = 28 * Math.PI / 180;
  const defaultAngle = -29;
  const minAngle = -57;
  const maxAngle = -8;
  const layers = { walls: 0, slab: 1, finish: 2, slatwall: 3, fixtures: 4 };
  let angle = defaultAngle;
  let targetAngle = defaultAngle;
  let animation = 0;
  let drag = null;

  const features = {
    floor: "A clear parking bay gives you room to park and unload.",
    cabinetry: "Tall cabinets and drawers keep tools together beside a dedicated worktop.",
    wall: "Slatwall keeps frequently used gear within reach and off the floor.",
  };

  const faces = [
    { corners: [4, 5, 6, 7], normal: [0, 0, 1], light: 0.86 },
    { corners: [1, 0, 3, 2], normal: [0, 0, -1], light: 0.74 },
    { corners: [3, 7, 6, 2], normal: [0, 1, 0], light: 1.12 },
    { corners: [5, 1, 2, 6], normal: [1, 0, 0], light: 0.71 },
    { corners: [0, 4, 7, 3], normal: [-1, 0, 0], light: 0.92 },
  ];

  function scene(part) {
    const boxes = [];
    const add = (x, y, z, width, height, length, colour, layer = layers.fixtures) => {
      boxes.push({ x, y, z, width, height, length, colour, layer });
    };
    const orange = [255, 103, 31];
    const charcoal = [57, 62, 60];
    const timber = [180, 135, 91];

    add(-3.4, -0.24, -3.08, 6.8, 0.24, 6.25, [71, 77, 75], layers.slab);
    add(-3.4, 0, -3.08, 6.8, 2.68, 0.16, [182, 176, 161], layers.walls);
    add(3.24, 0, -2.92, 0.16, 2.68, 6.09, [158, 154, 142], layers.walls);

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 9; col++) {
        const variation = (row * 5 + col * 3) % 6;
        const tone = part === "floor" ? 119 + variation : 103 + variation;
        add(-3.37 + col * 0.732, 0, -2.91 + row * 0.755, 0.718, 0.015, 0.742, [tone, tone + 2, tone + 1], layers.finish);
      }
    }
    if (part === "floor") add(-3.37, 0.008, 3.12, 6.59, 0.033, 0.05, orange, layers.finish);

    const cabinetColour = part === "cabinetry" ? [104, 108, 99] : charcoal;
    for (const x of [-3.04, -2.24]) {
      add(x, 0.1, -2.87, 0.77, 2.25, 0.54, cabinetColour);
      add(x + 0.06, 0.39, -2.322, 0.022, 0.42, 0.03, [23, 25, 24]);
    }
    for (const x of [-1.42, -0.63, 0.16, 0.95]) {
      add(x, 0.06, -2.87, 0.766, 0.91, 0.55, cabinetColour);
      add(x + 0.16, 0.75, -2.312, 0.44, 0.035, 0.035, [24, 27, 25]);
    }
    add(-1.48, 0.98, -2.88, 3.26, 0.1, 0.64, part === "cabinetry" ? orange : timber);
    add(-1.4, 1.73, -2.88, 3.13, 0.48, 0.37, cabinetColour);
    add(-0.35, 1.08, -2.62, 0.45, 0.24, 0.34, [34, 43, 36]);
    add(0.98, 1.08, -2.7, 0.33, 0.2, 0.28, [178, 151, 111]);

    for (let row = 0; row < 10; row++) {
      const warmStrip = part === "wall" && (row === 0 || row === 9);
      add(3.184, 0.65 + row * 0.155, -2.37, 0.053, 0.131, 4.72, warmStrip ? orange : [69, 75, 71], layers.slatwall);
    }
    add(2.75, 1.32, -1.84, 0.5, 0.084, 1.28, timber);
    add(2.78, 1.4, -1.73, 0.39, 0.35, 0.45, orange);
    add(2.84, 1.4, -1.19, 0.34, 0.24, 0.43, [126, 143, 128]);
    add(2.86, 1.75, 0.05, 0.38, 0.075, 1.42, charcoal);
    add(2.9, 1.0, 0.48, 0.12, 0.68, 0.12, [185, 147, 94]);
    add(2.78, 0.72, 0.39, 0.22, 0.3, 0.3, [130, 132, 126]);
    add(2.9, 1.01, 1.03, 0.12, 0.65, 0.11, [172, 131, 81]);
    add(2.79, 0.92, 0.93, 0.22, 0.13, 0.3, [168, 169, 158]);
    return boxes;
  }

  let model = scene("floor");

  function render() {
    const yaw = angle * Math.PI / 180;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);
    const up = Math.cos(cameraPitch);
    const forward = Math.sin(cameraPitch);

    function project([x, y, z]) {
      const depth = x * sine + z * cosine;
      return [480 + 77 * (x * cosine - z * sine), 353 - 77 * (y * up - depth * forward), depth * up + y * forward];
    }

    const backdrop = context.createLinearGradient(0, 0, 0, canvas.height);
    backdrop.addColorStop(0, "#222823");
    backdrop.addColorStop(1, "#151a17");
    context.fillStyle = backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(486, 414);
    context.scale(1, 0.33);
    const shadow = context.createRadialGradient(0, 0, 50, 0, 0, 425);
    shadow.addColorStop(0, "#000b");
    shadow.addColorStop(1, "#0000");
    context.fillStyle = shadow;
    context.fillRect(-425, -425, 850, 850);
    context.restore();

    const polygons = [];
    for (const { x, y, z, width, height, length, colour, layer } of model) {
      const right = x + width;
      const top = y + height;
      const near = z + length;
      const corners = [[x, y, z], [right, y, z], [right, top, z], [x, top, z],
        [x, y, near], [right, y, near], [right, top, near], [x, top, near]].map(project);

      for (const face of faces) {
        const [nx, ny, nz] = face.normal;
        if ((nx * sine + nz * cosine) * up + ny * forward <= 0) continue;
        const points = face.corners.map((index) => corners[index]);
        polygons.push({
          points,
          layer,
          depth: points.reduce((sum, point) => sum + point[2], 0) / points.length,
          fill: `rgb(${colour.map((channel) => Math.min(255, Math.round(channel * face.light))).join(" ")})`,
        });
      }
    }

    polygons.sort((left, right) => left.layer - right.layer || left.depth - right.depth);
    context.strokeStyle = "#131a1640";
    context.lineWidth = 0.9;
    for (const { points, fill } of polygons) {
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      for (const [x, y] of points.slice(1)) context.lineTo(x, y);
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      context.stroke();
    }
  }

  function rotate(next, animate = true) {
    targetAngle = Math.max(minAngle, Math.min(maxAngle, next));
    cancelAnimationFrame(animation);
    if (!animate || reducedMotion.matches) {
      angle = targetAngle;
      render();
      return;
    }

    const from = angle;
    const to = targetAngle;
    const start = performance.now();
    function frame(time) {
      const progress = Math.min(1, (time - start) / 300);
      angle = from + (to - from) * (1 - (1 - progress) ** 3);
      render();
      if (progress < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  function selectPart(part) {
    if (!Object.hasOwn(features, part)) return;
    model = scene(part);
    options.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.part === part));
    });
    detail.textContent = features[part];
    render();
  }

  function announceView() {
    const description = `View: ${Math.abs(Math.round(targetAngle))}° left of centre.`;
    if (viewState.textContent !== description) viewState.textContent = description;
  }

  options.addEventListener("click", (event) => selectPart(event.target.closest("button")?.dataset.part));
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const step = Number(button.dataset.turn);
    rotate(step === 0 ? defaultAngle : targetAngle + step * 12);
    announceView();
  });

  document.querySelectorAll("[data-garage-part]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      selectPart(link.dataset.garagePart);
    });
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, angle };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) rotate(drag.angle + (event.clientX - drag.start) * 0.26, false);
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    announceView();
  });
  garageSection.addEventListener("keydown", (event) => {
    if (event.target !== garageSection || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    rotate(targetAngle + (event.key === "ArrowLeft" ? -12 : 12));
    announceView();
  });
  reducedMotion.addEventListener("change", ({ matches }) => {
    if (matches) rotate(targetAngle, false);
  });

  render();
  announceView();
  document.querySelector("#garage-fallback").hidden = true;
  canvas.hidden = false;
  options.hidden = false;
  controls.hidden = false;
})();
