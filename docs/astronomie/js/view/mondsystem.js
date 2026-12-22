// Sonne, Erde und Mond (three.js). Erde im Ursprung, Einheit Erdradius, Szene = Ebene der Erdbahn (y = Ekliptik-Nord).
// Mondort aus geometrie.js mondInSzene (beide Maßstäbe zeigen dieselbe Finsternis). Der Erdschatten auf dem Mond
// kommt im Shader aus den km-Werten von core/mond.js schattenGeometrie – nie aus einer Shadow-Map der Szene.
// Die Kegel zeigen Kern- und Halbschatten; ihr Radius am Mondort ist der echte (in Erdradien).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zuThree, erdLage, ERD_KM } from './geometrie.js';
import { baueErde, sonnenKugel, ladeTexturen, entsorgeSzene, hefteSchild } from './erdmaterial.js';

const mondShader = {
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
    uniform sampler2D karte;
    uniform vec3 sonne;
    uniform vec3 achse;      // Schattenachse (von der Sonne weg)
    uniform vec3 senkrecht;  // Mondmitte senkrecht zur Achse, km
    uniform float kern;      // Radius Kernschatten am Mondort, km
    uniform float halb;      // Radius Halbschatten am Mondort, km
    uniform float mondradius;
    uniform float hinter;    // 1, wenn der Mond hinter der Erde steht
    varying vec2 vUv;
    varying vec3 vNormale;
    void main() {
      vec3 p = normalize(vNormale);
      vec3 farbe = texture2D(karte, vUv).rgb;
      float licht = dot(p, sonne);
      vec3 hell = farbe * (smoothstep(-0.03, 0.06, licht) * (0.6 + 0.4 * max(licht, 0.0)) + 0.035);
      if (hinter > 0.5) {
        float d = length(senkrecht + (p - achse * dot(achse, p)) * mondradius);
        float imKern = 1.0 - smoothstep(kern - 180.0, kern + 180.0, d);
        float halbDunkel = 1.0 - 0.3 * (1.0 - smoothstep(kern, halb, d));
        vec3 kupfer = vec3((farbe.r + farbe.g + farbe.b) / 3.0) * vec3(0.62, 0.25, 0.12) * 0.8;
        hell = mix(hell * halbDunkel, kupfer, imKern);
      }
      gl_FragColor = vec4(hell, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

const v3 = (p) => new THREE.Vector3(p.x, p.y, p.z);
const Y = new THREE.Vector3(0, 1, 0);

function setzeLage(koerper, R) {
  koerper.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(
    R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1));
}

// Offener Kegel entlang +y von 0 bis h, unten Radius r0, oben r1
function kegel(r0, r1, h) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 64, 1, true);
  g.translate(0, h / 2, 0);
  return g;
}

