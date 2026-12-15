// Voice orb: a glass ball with slow blue liquid inside. It stirs faster and swells while the guide speaks.
// One small WebGL shader, no library. Without WebGL the CSS gradient on .guide__orb stays visible.
// createVoiceOrb(canvas) -> { open(bool), speak(bool) }
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 size; uniform float t, lvl;
void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - size) / size.y;
  float ang = atan(uv.y, uv.x);
  // the outline ripples a little with the voice
  float R = .84 + .05 * lvl + (.004 + .022 * lvl) * (sin(ang * 3. + t * 1.7) + sin(ang * 5. - t * 2.3) * .6);
  float r = length(uv) / R;
  float px = 2.5 / size.y;
  float mask = 1. - smoothstep(1. - px, 1. + px, r);
  if (mask <= 0.) { gl_FragColor = vec4(0.); return; }
  float z = sqrt(max(0., 1. - r * r));
  vec3 n = vec3(uv / R, z);
  // liquid: layered folds, bent by the curve of the ball
  vec3 q = n * vec3(1.25, 1.25, .9);
  for (int i = 1; i < 5; i++) {
    float f = float(i);
    q += (.62 + .22 * lvl) / f * sin(f * 1.45 * q.yzx + t * (.5 + .12 * f) + f * 1.9);
  }
  float a = .5 + .5 * sin(q.x * 1.5 + q.y);
  float b = .5 + .5 * sin(q.y * 1.7 - q.z + 1.3);
  vec3 col = mix(vec3(.02, .20, .56), vec3(.02, .50, .93), smoothstep(.05, .8, a));
  col = mix(col, vec3(.22, .80, 1.), smoothstep(.42, .95, b) * .85);
  col = mix(col, vec3(.90, .985, 1.), smoothstep(.72, 1., a * b * 1.35) * .9);
  // glass: darker below, bright rim, soft window light at top left
  col *= .80 + .34 * smoothstep(-.9, .7, n.y);
  float rim = pow(1. - z, 2.6);
  col = mix(col, vec3(.80, .95, 1.), rim * .62);
  col += .55 * smoothstep(.52, 0., length((n.xy - vec2(-.30, .50)) * vec2(.85, 1.5)));
  col += .20 * smoothstep(.34, 0., length((n.xy - vec2(.34, -.62)) * vec2(.8, 1.7)));
  gl_FragColor = vec4(min(col, 1.) * mask, mask);
}`;
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const hash = n => { const x = Math.sin(n * 12.9898 + 546) * 43758.5453; return x - Math.floor(x); };

export function createVoiceOrb(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const none = { open() {}, speak() {} };
  if (!gl) return none;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return none;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = { size: gl.getUniformLocation(prog, 'size'), t: gl.getUniformLocation(prog, 't'), lvl: gl.getUniformLocation(prog, 'lvl') };
  const px = Math.round(132 * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1)));
  canvas.width = canvas.height = px; gl.viewport(0, 0, px, px); gl.uniform2f(U.size, px, px);
  canvas.classList.add('live');

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let speaking = false, lvl = 0, speed = .7, t = 4, beat = 0, raf = 0, last = 0;
  const paint = () => { gl.uniform1f(U.t, t); gl.uniform1f(U.lvl, lvl); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    last = now;
    // speech rhythm: uneven syllables with small gaps between words
    const k = Math.floor(beat), u = beat - k;
    beat += dt * 4.2 * (.8 + .4 * hash(k * 3.1));
    const raw = speaking ? (.35 + .65 * hash(k)) * (hash(k * 1.7 + 3) < .17 ? .15 : 1) * (u < .25 ? u / .25 : 1 - (u - .25) / .9) : 0;
    lvl = ease(lvl, raw, raw > lvl ? 14 : 5, dt);
    speed = ease(speed, speaking ? 2.1 : .7, 3, dt);
    t += dt * speed;
    paint();
    raf = requestAnimationFrame(frame);
  }
  return {
    // only runs while the panel is open; one still picture with reduced motion
    open(o) { cancelAnimationFrame(raf); last = 0; if (!o) return; if (still.matches) requestAnimationFrame(paint); else raf = requestAnimationFrame(frame); },
    speak(s) { speaking = s; }
  };
}
