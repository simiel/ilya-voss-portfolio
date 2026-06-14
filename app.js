const root = document.documentElement;
const body = document.body;
const menuToggle = document.querySelector(".menu-toggle");
const menuOverlay = document.querySelector(".menu-overlay");
const menuLinks = document.querySelectorAll(".mobile-nav a");

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setMenu(open) {
  body.classList.toggle("menu-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menuOverlay.setAttribute("aria-hidden", String(!open));
}

menuToggle.addEventListener("click", () => {
  setMenu(!body.classList.contains("menu-open"));
});

menuLinks.forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
);

document.querySelectorAll("[data-reveal]").forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index * 45, 260)}ms`;
  revealObserver.observe(element);
});

if (!prefersReduced && window.matchMedia("(pointer: fine)").matches) {
  document.querySelectorAll(".magnetic-button").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      button.style.setProperty("--mx", `${x * 0.12}px`);
      button.style.setProperty("--my", `${y * 0.18}px`);
    });

    button.addEventListener("pointerleave", () => {
      button.style.setProperty("--mx", "0px");
      button.style.setProperty("--my", "0px");
    });
  });
}

function bootField() {
  const canvas = document.querySelector("#field");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true });

  if (!gl || prefersReduced) {
    canvas.style.display = "none";
    return;
  }

  const vertex = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fragment = `
    precision highp float;
    uniform vec2 uResolution;
    uniform vec2 uPointer;
    uniform float uTime;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uResolution.xy;
      vec2 p = uv - 0.5;
      p.x *= uResolution.x / uResolution.y;

      vec2 pointer = uPointer / uResolution.xy - 0.5;
      pointer.x *= uResolution.x / uResolution.y;

      float d = length(p - pointer);
      float ring = sin((d * 18.0) - (uTime * 1.2));
      float grid = abs(sin((p.x + noise(p * 3.0 + uTime * 0.04)) * 32.0)) * 0.5;
      float scan = smoothstep(0.94, 0.2, abs(p.y + sin(p.x * 1.8 + uTime * 0.35) * 0.2));
      float energy = smoothstep(0.72, 0.0, d) * (0.42 + ring * 0.12);
      float grain = noise(uv * 420.0 + uTime);

      vec3 base = vec3(0.05, 0.06, 0.04);
      vec3 acid = vec3(0.71, 0.95, 0.42);
      vec3 copper = vec3(0.85, 0.61, 0.35);

      vec3 color = base;
      color += acid * energy * 0.58;
      color += copper * scan * grid * 0.16;
      color += vec3(grain * 0.018);

      float alpha = smoothstep(1.15, 0.08, length(p)) * 0.72;
      gl_FragColor = vec4(color, alpha);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.style.display = "none";
    return;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const position = gl.getAttribLocation(program, "position");
  const resolution = gl.getUniformLocation(program, "uResolution");
  const pointer = gl.getUniformLocation(program, "uPointer");
  const time = gl.getUniformLocation(program, "uTime");

  let pointerX = window.innerWidth * 0.7;
  let pointerY = window.innerHeight * 0.38;
  let targetPointerX = pointerX;
  let targetPointerY = pointerY;

  window.addEventListener(
    "pointermove",
    (event) => {
      targetPointerX = event.clientX;
      targetPointerY = window.innerHeight - event.clientY;
    },
    { passive: true },
  );

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();

  const start = performance.now();

  function render(now) {
    pointerX += (targetPointerX - pointerX) * 0.06;
    pointerY += (targetPointerY - pointerY) * 0.06;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(resolution, canvas.width, canvas.height);
    gl.uniform2f(pointer, pointerX, pointerY);
    gl.uniform1f(time, (now - start) * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
}

bootField();
