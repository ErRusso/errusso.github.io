/**
 * WebGL renderer for the kit: one gl.POINTS draw call, each point sprite drawn as a
 * shape SDF (square, circle, triangle, ring, cross). Every form is its own static VBO;
 * a transition just binds form A to aA, form B to aB and moves uMix.
 */
import type { Kit } from './parts';

const VERT = `
precision highp float;
attribute vec3 aA; attribute vec3 aB; attribute vec4 aS; attribute vec2 aK;
uniform vec2 uRes, uOffA, uOffB; uniform vec3 uMouse;
uniform float uMix, uTime, uDpr, uAppear, uKick;
varying vec3 vCol; varying float vShape, vAng, vAA;

void main(){
  float d = aS.x * .4;
  float e = clamp((uMix - d) / .6, 0., 1.);
  e = e < .5 ? 4. * e * e * e : 1. - pow(-2. * e + 2., 3.) / 2.;
  vec2 A = aA.xy + uOffA, B = aB.xy + uOffB;
  vec2 p = mix(A, B, e);
  vec2 dir = B - A;
  float arc = sin(e * 3.14159);
  p += vec2(-dir.y, dir.x) * arc * (aS.y - .5) * .55;
  p.y -= arc * (30. + 90. * aS.z);

  float kd = fract(aS.w * 91.7) * 6.2832;
  p += vec2(cos(kd), sin(kd)) * uKick * (30. + aS.y * 140.);

  vec2 m = p - uMouse.xy; float l = length(m); float R = 120.;
  float near = max(0., 1. - l / R) * uMouse.z;
  p += (l > .01 ? m / l : vec2(0.)) * near * near * 46.;

  float s = mix(aA.z, aB.z, e) * (1. + .55 * arc);
  s *= clamp((uAppear - aS.x * .7) / .3, 0., 1.);
  s *= 1. + .07 * sin(uTime * 1.8 + p.x * .013 + p.y * .009);
  s *= 1. + .45 * near;

  vAng = arc * (aS.z - .5) * 9. + uKick * (aS.y - .5) * 8. + near * (aS.z - .5) * 3.;
  vShape = aK.x;
  vCol = aK.y < .5 ? vec3(.957, .949, .925) : aK.y < 1.5 ? vec3(1., .353, .122) : vec3(.686, .753, 1.);
  gl_PointSize = s * uDpr;
  vAA = 1.2 / max(gl_PointSize, 1.);
  vec2 c = p / uRes * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0., 1.);
}`;

const FRAG = `
precision mediump float;
varying vec3 vCol; varying float vShape, vAng, vAA;
uniform float uAlpha;
void main(){
  vec2 q = gl_PointCoord - .5; q.y = -q.y;
  float c = cos(vAng), s = sin(vAng);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float d;
  if (vShape < .5) { vec2 a = abs(q) - .3; d = max(a.x, a.y); }
  else if (vShape < 1.5) { d = length(q) - .34; }
  else if (vShape < 2.5) {
    float r = .36; const float k = 1.7320508;
    vec2 t = vec2(abs(q.x) - r, q.y + r / k);
    if (t.x + k * t.y > 0.) t = vec2(t.x - k * t.y, -k * t.x - t.y) / 2.;
    t.x -= clamp(t.x, -2. * r, 0.);
    d = -length(t) * sign(t.y);
  }
  else if (vShape < 3.5) { d = abs(length(q) - .26) - .08; }
  else { vec2 a = abs(q); d = min(max(a.x - .34, a.y - .1), max(a.x - .1, a.y - .34)); }
  float al = (1. - smoothstep(-vAA, vAA, d)) * uAlpha;
  if (al < .01) discard;
  gl_FragColor = vec4(vCol * al, al);
}`;

export interface PartsFrame {
  a: number;
  b: number;
  mix: number;
  offA: [number, number];
  offB: [number, number];
  t: number;
  mouse: [number, number, number];
  kick: number;
  appear: number;
  alpha: number;
}
export interface PartsGL {
  setForm(i: number, data: Float32Array): void;
  render(f: PartsFrame): void;
  resize(): void;
  setScale(s: number): void;
}

export function initParts(canvas: HTMLCanvasElement, kit: Kit): PartsGL | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const g = gl;
  const compile = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(g.VERTEX_SHADER, VERT),
    fs = compile(g.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = g.createProgram()!;
  g.attachShader(prog, vs);
  g.attachShader(prog, fs);
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null;
  g.useProgram(prog);

  const loc = (n: string) => g.getAttribLocation(prog, n);
  const lA = loc('aA'),
    lB = loc('aB'),
    lS = loc('aS'),
    lK = loc('aK');
  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const n of ['uRes', 'uOffA', 'uOffB', 'uMouse', 'uMix', 'uTime', 'uDpr', 'uAppear', 'uKick', 'uAlpha'])
    U[n] = g.getUniformLocation(prog, n);

  const vbo = (data: Float32Array) => {
    const b = g.createBuffer()!;
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
    return b;
  };
  const kind = new Float32Array(kit.n * 2);
  for (let i = 0; i < kit.n; i++) {
    kind[i * 2] = kit.shape[i];
    kind[i * 2 + 1] = kit.color[i];
  }
  const bind = (b: WebGLBuffer, l: number, n: number) => {
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.enableVertexAttribArray(l);
    g.vertexAttribPointer(l, n, g.FLOAT, false, 0, 0);
  };
  bind(vbo(kit.seed), lS, 4);
  bind(vbo(kind), lK, 2);
  const forms: (WebGLBuffer | null)[] = [];

  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  let scale = 1,
    dpr = 1;
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, w < 900 ? 2 : 1.75) * scale;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    g.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();

  return {
    resize,
    setScale(s) {
      scale = s;
      resize();
    },
    setForm(i, data) {
      if (forms[i]) g.deleteBuffer(forms[i]);
      forms[i] = vbo(data);
    },
    render(f) {
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      const A = forms[f.a],
        B = forms[f.b];
      if (!A || !B || f.alpha <= 0) return;
      bind(A, lA, 3);
      bind(B, lB, 3);
      g.uniform2f(U.uRes, canvas.clientWidth, canvas.clientHeight);
      g.uniform2f(U.uOffA, f.offA[0], f.offA[1]);
      g.uniform2f(U.uOffB, f.offB[0], f.offB[1]);
      g.uniform3f(U.uMouse, f.mouse[0], f.mouse[1], f.mouse[2]);
      g.uniform1f(U.uMix, f.mix);
      g.uniform1f(U.uTime, f.t);
      g.uniform1f(U.uDpr, dpr);
      g.uniform1f(U.uAppear, f.appear);
      g.uniform1f(U.uKick, f.kick);
      g.uniform1f(U.uAlpha, f.alpha);
      g.drawArrays(g.POINTS, 0, kit.n);
    },
  };
}
