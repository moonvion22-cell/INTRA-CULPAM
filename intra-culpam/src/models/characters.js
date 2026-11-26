import * as THREE from 'three';
import {
  getPlaidShirtTexture,
  getYounesFaceTexture,
  getDollFaceTexture,
  getLinenDressTexture,
  getPigSkinTexture,
  getShadowWispyTexture,
} from '../engine/textures.js';

function createLatheProfile(points, segments = 20) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(vecs, segments);
}

/**
 * Main character: Younes — Multi-joint organic human rig (pelvis, spine, neck, head,
 * shoulders, elbows, forearms/hands, thighs, knees, shins/Vans sneakers)
 * with realistic human gait (knee bend, elbow bend, torso counter-twist, nervous idle glance).
 */
export function createYounes() {
  const root = new THREE.Group();
  root.name = 'Younes';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a37e, roughness: 0.65 });
  const faceMat = new THREE.MeshStandardMaterial({ map: getYounesFaceTexture(), roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 });
  const shirtMat = new THREE.MeshStandardMaterial({ map: getPlaidShirtTexture(), roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262a32, roughness: 0.84 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.72 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xebe7df, roughness: 0.68 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x22324f, roughness: 0.82 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x945d37, roughness: 0.75 });

  // Pelvis / hips base at y = 0.84
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.84, 0);
  bodyPivot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    createLatheProfile([
      [0.06, -0.05],
      [0.125, -0.02],
      [0.128, 0.06],
      [0.115, 0.11],
    ], 20),
    pantsMat
  );
  pelvisMesh.scale.set(1.16, 1.0, 0.78);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Spine / Torso (pivots naturally from waist)
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  pelvis.add(torso);

  const torsoGeo = createLatheProfile([
    [0.112, 0.0],
    [0.124, 0.09],
    [0.132, 0.21],
    [0.156, 0.34],
    [0.138, 0.42],
    [0.058, 0.45],
  ], 22);
  torsoGeo.scale(1.16, 1.0, 0.76);
  const chest = new THREE.Mesh(torsoGeo, shirtMat);
  chest.castShadow = true;
  torso.add(chest);

  // Shirt placket & buttons
  const placket = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.33, 4, 8), shirtMat);
  placket.position.set(0, 0.21, 0.114);
  torso.add(placket);
  for (let b = 0; b < 4; b++) {
    const btn = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.55 })
    );
    btn.position.set(0, 0.09 + b * 0.085, 0.124);
    torso.add(btn);
  }

  // Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.02, 8, 18), shirtMat);
  collar.rotation.x = Math.PI / 2 + 0.16;
  collar.position.set(0, 0.435, 0.012);
  torso.add(collar);

  // Sculpted Navy Backpack with brown diamond patch
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.22, -0.145);

  const packGeo = createLatheProfile([
    [0.01, -0.18],
    [0.125, -0.16],
    [0.138, -0.02],
    [0.128, 0.14],
    [0.095, 0.2],
    [0.01, 0.21],
  ], 20);
  packGeo.scale(1.12, 1.0, 0.62);
  const packBody = new THREE.Mesh(packGeo, packMat);
  packBody.castShadow = true;
  backpack.add(packBody);

  const packPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.055, 6, 12), packMat);
  packPocket.scale.set(1.16, 1.0, 0.52);
  packPocket.position.set(0, -0.075, -0.068);
  backpack.add(packPocket);

  const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 4), patchMat);
  patch.rotation.x = Math.PI / 2;
  patch.position.set(0, 0.065, -0.084);
  backpack.add(patch);

  for (const sx of [-0.092, 0.092]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.017, 6, 14, Math.PI), packMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.02, 0.105);
    backpack.add(strap);
  }
  torso.add(backpack);

  // Neck + Sculpted Organic Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.455, 0.012);
  torso.add(headGroup);

  const neck = new THREE.Mesh(
    createLatheProfile([[0.056, -0.01], [0.048, 0.045], [0.046, 0.085]], 14),
    skinMat
  );
  headGroup.add(neck);

  // Smooth anatomical head with chin, cheeks, cranium
  const headGeo = new THREE.SphereGeometry(0.132, 26, 22);
  const posAttr = headGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    let vx = posAttr.getX(i);
    let vy = posAttr.getY(i);
    let vz = posAttr.getZ(i);
    vy *= 1.13;
    if (vy < 0) {
      const k = Math.max(0.68, 0.88 + (vy + 0.13) * 0.55);
      vx *= k;
      vz *= 0.92 + (vy + 0.13) * 0.35;
    }
    posAttr.setXYZ(i, vx, vy, vz);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.position.y = 0.185;
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Nose bridge + ears
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.022, 4, 8), skinMat);
  nose.rotation.x = -0.35;
  nose.position.set(0, 0.172, 0.126);
  headGroup.add(nose);

  for (const sx of [-0.124, 0.124]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
    ear.scale.set(0.42, 1.18, 0.78);
    ear.position.set(sx, 0.175, -0.012);
    headGroup.add(ear);
  }

  // Organic curly hair silhouette
  const hairGroup = new THREE.Group();
  hairGroup.position.y = 0.19;
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.138, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.01, -0.012);
  hairCap.rotation.x = -0.18;
  hairGroup.add(hairCap);

  const curlPositions = [
    [0, 0.14, 0.03], [-0.065, 0.13, 0.05], [0.065, 0.13, 0.05],
    [-0.105, 0.1, 0.01], [0.105, 0.1, 0.01], [0, 0.145, -0.05],
    [-0.08, 0.12, -0.06], [0.08, 0.12, -0.06], [-0.045, 0.125, 0.095],
    [0.045, 0.125, 0.095], [0, 0.135, 0.105], [0, 0.05, -0.125],
    [-0.075, 0.04, -0.11], [0.075, 0.04, -0.11], [-0.12, 0.04, -0.05],
    [0.12, 0.04, -0.05], [-0.095, 0.09, 0.075], [0.095, 0.09, 0.075],
    [-0.03, 0.145, 0.07], [0.03, 0.145, 0.07],
  ];
  const curlGeo = new THREE.SphereGeometry(0.044, 10, 8);
  for (const [cx, cy, cz] of curlPositions) {
    const c = new THREE.Mesh(curlGeo, hairMat);
    c.position.set(cx, cy, cz);
    c.scale.set(1.15, 0.92, 1.15);
    c.castShadow = true;
    hairGroup.add(c);
  }

  // Multi-joint Anatomical Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.19, 0.38, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), shirtMat);
    shoulder.add(deltoid);

    const upperGeo = createLatheProfile([
      [0.042, -0.22],
      [0.046, -0.11],
      [0.05, 0.0],
    ], 14);
    const upper = new THREE.Mesh(upperGeo, shirtMat);
    upper.castShadow = true;
    shoulder.add(upper);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), shirtMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.21;
    shoulder.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    shoulder.add(elbow);

    const forearmGeo = createLatheProfile([
      [0.025, -0.22],
      [0.034, -0.1],
      [0.038, 0.0],
    ], 14);
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.23, 0);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
    palm.scale.set(0.68, 1.25, 0.92);
    hand.add(palm);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.026, 4, 6), skinMat);
    thumb.position.set(side * -0.01, -0.01, 0.026);
    thumb.rotation.x = 0.4;
    hand.add(thumb);
    elbow.add(hand);

    return { shoulder, elbow };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  // Multi-joint Anatomical Legs (Hip -> Thigh -> Knee -> Calf/Shin -> Ankle/Vans)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.84, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), pantsMat);
    hip.add(hipCap);

    const thighGeo = createLatheProfile([
      [0.052, -0.38],
      [0.061, -0.19],
      [0.069, 0.0],
    ], 16);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), pantsMat);
    knee.add(kneeCap);

    const shinGeo = createLatheProfile([
      [0.038, -0.37],
      [0.051, -0.15],
      [0.053, 0.0],
    ], 16);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.castShadow = true;
    knee.add(shin);

    // Ankle + Vans Sneaker
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.38, 0.035);
    knee.add(ankle);

    const upperShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.11, 8, 12), shoeMat);
    upperShoe.rotation.x = Math.PI / 2;
    upperShoe.scale.set(1.05, 1.0, 0.78);
    upperShoe.position.y = 0.012;
    upperShoe.castShadow = true;
    ankle.add(upperShoe);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.051, 0.116, 6, 12), soleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1.0, 0.34);
    sole.position.y = -0.024;
    ankle.add(sole);

    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.005, 5, 10, Math.PI * 0.55), soleMat);
    stripe.rotation.y = Math.PI / 2;
    stripe.position.set(0, 0.015, -0.01);
    ankle.add(stripe);

    return { hip, knee, ankle };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg.hip, rightLeg.hip);

  return {
    root,
    bodyPivot,
    pelvis,
    torso,
    headGroup,
    leftArm: leftArm.shoulder,
    rightArm: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftLeg: leftLeg.hip,
    rightLeg: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightAnkle: rightLeg.ankle,
    facing: 1,
    walkPhase: 0,
    setFacing(dir) {
      this.facing = dir >= 0 ? 1 : -1;
    },
    update(dt, moving, targetYaw = null) {
      const desiredYaw =
        targetYaw !== null ? targetYaw : this.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      let diff = desiredYaw - bodyPivot.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      bodyPivot.rotation.y += diff * Math.min(1, dt * 11);

      if (moving) {
        this.walkPhase += dt * 7.6;
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);

        // Natural human hip swing + knee flexion during swing phase
        leftLeg.hip.rotation.x = s * 0.52;
        rightLeg.hip.rotation.x = -s * 0.52;
        leftLeg.knee.rotation.x = Math.max(0.05, -c * 0.68 + 0.15);
        rightLeg.knee.rotation.x = Math.max(0.05, c * 0.68 + 0.15);
        leftLeg.ankle.rotation.x = s * 0.16;
        rightLeg.ankle.rotation.x = -s * 0.16;

        // Counter-swinging arms with natural bent elbows
        leftArm.shoulder.rotation.x = -s * 0.42;
        rightArm.shoulder.rotation.x = s * 0.42;
        leftArm.elbow.rotation.x = -0.35 - Math.max(0, -s) * 0.25;
        rightArm.elbow.rotation.x = -0.35 - Math.max(0, s) * 0.25;

        // Subtle pelvis bounce, forward lean & spine counter-twist
        pelvis.position.y = 0.84 + Math.abs(c) * 0.032 - 0.015;
        torso.rotation.x = 0.06;
        torso.rotation.y = -s * 0.09;
        headGroup.rotation.y = s * 0.06;
        headGroup.rotation.x = 0.03 + Math.sin(this.walkPhase * 2) * 0.015;
      } else {
        this.walkPhase += dt * 1.45;
        const breathe = Math.sin(this.walkPhase) * 0.012;
        const glance = Math.sin(this.walkPhase * 0.45) * 0.14;

        leftLeg.hip.rotation.x *= 0.85;
        rightLeg.hip.rotation.x *= 0.85;
        leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.04, 0.15);
        rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.04, 0.15);
        leftLeg.ankle.rotation.x *= 0.85;
        rightLeg.ankle.rotation.x *= 0.85;

        leftArm.shoulder.rotation.x *= 0.85;
        rightArm.shoulder.rotation.x *= 0.85;
        leftArm.shoulder.rotation.z = 0.05 + breathe * 0.6;
        rightArm.shoulder.rotation.z = -0.05 - breathe * 0.6;
        leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.18, 0.15);
        rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.18, 0.15);

        pelvis.position.y = 0.84 + breathe * 0.4;
        torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.02 + breathe, 0.12);
        torso.rotation.y *= 0.88;
        // Subtle nervous look-around while exploring
        headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, glance, 0.08);
        headGroup.rotation.x = Math.sin(this.walkPhase * 0.8) * 0.03;
      }
    },
  };
}

