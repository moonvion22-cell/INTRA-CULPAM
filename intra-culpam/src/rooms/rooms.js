import * as THREE from 'three';
import {
  getWoodFloorTexture,
  getWallpaperTexture,
  getKitchenTileTexture,
  getGroundEarthTexture,
} from '../engine/textures.js';
import {
  createDoor,
  createBed,
  createTableWithBox,
  createOldTV,
  createWardrobe,
  createMirror,
  createArmchair,
  createSofa,
  createPainting,
  createOvenWithPig,
  createKitchenCounter,
  createKnife,
  createBabyHighChair,
  createWell,
  createBush,
} from '../models/props.js';
import { createShadowEntity } from '../models/characters.js';

/**
 * Helper to build standard architectural room shell (floor, back wall, ceiling, side end walls)
 * so every room is completely isolated from all other rooms.
 */
function buildRoomShell(scene, { width, wallTone, floorType, hasCeiling = true }) {
  const floorTex =
    floorType === 'tile'
      ? getKitchenTileTexture()
      : floorType === 'earth'
        ? getGroundEarthTexture()
        : getWoodFloorTexture(wallTone === 'hallway');

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 4, 8),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  if (wallTone !== 'exterior') {
    const wallMat = new THREE.MeshStandardMaterial({
      map: getWallpaperTexture(wallTone),
      roughness: 0.92,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(width + 4, 4.8), wallMat);
    backWall.position.set(0, 2.4, -2.25);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Baseboard
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x110e0c, roughness: 0.85 });
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(width + 4, 0.2, 0.08), baseMat);
    baseboard.position.set(0, 0.1, -2.21);
    scene.add(baseboard);

    // End walls at +/- (width/2 + 0.6) so room is strictly sealed
    for (const sx of [-1, 1]) {
      const endWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.8), wallMat);
      endWall.position.set(sx * (width / 2 + 0.65), 2.4, 0.5);
      endWall.rotation.y = -sx * Math.PI / 2;
      scene.add(endWall);
    }

    if (hasCeiling) {
      const ceil = new THREE.Mesh(
        new THREE.PlaneGeometry(width + 4, 8),
        new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.95 })
      );
      ceil.rotation.x = Math.PI / 2;
      ceil.position.y = 4.6;
      scene.add(ceil);
    }
  }
}

function addWindow(scene, x, y = 2.05, z = -2.2) {
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3048,
    emissive: 0x1d3557,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.7), glassMat);
  g.add(glass);

  // Mullions
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.7, 0.06), frameMat);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), frameMat);
  g.add(vBar, hBar);

  const moonSpot = new THREE.SpotLight(0x6d93c4, 3.2, 11, Math.PI / 4, 0.6);
  moonSpot.position.set(x, y + 0.3, z + 0.4);
  moonSpot.target.position.set(x, 0, 0.6);
  moonSpot.castShadow = true;
  scene.add(moonSpot, moonSpot.target);
  scene.add(g);
}

/**
 * Adds Capa 3 foreground silhouettes placed between camera (z ~ 6.4) and playable plane (z = 0).
 * They naturally get Depth-of-Field bokeh blur and parallax while walking!
 */
function addForegroundCurtain(scene, x, color = 0x181316) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 4.4, 8), mat);
  drape.position.set(x, 2.2, 3.35);
  scene.add(drape);
}

function addForegroundPillar(scene, x, z = 3.55) {
  const pillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 4.6, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 })
  );
  pillar.position.set(x, 2.3, z);
  scene.add(pillar);
}

function addForegroundPlant(scene, x, z = 3.2) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0x261d18, roughness: 0.9 })
  );
  pot.position.y = 0.21;
  g.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x162218, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.9, 5), leafMat);
    const angle = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.15, 0.72, Math.sin(angle) * 0.15);
    leaf.rotation.z = Math.cos(angle) * 0.48;
    leaf.rotation.x = Math.sin(angle) * 0.48;
    g.add(leaf);
  }
  scene.add(g);
}