// labels: { sonne, erde, mond, schatten, ebene }
export async function erstelleMondsystem(buehne, { texturen, labels }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  buehne.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 2000);
  const t = await ladeTexturen({ tag: texturen.tag, nacht: texturen.nacht, sterne: texturen.sterne, sonne: texturen.sonne, mond: texturen.mond }, renderer);
  scene.background = t.sterne;
  scene.backgroundIntensity = 0.35;

  const erdSonne = { value: new THREE.Vector3(1, 0, 0) };
  const erde = baueErde(t, erdSonne);
  erde.nadel.visible = false;
  scene.add(erde.aussen);

  const mondUniforms = {
    karte: { value: t.mond }, sonne: { value: new THREE.Vector3(1, 0, 0) }, achse: { value: new THREE.Vector3(-1, 0, 0) },
    senkrecht: { value: new THREE.Vector3() }, kern: { value: 4700 }, halb: { value: 8200 }, mondradius: { value: 1737.4 }, hinter: { value: 0 },
  };
  const mond = new THREE.Mesh(new THREE.SphereGeometry(1737.4 / ERD_KM, 64, 48), new THREE.ShaderMaterial({ uniforms: mondUniforms, ...mondShader }));
  scene.add(mond);

  const sonne = sonnenKugel(t.sonne, 1.6);
  scene.add(sonne);

  const kernMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
  const halbMaterial = new THREE.MeshBasicMaterial({ color: 0x1a3050, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const kernKegel = new THREE.Mesh(new THREE.BufferGeometry(), kernMaterial);
  const halbKegel = new THREE.Mesh(new THREE.BufferGeometry(), halbMaterial);
  kernKegel.renderOrder = 2; halbKegel.renderOrder = 1;
  scene.add(kernKegel, halbKegel);

  const bahn = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xc8d4e0, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.9 }));
  scene.add(bahn);

  // Ebene der Erdbahn als zarte Scheibe: daran sieht man, ob die Mondbahn geneigt ist oder flach liegt
  const ebene = new THREE.Group();
  const scheibe = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: 0xe8c97d, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  const rand = new THREE.Mesh(new THREE.RingGeometry(0.992, 1, 128), new THREE.MeshBasicMaterial({ color: 0xe8c97d, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  ebene.add(scheibe, rand);
  ebene.rotation.x = -Math.PI / 2;
  ebene.visible = false;
  scene.add(ebene);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2;
  controls.maxDistance = 600;

  let dirty = true, aktiv = true, ansicht = 'oben', R = 10, unberuehrt = true;
  const s = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(-1, 0, 0);
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { unberuehrt = false; });

  function kamera() {
    const d = R * (ansicht === 'oben' ? (camera.aspect > 1.1 ? 3.8 : 2.9) : 2.45);
    ebene.visible = ansicht === 'seite';
    if (ansicht === 'oben') {
      // von oben, die Sonne oben im Bild
      camera.position.copy(Y).multiplyScalar(d).add(a.clone().multiplyScalar(d * 0.02));
    } else {
      // von der Seite: Schattenkegel quer durchs Bild, Neigung der Mondbahn sichtbar
      const quer = new THREE.Vector3().crossVectors(s, Y).normalize();
      camera.position.copy(quer.multiplyScalar(d * 0.9)).add(Y.clone().multiplyScalar(d * 0.1)).add(a.clone().multiplyScalar(d * 0.25));
    }
    controls.target.set(0, 0, 0);
    controls.update();
    dirty = true;
  }

  function groesse() {
    const b = buehne.clientWidth, h = buehne.clientHeight;
    if (!b || !h) return;
    renderer.setSize(b, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = b / h;
    camera.fov = b / h < 1 ? 58 : 45;
    camera.updateProjectionMatrix();
    if (unberuehrt) kamera();
    dirty = true;
  }
  const ro = new ResizeObserver(groesse);
  ro.observe(buehne);
  groesse();

  // Schilder im Bild über bzw. unter dem Objekt, aus jeder Blickrichtung (Bild-oben = Kamera-y in der Welt)
  const bildOben = new THREE.Vector3(), bildRechts = new THREE.Vector3();
  const bildVorn = () => camera.position.clone().setY(0).normalize();
  function beschriften() {
    bildOben.set(0, 1, 0).applyQuaternion(camera.quaternion);
    bildRechts.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const masz = camera.position.length() / 25; // Abstand der Schilder wächst mit dem Kameraabstand
    hefteSchild(labels.sonne, sonne.position.clone().addScaledVector(bildOben, -2.2 - masz), camera, buehne);
    hefteSchild(labels.erde, new THREE.Vector3().addScaledVector(bildOben, 1.3 + masz), camera, buehne);
    hefteSchild(labels.mond, mond.position.clone().addScaledVector(bildOben, 0.4 + masz), camera, buehne);
    // Schattenschild seitlich neben dem Kegel, auf halbem Weg zum Mond (bei Vollmond sonst über dem Mondschild)
    const seitlich = (ansicht === 'oben' ? bildRechts : bildOben).clone().sub(a.clone().multiplyScalar((ansicht === 'oben' ? bildRechts : bildOben).dot(a))).normalize();
    if (ebene.visible) hefteSchild(labels.ebene, bildVorn().multiplyScalar(R * 1.12).addScaledVector(bildOben, -masz), camera, buehne);
    else labels.ebene.hidden = true;
    hefteSchild(labels.schatten, a.clone().multiplyScalar(R * (ansicht === 'oben' ? 0.45 : 0.75)).addScaledVector(seitlich, (ansicht === 'oben' ? 1 : -1) * (1.6 + masz)), camera, buehne);
  }
  function bild() {
    if (controls.update()) dirty = true;
    if (!dirty) return;
    renderer.render(scene, camera);
    beschriften();
    dirty = false;
  }
  renderer.setAnimationLoop(bild);
  function schalten() { renderer.setAnimationLoop(aktiv && !document.hidden ? bild : null); }
  const io = new IntersectionObserver(([e]) => { aktiv = e.isIntersecting; schalten(); });
  io.observe(buehne);
  document.addEventListener('visibilitychange', schalten);

  return {
    // mond: mondInSzene(...) { pos, R }; sonne: Einheitsvektor (Ekliptik); schatten: schattenGeometrie; kegel: { kern, halb } km
    // am Mondabstand; erdachse (Ekliptik), zenitLon; bahnPunkte: Szenenpunkte der Mondbahn
    zeige({ mond: m, sonne: sonneEkl, schatten, kegel: k, erdachse, zenitLon, bahnPunkte }) {
      s.copy(v3(zuThree(sonneEkl))).normalize();
      a.copy(s).negate();
      const neuR = m.R;
      const massstabNeu = Math.abs(neuR - R) > R * 0.5;
      R = neuR;
      erdSonne.value.copy(s);
      setzeLage(erde.dreh, erdLage(zuThree(erdachse), zuThree(sonneEkl), zenitLon).matrix);
      mond.position.copy(v3(m.pos));
      const zurErde = mond.position.clone().negate().normalize();
      setzeLage(mond, erdLage({ x: 0, y: 1, z: 0 }, zurErde, 0).matrix); // Vorderseite zur Erde
      mondUniforms.sonne.value.copy(s);
      mondUniforms.achse.value.copy(a);
      mondUniforms.senkrecht.value.copy(v3(zuThree(schatten.senkrecht)));
      mondUniforms.kern.value = schatten.kern;
      mondUniforms.halb.value = schatten.halb;
      mondUniforms.hinter.value = schatten.along > 0 ? 1 : 0;
      sonne.position.copy(s).multiplyScalar(R * 1.2 + 2);
      // Kegel: an der Erde 1,01 Erdradien, am Mondabstand R die echten Radien
      const lang = R * 1.3;
      for (const [netz, rKm] of [[kernKegel, k.kern], [halbKegel, k.halb]]) {
        const r1 = 1.01 + (rKm / ERD_KM - 1.01) * (lang / R);
        netz.geometry.dispose();
        netz.geometry = kegel(1.01, r1, lang);
        netz.quaternion.setFromUnitVectors(Y, a);
      }
      bahn.geometry.dispose();
      bahn.geometry = new THREE.BufferGeometry().setFromPoints(bahnPunkte.map(v3));
      bahn.computeLineDistances();
      if (massstabNeu || !ebene.userData.R) {
        bahn.material.dashSize = R * 0.04; bahn.material.gapSize = R * 0.025;
        ebene.scale.setScalar(R * 1.12);
        ebene.userData.R = R;
      }
      if (massstabNeu && unberuehrt) kamera();
      dirty = true;
    },
    ansicht(art) { ansicht = art; unberuehrt = true; kamera(); },
    startansicht() { unberuehrt = true; kamera(); },
    entsorgen() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', schalten);
      controls.dispose();
      entsorgeSzene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
