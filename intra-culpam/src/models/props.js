import * as THREE from 'three';
import {
  getMirrorClueTexture,
  getColorCluePaintingTexture,
  getRegularPaintingTexture,
} from '../engine/textures.js';
import { createCookedPig } from './characters.js';

const darkWoodMat = () => new THREE.MeshStandardMaterial({ color: 0x5c4232, roughness: 0.78 });
const metalMat = () => new THREE.MeshStandardMaterial({ color: 0x6f7785, roughness: 0.42, metalness: 0.65 });
const brassMat = () => new THREE.MeshStandardMaterial({ color: 0xc9a04d, roughness: 0.35, metalness: 0.72 });

export function createDoor(width = 1.15, height = 2.25, isLocked = true, color = 0x4f3728) {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x38281e, roughness: 0.82 });
  const doorMat = new THREE.MeshStandardMaterial({ color, roughness: 0.76 });

  // Frame
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, height + 0.1, 0.22), frameMat);
  leftPost.position.set(-width / 2 - 0.05, (height + 0.1) / 2, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, height + 0.1, 0.22), frameMat);
  rightPost.position.set(width / 2 + 0.05, (height + 0.1) / 2, 0);
  const topPost = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.12, 0.22), frameMat);
  topPost.position.set(0, height + 0.06, 0);
  group.add(leftPost, rightPost, topPost);

  // Leaf pivot on left edge
  const pivot = new THREE.Group();
  pivot.position.set(-width / 2, 0, 0);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.1), doorMat);
  leaf.position.set(width / 2, height / 2, 0);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  pivot.add(leaf);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), brassMat());
  knob.position.set(width - 0.14, 1.02, 0.07);
  pivot.add(knob);

  // Padlock indicator if locked
  const lockIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), metalMat());
  lockIndicator.position.set(width - 0.14, 0.9, 0.07);
  lockIndicator.visible = isLocked;
  pivot.add(lockIndicator);

  group.add(pivot);
  return { group, pivot, lockIndicator };
}

export function createBed() {
  const g = new THREE.Group();
  const wood = darkWoodMat();
  const sheet = new THREE.MeshStandardMaterial({ color: 0x5c6675, roughness: 0.9 });
  const blanket = new THREE.MeshStandardMaterial({ color: 0x3a4657, roughness: 0.92 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.88 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.15), wood);
  frame.position.y = 0.24;
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.98, 1.18), wood);
  headboard.position.set(-1.02, 0.52, 0);
  headboard.castShadow = true;
  g.add(headboard);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 1.05), sheet);
  mattress.position.set(0.02, 0.48, 0);
  mattress.castShadow = true;
  g.add(mattress);

  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.24, 1.08), blanket);
  cover.position.set(0.32, 0.49, 0);
  g.add(cover);

  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.68), pillowMat);
  pillow.position.set(-0.72, 0.64, 0);
  pillow.rotation.z = -0.1;
  g.add(pillow);

  return g;
}

export function createTableWithBox() {
  const g = new THREE.Group();
  const wood = darkWoodMat();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.72), wood);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const lx of [-0.48, 0.48]) {
    for (const lz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), wood);
      leg.position.set(lx, 0.39, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }

  // Puzzle box on table
  const boxGroup = new THREE.Group();
  boxGroup.position.set(0, 0.82, 0.05);
  const boxBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.22, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x6b4730, roughness: 0.7 })
  );
  boxBody.position.y = 0.11;
  boxBody.castShadow = true;
  boxGroup.add(boxBody);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.045, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x7d553a, roughness: 0.65 })
  );
  lid.position.set(0, 0.23, 0);
  boxGroup.add(lid);

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.035), brassMat());
  lock.position.set(0, 0.14, 0.145);
  boxGroup.add(lock);

  g.add(boxGroup);
  return { group: g, lid, lock };
}

export function createOldTV(withStand = true) {
  const g = new THREE.Group();
  const wood = darkWoodMat();
  const plastic = new THREE.MeshStandardMaterial({ color: 0x343840, roughness: 0.58 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x222c36,
    emissive: 0x101c26,
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });

  let yOffset = 0;
  if (withStand) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.56), wood);
    stand.position.y = 0.36;
    stand.castShadow = true;
    stand.receiveShadow = true;
    g.add(stand);
    yOffset = 0.72;
  }

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.52), plastic);
  cabinet.position.y = yOffset + 0.31;
  cabinet.castShadow = true;
  g.add(cabinet);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), screenMat);
  screen.position.set(-0.04, yOffset + 0.32, 0.265);
  g.add(screen);

  // Dials
  for (const dy of [0.42, 0.24]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), metalMat());
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.34, yOffset + dy, 0.26);
    g.add(dial);
  }

  // Rabbit-ear antenna
  for (const ax of [-0.15, 0.15]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6), metalMat());
    ant.position.set(ax, yOffset + 0.78, -0.05);
    ant.rotation.z = ax < 0 ? 0.35 : -0.35;
    g.add(ant);
  }

  return { group: g, screen, screenMat };
}

