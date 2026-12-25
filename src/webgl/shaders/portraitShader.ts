export const PORTRAIT_VERTEX_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uRelief;
  uniform float uGlitch;
  uniform vec2 uPointer;

  varying vec2 vUv;
  varying float vDepth;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Smooth center-weighted relief envelope so plane edges stay anchored at z = 0
    float edgeX = smoothstep(0.06, 0.34, uv.x) * smoothstep(0.94, 0.66, uv.x);
    float edgeY = smoothstep(0.04, 0.24, uv.y) * smoothstep(0.96, 0.72, uv.y);
    float reliefWeight = edgeX * edgeY;

    // Analytic 3D relief field (WebGL1 + WebGL2 safe: zero vertex texture fetch)
    vec2 headDelta = (uv - vec2(0.495, 0.80)) / vec2(0.14, 0.16);
    float headDome = exp(-dot(headDelta, headDelta) * 1.45);
    vec2 torsoDelta = (uv - vec2(0.475, 0.44)) / vec2(0.32, 0.36);
    float torsoDome = exp(-dot(torsoDelta, torsoDelta) * 1.15);

    float zDisp = (headDome * 0.82 + torsoDome * 0.56) * reliefWeight * uRelief;
    pos.z += zDisp;
    vDepth = zDisp;

    // Micro horizontal glitch slice displacement on load/hover/station-switch pulse
    if (uGlitch > 0.001) {
      float band = floor(uv.y * 24.0 + floor(uTime * 18.0));
      float noise = hash11(band);
      if (noise > 0.78) {
        pos.x += (noise - 0.89) * 0.48 * uGlitch;
      }
    }

    pos.z += (uPointer.x * (uv.x - 0.5) + uPointer.y * (uv.y - 0.5)) * 0.07 * reliefWeight;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const PORTRAIT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uGlitch;
  uniform vec2 uPointer;
  uniform vec2 uResolution;

  varying vec2 vUv;
  varying float vDepth;

  float sdEllipse(vec2 p, vec2 r) {
    vec2 q = p / r;
    return length(q) - 1.0;
  }

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float lumaOf(vec3 c) {
    return dot(c, vec3(0.28, 0.56, 0.16));
  }

  void main() {
    vec2 uv = vUv;

    if (uGlitch > 0.001) {
      float slice = step(0.84, fract(sin(floor(uv.y * 36.0) * 12.9898 + floor(uTime * 24.0)) * 43758.5453));
      uv.x += slice * 0.016 * uGlitch * sin(uTime * 42.0);
    }

    vec2 caOffset = vec2(0.0075 * uGlitch, 0.0);
    float rSample = texture2D(uTexture, clamp(uv + caOffset, 0.0, 1.0)).r;
    vec4 baseTex = texture2D(uTexture, clamp(uv, 0.0, 1.0));
    float bSample = texture2D(uTexture, clamp(uv - caOffset, 0.0, 1.0)).b;

    vec3 rgb = vec3(rSample, baseTex.g, bSample);

    // Tight anatomical silhouette SDF matching hero-portrait.jpg (810x1080, 3:4)
    float head = sdEllipse(uv - vec2(0.495, 0.805), vec2(0.094, 0.114));
    float neck = sdEllipse(uv - vec2(0.49, 0.675), vec2(0.088, 0.075));
    float shoulders = sdRoundedBox(uv - vec2(0.475, 0.48), vec2(0.255, 0.165), 0.11);
    float leftSleeve = sdRoundedBox(uv - vec2(0.265, 0.44), vec2(0.068, 0.175), 0.055);
    float rightSleeve = sdRoundedBox(uv - vec2(0.675, 0.47), vec2(0.072, 0.155), 0.055);
    float torso = sdRoundedBox(uv - vec2(0.455, 0.21), vec2(0.195, 0.22), 0.06);

    float sdf = smin(head, neck, 0.045);
    sdf = smin(sdf, shoulders, 0.055);
    sdf = smin(sdf, leftSleeve, 0.045);
    sdf = smin(sdf, rightSleeve, 0.045);
    sdf = smin(sdf, torso, 0.05);

    // Crisp feathered cutoff with ZERO outer halo band
    float silhouetteMask = 1.0 - smoothstep(-0.025, 0.032, sdf);

    // Smooth darkroom bottom & top fades into pure #000000 void
    float bottomFade = smoothstep(0.03, 0.24, uv.y);
    float topFade = smoothstep(0.96, 0.90, uv.y);

    // Outer-band background chroma suppression: removes warm amber wood & bright white flowers
    float innerCore = 1.0 - smoothstep(-0.085, -0.015, sdf);
    float rawLuma = lumaOf(rgb);
    float warmth = clamp((rgb.r - rgb.b) * 1.9 + (rgb.r - rgb.g) * 0.45, 0.0, 1.0);

    float isWarmBg = smoothstep(0.11, 0.26, warmth) * (1.0 - innerCore);
    float isSideGapBg = smoothstep(0.32, 0.56, rawLuma) * step(0.58, uv.x) * step(uv.y, 0.72) * (1.0 - innerCore);
    float isLowerBokeh = smoothstep(0.24, 0.50, rawLuma) * (1.0 - smoothstep(0.14, 0.36, uv.y)) * (1.0 - innerCore * 0.95);
    float isHairHalo = smoothstep(0.22, 0.40, rawLuma) * step(0.68, uv.y) * (1.0 - innerCore);

    float bgKill = max(max(isWarmBg, isSideGapBg), max(isLowerBokeh, isHairHalo));
    float subjectMask = silhouetteMask * bottomFade * topFade * (1.0 - clamp(bgKill, 0.0, 1.0));

    // Silver-Gelatin Darkroom High-Contrast Monochrome Grade
    float graded = smoothstep(0.035, 0.86, rawLuma);
    graded = pow(max(graded, 0.0), 1.05);
    float sCurve = graded * graded * (3.0 - 2.0 * graded);
    float mono = mix(graded, sCurve, 0.48);

    // Lift dark navy pinstripe suit & facial clarity slightly off pure black void
    float suitLift = smoothstep(0.02, 0.20, rawLuma) * 0.12 * innerCore;
    float faceLift = (1.0 - smoothstep(0.0, 0.14, length((uv - vec2(0.495, 0.785)) / vec2(0.85, 1.1)))) * 0.095;
    mono = clamp(mono + suitLift + faceLift, 0.0, 1.0);

    // Subtle internal Sobel edge crispness (pinstripes, lapels, glasses, hands)
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));
    float tl = lumaOf(texture2D(uTexture, clamp(uv + texel * vec2(-1.0,  1.0), 0.0, 1.0)).rgb);
    float tr = lumaOf(texture2D(uTexture, clamp(uv + texel * vec2( 1.0,  1.0), 0.0, 1.0)).rgb);
    float bl = lumaOf(texture2D(uTexture, clamp(uv + texel * vec2(-1.0, -1.0), 0.0, 1.0)).rgb);
    float br = lumaOf(texture2D(uTexture, clamp(uv + texel * vec2( 1.0, -1.0), 0.0, 1.0)).rgb);
    float gx = (tr + br) - (tl + bl);
    float gy = (tl + tr) - (bl + br);
    float edge = clamp(length(vec2(gx, gy)) * 2.8, 0.0, 1.0);

    vec2 rimDir = normalize(vec2(uPointer.x * 0.8 + 0.35, uPointer.y * 0.5 + 0.45));
    float rimAngle = clamp(dot(normalize(uv - vec2(0.49, 0.54) + 0.0001), rimDir) * 0.5 + 0.5, 0.0, 1.0);
    float rimLight = edge * (0.14 + 0.22 * rimAngle) * innerCore;

    // Fine cyber-industrial scanline modulation
    float scanline = 1.0 - 0.04 * step(0.5, fract(uv.y * 190.0));

    float finalValue = (mono * subjectMask + rimLight * subjectMask) * scanline;

    vec3 finalColor = vec3(finalValue);
    if (uGlitch > 0.001) {
      finalColor.r *= 1.0 + 0.12 * uGlitch;
      finalColor.b *= 1.0 + 0.22 * uGlitch;
    }

    float alpha = clamp(subjectMask * uOpacity, 0.0, 1.0);
    if (alpha < 0.015) discard;

    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), alpha);
  }
`;