export function buildAllRooms(state) {
  const rooms = {};

  // =========================================================================
  // 1. HABITACIÓN INICIAL
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101621);
    scene.fog = new THREE.FogExp2(0x101621, 0.012);

    buildRoomShell(scene, { width: 17, wallTone: 'bedroom', floorType: 'wood' });

    // Front-facing moody horror illumination: cold ambient + front fill + warm pools
    scene.add(new THREE.HemisphereLight(0xa3c0e6, 0x4f4034, 1.65));
    scene.add(new THREE.AmbientLight(0x98acc7, 1.4));
    const dir = new THREE.DirectionalLight(0xb2cef2, 1.45);
    dir.position.set(-1.5, 4.5, 6.0);
    dir.castShadow = true;
    scene.add(dir);

    const bedLight = new THREE.PointLight(0x94b2d9, 2.8, 12);
    bedLight.position.set(-5.8, 2.3, 1.4);
    const lampLight = new THREE.PointLight(0xf0b56d, 4.0, 13);
    lampLight.position.set(-1.3, 1.95, 1.0);
    const wardrobeLight = new THREE.PointLight(0xa4c0e3, 3.4, 12);
    wardrobeLight.position.set(5.4, 2.5, 1.4);
    scene.add(bedLight, lampLight, wardrobeLight);

    // Capa 1: Background
    addWindow(scene, -2.5, 2.2, -2.2);
    const mirror = createMirror();
    mirror.position.set(-4.3, 1.68, -2.18);
    scene.add(mirror);

    // Capa 2: Playable props
    const bed = createBed();
    bed.position.set(-6.6, 0, -0.55);
    scene.add(bed);

    const { group: tableGroup, lid: boxLid, lock: boxLock } = createTableWithBox();
    tableGroup.position.set(-1.5, 0, -0.75);
    scene.add(tableGroup);

    const tvObj = createOldTV(true);
    tvObj.group.position.set(1.4, 0, -0.85);
    scene.add(tvObj.group);

    const armchair = createArmchair();
    armchair.position.set(3.5, 0, -0.9);
    armchair.rotation.y = -0.35;
    scene.add(armchair);

    const wardrobe = createWardrobe(true);
    wardrobe.group.position.set(5.7, 0, -1.25);
    scene.add(wardrobe.group);

    const door = createDoor(1.15, 2.28, !state.flags.bedroomDoorUnlocked);
    door.group.position.set(8.45, 0, -0.4);
    door.group.rotation.y = -Math.PI / 2;
    scene.add(door.group);

    // Capa 3: Foreground DoF parallax objects
    addForegroundCurtain(scene, -3.7, 0x141720);
    addForegroundPlant(scene, 0.1, 3.25);
    addForegroundPillar(scene, 4.5, 3.6);
    addForegroundCurtain(scene, 7.3, 0x121318);

    // Shadow for Bedroom (appears in background near window)
    const shadow = createShadowEntity();
    shadow.root.position.set(-2.5, 0, -1.7);
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.bedroom = {
      id: 'bedroom',
      name: 'HABITACIÓN',
      surface: 'wood',
      scene,
      minX: -7.5,
      maxX: 7.75,
      spawnLeft: -6.4,
      spawnRight: 7.3,
      shadow,
      refs: { boxLid, boxLock, tvObj, wardrobe, door },
      interactables: [
        {
          id: 'mirror',
          x: -4.3,
          radius: 1.15,
          label: 'Examinar espejo',
          action: 'examineMirror',
        },
        {
          id: 'box',
          x: -1.5,
          radius: 1.15,
          label: () => (state.flags.boxOpened ? 'Caja abierta (vacía)' : 'Examinar caja cerrada'),
          action: 'examineBox',
        },
        {
          id: 'bedroom_tv',
          x: 1.4,
          radius: 1.15,
          label: () => (state.flags.vhsPlayed ? 'Ver grabación VHS' : 'Examinar televisor antiguo'),
          action: 'examineBedroomTV',
        },
        {
          id: 'wardrobe',
          x: 5.7,
          radius: 1.25,
          label: () => (state.flags.bedroomDrawerOpened ? 'Cajón del armario (abierto)' : 'Examinar armario'),
          action: 'examineBedroomWardrobe',
        },
        {
          id: 'bedroom_door',
          x: 7.85,
          radius: 1.25,
          label: () => (state.flags.bedroomDoorUnlocked ? 'Salir al pasillo' : 'Puerta cerrada'),
          action: 'interactBedroomDoor',
        },
      ],
    };
  }

  // =========================================================================
  // 2. PASILLO
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e0f16);
    scene.fog = new THREE.FogExp2(0x0e0f16, 0.013);

    buildRoomShell(scene, { width: 22, wallTone: 'hallway', floorType: 'wood' });

    scene.add(new THREE.HemisphereLight(0xa3b9dc, 0x4f3a32, 1.55));
    scene.add(new THREE.AmbientLight(0x9493a8, 1.35));
    const hallDir = new THREE.DirectionalLight(0xb2c4e0, 1.25);
    hallDir.position.set(0, 4.2, 6.0);
    scene.add(hallDir);
    // Warm sconce lights along hallway clearly illuminating paintings & stairs
    for (const lx of [-8.0, -3.0, 2.0, 7.0, 10.0]) {
      const p = new THREE.PointLight(0xedb879, 3.6, 12.5);
      p.position.set(lx, 2.45, 0.8);
      scene.add(p);

      const sconce = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.22, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xf7d294, emissive: 0xe39c4b, emissiveIntensity: 1.0 })
      );
      sconce.position.set(lx, 2.45, -2.18);
      scene.add(sconce);
    }

    // Paintings along the wall including the 4 color clues:
    // 1 = AZUL, 2 = VERDE, 3 = MORADO, 4 = ROJO
    const paintings = [
      { x: -8.6, clue: null, seed: 1 },
      { x: -6.3, clue: { num: 1, label: 'AZUL', hex: '#2864b8' } },
      { x: -4.1, clue: null, seed: 2 },
      { x: -1.9, clue: { num: 2, label: 'VERDE', hex: '#2b8a4e' } },
      { x: 0.4, clue: null, seed: 3 },
      { x: 2.6, clue: { num: 3, label: 'MORADO', hex: '#7b3aa8' } },
      { x: 4.8, clue: null, seed: 4 },
      { x: 6.8, clue: { num: 4, label: 'ROJO', hex: '#a82828' } },
    ];
    for (const p of paintings) {
      const mesh = createPainting(p.clue, p.seed);
      mesh.position.set(p.x, 1.85, -2.2);
      scene.add(mesh);
    }

    // Left door back to bedroom
    const backDoor = createDoor(1.15, 2.28, false);
    backDoor.group.position.set(-10.95, 0, -0.4);
    backDoor.group.rotation.y = Math.PI / 2;
    scene.add(backDoor.group);

    // Stairs going down at far right end
    const stairsGroup = new THREE.Group();
    stairsGroup.position.set(9.4, 0, -0.5);
    const stairMat = new THREE.MeshStandardMaterial({ color: 0x1c1511, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.5), stairMat);
      step.position.set(i * 0.36, -i * 0.16 - 0.05, 0);
      stairsGroup.add(step);
    }
    const stairWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 1.8), stairMat);
    stairWall.position.set(2.1, 0.5, 0);
    stairsGroup.add(stairWall);
    scene.add(stairsGroup);

    // Capa 3 Foreground
    addForegroundCurtain(scene, -7.8, 0x181214);
    addForegroundPillar(scene, -3.2, 3.5);
    addForegroundPillar(scene, 1.6, 3.55);
    addForegroundPillar(scene, 6.0, 3.5);

    const shadow = createShadowEntity();
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.hallway = {
      id: 'hallway',
      name: 'PASILLO',
      surface: 'wood',
      scene,
      minX: -10.2,
      maxX: 9.7,
      spawnLeft: -9.5,
      spawnRight: 8.8,
      shadow,
      refs: {},
      interactables: [
        {
          id: 'hall_back_door',
          x: -10.2,
          radius: 1.1,
          label: 'Volver a la habitación',
          action: 'goToBedroomFromHallway',
        },
        {
          id: 'clue_1',
          x: -6.3,
          radius: 1.0,
          label: 'Observar cuadro I',
          action: 'inspectPainting1',
        },
        {
          id: 'clue_2',
          x: -1.9,
          radius: 1.0,
          label: 'Observar cuadro II',
          action: 'inspectPainting2',
        },
        {
          id: 'clue_3',
          x: 2.6,
          radius: 1.0,
          label: 'Observar cuadro III',
          action: 'inspectPainting3',
        },
        {
          id: 'clue_4',
          x: 6.8,
          radius: 1.0,
          label: 'Observar cuadro IV',
          action: 'inspectPainting4',
        },
        {
          id: 'stairs_down',
          x: 9.5,
          radius: 1.35,
          label: 'Bajar las escaleras hacia la cocina',
          action: 'goToKitchenFromHallway',
        },
      ],
    };
  }

  // =========================================================================
  // 3. COCINA
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101613);
    scene.fog = new THREE.FogExp2(0x101613, 0.012);

    buildRoomShell(scene, { width: 19, wallTone: 'kitchen', floorType: 'tile' });

    scene.add(new THREE.HemisphereLight(0xb2cebe, 0x4a423a, 1.65));
    scene.add(new THREE.AmbientLight(0x98ada1, 1.4));
    const kDir = new THREE.DirectionalLight(0xc8dcd0, 1.45);
    kDir.position.set(0, 4.5, 6.0);
    scene.add(kDir);

    const ceilLight1 = new THREE.PointLight(0xd9ece0, 3.8, 14);
    ceilLight1.position.set(-5.2, 3.2, 1.4);
    const ceilLight2 = new THREE.PointLight(0xebc18d, 3.6, 14);
    ceilLight2.position.set(5.2, 3.2, 1.3);
    const midFill = new THREE.PointLight(0xb8cfc2, 3.2, 13);
    midFill.position.set(0, 2.6, 1.5);
    scene.add(ceilLight1, ceilLight2, midFill);

    // Capa 1: Background window + shelves
    addWindow(scene, -2.5, 2.25, -2.2);

    // Stairs back up at far left
    const backStairs = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1c1713, roughness: 0.9 })
    );
    backStairs.position.set(-9.4, 1.1, -0.7);
    scene.add(backStairs);

    // Oven with cooked pig inside
    const ovenObj = createOvenWithPig();
    ovenObj.group.position.set(-5.6, 0, -1.0);
    scene.add(ovenObj.group);

    // Counter + hidden knife
    const counter = createKitchenCounter();
    counter.position.set(-1.7, 0, -1.1);
    scene.add(counter);

    const knifeMesh = createKnife();
    knifeMesh.position.set(-0.62, 0.96, -0.82);
    knifeMesh.rotation.y = 0.4;
    knifeMesh.visible = !state.flags.knifePickedUp;
    scene.add(knifeMesh);

    // Locked Kitchen Drawer unit
    const drawerCabinet = createWardrobe(true);
    drawerCabinet.group.scale.set(0.95, 0.52, 1);
    drawerCabinet.group.position.set(1.9, 0, -1.15);
    scene.add(drawerCabinet.group);

    // Dining Table + Baby High Chair
    const diningTable = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.78, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.85 })
    );
    diningTable.position.set(4.6, 0.39, -1.1);
    diningTable.castShadow = true;
    scene.add(diningTable);

    const highChair = createBabyHighChair();
    highChair.position.set(5.9, 0, -0.72);
    highChair.rotation.y = -0.3;
    scene.add(highChair);

    // Unlocked side door to Living Room (Sala)
    const kitchenDoor = createDoor(1.15, 2.28, false);
    kitchenDoor.group.position.set(9.45, 0, -0.4);
    kitchenDoor.group.rotation.y = -Math.PI / 2;
    scene.add(kitchenDoor.group);

    // Capa 3 Foreground
    addForegroundPillar(scene, -7.1, 3.45);
    addForegroundPlant(scene, -3.3, 3.2);
    addForegroundPillar(scene, 3.2, 3.55);
    addForegroundCurtain(scene, 8.1, 0x161916);

    const shadow = createShadowEntity();
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.kitchen = {
      id: 'kitchen',
      name: 'COCINA',
      surface: 'tile',
      scene,
      minX: -8.6,
      maxX: 8.75,
      spawnLeft: -8.1,
      spawnRight: 8.1,
      shadow,
      refs: { ovenObj, knifeMesh, drawerCabinet, highChair },
      interactables: [
        {
          id: 'kitchen_back_stairs',
          x: -8.5,
          radius: 1.15,
          label: 'Subir al pasillo',
          action: 'goToHallwayFromKitchen',
        },
        {
          id: 'oven',
          x: -5.6,
          radius: 1.3,
          label: () =>
            state.flags.dollExtracted
              ? 'Horno abierto (cerdo cortado)'
              : 'Examinar horno',
          action: 'interactOven',
        },
        {
          id: 'knife_spot',
          x: -0.75,
          radius: 1.15,
          label: () => (state.flags.knifePickedUp ? 'Mesón de cocina' : 'Recoger cuchillo oculto'),
          action: 'pickupKnife',
        },
        {
          id: 'kitchen_drawer',
          x: 1.9,
          radius: 1.2,
          label: () =>
            state.flags.kitchenDrawerOpened ? 'Cajón abierto (vacío)' : 'Examinar cajón cerrado',
          action: 'interactKitchenDrawer',
        },
        {
          id: 'baby_chair',
          x: 5.9,
          radius: 1.25,
          label: () =>
            state.flags.dollPlaced ? 'Sillita de bebé (muñeca)' : 'Examinar sillita de bebé',
          action: 'interactBabyChair',
        },
        {
          id: 'kitchen_to_living',
          x: 8.8,
          radius: 1.2,
          label: 'Atravesar puerta hacia la sala',
          action: 'goToLivingRoomFromKitchen',
        },
      ],
    };
  }

  // =========================================================================
  // 4. SALA
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101218);
    scene.fog = new THREE.FogExp2(0x101218, 0.012);

    buildRoomShell(scene, { width: 19, wallTone: 'living', floorType: 'wood' });

    scene.add(new THREE.HemisphereLight(0xa8bfe0, 0x4f4236, 1.65));
    scene.add(new THREE.AmbientLight(0x9698ad, 1.4));
    const lDir = new THREE.DirectionalLight(0xc2d4ed, 1.45);
    lDir.position.set(0, 4.5, 6.0);
    scene.add(lDir);

    const lampWarm = new THREE.PointLight(0xf0b97d, 3.8, 14);
    lampWarm.position.set(-5.2, 2.4, 1.3);
    const coolFill = new THREE.PointLight(0x9fc0eb, 3.4, 14);
    coolFill.position.set(1.3, 2.9, 1.4);
    const rightFill = new THREE.PointLight(0xd9ba96, 3.2, 13);
    rightFill.position.set(6.2, 2.7, 1.4);
    scene.add(lampWarm, coolFill, rightFill);

    // Back wall Patio Door (intentional exception to lateral doors!)
    const patioDoor = createDoor(1.25, 2.32, !state.flags.patioDoorUnlocked, 0x22262c);
    patioDoor.group.position.set(1.3, 0, -2.18);
    scene.add(patioDoor.group);

    addWindow(scene, -4.5, 2.1, -2.2);

    // Left door back to Kitchen
    const leftDoor = createDoor(1.15, 2.28, false);
    leftDoor.group.position.set(-9.45, 0, -0.4);
    leftDoor.group.rotation.y = Math.PI / 2;
    scene.add(leftDoor.group);

    // Sofa + Remote table
    const sofa = createSofa();
    sofa.position.set(-5.5, 0, -1.05);
    scene.add(sofa);

    const tvObj = createOldTV(true);
    tvObj.group.position.set(-2.1, 0, -0.95);
    scene.add(tvObj.group);

    // Living Room Wardrobe (no code, contains paper 918 + latched fishing hook case)
    const livingWardrobe = createWardrobe(false);
    livingWardrobe.group.position.set(4.9, 0, -1.2);
    scene.add(livingWardrobe.group);

    // Main Exit Door (requires 3 keys)
    const mainDoor = createDoor(1.25, 2.35, true, 0x321c16);
    mainDoor.group.position.set(9.45, 0, -0.4);
    mainDoor.group.rotation.y = -Math.PI / 2;
    scene.add(mainDoor.group);

    // Capa 3 Foreground
    addForegroundCurtain(scene, -6.9, 0x1a1514);
    addForegroundPlant(scene, -0.7, 3.25);
    addForegroundCurtain(scene, 3.2, 0x141317);
    addForegroundPillar(scene, 7.6, 3.55);

    const shadow = createShadowEntity();
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.livingRoom = {
      id: 'livingRoom',
      name: 'SALA',
      surface: 'wood',
      scene,
      minX: -8.7,
      maxX: 8.75,
      spawnLeft: -8.1,
      spawnRight: 8.1,
      spawnPatio: 1.3,
      shadow,
      refs: { tvObj, patioDoor, livingWardrobe, mainDoor },
      interactables: [
        {
          id: 'living_to_kitchen',
          x: -8.8,
          radius: 1.15,
          label: 'Volver a la cocina',
          action: 'goToKitchenFromLiving',
        },
        {
          id: 'living_tv',
          x: -2.1,
          radius: 1.25,
          label: () =>
            state.flags.tvColorSolved
              ? 'Televisor (secuencia completada)'
              : state.flags.remotePowered
                ? 'Interactuar con el televisor'
                : 'Televisor y control sin pilas',
          action: 'interactLivingTV',
        },
        {
          id: 'patio_door',
          x: 1.3,
          radius: 1.2,
          label: () =>
            state.flags.patioDoorUnlocked ? 'Salir al patio' : 'Puerta del patio (código)',
          action: 'interactPatioDoor',
        },
        {
          id: 'living_wardrobe',
          x: 4.9,
          radius: 1.3,
          label: 'Abrir armario de la sala',
          action: 'interactLivingWardrobe',
        },
        {
          id: 'main_exit_door',
          x: 8.8,
          radius: 1.25,
          label: 'Puerta principal (requiere 3 llaves)',
          action: 'interactMainExitDoor',
        },
      ],
    };
  }

  // =========================================================================
  // 5. PATIO / JARDÍN
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1726);
    scene.fog = new THREE.FogExp2(0x0e1726, 0.013);

    buildRoomShell(scene, { width: 19, wallTone: 'exterior', floorType: 'earth', hasCeiling: false });

    // Clear moonlit nocturnal lighting
    scene.add(new THREE.HemisphereLight(0xa3c7f5, 0x3a4734, 1.7));
    scene.add(new THREE.AmbientLight(0x7e9ec7, 1.35));
    const moon = new THREE.DirectionalLight(0xbedbff, 2.3);
    moon.position.set(4, 7, 5.5);
    moon.castShadow = true;
    scene.add(moon);
    const porchGlow = new THREE.PointLight(0xebb778, 3.0, 11);
    porchGlow.position.set(-6.5, 2.4, 0.6);
    const wellAreaGlow = new THREE.PointLight(0x9bc0f0, 2.8, 12);
    wellAreaGlow.position.set(2.2, 2.6, 1.4);
    const bushGlow = new THREE.PointLight(0x8bb0de, 2.4, 10);
    bushGlow.position.set(7.0, 2.0, 1.5);
    scene.add(porchGlow, wellAreaGlow, bushGlow);

    // Moon disc in background sky
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 24),
      new THREE.MeshBasicMaterial({ color: 0xc2d5ed })
    );
    moonDisc.position.set(5.2, 5.2, -9.5);
    scene.add(moonDisc);

    // House exterior back wall & return door
    const houseWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 4.2, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.92 })
    );
    houseWall.position.set(-7.2, 2.1, -2.5);
    scene.add(houseWall);

    const returnDoor = createDoor(1.25, 2.32, false, 0x22262c);
    returnDoor.group.position.set(-6.8, 0, -2.22);
    scene.add(returnDoor.group);

    // Backyard fence silhouettes
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.95 });
    for (let fx = -4; fx <= 9.5; fx += 0.65) {
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.1, 0.08), fenceMat);
      picket.position.set(fx, 1.05, -3.4);
      scene.add(picket);
    }

    // Abandoned crates/props
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.72, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x2c2219, roughness: 0.92 })
    );
    crate.position.set(-2.5, 0.36, -0.95);
    crate.castShadow = true;
    scene.add(crate);

    // The Well
    const wellObj = createWell();
    wellObj.group.position.set(1.8, 0, -0.55);
    scene.add(wellObj.group);

    // Bushes & hidden rope
    for (const bx of [-4.1, -0.9, 4.4, 6.9, 8.0]) {
      scene.add(createBush(bx > 6 ? 1.35 : 1.0, bx === 6.9));
      const b = scene.children[scene.children.length - 1];
      b.position.set(bx, 0, bx === 6.9 ? -0.35 : -1.5);
    }

    // Coiled rope hidden among bushes at x = 7.05 (visible enough to spot on inspection)
    const ropeCoil = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.052, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xc2a676, roughness: 0.85 })
    );
    ropeCoil.rotation.x = Math.PI / 2;
    ropeCoil.position.set(7.05, 0.12, 0.15);
    ropeCoil.visible = !state.flags.ropePickedUp;
    scene.add(ropeCoil);

    // Capa 3 Foreground blurred bushes
    for (const fbx of [-4.6, -0.5, 4.2, 7.8]) {
      const fgBush = createBush(1.45, true);
      fgBush.position.set(fbx, -0.15, 3.25);
      scene.add(fgBush);
    }

    const shadow = createShadowEntity();
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.patio = {
      id: 'patio',
      name: 'PATIO / JARDÍN',
      surface: 'earth',
      scene,
      minX: -8.0,
      maxX: 8.2,
      spawnLeft: -6.8,
      spawnRight: 7.0,
      shadow,
      refs: { wellObj, ropeCoil },
      interactables: [
        {
          id: 'patio_return',
          x: -6.8,
          radius: 1.25,
          label: 'Regresar a la sala',
          action: 'goToLivingFromPatio',
        },
        {
          id: 'well',
          x: 1.8,
          radius: 1.35,
          label: () => (state.flags.key3Obtained ? 'Pozo vacío' : 'Examinar pozo'),
          action: 'interactWell',
        },
        {
          id: 'bush_rope',
          x: 7.05,
          radius: 1.3,
          label: () => (state.flags.ropePickedUp ? 'Arbustos oscuros' : 'Revisar entre los arbustos'),
          action: 'interactBushes',
        },
      ],
    };
  }

  // =========================================================================
  // 6. EXTERIOR CUTSCENE SCENE (Final del Demo)
  // =========================================================================
  {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080e18);
    scene.fog = new THREE.FogExp2(0x080e18, 0.022);

    buildRoomShell(scene, { width: 18, wallTone: 'exterior', floorType: 'earth', hasCeiling: false });
    scene.add(new THREE.HemisphereLight(0x8fb5e6, 0x262d24, 1.3));
    scene.add(new THREE.AmbientLight(0x6682a8, 0.95));
    const moon = new THREE.DirectionalLight(0xaad0ff, 1.95);
    moon.position.set(5, 7, 4);
    moon.castShadow = true;
    scene.add(moon);
    const doorSpill = new THREE.PointLight(0xdca96e, 2.4, 8);
    doorSpill.position.set(-2.3, 2.1, 0.2);
    scene.add(doorSpill);

    // House front facade & main exit door on the left
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 4.6, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.92 })
    );
    facade.position.set(-5.6, 2.3, -0.4);
    scene.add(facade);

    const frontDoor = createDoor(1.25, 2.35, false, 0x321c16);
    frontDoor.group.position.set(-2.82, 0, 0);
    frontDoor.group.rotation.y = Math.PI / 2;
    frontDoor.pivot.rotation.y = -1.2;
    scene.add(frontDoor.group);

    for (const bx of [1.5, 4.8, 7.2]) {
      const b = createBush(1.2, true);
      b.position.set(bx, 0, -1.6);
      scene.add(b);
    }
    addForegroundPlant(scene, 0.4, 3.3);
    addForegroundPlant(scene, 5.2, 3.35);

    const shadow = createShadowEntity();
    shadow.root.visible = false;
    scene.add(shadow.root);

    rooms.exterior = {
      id: 'exterior',
      name: 'EXTERIOR',
      surface: 'earth',
      scene,
      minX: -4,
      maxX: 8,
      spawnLeft: -2.2,
      shadow,
      refs: { frontDoor },
      interactables: [],
    };
  }

  return rooms;
}