export function createWardrobe(hasLockedDrawer = true) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3527, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.64), wood);
  body.position.y = 1.1;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Upper doors trim
  for (const sx of [-0.3, 0.3]) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 1.35, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x5c4231, roughness: 0.78 })
    );
    panel.position.set(sx, 1.42, 0.32);
    g.add(panel);
  }

  // Lower drawer
  const drawer = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.38, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x634734, roughness: 0.76 })
  );
  drawer.position.set(0, 0.36, 0.32);
  g.add(drawer);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), brassMat());
  handle.position.set(0, 0.36, 0.36);
  g.add(handle);

  let lockMesh = null;
  if (hasLockedDrawer) {
    lockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.04), metalMat());
    lockMesh.position.set(0.28, 0.36, 0.36);
    g.add(lockMesh);
  }

  return { group: g, drawer, lockMesh };
}

export function createMirror() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.45, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x2b1f18, roughness: 0.78 })
  );
  g.add(frame);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.24),
    new THREE.MeshStandardMaterial({
      map: getMirrorClueTexture(),
      roughness: 0.25,
      metalness: 0.45,
      emissive: 0x162230,
      emissiveIntensity: 0.35,
    })
  );
  glass.position.z = 0.045;
  g.add(glass);
  return g;
}

export function createArmchair(color = 0x593c38) {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 0.82), fabric);
  seat.position.y = 0.26;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.65, 0.22), fabric);
  back.position.set(0, 0.68, -0.3);
  back.castShadow = true;
  g.add(back);

  for (const sx of [-0.38, 0.38]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.82), fabric);
    arm.position.set(sx, 0.42, 0);
    g.add(arm);
  }
  return g;
}

export function createSofa() {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: 0x52464c, roughness: 0.9 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 0.9), fabric);
  seat.position.y = 0.28;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.65, 0.24), fabric);
  back.position.set(0, 0.68, -0.33);
  back.castShadow = true;
  g.add(back);

  for (const sx of [-1.1, 1.1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.9), fabric);
    arm.position.set(sx, 0.42, 0);
    g.add(arm);
  }
  return g;
}

export function createPainting(clue = null, seed = 1) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 1.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.8 })
  );
  g.add(frame);

  const tex = clue
    ? getColorCluePaintingTexture(clue.num, clue.label, clue.hex)
    : getRegularPaintingTexture(seed);

  const canvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.92),
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.85,
      emissive: clue ? new THREE.Color(clue.hex) : new THREE.Color(0x000000),
      emissiveIntensity: clue ? 0.14 : 0,
    })
  );
  canvas.position.z = 0.035;
  g.add(canvas);
  return g;
}

export function createOvenWithPig() {
  const g = new THREE.Group();
  const stoveMat = new THREE.MeshStandardMaterial({ color: 0x484d54, roughness: 0.48, metalness: 0.52 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.78 });

  // Outer shell around hollow cavity
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.72), stoveMat);
  leftWall.position.set(-0.46, 0.475, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.72), stoveMat);
  rightWall.position.set(0.46, 0.475, 0);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.95, 0.1), stoveMat);
  backWall.position.set(0, 0.475, -0.31);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 0.72), stoveMat);
  bottom.position.set(0, 0.11, 0);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.16, 0.72), stoveMat);
  top.position.set(0, 0.87, 0);
  g.add(leftWall, rightWall, backWall, bottom, top);

  // Interior floor & warm oven light
  const cavityFloor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.56), interiorMat);
  cavityFloor.position.set(0, 0.24, 0);
  g.add(cavityFloor);

  const ovenLight = new THREE.PointLight(0xff7733, 1.5, 2.5);
  ovenLight.position.set(0, 0.72, 0.05);
  g.add(ovenLight);

  // Burners on top
  for (const bx of [-0.26, 0.26]) {
    for (const bz of [-0.14, 0.14]) {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14), metalMat());
      burner.position.set(bx, 0.96, bz);
      g.add(burner);
    }
  }

  // Cooked pig inside oven
  const pig = createCookedPig();
  pig.position.set(0, 0.27, 0.02);
  pig.scale.setScalar(0.92);
  g.add(pig);

  // Oven glass door pivot at bottom
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0, 0.24, 0.36);
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.54, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.4, metalness: 0.6 })
  );
  doorFrame.position.y = 0.27;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0x241712,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
    })
  );
  glass.position.set(0, 0.27, 0.025);
  doorPivot.add(doorFrame, glass);
  g.add(doorPivot);

  return { group: g, doorPivot, pig, ovenLight };
}

