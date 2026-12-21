// Die Erde aus dem All (three.js, WebGLRenderer). Die Sonne steht fest auf der rechten Seite, die Erde dreht sich.
// Tag- und Nachtseite kommen aus dem Zenitpunkt der Sonne (core/sonne.js subsolar), nie aus einem Licht der Szene.
// Größen und Abstände sind nicht maßstäblich.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { erdfest, sonnenRichtung, erdDrehung } from './geometrie.js';

const SONNE_ABSTAND = 3.6;
const FOV = 40;
const LINKS = -1.25; // linker Bildrand (Erde mit etwas Luft)
// Startansicht: schräg von vorn oben; vorn liegt die Morgenseite, dort geht für Suhl die Sonne auf
const START_RICHTUNG = new THREE.Vector3(0.12, 0.3, 1).normalize();

const erdShader = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormale;
    void main() {
      vUv = uv;
      vNormale = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tagKarte;
    uniform sampler2D nachtKarte;
    uniform vec3 sonne;
    varying vec2 vUv;
    varying vec3 vNormale;
    void main() {
      float licht = dot(normalize(vNormale), sonne);
      float tag = smoothstep(-0.05, 0.08, licht);
      vec3 farbeTag = texture2D(tagKarte, vUv).rgb;
      vec3 hell = farbeTag * (0.35 + 0.85 * max(licht, 0.0));
      // nachts bleiben die Länder schwach sichtbar, dazu die Lichter der Städte
      vec3 dunkel = farbeTag * 0.07 + texture2D(nachtKarte, vUv).rgb * 1.1;
      vec3 farbe = mix(dunkel, hell, tag);
      farbe += vec3(1.0, 0.42, 0.12) * exp(-pow(licht / 0.04, 2.0)) * 0.10; // schmaler Dämmerungssaum
      gl_FragColor = vec4(farbe, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

const hauchShader = {
  vertexShader: /* glsl */ `
    varying vec3 vNormale;
    varying vec3 vWelt;
    void main() {
      vNormale = normalize(mat3(modelMatrix) * normal);
      vWelt = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 sonne;
    varying vec3 vNormale;
    varying vec3 vWelt;
    void main() {
      vec3 blick = normalize(cameraPosition - vWelt);
      float rand = pow(1.0 - max(dot(blick, normalize(vNormale)), 0.0), 3.0);
      float licht = smoothstep(-0.25, 0.4, dot(normalize(vNormale), sonne));
      gl_FragColor = vec4(vec3(0.35, 0.65, 1.0) * rand * licht, rand * licht);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

function glanzTextur() {
  const g = 128, c = document.createElement('canvas');
  c.width = c.height = g;
  const ctx = c.getContext('2d');
  const v = ctx.createRadialGradient(g / 2, g / 2, 0, g / 2, g / 2, g / 2);
  v.addColorStop(0, 'rgba(255,244,200,1)');
  v.addColorStop(0.25, 'rgba(255,210,90,0.55)');
  v.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, g, g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function webglDa() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch (e) {
    return false;
  }
}

// buehne: Element, in das die Zeichenfläche kommt. labels: { ort, tag, nacht, sonne } (HTML-Elemente zum Positionieren)
export async function erstelleErde(buehne, { texturen, labels }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  buehne.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  const lader = new THREE.TextureLoader();
  const [tagKarte, nachtKarte, sterne, sonnenKarte] = await Promise.all(
    [texturen.tag, texturen.nacht, texturen.sterne, texturen.sonne].map((u) => lader.loadAsync(u)));
  for (const t of [tagKarte, nachtKarte, sterne, sonnenKarte]) t.colorSpace = THREE.SRGBColorSpace;
  for (const t of [tagKarte, nachtKarte]) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  sterne.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sterne;
  scene.backgroundIntensity = 0.45;

  const sonnenUniform = { value: new THREE.Vector3(1, 0, 0) };
  const erde = new THREE.Group();
  scene.add(erde);
  const kugel = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { tagKarte: { value: tagKarte }, nachtKarte: { value: nachtKarte }, sonne: sonnenUniform },
    ...erdShader,
  }));
  erde.add(kugel);
  const hauch = new THREE.Mesh(new THREE.SphereGeometry(1.035, 64, 48), new THREE.ShaderMaterial({
    uniforms: { sonne: sonnenUniform }, ...hauchShader, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
  }));
  scene.add(hauch);

  // Erdachse mit Nordpol-Spitze und Äquator
  const achsMaterial = new THREE.MeshBasicMaterial({ color: 0xe8c97d });
  const achse = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.7, 8), achsMaterial);
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 12), achsMaterial);
  spitze.position.y = 1.41;
  erde.add(achse, spitze);
  const aequatorPunkte = [];
  for (let i = 0; i <= 128; i++) { const w = (i / 128) * Math.PI * 2; aequatorPunkte.push(new THREE.Vector3(Math.cos(w) * 1.004, 0, Math.sin(w) * 1.004)); }
  const aequator = new THREE.Line(new THREE.BufferGeometry().setFromPoints(aequatorPunkte), new THREE.LineBasicMaterial({ color: 0xe8c97d, transparent: true, opacity: 0.45 }));
  erde.add(aequator);

  // Standort-Stecknadel
  const nadelMaterial = new THREE.MeshBasicMaterial({ color: 0xff5a36 });
  const nadel = new THREE.Group();
  const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), nadelMaterial);
  kopf.position.y = 0.09;
  const stift = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  stift.position.y = 0.045;
  nadel.add(kopf, stift);
  erde.add(nadel);

  // Sonne (nicht maßstäblich) mit Glanz und parallelen Lichtstrahlen
  const sonne = new THREE.Group();
  const sonnenKugel = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshBasicMaterial({ map: sonnenKarte, color: 0xffe9a8 }));
  const glanz = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanzTextur(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glanz.scale.set(2.6, 2.6, 1);
  sonne.add(sonnenKugel, glanz);
  scene.add(sonne);
  const strahlen = new THREE.Group();
  // Strahlen enden vor der Erde, damit sie nicht in ihr verschwinden
  for (const [y, z] of [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55], [0, 0]]) {
    const pfeil = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(SONNE_ABSTAND - 0.7, y, z), SONNE_ABSTAND - 2.1, 0xffd54a, 0.18, 0.1);
    pfeil.line.material.transparent = true;
    pfeil.line.material.opacity = 0.75;
    strahlen.add(pfeil);
  }
  scene.add(strahlen);

  // Die Kamera kreist um die Erde. Damit die Sonne rechts mit ins Bild passt, wird nur der Bildausschnitt
  // verschoben (setViewOffset): Die Erde steht links, die Sonne rechts (im Hochformat halb am Rand).
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.8;
  controls.maxDistance = 16;

  let dirty = true;
  let folgen = false;
  let aktiv = true;
  let startAbstand = 6;
  let unberuehrt = true; // bis zum ersten Ziehen folgt die Kamera jeder Größenänderung
  const sonnenRichtungV = new THREE.Vector3(1, 0, 0);
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { unberuehrt = false; });
  function aufStart() {
    camera.position.copy(START_RICHTUNG).multiplyScalar(startAbstand);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function groesse() {
    const b = buehne.clientWidth, h = buehne.clientHeight;
    if (!b || !h) return;
    renderer.setSize(b, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = b / h;
    const tanV = Math.tan((FOV / 2) * Math.PI / 180), tanH = tanV * camera.aspect;
    const rechts = SONNE_ABSTAND + (camera.aspect > 1 ? 0.75 : 0);
    const halbeBreite = (rechts - LINKS) / 2, mitteX = (rechts + LINKS) / 2;
    // senkrecht: Erde mit Achse, im Juni/Dezember steht die Sonne bis zu 2 Einheiten über/unter der Mitte
    startAbstand = Math.max(halbeBreite / tanH, 2.05 / tanV) * 1.04;
    camera.setViewOffset(b, h, (mitteX / (startAbstand * tanH)) * (b / 2), 0, b, h);
    camera.updateProjectionMatrix();
    if (unberuehrt && !folgen) aufStart();
    dirty = true;
  }
  const ro = new ResizeObserver(groesse);
  ro.observe(buehne);
  groesse();

  // HTML-Beschriftungen an 3D-Punkte heften
  const tmp = new THREE.Vector3();
  const zurKamera = new THREE.Vector3();
  function hefte(label, welt, sichtbar = true) {
    if (!label) return;
    tmp.copy(welt).project(camera);
    const aus = !sichtbar || tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05;
    label.hidden = aus;
    if (aus) return;
    // am Rand nicht abschneiden: Mitte des Schilds mindestens eine halbe Schildbreite vom Rand
    const halb = label.offsetWidth / 2 + 4, b = buehne.clientWidth;
    const x = Math.min(b - halb, Math.max(halb, ((tmp.x + 1) / 2) * b));
    label.style.transform = `translate(${x}px, ${((1 - tmp.y) / 2) * buehne.clientHeight}px) translate(-50%, -50%)`;
  }
  const nadelWelt = new THREE.Vector3();
  function beschriften() {
    zurKamera.copy(camera.position).normalize();
    nadel.getWorldPosition(nadelWelt);
    hefte(labels.ort, tmp.copy(nadelWelt).multiplyScalar(1.25), nadelWelt.dot(zurKamera) > 0.05);
    const seite = new THREE.Vector3().copy(sonnenRichtungV).multiplyScalar(0.62).add(tmp.copy(zurKamera).multiplyScalar(0.8)).normalize().multiplyScalar(0.62);
    hefte(labels.tag, seite.clone());
    const nachtSeite = new THREE.Vector3().copy(sonnenRichtungV).multiplyScalar(-0.62).add(tmp.copy(zurKamera).multiplyScalar(0.8)).normalize().multiplyScalar(0.62);
    hefte(labels.nacht, nachtSeite);
    hefte(labels.sonne, sonne.position.clone().add(new THREE.Vector3(0, -0.8, 0)));
  }

  function bild() {
    if (folgen) {
      // mit dem Ort mitfliegen: Kamera schaut von schräg über dem Ort auf die Erde
      nadel.getWorldPosition(nadelWelt);
      camera.position.copy(nadelWelt).normalize().multiplyScalar(4.2).add(new THREE.Vector3(0, 0.9, 0));
      camera.lookAt(0, 0, 0);
    } else if (controls.update()) dirty = true;
    if (!dirty && !folgen) return;
    renderer.render(scene, camera);
    beschriften();
    dirty = false;
  }
  renderer.setAnimationLoop(bild);

  // Schleife anhalten, wenn die Seite verborgen oder die Fläche nicht zu sehen ist
  function schalten() { renderer.setAnimationLoop(aktiv && !document.hidden ? bild : null); }
  const io = new IntersectionObserver(([e]) => { aktiv = e.isIntersecting; schalten(); });
  io.observe(buehne);
  document.addEventListener('visibilitychange', schalten);

  return {
    // zenit: subsolar(date), ort: { lat, lon }
    zeige({ zenit, ort }) {
      const s = sonnenRichtung(zenit);
      sonnenRichtungV.set(s.x, s.y, s.z);
      sonnenUniform.value.copy(sonnenRichtungV);
      sonne.position.copy(sonnenRichtungV).multiplyScalar(SONNE_ABSTAND);
      strahlen.rotation.z = Math.atan2(s.y, s.x);
      erde.rotation.y = erdDrehung(zenit);
      const p = erdfest(ort.lat, ort.lon);
      nadel.position.set(p.x, p.y, p.z);
      nadel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p.x, p.y, p.z));
      dirty = true;
    },
    startansicht() {
      folgen = false;
      controls.enabled = true;
      unberuehrt = true;
      aufStart();
      dirty = true;
    },
    folgen(an) {
      folgen = an;
      controls.enabled = !an;
      if (!an) this.startansicht();
      dirty = true;
    },
    entsorgen() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', schalten);
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value?.isTexture) u.value.dispose();
          m.dispose();
        }
      });
      sterne.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