/**
 * Rag Doll matching reference: plush organic cloth limbs (tapered LatheGeometry),
 * pleated sleeveless linen dress, wide oval bead-eyed head with blush & no mouth,
 * twin fluffy black hair buns with knotted taupe bows.
 */
export function createRagDoll() {
  const root = new THREE.Group();
  root.name = 'RagDoll';

  const linenMat = new THREE.MeshStandardMaterial({ color: 0xe3d8c6, roughness: 0.94 });
  const faceMat = new THREE.MeshStandardMaterial({ map: getDollFaceTexture(), roughness: 0.92 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.92 });
  const dressMat = new THREE.MeshStandardMaterial({ map: getLinenDressTexture(), roughness: 0.9 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xa19483, roughness: 0.88 });

  // Soft tapered cloth legs & laced shoes
  for (const sx of [-0.044, 0.044]) {
    const legGeo = createLatheProfile([
      [0.017, 0.0],
      [0.021, 0.08],
      [0.025, 0.16],
    ], 14);
    const leg = new THREE.Mesh(legGeo, linenMat);
    leg.position.set(sx, 0.03, 0);
    leg.castShadow = true;
    root.add(leg);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.038, 6, 10), bowMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(sx, 0.025, 0.018);
    root.add(shoe);
  }

  // Gathered sleeveless linen dress with subtle vertical pleat waves
  const dressGeo = createLatheProfile([
    [0.145, 0.15],
    [0.128, 0.23],
    [0.08, 0.33],
    [0.058, 0.42],
    [0.032, 0.435],
  ], 26);
  const dPos = dressGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    if (y < 0.34) {
      const ang = Math.atan2(z, x);
      const wave = 1 + Math.sin(ang * 9) * 0.045 * ((0.34 - y) / 0.19);
      dPos.setXYZ(i, x * wave, y, z * wave);
    }
  }
  dressGeo.computeVertexNormals();
  const dress = new THREE.Mesh(dressGeo, dressMat);
  dress.castShadow = true;
  root.add(dress);

  for (const sx of [-0.038, 0.038]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 5, 10, Math.PI), dressMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.412, 0);
    root.add(strap);
  }

  for (const sx of [-0.078, 0.078]) {
    const armGeo = createLatheProfile([
      [0.015, -0.15],
      [0.021, -0.06],
      [0.019, 0.02],
    ], 12);
    const arm = new THREE.Mesh(armGeo, linenMat);
    arm.position.set(sx, 0.39, 0);
    arm.rotation.z = sx < 0 ? 0.22 : -0.22;
    arm.castShadow = true;
    root.add(arm);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.43, 0);
  root.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.045, 10), linenMat);
  neck.position.y = 0.015;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 24, 20), faceMat);
  head.position.y = 0.132;
  head.scale.set(1.12, 0.92, 0.92);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  headPivot.add(head);

  for (const sx of [-0.125, 0.125]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), linenMat);
    ear.position.set(sx, 0.124, 0);
    headPivot.add(ear);
  }

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.138, -0.008);
  hairCap.scale.set(1.1, 0.94, 0.94);
  headPivot.add(hairCap);

  const bangs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.122, 0.055, 16, 1, false, -0.85, 1.7),
    hairMat
  );
  bangs.position.set(0, 0.175, 0.004);
  headPivot.add(bangs);

  for (const sx of [-0.092, 0.092]) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.11, 4, 6), hairMat);
    strand.position.set(sx, 0.11, 0.075);
    strand.rotation.z = sx < 0 ? -0.08 : 0.08;
    headPivot.add(strand);
  }

  for (const sx of [-0.12, 0.12]) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), hairMat);
    bun.position.set(sx, 0.22, -0.01);
    bun.castShadow = true;
    headPivot.add(bun);

    const bow = new THREE.Group();
    bow.position.set(sx * 0.85, 0.26, 0.026);
    bow.rotation.z = sx < 0 ? 0.45 : -0.45;
    const wingL = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.026, 4, 8), bowMat);
    wingL.rotation.z = Math.PI / 2 + 0.2;
    wingL.position.x = -0.022;
    const wingR = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.026, 4, 8), bowMat);
    wingR.rotation.z = Math.PI / 2 - 0.2;
    wingR.position.x = 0.022;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), bowMat);
    bow.add(wingL, wingR, knot);
    headPivot.add(bow);
  }

  return { root, headPivot };
}

