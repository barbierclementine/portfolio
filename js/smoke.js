/* Langues : texture de fluide (encre / soie) aux couleurs du drapeau, d'après Langues.mp4.
   Petit shader WebGL sans bibliothèque : bruit fractal déformé deux fois sur lui-même (domain warping),
   qui donne les nappes, les plis nets et les volutes claires de la vidéo. Le curseur repousse
   légèrement la matière. Le rendu ne tourne que pendant le survol (et le fondu de sortie).
   Sans WebGL ou en mouvement réduit : le fond CSS de secours reste affiché. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec2 uM; uniform float uMI;
uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);
  for(int i=0;i<4;i++){v+=a*n(p);p=r*p*2.02;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec2 p=uv*1.6;
  vec2 d=uv-uM; float k=exp(-dot(d,d)*7.)*uMI; p+=d*k*1.2;   // le curseur écarte la matière
  float t=uT*.07;
  vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t*.8));
  vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*1.1),fbm(p+3.*q+vec2(8.3,2.8)-t*.9));
  float f=fbm(p+2.6*r);
  vec3 col=c0;
  col=mix(col,c2,smoothstep(.4,.75,f)*.75);                        // nappes de ton moyen
  col=mix(col,c1,smoothstep(.5,.76,r.x)*.9);                    // veine de la 2e couleur
  float fold=smoothstep(.03,0.,abs(f-.6))*.35;                  // quelques plis nets
  float mist=smoothstep(.45,.95,r.y*1.1+.3*uv.x+.15*uv.y-.25);    // voile clair, surtout en haut à droite
  col=mix(col,c3,clamp(mist*.9+fold,0.,1.));
  gl_FragColor=vec4(col,1.);
}`;

  const hex = (s) => { const v = parseInt(s.replace('#', ''), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

  document.querySelectorAll('.lang').forEach((card, idx) => {
    const halo = card.querySelector('.lang__halo');
    if (!halo) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'lang__fluid';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (name) => gl.getUniformLocation(prog, name);
    const cs = getComputedStyle(halo);
    ['c0', 'c1', 'c2', 'c3'].forEach((c) => gl.uniform3fv(U(c), hex(cs.getPropertyValue('--' + c).trim())));
    const uRes = U('uRes'), uT = U('uT'), uM = U('uM'), uMI = U('uMI');

    halo.appendChild(canvas);
    halo.classList.add('has-fluid');

    const SCALE = 0.5; // texture douce : demi-résolution suffit
    const size = () => {
      const r = card.getBoundingClientRect();
      canvas.width = Math.max(2, Math.round(r.width * SCALE));
      canvas.height = Math.max(2, Math.round(r.height * SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    size();
    window.addEventListener('resize', size);

    let t = 7 + idx * 13, last = 0, raf = 0, active = false, stopAt = 0;
    let mx = 0.7, my = 0.6, tx = 0.7, ty = 0.6, mi = 0, ti = 0;
    const frame = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now; t += dt;
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06; mi += (ti - mi) * 0.05;
      gl.uniform1f(uT, t); gl.uniform2f(uM, mx, my); gl.uniform1f(uMI, mi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (active || now < stopAt) raf = requestAnimationFrame(frame);
      else { raf = 0; last = 0; }
    };
    const start = () => { active = true; if (!raf) raf = requestAnimationFrame(frame); };
    const stop = () => { active = false; stopAt = performance.now() + 500; ti = 0; };
    card.addEventListener('pointerenter', start);
    card.addEventListener('pointerleave', stop);
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', stop);
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; ti = 1;
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3); // une première image, prête pour le fondu
    gl.uniform1f(uT, t); gl.uniform2f(uM, mx, my); gl.uniform1f(uMI, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
})();
