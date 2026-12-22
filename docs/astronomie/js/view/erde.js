// Die Erde aus dem All (three.js, WebGLRenderer). Die Sonne steht fest rechts auf Höhe der Erde (Ebene der Erdbahn),
// die Erde dreht sich um ihre geneigte Achse. Lage aus geometrie.js sonneRechts, nie aus einem Licht der Szene.
// Größen und Abstände sind nicht maßstäblich.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { erdfest } from './geometrie.js';
import { baueErde, sonnenKugel, ladeTexturen, entsorgeSzene, hefteSchild } from './erdmaterial.js';

const SONNE_ABSTAND = 3.6;
const FOV = 40;
const LINKS = -1.25; // linker Bildrand (Erde mit etwas Luft)
// Startansicht: schräg von vorn oben; vorn liegt die Morgenseite, dort geht für Suhl die Sonne auf
const START_RICHTUNG = new THREE.Vector3(0.12, 0.16, 1).normalize();

// buehne: Element, in das die Zeichenfläche kommt. labels: { ort, tag, nacht, sonne } (HTML-Elemente zum Positionieren)
export async function erstelleErde(buehne, { texturen, labels }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  buehne.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const t = await ladeTexturen({ tag: texturen.tag, nacht: texturen.nacht, sterne: texturen.sterne, sonne: texturen.sonne }, renderer);
  scene.background = t.sterne;
  scene.backgroundIntensity = 0.45;

  const sonnenUniform = { value: new THREE.Vector3(1, 0, 0) };
  const erde = baueErde(t, sonnenUniform);
  scene.add(erde.aussen);

  // Sonne (nicht maßstäblich) mit parallelen Lichtstrahlen; die Strahlen enden vor der Erde
  const sonne = sonnenKugel(t.sonne, 0.55);
  scene.add(sonne);
  const strahlen = new THREE.Group();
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
    startAbstand = Math.max(halbeBreite / tanH, 1.65 / tanV) * 1.04; // senkrecht: Erde mit Achse
    camera.setViewOffset(b, h, (mitteX / (startAbstand * tanH)) * (b / 2), 0, b, h);
    camera.updateProjectionMatrix();
    if (unberuehrt && !folgen) aufStart();
    dirty = true;
  }
  const ro = new ResizeObserver(groesse);
  ro.observe(buehne);
  groesse();

  // HTML-Beschriftungen an 3D-Punkte heften
  const zurKamera = new THREE.Vector3();
  const nadelWelt = new THREE.Vector3();
  const achseWelt = new THREE.Vector3(0, 1, 0);
  const seite = (vorzeichen) => sonnenRichtungV.clone().multiplyScalar(0.62 * vorzeichen).add(zurKamera.clone().multiplyScalar(0.8)).normalize().multiplyScalar(0.62);
  function beschriften() {
    zurKamera.copy(camera.position).normalize();
    erde.nadel.getWorldPosition(nadelWelt);
    hefteSchild(labels.ort, nadelWelt.clone().multiplyScalar(1.25), camera, buehne, nadelWelt.dot(zurKamera) > 0.05);
    hefteSchild(labels.tag, seite(1), camera, buehne);
    hefteSchild(labels.nacht, seite(-1), camera, buehne);
    hefteSchild(labels.sonne, sonne.position.clone().add(new THREE.Vector3(0, -0.8, 0)), camera, buehne);
  }

  function bild() {
    if (folgen) {
      // mit dem Ort mitfliegen: Kamera schaut von schräg über dem Ort auf die Erde
      erde.nadel.getWorldPosition(nadelWelt);
      camera.up.copy(achseWelt); // Norden im Bild oben
      camera.position.copy(nadelWelt).normalize().multiplyScalar(4.2).addScaledVector(achseWelt, 0.9);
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
    // lage: sonneRechts(...), ort: { lat, lon }
    zeige({ lage, ort }) {
      const s = lage.sonne, R = lage.matrix;
      sonnenRichtungV.set(s.x, s.y, s.z);
      achseWelt.set(lage.achse.x, lage.achse.y, lage.achse.z);
      scene.backgroundRotation.y = lage.drehung;
      sonnenUniform.value.copy(sonnenRichtungV);
      sonne.position.copy(sonnenRichtungV).multiplyScalar(SONNE_ABSTAND);
      erde.dreh.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(
        R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1));
      erde.setzeNadel(erdfest(ort.lat, ort.lon));
      dirty = true;
    },
    startansicht() {
      folgen = false;
      camera.up.set(0, 1, 0);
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
      entsorgeSzene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