/**
 * Roasted Pig Head on ceramic plate matching reference photo.
 */
export function createCookedPig() {
  const root = new THREE.Group();
  root.name = 'CookedPig';

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xebe8e1, roughness: 0.25 });
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: getPigSkinTexture(),
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
  });
  const meatMat = new THREE.MeshStandardMaterial({ color: 0xd9998a, roughness: 0.48 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a0805, roughness: 0.65 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc4, roughness: 0.38 });

  const plateGeo = createLatheProfile([
    [0.0, 0.0],
    [0.19, 0.0],
    [0.29, 0.035],
    [0.28, 0.042],
    [0.18, 0.012],
    [0.0, 0.012],
  ], 28);
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.receiveShadow = true;
  root.add(plate);

  const head = new THREE.Group();
  head.position.set(0.02, 0.135, 0);
  head.rotation.z = 0.24;
  root.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), skinMat);
  cranium.scale.set(1.18, 0.95, 0.92);
  cranium.castShadow = true;
  head.add(cranium);

  const cheekPatch = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), meatMat);
  cheekPatch.position.set(-0.04, 0.01, 0.116);
  cheekPatch.scale.set(1.15, 0.85, 0.35);
  head.add(cheekPatch);

  const upperSnout = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.12, 8, 14), skinMat);
  upperSnout.rotation.z = Math.PI / 2 - 0.18;
  upperSnout.position.set(-0.155, 0.036, 0);
  head.add(upperSnout);

  const snoutTip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.022, 14), skinMat);
  snoutTip.rotation.z = Math.PI / 2 - 0.18;
  snoutTip.position.set(-0.235, 0.05, 0);
  head.add(snoutTip);

  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.11, 6, 12), skinMat);
  lowerJaw.rotation.z = Math.PI / 2 + 0.22;
  lowerJaw.position.set(-0.15, -0.045, 0);
  head.add(lowerJaw);

  const mouthVoid = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), darkMat);
  mouthVoid.scale.set(1.5, 0.65, 0.8);
  mouthVoid.position.set(-0.15, -0.008, 0);
  head.add(mouthVoid);

  for (const tx of [-0.19, -0.16, -0.13]) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.022, 6), toothMat);
    tooth.position.set(tx, -0.02, 0.032);
    head.add(tooth);
  }

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), darkMat);
  eye.position.set(-0.045, 0.058, 0.118);
  head.add(eye);

  const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.07, 6, 10), skinMat);
  ear.scale.set(1.0, 1.0, 0.4);
  ear.position.set(0.095, 0.105, 0.082);
  ear.rotation.set(0.4, 0, -0.75);
  head.add(ear);

  return root;
}

