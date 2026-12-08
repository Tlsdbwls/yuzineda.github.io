/* Studio-lit 3D intro objects (Three.js, PBR + neutral tone mapping, like a Blender Eevee render).
   One shared WebGL renderer draws every object and copies it into each object's own canvas.
   Without WebGL (or if the library cannot load) the pre-rendered webp images stay visible. */
(() => {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
  let library, engine;
  const loadThree = () => library ||= Promise.all([
    import(CDN + '+esm'),
    import(CDN + 'examples/jsm/environments/RoomEnvironment.js/+esm')
  ]).then(([T, room]) => ({T, RoomEnvironment: room.RoomEnvironment}));

  const hasWebGL = () => {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
    catch { return false; }
  };

  function getEngine({T, RoomEnvironment}) {
    if (engine && !engine.lost) return engine;
    const renderer = new T.WebGLRenderer({alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power'});
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const pmrem = new T.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), .035).texture;
    pmrem.dispose();
    engine = {T, renderer, env, lost: false, size: [1, 1]};
    renderer.domElement.addEventListener('webglcontextlost', () => { engine.lost = true; document.dispatchEvent(new Event('portfolio-sculpture-lost')); });
    return engine;
  }

  /* Same silhouettes as the original meshes (and the webp fallbacks). */
  const knotPath = t => [(2+.58*Math.cos(3*t))*Math.cos(2*t)*.29, (2+.58*Math.cos(3*t))*Math.sin(2*t)*.29, .58*Math.sin(3*t)*.29];
  const starPoint = (a, b) => { const r = .69+.21*Math.cos(6*a); return [r*Math.cos(a)*Math.sin(b), r*Math.sin(a)*Math.sin(b), .34*Math.cos(b)]; };

  function starGeometry(T) {
    const nu = 192, nv = 72, pos = [], nor = [], idx = [], e = .0005;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i/nu*Math.PI*2, b = Math.min(Math.max(j/nv*Math.PI, e*2), Math.PI-e*2);
      const p = starPoint(a, b), du = new T.Vector3(...starPoint(a+e, b)).sub(new T.Vector3(...starPoint(a-e, b)));
      const dv = new T.Vector3(...starPoint(a, b+e)).sub(new T.Vector3(...starPoint(a, b-e)));
      const n = dv.cross(du).normalize();
      if (n.dot(new T.Vector3(...p)) < 0) n.negate();
      pos.push(...p); nor.push(n.x, n.y, n.z);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j*(nu+1)+i, b = a+1, c = a+nu+1, d = c+1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  const PALETTE = {
    orb: [[.72, .87, .27], [.70, .59, .86], [.96, .64, .46]],
    star: [.53, .40, .74],
    knot: [.72, .62, .85],
    copper: [.86, .47, .36], brass: [.98, .78, .64], grip: [.93, .58, .46]
  };
  /* ring radius, tube, collar [radius, from, to], grip [radius, from, to], colors [ring, collar, grip] */
  const LENS = {
    hero: {ring: .468, tube: .052, collar: [.074, .5, .6], grip: [.06, .6, .93], colors: [PALETTE.copper, PALETTE.brass, PALETTE.grip]},
    plum: {ring: .487, tube: .03, collar: [.05, .5, .57], grip: [.04, .57, .78], colors: [[.40, .30, .56], [.86, .78, .94], [.58, .46, .74]]}
  };
  const BASE_ROTATION = {orb: [0, 0], star: [-.28, .36], knot: [.38, -.42], lens: [0, 0]};

  function buildObject(E, canvas) {
    const {T} = E, kind = canvas.dataset.sculpture, owner = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const scene = new T.Scene(), group = new T.Group(), disposables = [];
    scene.environment = E.env;
    scene.environmentIntensity = .55;
    const key = new T.DirectionalLight(0xfff1e2, 1.5); key.position.set(-2.2, 3, 4);
    const rim = new T.DirectionalLight(0xe4ddff, .8); rim.position.set(3, -1.5, -2.5);
    scene.add(key, rim, group);
    const color = rgb => new T.Color().setRGB(rgb[0], rgb[1], rgb[2], T.SRGBColorSpace);
    const material = (rgb, extra) => { const m = new T.MeshPhysicalMaterial({color: color(rgb), roughness: .32, clearcoat: 1, clearcoatRoughness: .1, ...extra}); disposables.push(m); return m; };
    const add = (geometry, mat) => { disposables.push(geometry); const m = new T.Mesh(geometry, mat); group.add(m); return m; };
    let camera, tilt = 1, orbMaterial = null;

    if (kind === 'lens') {
      /* Orthographic, measured in lens widths: the ring lines up exactly with the DOM glass,
         and the handle keeps the length of the original flat magnifier. */
      const v = LENS[canvas.dataset.variant] || LENS.hero;
      camera = new T.OrthographicCamera(-.65, 1.05, .65, -1.05, .1, 10);
      tilt = .35;
      add(new T.TorusGeometry(v.ring, v.tube, 48, 160), material(v.colors[0], {metalness: .85, roughness: .24, clearcoat: .7}));
      const dir = new T.Vector2(Math.sin(42*Math.PI/180), -Math.cos(42*Math.PI/180)), turn = Math.atan2(dir.y, dir.x) - Math.PI/2;
      const collar = add(new T.CylinderGeometry(v.collar[0], v.collar[0]*.9, v.collar[2]-v.collar[1], 48), material(v.colors[1], {metalness: .9, roughness: .18}));
      collar.position.set(dir.x*(v.collar[1]+v.collar[2])/2, dir.y*(v.collar[1]+v.collar[2])/2, 0); collar.rotation.z = turn;
      const [gr, g0, g1] = v.grip, grip = add(new T.CapsuleGeometry(gr, g1-g0-gr*2, 16, 48), material(v.colors[2], {roughness: .38, sheen: .4, sheenColor: color([1, .9, .9])}));
      grip.position.set(dir.x*(g0+g1)/2, dir.y*(g0+g1)/2, 0); grip.rotation.z = turn;
    } else {
      camera = new T.PerspectiveCamera(28, 1, .1, 20);
      if (kind === 'orb') {
        orbMaterial = material(PALETTE.orb[0], {roughness: .42, clearcoat: .8, clearcoatRoughness: .12, envMapIntensity: .7});
        add(new T.SphereGeometry(.83, 128, 96), orbMaterial);
      } else if (kind === 'star') {
        add(starGeometry(T), material(PALETTE.star, {roughness: .26, clearcoatRoughness: .06}));
      } else {
        class KnotCurve extends T.Curve { getPoint(t, target = new T.Vector3()) { return target.set(...knotPath(t*Math.PI*2)); } }
        add(new T.TubeGeometry(new KnotCurve(), 420, .19, 48, true), material(PALETTE.knot, {roughness: .22, iridescence: .35, iridescenceIOR: 1.4, clearcoatRoughness: .05}));
      }
    }
    camera.position.set(0, 0, kind === 'lens' ? 5 : 4.2);
    camera.lookAt(0, 0, 0);
    const [bx, by] = BASE_ROTATION[kind] || [0, 0];
    return {
      owner,
      draw(x, y) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(w*dpr), H = Math.round(h*dpr);
        if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
        if (W > E.size[0] || H > E.size[1]) { E.size = [Math.max(W, E.size[0]), Math.max(H, E.size[1])]; E.renderer.setSize(E.size[0], E.size[1], false); }
        if (orbMaterial) orbMaterial.color.copy(color(PALETTE.orb[Number(owner.dataset.color) || 0]));
        if (camera.isPerspectiveCamera && camera.aspect !== W/H) { camera.aspect = W/H; camera.updateProjectionMatrix(); }
        group.rotation.set(bx + x*tilt, by + y*tilt, 0);
        const r = E.renderer;
        r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setScissorTest(true);
        r.render(scene, camera);
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(r.domElement, 0, E.size[1]-H, W, H, 0, 0, W, H);
      },
      destroy() { disposables.forEach(d => d.dispose()); owner.classList.remove('has-sculpture'); }
    };
  }

  function start(stage, lib) {
    const E = getEngine(lib), created = [];
    for (const lens of stage.querySelectorAll('.play-object.magnifier')) {
      if (lens.querySelector('[data-sculpture]')) continue;
      const c = document.createElement('canvas');
      c.className = 'sculpture lens-sculpture'; c.dataset.sculpture = 'lens'; c.setAttribute('aria-hidden', 'true');
      lens.prepend(c); created.push(c);
    }
    const objects = [...stage.querySelectorAll('[data-sculpture]')].map(c => {
      try { const o = buildObject(E, c); if (o) { c.dataset.renderStatus = 'three'; o.owner.classList.add('has-sculpture'); } return o; }
      catch { c.dataset.renderStatus = 'fallback'; return null; }
    }).filter(Boolean);

    const controller = new AbortController(), opt = {signal: controller.signal};
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0, y = 0, tx = 0, ty = 0, frame = 0, visible = true, disposed = false;
    const paused = () => reduced.matches || document.body.classList.contains('motion-paused');
    const draw = () => {
      frame = 0;
      if (disposed || !visible || document.hidden || E.lost) return;
      if (paused()) { tx = ty = x = y = 0; } else { x += (tx-x)*.13; y += (ty-y)*.13; }
      objects.forEach(o => o.draw(x, y));
      stage.style.setProperty('--sculpture-x', `${x*57.3}deg`);
      stage.style.setProperty('--sculpture-y', `${y*57.3}deg`);
      if (!paused() && Math.abs(tx-x)+Math.abs(ty-y) > .001) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!frame && visible && !document.hidden && !disposed) frame = requestAnimationFrame(draw); };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    stage.addEventListener('pointermove', e => {
      if (paused() || e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      tx = -(e.clientY-r.top-r.height/2)/r.height*.3; ty = (e.clientX-r.left-r.width/2)/r.width*.35; wake();
    }, {...opt, passive: true});
    stage.addEventListener('pointerleave', () => { tx = ty = 0; wake(); }, opt);
    const resize = new ResizeObserver(wake); resize.observe(stage);
    const visibility = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; visible ? wake() : stop(); }); visibility.observe(stage);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : wake(), opt);
    document.addEventListener('portfolio-motion-change', wake, opt); reduced.addEventListener('change', wake, opt);
    stage.addEventListener('portfolio-sculpture-color', wake, opt);
    document.addEventListener('portfolio-sculpture-lost', () => objects.forEach(o => o.owner.classList.remove('has-sculpture')), opt);
    wake();
    return () => { disposed = true; stop(); controller.abort(); resize.disconnect(); visibility.disconnect(); objects.forEach(o => o.destroy()); created.forEach(c => c.remove()); };
  }

  /* The about-section magnifier follows the cursor; its 3D body is drawn once (and again on resize). */
  function mountLens(lens) {
    if (!lens || !hasWebGL()) return () => {};
    let disposed = false, cleanup = null;
    loadThree().then(lib => {
      if (disposed) return;
      const E = getEngine(lib), c = document.createElement('canvas');
      c.className = 'sculpture lens-sculpture'; c.dataset.sculpture = 'lens'; c.dataset.variant = 'plum'; c.setAttribute('aria-hidden', 'true');
      lens.prepend(c);
      const o = buildObject(E, c);
      if (!o) { c.remove(); return; }
      lens.classList.add('has-sculpture');
      const draw = () => { if (!E.lost) o.draw(0, 0); };
      const resize = new ResizeObserver(draw); resize.observe(lens); draw();
      cleanup = () => { resize.disconnect(); o.destroy(); c.remove(); };
    }).catch(() => {});
    return () => { disposed = true; cleanup?.(); };
  }

  function mount(stage) {
    if (!stage || !hasWebGL()) return () => {};
    let disposed = false, cleanup = null;
    loadThree().then(lib => { if (!disposed) cleanup = start(stage, lib); })
      .catch(() => stage.querySelectorAll('[data-sculpture]').forEach(c => { c.dataset.renderStatus = 'fallback'; }));
    return () => { disposed = true; cleanup?.(); };
  }
  window.PortfolioSculptures = {mount, mountLens};
})();