export function createKitchenCounter() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.88, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x454c44, roughness: 0.82 })
  );
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 0.06, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x736f67, roughness: 0.55 })
  );
  counterTop.position.y = 0.91;
  counterTop.receiveShadow = true;
  g.add(counterTop);

  // Drawer doors
  for (const dx of [-0.82, 0, 0.82]) {
    const d = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.24, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x525950, roughness: 0.78 })
    );
    d.position.set(dx, 0.7, 0.37);
    g.add(d);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), metalMat());
    h.position.set(dx, 0.7, 0.39);
    g.add(h);
  }
  return g;
}

export function createKnife() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 0.014),
    new THREE.MeshStandardMaterial({
      color: 0xeaf0f7,
      metalness: 0.85,
      roughness: 0.16,
      emissive: 0x455568,
      emissiveIntensity: 0.4,
    })
  );
  blade.position.x = 0.12;
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x3a261b, roughness: 0.75 })
  );
  handle.position.x = -0.09;
  g.add(blade, handle);
  return g;
}

export function createBabyHighChair() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x73563f, roughness: 0.78 });

  // Splayed legs
  const legPos = [[-0.18, -0.18, -0.1, 0.1], [0.18, -0.18, 0.1, 0.1], [-0.18, 0.18, -0.1, -0.1], [0.18, 0.18, 0.1, -0.1]];
  for (const [x, z, rz, rx] of legPos) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.88, 8), wood);
    leg.position.set(x, 0.44, z);
    leg.rotation.z = rz;
    leg.rotation.x = rx;
    leg.castShadow = true;
    g.add(leg);
  }

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), wood);
  seat.position.y = 0.86;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.045), wood);
  back.position.set(0, 1.07, -0.16);
  g.add(back);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.24), wood);
  tray.position.set(0, 1.02, 0.18);
  g.add(tray);

  return g;
}

export function createWell() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b4f54, roughness: 0.92, side: THREE.DoubleSide });
  const darkWater = new THREE.MeshStandardMaterial({
    color: 0x0b1620,
    roughness: 0.14,
    metalness: 0.45,
  });
  const wood = darkWoodMat();

  // Outer stone wall + deep inner shaft visible from first-person top-down view
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.9, 20, 1, true), stoneMat);
  outer.position.y = 0.45;
  outer.castShadow = true;
  g.add(outer);

  const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.62, 2.2, 20, 1, true), stoneMat);
  innerShaft.position.y = -0.25;
  g.add(innerShaft);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 22), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.9;
  g.add(rim);

  const waterSurface = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), darkWater);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.y = -1.15;
  g.add(waterSurface);

  // Faintly glinting Key 3 at bottom of the well
  const keyMesh = new THREE.Group();
  keyMesh.position.set(0.08, -1.1, 0.05);
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xd4ad5a,
    metalness: 0.85,
    roughness: 0.22,
    emissive: 0x5c4414,
    emissiveIntensity: 0.6,
  });
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 12), keyMat);
  keyRing.rotation.x = Math.PI / 2;
  const keyBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8), keyMat);
  keyBlade.rotation.z = Math.PI / 2;
  keyBlade.position.x = 0.09;
  keyMesh.add(keyRing, keyBlade);
  g.add(keyMesh);

  // Subtle moonlight/shaft light inside well so bottom is readable in first-person
  const wellLight = new THREE.PointLight(0x7aa3d6, 2.4, 4.5);
  wellLight.position.set(0, 0.4, 0);
  g.add(wellLight);

  // Wooden A-frame roof posts
  for (const sx of [-0.66, 0.66]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.1), wood);
    post.position.set(sx, 1.52, 0);
    post.castShadow = true;
    g.add(post);
  }
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.42, 8), wood);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 2.02;
  g.add(crossbar);

  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 0.65), wood);
  roofL.position.set(0, 2.28, -0.24);
  roofL.rotation.x = -0.55;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 0.65), wood);
  roofR.position.set(0, 2.28, 0.24);
  roofR.rotation.x = 0.55;
  g.add(roofL, roofR);

  // Animated rope + hook for first-person fishing sequence
  const ropeGroup = new THREE.Group();
  ropeGroup.position.set(0, 1.95, 0);
  ropeGroup.visible = false;

  const ropeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 1.0, 8),
    new THREE.MeshStandardMaterial({ color: 0xa68e66, roughness: 0.92 })
  );
  ropeMesh.position.y = -0.5;
  ropeGroup.add(ropeMesh);

  const hookMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.012, 8, 12, Math.PI * 1.4),
    metalMat()
  );
  hookMesh.position.y = -1.03;
  ropeGroup.add(hookMesh);

  g.add(ropeGroup);

  return { group: g, ropeGroup, ropeMesh, hookMesh, keyMesh };
}

export function createBush(scale = 1, dark = false) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: dark ? 0x213024 : 0x2b3f2f,
    roughness: 0.92,
  });
  const offsets = [[0, 0.35, 0, 0.45], [-0.32, 0.28, 0.1, 0.35], [0.34, 0.3, -0.08, 0.36], [0.05, 0.58, 0.05, 0.32]];
  for (const [x, y, z, r] of offsets) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}
