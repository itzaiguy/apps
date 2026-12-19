import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
function start() {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(81, innerWidth / innerHeight, 0.035, 50);
  renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  document.body.append(renderer.domElement);
  scene.background = new T.Color(0x0c0a0d);
  scene.fog = new T.FogExp2(0x130d13, 0.016);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    p = ctx.createImageData(256, 256);
  for (let n = 0; n < 65536; n++) {
    const y = n >> 8,
      x = n % 256,
      f = 140 + Math.random() * 80 + Math.sin(((x + y) * Math.PI) / 2) * 22;
    p.data.set([f, f, f, 255], n * 4);
  }
  ctx.putImageData(p, 0, 0);
  const cloth = new T.CanvasTexture(canvas);
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping;
  cloth.repeat.set(3, 3);
  cloth.anisotropy = 4;
  const fabric = (color, r = 0.82) =>
    new T.MeshStandardMaterial({
      color,
      map: cloth,
      bumpMap: cloth,
      bumpScale: 0.018,
      roughness: r,
    });
  const mat = (color, r = 0.7) =>
    new T.MeshStandardMaterial({ color, roughness: r });
  const lit = (color) => new T.MeshBasicMaterial({ color });
  const velvet = fabric(0xad2334),
    piping = mat(0xcd4b42),
    leather = fabric(0x351921, 0.5),
    rubber = mat(0x141217),
    brass = mat(0xad7745, 0.32),
    wall = fabric(0x423039),
    floor = fabric(0x221720),
    amber = lit(0xffb977),
    white = lit(0xffe9c7);
  const groups = new Map(),
    tmp = new T.Object3D();
  function put(x, y, z, w, h, d, m, a = 0, r = 0, type = "box") {
    const id = [w, h, d, m.id, r, type].join();
    if (!groups.has(id))
      groups.set(id, {
        m,
        g:
          type === "ring"
            ? new T.TorusGeometry(w, h, 8, 24)
            : r
              ? new RoundedBoxGeometry(w, h, d, 2, r)
              : new T.BoxGeometry(w, h, d),
        list: [],
      });
    tmp.position.set(x, y, z);
    tmp.rotation.set(a, 0, 0);
    tmp.updateMatrix();
    groups.get(id).list.push(tmp.matrix.clone());
  }
  const seatPos = (r, i) =>
    new T.Vector3(
      (i - 4.5) * 1.21 + (i < 5 ? -0.53 : 0.53),
      1.39 + r * 0.3,
      6.3 + r * 1.59,
    );
  for (let row = 0; row < 7; row++) {
    const y = row * 0.3,
      z = 6.3 + row * 1.59;
    put(0, y - 0.2, z, 15, 0.4, 1.6, floor);
    for (const x of [-6.2, 0, 6.2]) {
      put(x, y - 0.095, z - 0.83, 1, 0.18, 0.32, floor);
      for (const edge of [-0.39, 0.39]) {
        put(x + edge, y + 0.009, z, 0.024, 0.02, 1.53, brass);
        put(x + edge, y + 0.024, z - 0.65, 0.05, 0.025, 0.15, amber);
        put(x + edge, y - 0.074, z - 0.98, 0.045, 0.019, 0.055, amber);
      }
    }
    for (let i = 1; i <= 8; i++) {
      const x = seatPos(row, i).x,
        c = row < 5 ? velvet : leather;
      put(x, y + 0.28, z, 0.94, 0.39, 0.88, rubber, 0, 0.08);
      put(x, y + 0.47, z - 0.09, 0.89, 0.2, 0.86, c, -0.07, 0.09);
      put(x, y + 0.81, z + 0.32, 0.96, 0.99, 0.245, c, 0.12, 0.115);
      put(x, y + 0.81, z + 0.448, 0.83, 0.76, 0.075, c, 0.12, 0.036);
      put(x, y + 1.17, z + 0.36, 0.94, 0.3, 0.25, c, 0.12, 0.118);
      put(x, y + 1.175, z + 0.355, 0.948, 0.02, 0.247, piping, 0.12, 0.009);
      put(x, y + 1.155, z + 0.493, 0.11, 0.042, 0.012, brass);
      for (let s of [-1, 1]) {
        put(x + s * 0.514, y + 0.42, z, 0.137, 0.49, 0.83, rubber, 0, 0.045);
        put(x + s * 0.514, y + 0.7, z, 0.152, 0.105, 0.82, leather, 0, 0.05);
        put(
          x + s * 0.514,
          y + 0.754,
          z - 0.268,
          0.051,
          0.008,
          0,
          brass,
          Math.PI / 2,
          0,
          "ring",
        );
      }
    }
  }
  put(0, -0.2, 2, 15, 0.4, 7, floor);
  put(0, 4, -0.46, 15, 9, 0.3, rubber);
  put(0, 4, 18, 15, 9, 0.3, wall);
  put(0, 8, 8, 15, 0.2, 19, rubber);
  for (let i = 0; i < 12; i++) {
    const z = 0.2 + i * 1.54;
    put(0, 7.86, z, 14.9, 0.16, 1.5, wall);
    for (let x = -6; x <= 6; x += 2)
      put(x, 7.755, z, 0.047, 0.013, 0.047, white);
    for (let s of [-1, 1]) {
      put(s * 7.32, 4, z, 0.26, 8, 1.51, wall, 0, 0.052);
      put(s * 7.13, 4, z, 0.17, 8, 0.14, rubber);
      put(s * 7.024, 4.25, z, 0.04, 3.72, 0.027, amber);
      put(s * 7.07, 4.35, z + 0.56, 0.27, 0.92, 0.64, rubber, -0.05, 0.065);
      put(s * 7.11, 1, z, 0.08, 0.018, 1.55, amber);
    }
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 9; i++)
      put(
        s * (6.03 + i * 0.149),
        3.82,
        0.04 + Math.sin(i) * 0.06,
        0.22,
        7.64,
        0.34,
        velvet,
        0,
        0.1,
      );
  put(0, 3.76, -0.14, 12.16, 5.36, 0.24, rubber);
  put(0, 1.056, 0.01, 11.8, 0.019, 0.04, amber);
  const screen = new T.TextureLoader().load(window.art, () => wake());
  screen.colorSpace = T.SRGBColorSpace;
  const film = new T.Mesh(
    new T.PlaneGeometry(11.82, 5.03),
    new T.MeshBasicMaterial({ map: screen }),
  );
  film.position.set(0, 3.76, 0);
  scene.add(film);
  groups.forEach(({ m, g, list }) => {
    const batch = new T.InstancedMesh(g, m, list.length);
    list.forEach((o, i) => batch.setMatrixAt(i, o));
    scene.add(batch);
  });
  scene.add(new T.HemisphereLight(0xddcdff, 0x543135, 1.08));
  const spot = (x, y, z, n, c) => {
    const l = new T.PointLight(c, n, 25);
    l.position.set(x, y, z);
    scene.add(l);
  };
  spot(0, 4.9, 1.4, 184, 0xff925b);
  spot(0, 6, 12, 33, 0xffb888);
  for (let side of [-1, 1]) spot(side * 5.7, 4, 8, 45, 0xff673a);
  const rim = new T.DirectionalLight(0xffac79, 1.7);
  rim.position.set(0, 4, -7);
  scene.add(rim);
  let target,
    last,
    yaw = 0,
    pitch = 0,
    looping = false,
    frames = 0;
  function wake() {
    frames = 55;
    if (!looping) {
      looping = true;
      requestAnimationFrame(draw);
    }
  }
  function draw() {
    camera.position.lerp(target, 0.12);
    camera.lookAt(0, 2.85, 0);
    camera.rotateY(yaw);
    camera.rotateX(pitch);
    renderer.render(scene, camera);
    if (--frames > 0) requestAnimationFrame(draw);
    else looping = false;
  }
  window.move = (s) => {
    target = seatPos(s.charCodeAt(0) - 65, +s[1]);
    yaw = 0;
    pitch = 0;
    wake();
  };
  window.move(window.seat);
  camera.position.copy(target);
  camera.position.y += 0.5;
  onpointerdown = (e) => (last = e);
  onpointerup = onpointercancel = () => (last = null);
  onpointermove = (e) => {
    if (last) {
      yaw += (e.clientX - last.clientX) * 0.006;
      pitch = T.MathUtils.clamp(
        pitch + (e.clientY - last.clientY) * 0.006,
        -1,
        1,
      );
      last = e;
      wake();
    }
  };
  onresize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    wake();
  };
  onmessage = (e) => {
    if (/^[A-G][1-8]$/.test(e.data)) window.move(e.data);
  };
}
try {
  start();
} catch (e) {
  document.body.innerHTML =
    '<div style="width:100%;height:100%;background:center/contain no-repeat url(' +
    window.art +
    ')">3D requires WebGL</div>';
  console.error(e);
}
