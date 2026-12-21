// Gemeinsame Bausteine der 3D-Ansichten: Erdmaterial mit Tag- und Nachtseite aus der Sonnenrichtung, Lufthauch,
// Sonnenglanz, Szenen-Aufräumen. Licht kommt nie aus Lichtern oder Schatten von three.js, sondern aus core/.
import * as THREE from 'three';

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

// sonne: { value: Vector3 } – Richtung zur Sonne in Weltkoordinaten (normiert), von außen nachgeführt
export function erdMaterial(tagKarte, nachtKarte, sonne) {
  return new THREE.ShaderMaterial({ uniforms: { tagKarte: { value: tagKarte }, nachtKarte: { value: nachtKarte }, sonne }, ...erdShader });
}

export function hauchMaterial(sonne) {
  return new THREE.ShaderMaterial({
    uniforms: { sonne }, ...hauchShader, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

export function glanzTextur() {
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

// Sonne als Kugel mit Glanz (nicht maßstäblich)
export function sonnenKugel(karte, radius) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), new THREE.MeshBasicMaterial({ map: karte, color: 0xffe9a8 })));
  const glanz = new THREE.Sprite(new THREE.SpriteMaterial({ map: glanzTextur(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glanz.scale.set(radius * 4.7, radius * 4.7, 1);
  g.add(glanz);
  return g;
}

// Erde mit Achse (Nordpol-Spitze), Äquator und Stecknadel, Radius 1 (außen skalieren).
// aussen: Ort der Erde in der Szene (mit Lufthauch); dreh: Erdkörper, y = Erdachse, Länge 0 wie die Textur.
export function baueErde(t, sonne, { segmente = 96 } = {}) {
  const aussen = new THREE.Group();
  const dreh = new THREE.Group();
  aussen.add(dreh);
  dreh.add(new THREE.Mesh(new THREE.SphereGeometry(1, segmente, Math.round(segmente * 2 / 3)), erdMaterial(t.tag, t.nacht, sonne)));
  aussen.add(new THREE.Mesh(new THREE.SphereGeometry(1.035, 64, 48), hauchMaterial(sonne)));
  const achsMaterial = new THREE.MeshBasicMaterial({ color: 0xe8c97d });
  const achse = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.7, 8), achsMaterial);
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 12), achsMaterial);
  spitze.position.y = 1.41;
  dreh.add(achse, spitze);
  const punkte = [];
  for (let i = 0; i <= 128; i++) { const w = (i / 128) * Math.PI * 2; punkte.push(new THREE.Vector3(Math.cos(w) * 1.004, 0, Math.sin(w) * 1.004)); }
  dreh.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(punkte), new THREE.LineBasicMaterial({ color: 0xe8c97d, transparent: true, opacity: 0.45 })));
  const nadel = new THREE.Group();
  const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5a36 }));
  kopf.position.y = 0.09;
  const stift = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  stift.position.y = 0.045;
  nadel.add(kopf, stift);
  dreh.add(nadel);
  return {
    aussen, dreh, nadel,
    // p: erdfester Einheitsvektor (view/geometrie.js erdfest)
    setzeNadel(p) {
      nadel.position.set(p.x, p.y, p.z);
      nadel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p.x, p.y, p.z));
    },
  };
}

export async function ladeTexturen(urls, renderer) {
  const lader = new THREE.TextureLoader();
  const eintraege = await Promise.all(Object.entries(urls).map(async ([k, u]) => [k, await lader.loadAsync(u)]));
  const t = Object.fromEntries(eintraege);
  for (const x of Object.values(t)) x.colorSpace = THREE.SRGBColorSpace;
  for (const k of ['tag', 'nacht']) if (t[k]) t[k].anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (t.sterne) t.sterne.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// Geometrien, Materialien und Texturen einer Szene freigeben
export function entsorgeSzene(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material ?? []].flat()) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value?.isTexture) u.value.dispose();
      m.dispose();
    }
  });
  if (scene.background?.isTexture) scene.background.dispose();
}

// HTML-Schild an einen 3D-Punkt heften, am Rand nicht abschneiden
export function hefteSchild(label, welt, camera, buehne, sichtbar = true) {
  if (!label) return;
  const p = welt.clone().project(camera);
  const aus = !sichtbar || p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05;
  label.hidden = aus;
  if (aus) return;
  const halb = label.offsetWidth / 2 + 4, b = buehne.clientWidth;
  const x = Math.min(b - halb, Math.max(halb, ((p.x + 1) / 2) * b));
  label.style.transform = `translate(${x}px, ${((1 - p.y) / 2) * buehne.clientHeight}px) translate(-50%, -50%)`;
}