/**
 * Tall gaunt pitch-black Shadow with articulated joints & unsettling organic movement.
 */
export function createShadowEntity() {
  const root = new THREE.Group();
  root.name = 'ShadowEntity';

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x030305,
    transparent: true,
    opacity: 0.96,
  });

  const wispMat = new THREE.SpriteMaterial({
    map: getShadowWispyTexture(),
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });

  const wisp = new THREE.Sprite(wispMat);
  wisp.position.set(0, 1.18, -0.03);
  wisp.scale.set(1.3, 2.5, 1);
  root.add(wisp);

  const torsoGeo = createLatheProfile([
    [0.06, 0.0],
    [0.068, 0.22],
    [0.115, 0.56],
    [0.138, 0.72],
    [0.048, 0.82],
  ], 14);
  torsoGeo.scale(1.12, 1.0, 0.64);
  const torso = new THREE.Mesh(torsoGeo, coreMat);
  torso.position.y = 1.1;
  root.add(torso);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.12, 5, 8), coreMat);
  neck.position.y = 1.94;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), coreMat);
  head.scale.set(0.84, 1.24, 0.88);
  head.position.y = 2.1;
  root.add(head);

  const legs = [];
  for (const sx of [-0.095, 0.095]) {
    const legHip = new THREE.Group();
    legHip.position.set(sx, 1.12, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.52, 5, 8), coreMat);
    upper.position.y = -0.28;
    const knee = new THREE.Group();
    knee.position.set(0, -0.56, 0);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.54, 5, 8), coreMat);
    lower.position.y = -0.28;
    knee.add(lower);
    legHip.add(upper, knee);
    root.add(legHip);
    legs.push({ hip: legHip, knee });
  }

  const arms = [];
  for (const sx of [-1, 1]) {
    const armGroup = new THREE.Group();
    armGroup.position.set(sx * 0.165, 1.82, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.46, 5, 8), coreMat);
    upper.position.set(sx * 0.06, -0.24, 0);
    upper.rotation.z = sx * 0.2;
    armGroup.add(upper);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.48, 5, 8), coreMat);
    lower.position.set(sx * 0.11, -0.72, 0.03);
    lower.rotation.z = sx * -0.04;
    armGroup.add(lower);

    for (let f = 0; f < 5; f++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.28 + (f % 2) * 0.08, 5), coreMat);
      claw.position.set(sx * 0.11 + (f - 2) * 0.02, -1.08, 0.04);
      claw.rotation.z = Math.PI + (f - 2) * 0.16;
      claw.rotation.x = 0.26;
      armGroup.add(claw);
    }

    root.add(armGroup);
    arms.push(armGroup);
  }

  return {
    root,
    wisp,
    head,
    arms,
    legs,
    setOpacity(alpha) {
      coreMat.opacity = alpha * 0.96;
      wispMat.opacity = alpha * 0.88;
    },
    animate(t, stalking = false) {
      // Unnatural spasmodic neck tilt + creepy swaying claws
      head.rotation.z = Math.sin(t * 7.5) * 0.1 + Math.sin(t * 17) * 0.03;
      head.rotation.x = Math.sin(t * 4.2) * 0.08;
      arms[0].rotation.z = Math.sin(t * 4.2) * 0.07;
      arms[1].rotation.z = -Math.sin(t * 4.2) * 0.07;
      wisp.material.rotation = Math.sin(t * 3) * 0.04;
      if (stalking) {
        const s = Math.sin(t * 11);
        legs[0].hip.rotation.x = s * 0.42;
        legs[1].hip.rotation.x = -s * 0.42;
        legs[0].knee.rotation.x = Math.max(0.1, -Math.cos(t * 11) * 0.45);
        legs[1].knee.rotation.x = Math.max(0.1, Math.cos(t * 11) * 0.45);
      }
    },
  };
}
