// Die Erde auf ihrer Bahn um die Sonne (three.js). Szene = Ebene der Erdbahn (Ekliptik), y = Ekliptik-Nord.
// Erdort und Achse kommen aus core/ (erdeAufBahn, achsrichtung), die Lage des Erdkörpers aus geometrie.js erdLage.
// Vier kleine Erden an den Jahreszeitenanfängen zeigen: Die Achse zeigt immer in dieselbe Richtung.
// Größen und Abstände sind nicht maßstäblich (Bahn 6 Einheiten je AE, Erde 0,55, Sonne 1).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zuThree, erdfest, erdLage } from './geometrie.js';
import { baueErde, sonnenKugel, ladeTexturen, entsorgeSzene, hefteSchild } from './erdmaterial.js';

const BAHN = 6;
const ERDE = 0.55;
const MINI = 0.3;
const START = new THREE.Vector3(0, 9.5, 14.5);

const inSzene = (aufBahn) => { const p = zuThree(aufBahn); return new THREE.Vector3(p.x, p.y, p.z).multiplyScalar(BAHN); };
const richtung = (v) => new THREE.Vector3(v.x, v.y, v.z).normalize();

function setzeLage(koerper, achse, sonne, zenitLon) {
  const { matrix: R } = erdLage(achse, sonne, zenitLon);
  const m = new THREE.Matrix4().set(R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1);
  koerper.quaternion.setFromRotationMatrix(m);
}

// bahnPunkte: erdeAufBahn über ein Jahr; labels: { sonne, erde, punkte: { id: Element } }
export async function erstelleUmlauf(buehne, { texturen, labels, bahnPunkte }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  buehne.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const t = await ladeTexturen({ tag: texturen.tag, nacht: texturen.nacht, sterne: texturen.sterne, sonne: texturen.sonne }, renderer);
  scene.background = t.sterne;
  scene.backgroundIntensity = 0.35;

  const sonne = sonnenKugel(t.sonne, 1);
  scene.add(sonne);

  // Erdbahn als gestrichelte Linie
  const linie = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(bahnPunkte.map(inSzene)),
    new THREE.LineDashedMaterial({ color: 0xe8c97d, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.7 }));
  linie.computeLineDistances();
  scene.add(linie);

  const sonnenUniform = { value: new THREE.Vector3(1, 0, 0) };
  const erde = baueErde(t, sonnenUniform);
  erde.aussen.scale.setScalar(ERDE);
  scene.add(erde.aussen);

  // kleine Erden und Marken auf der Bahn: { id: { gruppe, erde, uniform } }
  const marken = {};
  const markenMaterial = new THREE.MeshBasicMaterial({ color: 0xe8c97d });
  function marke(id, mitErde) {
    const gruppe = new THREE.Group();
    scene.add(gruppe);
    const m = { gruppe };
    if (mitErde) {
      m.uniform = { value: new THREE.Vector3(1, 0, 0) };
      m.erde = baueErde(t, m.uniform, { segmente: 40 });
      m.erde.nadel.visible = false;
      m.erde.aussen.scale.setScalar(MINI);
      gruppe.add(m.erde.aussen);
    } else {
      gruppe.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), markenMaterial));
    }
    marken[id] = m;
    return m;
  }
  for (const id of ['fruehling', 'sommer', 'herbst', 'winter']) marke(id, true);
  for (const id of ['sonnennah', 'sonnenfern']) marke(id, false);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.5;
  controls.maxDistance = 40;
  camera.position.copy(START);

  let dirty = true, aktiv = true, nah = false;
  const erdOrt = new THREE.Vector3(BAHN, 0, 0);
  controls.addEventListener('change', () => { dirty = true; });

  function groesse() {
    const b = buehne.clientWidth, h = buehne.clientHeight;
    if (!b || !h) return;
    renderer.setSize(b, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = b / h;
    camera.fov = b / h < 1 ? 55 : 40; // im Hochformat weiter, damit die ganze Bahn passt
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const ro = new ResizeObserver(groesse);
  ro.observe(buehne);
  groesse();
  controls.update();

  const oben = new THREE.Vector3(0, 1, 0);
  function beschriften() {
    hefteSchild(labels.sonne, new THREE.Vector3(0, -1.5, 0), camera, buehne, !nah);
    hefteSchild(labels.erde, erdOrt.clone().add(new THREE.Vector3(0, ERDE * 2.1, 0)), camera, buehne, !nah);
    for (const [id, el] of Object.entries(labels.punkte)) {
      const m = marken[id];
      // Jahreszeiten unter, Sonnennähe/-ferne über der Bahn (Winteranfang und Sonnennähe liegen dicht beieinander)
      hefteSchild(el, m.gruppe.position.clone().add(new THREE.Vector3(0, m.erde ? -0.75 : 0.5, 0)), camera, buehne,
        !nah && m.gruppe.visible && m.gruppe.position.distanceTo(erdOrt) > 1.2);
    }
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

  // Kamera nah an der Erde: von der Seite (quer zur Sonnenrichtung), damit Achse und Tag/Nacht zu sehen sind
  function nahePosition() {
    const zurSonne = erdOrt.clone().negate().normalize();
    const seite = new THREE.Vector3().crossVectors(zurSonne, oben).normalize();
    return erdOrt.clone().add(seite.multiplyScalar(2.4)).add(oben.clone().multiplyScalar(0.8)).add(zurSonne.multiplyScalar(1.0));
  }
  // Marken nur in der ganzen Bahn; nah an der Erde sähe die kleine Kugel der Sonnennähe aus wie ein Mond
  const markenZeigen = () => {
    for (const m of Object.values(marken)) m.gruppe.visible = !nah && m.gruppe.position.distanceTo(erdOrt) > 0.9;
  };

  return {
    // erde: erdeAufBahn(t), achse: Nordpol-Richtung (Ekliptik, Einheitsvektor), zenitLon: Länge des Zenitpunkts,
    // ort: {lat, lon} für die Stecknadel; punkte: { id: { bahn: erdeAufBahn, zenitLon } } für die Marken
    zeige({ erde: aufBahn, achse, zenitLon, ort, punkte }) {
      const neu = inSzene(aufBahn);
      if (nah) {
        camera.position.add(neu.clone().sub(erdOrt));
        controls.target.copy(neu);
      }
      erdOrt.copy(neu);
      erde.aussen.position.copy(neu);
      const a = richtung(zuThree(achse));
      const zurSonne = neu.clone().negate().normalize();
      sonnenUniform.value.copy(zurSonne);
      setzeLage(erde.dreh, a, zurSonne, zenitLon);
      erde.setzeNadel(erdfest(ort.lat, ort.lon));
      for (const [id, p] of Object.entries(punkte || {})) {
        const m = marken[id];
        if (!m) continue;
        m.gruppe.position.copy(inSzene(p.bahn));
        if (m.erde) {
          const s = m.gruppe.position.clone().negate().normalize();
          m.uniform.value.copy(s);
          setzeLage(m.erde.dreh, a, s, p.zenitLon);
        }
      }
      markenZeigen(); // nicht in die große Erde hinein
      dirty = true;
    },
    nah(an) {
      nah = an;
      markenZeigen();
      if (an) {
        controls.target.copy(erdOrt);
        camera.position.copy(nahePosition());
        controls.minDistance = 1;
      } else {
        controls.target.set(0, 0, 0);
        camera.position.copy(START);
        controls.minDistance = 1.5;
      }
      controls.update();
      dirty = true;
    },
    startansicht() { this.nah(false); },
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
