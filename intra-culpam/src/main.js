import * as THREE from 'three';
import { HorrorRenderer } from './engine/renderer.js';
import { HorrorAudio } from './engine/audio.js';
import { createYounes, createRagDoll } from './models/characters.js';
import { buildAllRooms } from './rooms/rooms.js';
import { GameUI, ITEM_META } from './ui/hud.js';

function createInitialState() {
  return {
    hp: 100,
    currentRoom: 'bedroom',
    inventory: [],
    flags: {
      boxOpened: false,
      vhsPlayed: false,
      bedroomDrawerOpened: false,
      bedroomDoorUnlocked: false,
      ovenInspected: false,
      knifePickedUp: false,
      dollExtracted: false,
      dollPlaced: false,
      dollSpoke: false,
      kitchenDrawerOpened: false,
      remotePowered: false,
      tvColorSolved: false,
      paperPickedUp: false,
      hookPickedUp: false,
      patioDoorUnlocked: false,
      ropePickedUp: false,
      key3Obtained: false,
    },
  };
}

class IntraCulpamGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new HorrorRenderer(this.canvas);
    this.audio = new HorrorAudio();
    this.state = createInitialState();

    this.ui = new GameUI(this.audio, (paused) => {
      this.paused = paused;
    });

    this.younes = createYounes();
    this.dollProp = createRagDoll();
    this.rooms = buildAllRooms(this.state);

    this.keys = {};
    this.paused = true;
    this.inCutscene = false;
    this.dead = false;
    this.ended = false;
    this.glitchAmount = 0;

    // Shadow encounter scheduler
    this.shadowTimer = 9;
    this.activeShadow = null;
    this.invulnTimer = 0;

    // Footstep cadence
    this.stepTimer = 0;
    this.activeInteractable = null;

    this.cameraTargetX = 0;
    this.cameraZoomOffset = 0;
    this.fpCam = null;
    this.clock = new THREE.Clock();

    this.bindEvents();
    this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
    this.mountRoom('bedroom', 'left');
    this.animate();
  }

  bindEvents() {
    document.getElementById('btn-start').addEventListener('click', () => {
      this.audio.init();
      document.getElementById('title-screen').classList.remove('active');
      document.getElementById('title-screen').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      this.startWakeupIntro();
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      this.resetGame();
    });

    document.getElementById('btn-replay').addEventListener('click', () => {
      this.resetGame();
    });

    document.getElementById('btn-mute').addEventListener('click', (e) => {
      this.audio.init();
      const muted = this.audio.toggleMute();
      e.target.textContent = muted ? '🔇' : '🔊';
    });

    document.getElementById('btn-help').addEventListener('click', () => {
      if (this.inCutscene || this.dead || this.ended) return;
      this.ui.openModal(
        'CONTROLES',
        'Explora cada habitación lateralmente y observa cada detalle.',
        (body) => {
          body.innerHTML = `
            <div style="text-align:left;line-height:1.85;font-size:0.9rem;color:#c5cdd9;">
              <div><kbd>←</kbd> <kbd>→</kbd> (o <kbd>A</kbd> <kbd>D</kbd>) — Caminar izquierda / derecha</div>
              <div><kbd>E</kbd> o <kbd>Espacio</kbd> — Examinar / Interactuar</div>
              <div><kbd>1</kbd>-<kbd>9</kbd> / Click — Seleccionar objeto del inventario</div>
              <div><kbd>C</kbd> — Combinar Cuerda + Gancho cuando tengas ambos</div>
            </div>
          `;
        }
      );
    });

    document.getElementById('interact-prompt').addEventListener('click', () => {
      this.triggerInteract();
    });

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      if (this.paused || this.inCutscene || this.dead || this.ended) return;

      if (e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault();
        this.triggerInteract();
      } else if (e.code === 'KeyC') {
        if (
          this.state.inventory.includes('rope') &&
          this.state.inventory.includes('hook')
        ) {
          this.combineRopeAndHook();
        }
      } else if (e.code.startsWith('Digit')) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (idx >= 0 && idx < this.state.inventory.length) {
          this.ui.selectedItem = this.state.inventory[idx];
          this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  async startWakeupIntro() {
    this.inCutscene = true;
    this.paused = false;
    this.audio.setRoomAmbience('bedroom');

    // Place Younes lying on the bed at x = -6.6
    this.younes.root.position.set(-6.6, 0.62, -0.52);
    this.younes.bodyPivot.rotation.set(0, 0, Math.PI / 2);
    this.renderer.camera.position.set(-6.0, 1.72, 6.2);

    await this.ui.fadeIn(900);
    await this.wait(1400);

    // Slowly sit/stand up off the bed
    const startTime = performance.now();
    await new Promise((resolve) => {
      const step = (now) => {
        const p = Math.min(1, (now - startTime) / 1400);
        const ease = p * p * (3 - 2 * p);
        this.younes.bodyPivot.rotation.z = (Math.PI / 2) * (1 - ease);
        this.younes.root.position.y = 0.62 * (1 - ease);
        this.younes.root.position.z = -0.52 * (1 - ease);
        this.younes.root.position.x = -6.6 + 0.8 * ease;
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    this.audio.playWoodCreak(0.14);
    this.ui.showDialogue('¿Dónde estoy...?', 'Younes', 2500);
    await this.wait(2700);
    this.ui.showDialogue('Tengo que encontrar una salida.', 'Younes', 2700);
    await this.wait(1200);

    this.inCutscene = false;
  }

  async resetGame() {
    this.ui.closeModal();
    this.ui.closeFirstPerson();
    this.exitFirstPersonCamera();
    this.ui.hideDialogue();
    document.getElementById('death-screen').classList.remove('active');
    document.getElementById('death-screen').classList.add('hidden');
    document.getElementById('ending-screen').classList.remove('active');
    document.getElementById('ending-screen').classList.add('hidden');

    await this.ui.fadeOut(450);

    this.state = createInitialState();
    this.dead = false;
    this.ended = false;
    this.inCutscene = false;
    this.paused = false;
    this.shadowTimer = 9;
    this.activeShadow = null;
    this.invulnTimer = 0;
    this.glitchAmount = 0;

    this.younes.root.rotation.set(0, 0, 0);
    this.younes.torso.rotation.set(0, 0, 0);
    this.younes.leftArm.rotation.set(0, 0, 0);
    this.younes.rightArm.rotation.set(0, 0, 0);
    this.younes.leftElbow.rotation.set(0, 0, 0);
    this.younes.rightElbow.rotation.set(0, 0, 0);
    this.younes.leftLeg.rotation.set(0, 0, 0);
    this.younes.rightLeg.rotation.set(0, 0, 0);
    this.younes.leftKnee.rotation.set(0, 0, 0);
    this.younes.rightKnee.rotation.set(0, 0, 0);

    this.rooms = buildAllRooms(this.state);
    this.dollProp = createRagDoll();

    this.ui.setHP(100);
    this.ui.selectedItem = null;
    this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
    document.getElementById('hud').classList.remove('hidden');

    this.mountRoom('bedroom', 'left');
    await this.startWakeupIntro();
  }

  wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  addItem(itemId) {
    if (!this.state.inventory.includes(itemId)) {
      this.state.inventory.push(itemId);
      this.audio.playPickup();
      this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
    }
  }

  removeItem(itemId) {
    this.state.inventory = this.state.inventory.filter((i) => i !== itemId);
    if (this.ui.selectedItem === itemId) this.ui.selectedItem = null;
    this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
  }

  hasItem(itemId) {
    return this.state.inventory.includes(itemId);
  }

  combineRopeAndHook() {
    if (this.hasItem('rope') && this.hasItem('hook')) {
      this.removeItem('rope');
      this.removeItem('hook');
      this.addItem('ropeHook');
      this.ui.selectedItem = 'ropeHook';
      this.ui.renderInventory(this.state.inventory, () => this.combineRopeAndHook());
      this.ui.showDialogue('He atado la cuerda firmemente al gancho de pesca.', 'Younes', 3000);
    }
  }

  mountRoom(roomId, entrySide = 'left') {
    const room = this.rooms[roomId];
    this.state.currentRoom = roomId;
    this.activeShadow = null;
    if (room.shadow) room.shadow.root.visible = false;

    // Attach Younes cleanly to the new isolated room scene
    room.scene.add(this.younes.root);
    this.younes.root.visible = true;
    this.younes.root.rotation.set(0, 0, 0);
    this.younes.root.position.set(
      entrySide === 'patio'
        ? room.spawnPatio
        : entrySide === 'right'
          ? room.spawnRight
          : room.spawnLeft,
      0,
      0
    );
    this.younes.bodyPivot.rotation.set(0, 0, 0);
    this.younes.setFacing(entrySide === 'right' ? -1 : 1);

    // Re-attach rag doll if already placed on baby chair in kitchen
    if (roomId === 'kitchen' && this.state.flags.dollPlaced) {
      this.dollProp.root.position.set(5.9, 0.88, -0.7);
      this.dollProp.root.rotation.y = -0.3;
      room.scene.add(this.dollProp.root);
    }

    this.cameraTargetX = THREE.MathUtils.clamp(
      this.younes.root.position.x,
      room.minX + 2.8,
      room.maxX - 2.8
    );
    this.renderer.camera.position.set(this.cameraTargetX, 1.68, 6.4);

    this.ui.setRoomName(room.name);
    this.audio.setRoomAmbience(roomId);
    this.shadowTimer = 8 + Math.random() * 8;
  }

  async transitionToRoom(targetRoomId, entrySide = 'left') {
    if (this.inCutscene) return;
    this.inCutscene = true;
    this.audio.playDoorOpen();
    await this.ui.fadeOut(650);
    this.mountRoom(targetRoomId, entrySide);
    await this.ui.fadeIn(650);
    this.inCutscene = false;
  }

  // =========================================================================
  // INTERACTIONS & PUZZLES
  // =========================================================================
  triggerInteract() {
    if (!this.activeInteractable || this.inCutscene || this.paused) return;
    const action = this.activeInteractable.action;
    if (typeof this[action] === 'function') {
      this[action]();
    }
  }

  // --- BEDROOM ---
  examineMirror() {
    this.audio.playKeypadBeep(420);
    this.ui.openMirrorView();
  }

  examineBox() {
    if (this.state.flags.boxOpened) {
      this.ui.showDialogue('La caja ya está abierta y vacía.', 'Younes', 2400);
      return;
    }
    this.ui.openKeypad({
      title: 'CAJA CERRADA',
      desc: 'Un candado numérico de tres dígitos mantiene cerrada la caja.',
      expectedCode: '123',
      onSuccess: () => {
        this.state.flags.boxOpened = true;
        const { boxLid, boxLock } = this.rooms.bedroom.refs;
        boxLid.position.y = 0.25;
        boxLid.rotation.x = -0.55;
        boxLock.visible = false;
        this.addItem('vhs');
        this.ui.showDialogue('Dentro de la caja había una cinta VHS.', 'Younes', 3000);
      },
    });
  }

  examineBedroomTV() {
    if (this.state.flags.vhsPlayed) {
      this.ui.openVHSPlayback();
      return;
    }
    if (this.hasItem('vhs')) {
      this.removeItem('vhs');
      this.state.flags.vhsPlayed = true;
      const { screenMat } = this.rooms.bedroom.refs.tvObj;
      screenMat.emissive.setHex(0x557770);
      screenMat.emissiveIntensity = 0.85;
      this.ui.openVHSPlayback();
    } else {
      this.audio.playLocked();
      this.ui.showDialogue('Un televisor antiguo con reproductor VHS. No hay ninguna cinta puesta.', 'Younes', 3000);
    }
  }

  examineBedroomWardrobe() {
    if (this.state.flags.bedroomDrawerOpened) {
      this.ui.showDialogue('El cajón del armario ya está abierto.', 'Younes', 2200);
      return;
    }
    this.ui.openKeypad({
      title: 'CAJÓN DEL ARMARIO',
      desc: 'El cajón inferior tiene una cerradura de tres dígitos.',
      expectedCode: '456',
      onSuccess: () => {
        this.state.flags.bedroomDrawerOpened = true;
        const { drawer, lockMesh } = this.rooms.bedroom.refs.wardrobe;
        drawer.position.z = 0.56;
        if (lockMesh) lockMesh.visible = false;
        this.addItem('key1');
        this.ui.showDialogue('Encontré una llave dentro del cajón.', 'Younes', 3000);
      },
    });
  }

  interactBedroomDoor() {
    if (this.state.flags.bedroomDoorUnlocked) {
      this.transitionToRoom('hallway', 'left');
      return;
    }
    if (this.hasItem('key1')) {
      this.state.flags.bedroomDoorUnlocked = true;
      this.audio.playUnlock();
      const { lockIndicator } = this.rooms.bedroom.refs.door;
      lockIndicator.visible = false;
      this.ui.showDialogue('La Llave 1 abrió la puerta.', 'Younes', 2200);
      setTimeout(() => this.transitionToRoom('hallway', 'left'), 400);
    } else {
      this.audio.playLocked();
      this.ui.showDialogue('La puerta está cerrada con llave.', 'Younes', 2500);
    }
  }

  // --- HALLWAY ---
  goToBedroomFromHallway() {
    this.transitionToRoom('bedroom', 'right');
  }
  inspectPainting1() {
    this.ui.showDialogue('Un cuadro inquietante. Lleva marcado: "1 = AZUL".', 'Younes', 2800);
  }
  inspectPainting2() {
    this.ui.showDialogue('Un cuadro oscuro. Lleva marcado: "2 = VERDE".', 'Younes', 2800);
  }
  inspectPainting3() {
    this.ui.showDialogue('Un cuadro sombrío. Lleva marcado: "3 = MORADO".', 'Younes', 2800);
  }
  inspectPainting4() {
    this.ui.showDialogue('Un cuadro viejo. Lleva marcado: "4 = ROJO".', 'Younes', 2800);
  }
  goToKitchenFromHallway() {
    this.transitionToRoom('kitchen', 'left');
  }

  // --- KITCHEN ---
  goToHallwayFromKitchen() {
    this.transitionToRoom('hallway', 'right');
  }

  enterFirstPersonCamera(pos, lookAt, focusDist) {
    this.paused = true;
    this.younes.root.visible = false;
    this.ui.showPrompt(null);
    this.fpCam = {
      pos: new THREE.Vector3(...pos),
      lookAt: new THREE.Vector3(...lookAt),
    };
    this.renderer.focusDistOverride = focusDist;
    this.renderer.camera.position.copy(this.fpCam.pos);
    this.renderer.camera.lookAt(this.fpCam.lookAt);
  }

  exitFirstPersonCamera() {
    this.fpCam = null;
    this.paused = false;
    this.younes.root.visible = true;
    this.renderer.focusDistOverride = null;
    this.renderer.camera.rotation.set(0, 0, 0);
    this.renderer.camera.position.set(this.cameraTargetX, 1.68, 6.4);
  }

  async interactOven() {
    const { ovenObj } = this.rooms.kitchen.refs;
    ovenObj.doorPivot.rotation.x = 1.25;

    if (this.state.flags.dollExtracted) {
      this.ui.showDialogue('El cerdo cocido está abierto. Ya saqué la muñeca de su interior.', 'Younes', 2800);
      return;
    }

    // Enter First-Person View looking straight inside the oven at the cooked pig
    this.enterFirstPersonCamera([-5.58, 0.72, -0.14], [-5.58, 0.42, -0.98], 0.88);

    if (this.hasItem('knife')) {
      this.state.flags.ovenInspected = true;
      this.ui.openPigKnifeTrace({
        onComplete: () => {
          ovenObj.pig.scale.set(0.98, 0.72, 0.98);
          this.state.flags.dollExtracted = true;
          this.addItem('doll');
          this.exitFirstPersonCamera();
          this.ui.showDialogue('¡Había una muñeca de trapo cosida dentro del cerdo!', 'Younes', 3400);
        },
        onCancel: () => {
          this.exitFirstPersonCamera();
        },
      });
    } else {
      this.state.flags.ovenInspected = true;
      this.ui.openFirstPersonInspect({
        title: 'INTERIOR DEL HORNO',
        subtitle: 'Hay un cerdo cocido aquí dentro... Necesito un cuchillo para abrirlo.',
        onCancel: () => {
          this.exitFirstPersonCamera();
        },
      });
    }
  }

  pickupKnife() {
    if (this.state.flags.knifePickedUp) {
      this.ui.showDialogue('Ya recogí el cuchillo del mesón.', 'Younes', 2000);
      return;
    }
    this.state.flags.knifePickedUp = true;
    this.rooms.kitchen.refs.knifeMesh.visible = false;
    this.addItem('knife');
    this.ui.showDialogue('Encontré un cuchillo escondido junto al mesón.', 'Younes', 2800);
  }

  async interactBabyChair() {
    if (this.state.flags.dollPlaced) {
      if (this.state.flags.dollSpoke) {
        this.ui.showDialogue('La muñeca solo me mira en silencio ahora...', 'Younes', 2600);
      }
      return;
    }
    if (!this.hasItem('doll')) {
      this.ui.showDialogue('Una pequeña sillita de bebé vacía en medio del comedor.', 'Younes', 2800);
      return;
    }

    // Place doll on baby high chair + eerie camera focus + voice "789"
    this.inCutscene = true;
    this.removeItem('doll');
    this.state.flags.dollPlaced = true;
    this.dollProp.root.position.set(5.9, 0.88, -0.7);
    this.dollProp.root.rotation.y = -0.3;
    this.rooms.kitchen.scene.add(this.dollProp.root);

    this.cameraZoomOffset = -2.2;
    this.cameraTargetX = 5.9;
    await this.wait(1500);

    // Eerie head tilt while speaking
    this.audio.playDollVoice();
    this.state.flags.dollSpoke = true;
    const t0 = performance.now();
    const tiltAnim = () => {
      const elapsed = (performance.now() - t0) / 1000;
      if (elapsed < 2.6) {
        this.dollProp.headPivot.rotation.z = Math.sin(elapsed * 5.5) * 0.16;
        this.dollProp.headPivot.rotation.x = Math.sin(elapsed * 3.1) * 0.08;
        requestAnimationFrame(tiltAnim);
      } else {
        this.dollProp.headPivot.rotation.set(0, 0, 0.12);
      }
    };
    tiltAnim();

    this.ui.showDialogue('"...789..."', 'Muñeca de trapo', 3200);
    await this.wait(3100);

    this.cameraZoomOffset = 0;
    this.inCutscene = false;
  }

  interactKitchenDrawer() {
    if (this.state.flags.kitchenDrawerOpened) {
      this.ui.showDialogue('El cajón de la cocina ya está abierto.', 'Younes', 2200);
      return;
    }
    this.ui.openKeypad({
      title: 'CAJÓN DE LA COCINA',
      desc: 'Un cajón cerrado con teclado numérico.',
      expectedCode: '789',
      onSuccess: () => {
        this.state.flags.kitchenDrawerOpened = true;
        const { drawer, lockMesh } = this.rooms.kitchen.refs.drawerCabinet;
        drawer.position.z = 0.56;
        if (lockMesh) lockMesh.visible = false;
        this.addItem('batteries');
        this.addItem('key2');
        this.ui.showDialogue('Encontré unas baterías y la segunda llave.', 'Younes', 3200);
      },
    });
  }

  goToLivingRoomFromKitchen() {
    this.transitionToRoom('livingRoom', 'left');
  }

  // --- LIVING ROOM ---
  goToKitchenFromLiving() {
    this.transitionToRoom('kitchen', 'right');
  }

  interactLivingTV() {
    if (this.state.flags.tvColorSolved) {
      this.ui.showDialogue('El televisor ya completó la secuencia. El compartimento del armario se destrabó.', 'Younes', 3000);
      return;
    }

    if (!this.state.flags.remotePowered) {
      if (this.hasItem('batteries')) {
        this.removeItem('batteries');
        this.state.flags.remotePowered = true;
        const { screenMat } = this.rooms.livingRoom.refs.tvObj;
        screenMat.emissive.setHex(0x3a526e);
        screenMat.emissiveIntensity = 0.85;
        this.audio.playUnlock();
        this.ui.showDialogue('Puse las baterías en el control remoto. El televisor se encendió.', 'Younes', 2500);
        setTimeout(() => this.openLivingColorPuzzle(), 600);
      } else {
        this.audio.playLocked();
        this.ui.showDialogue('El control remoto sobre la mesa no tiene baterías.', 'Younes', 2800);
      }
      return;
    }

    this.openLivingColorPuzzle();
  }

  openLivingColorPuzzle() {
    this.ui.openColorTVPuzzle(() => {
      this.state.flags.tvColorSolved = true;
      const { screenMat } = this.rooms.livingRoom.refs.tvObj;
      screenMat.emissive.setHex(0x2d6b4e);
      this.ui.showDialogue('Se escuchó un clic mecánico dentro del armario de la sala.', 'Younes', 3200);
    });
  }

  interactLivingWardrobe() {
    let msgs = [];
    if (!this.state.flags.paperPickedUp) {
      this.state.flags.paperPickedUp = true;
      this.addItem('paper918');
      msgs.push('Encontré un papel con el número 918.');
    }

    if (this.state.flags.tvColorSolved && !this.state.flags.hookPickedUp) {
      this.state.flags.hookPickedUp = true;
      this.addItem('hook');
      msgs.push('El compartimento destrabado contenía un gancho de pesca.');
    } else if (!this.state.flags.tvColorSolved && !this.state.flags.hookPickedUp) {
      msgs.push('Hay un gancho de pesca dentro de una caja sellada conectada al televisor.');
    }

    if (msgs.length === 0) {
      this.ui.showDialogue('El armario ya está vacío. Puedes revisar el papel 918 en tu inventario.', 'Younes', 2800);
    } else {
      this.ui.showDialogue(msgs.join(' '), 'Younes', 3600);
    }
  }

  interactPatioDoor() {
    if (this.state.flags.patioDoorUnlocked) {
      this.transitionToRoom('patio', 'left');
      return;
    }
    this.ui.openKeypad({
      title: 'PUERTA DEL PATIO',
      desc: 'Esta puerta trasera requiere un código de tres dígitos.',
      expectedCode: '918',
      onSuccess: () => {
        this.state.flags.patioDoorUnlocked = true;
        this.rooms.livingRoom.refs.patioDoor.lockIndicator.visible = false;
        this.ui.showDialogue('La puerta hacia el patio se abrió.', 'Younes', 2000);
        setTimeout(() => this.transitionToRoom('patio', 'left'), 450);
      },
    });
  }

  interactMainExitDoor() {
    const hasAll = this.hasItem('key1') && this.hasItem('key2') && this.hasItem('key3');
    if (!hasAll) {
      this.audio.playLocked();
      const count = [this.hasItem('key1'), this.hasItem('key2'), this.hasItem('key3')].filter(Boolean).length;
      this.ui.showDialogue(`La puerta principal tiene tres cerraduras (${count}/3 llaves).`, 'Younes', 3000);
      return;
    }

    this.audio.playUnlock();
    this.playFinalEndingCutscene();
  }

  // --- PATIO ---
  goToLivingFromPatio() {
    this.transitionToRoom('livingRoom', 'patio');
  }

  interactBushes() {
    if (this.state.flags.ropePickedUp) {
      this.ui.showDialogue('Solo ramas húmedas y maleza oscura.', 'Younes', 2200);
      return;
    }
    this.state.flags.ropePickedUp = true;
    this.rooms.patio.refs.ropeCoil.visible = false;
    this.addItem('rope');
    this.ui.showDialogue('Escondida entre los arbustos encontré una cuerda.', 'Younes', 3000);
  }

  async interactWell() {
    if (this.state.flags.key3Obtained) {
      this.ui.showDialogue('No hay nada más que sacar del pozo.', 'Younes', 2500);
      return;
    }

    // Enter First-Person View peering straight down into the stone well
    this.enterFirstPersonCamera([1.8, 1.56, -0.2], [1.8, -1.15, -0.55], 2.75);

    if (this.hasItem('ropeHook')) {
      const { ropeGroup, ropeMesh, hookMesh, keyMesh } = this.rooms.patio.refs.wellObj;
      ropeGroup.visible = true;
      ropeMesh.scale.y = 0.4;
      ropeMesh.position.y = -0.2;
      hookMesh.position.y = -0.43;

      this.audio.playWellEcho();
      this.ui.openWellFishing({
        onDepthChange: (depth, hasKey) => {
          const len = 0.4 + depth * 2.68;
          ropeMesh.scale.y = len;
          ropeMesh.position.y = -len * 0.5;
          hookMesh.position.y = -len - 0.03;
          if (hasKey) {
            keyMesh.position.set(0, ropeGroup.position.y - len - 0.06, 0);
            // Slight camera tension while pulling heavy key
            this.renderer.camera.position.x = 1.8 + (Math.random() - 0.5) * 0.018;
          }
        },
        onHooked: () => {
          this.audio.playWellEcho();
        },
        onComplete: () => {
          ropeGroup.visible = false;
          keyMesh.visible = false;
          this.removeItem('ropeHook');
          this.state.flags.key3Obtained = true;
          this.addItem('key3');
          this.exitFirstPersonCamera();
          this.ui.showDialogue('¡Saqué la tercera llave del fondo del pozo!', 'Younes', 3400);
        },
        onCancel: () => {
          ropeGroup.visible = false;
          keyMesh.position.set(0.08, -1.1, 0.05);
          this.exitFirstPersonCamera();
        },
      });
    } else if (this.hasItem('rope') && this.hasItem('hook')) {
      this.ui.openFirstPersonInspect({
        title: 'POZO PROFUNDO',
        subtitle: 'Ves una llave brillando en el fondo. Combina la cuerda y el gancho en tu inventario [C].',
        onCancel: () => this.exitFirstPersonCamera(),
      });
    } else {
      this.audio.playWellEcho();
      this.ui.openFirstPersonInspect({
        title: 'POZO PROFUNDO',
        subtitle: 'Algo metálico brilla en el agua oscura del fondo, pero está demasiado lejos.',
        onCancel: () => this.exitFirstPersonCamera(),
      });
    }
  }

  // =========================================================================
  // SHADOW ENCOUNTERS & DAMAGE (-5 HP, brief invulnerability, room variants)
  // =========================================================================
  spawnShadowEncounter() {
    if (this.inCutscene || this.paused || this.dead || this.ended) return;
    const room = this.rooms[this.state.currentRoom];
    if (!room || !room.shadow) return;

    const s = room.shadow;
    const px = this.younes.root.position.x;

    let mode = 'background';
    if (room.id === 'bedroom') {
      mode = 'background';
      s.root.position.set(THREE.MathUtils.clamp(px + (Math.random() < 0.5 ? -1.8 : 1.8), -6.5, 6.5), 0, -1.75);
    } else if (room.id === 'hallway') {
      mode = 'dart';
      s.root.position.set(px - 3.6, 0, -1.15);
    } else if (room.id === 'kitchen') {
      mode = 'behind';
      s.root.position.set(px - this.younes.facing * 0.95, 0, -0.95);
    } else if (room.id === 'livingRoom') {
      mode = 'tv_reflection';
      s.root.position.set(-2.1, 0.35, -0.9);
      s.root.scale.setScalar(0.32);
    } else if (room.id === 'patio') {
      mode = 'well';
      s.root.position.set(2.9, 0, -1.2);
      s.root.scale.setScalar(1);
    }

    if (mode !== 'tv_reflection') s.root.scale.setScalar(1);

    s.root.visible = true;
    s.setOpacity(1);

    this.activeShadow = {
      entity: s,
      mode,
      elapsed: 0,
      duration: 2.2,
    };

    this.audio.playShadowAppear();
    this.glitchAmount = 1.0;

    // Deal -5 HP if not invulnerable
    if (this.invulnTimer <= 0) {
      this.invulnTimer = 3.0;
      this.state.hp = Math.max(0, this.state.hp - 5);
      this.ui.setHP(this.state.hp);
      this.ui.flashDamage();

      if (this.state.hp <= 0) {
        this.triggerDeath();
      }
    }
  }

  triggerDeath() {
    this.dead = true;
    this.ui.closeModal();
    this.ui.closeFirstPerson();
    this.exitFirstPersonCamera();
    this.ui.hideDialogue();
    document.getElementById('hud').classList.add('hidden');
    const ds = document.getElementById('death-screen');
    ds.classList.remove('hidden');
    requestAnimationFrame(() => ds.classList.add('active'));
  }

  // =========================================================================
  // FINAL ENDING CUTSCENE
  // =========================================================================
  async playFinalEndingCutscene() {
    this.inCutscene = true;
    this.ui.closeModal();
    this.ui.showPrompt(null);

    await this.ui.fadeOut(700);
    this.mountRoom('exterior', 'left');
    const ext = this.rooms.exterior;
    const s = ext.shadow;
    s.root.position.set(-3.4, 0, -0.1);
    s.root.scale.setScalar(1.05);
    s.root.visible = false;

    await this.ui.fadeIn(800);

    // Younes walks out a few steps into the night
    const walkStart = performance.now();
    await new Promise((res) => {
      const step = (now) => {
        const p = Math.min(1, (now - walkStart) / 2300);
        this.younes.root.position.x = -2.2 + p * 3.8;
        this.younes.setFacing(1);
        this.younes.update(0.016, true);
        this.renderer.camera.position.x = THREE.MathUtils.lerp(this.renderer.camera.position.x, this.younes.root.position.x, 0.08);
        if (p < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

    this.younes.update(0.016, false);
    this.ui.showDialogue('Por fin pude salir...', 'Younes', 2200);
    await this.wait(2800);

    // Silence, then Shadow emerges from inside the house and lunges for Younes's ankles
    s.root.visible = true;
    s.setOpacity(1);
    s.root.rotation.set(0, 0, 0);
    this.audio.playEndingGrab();
    this.glitchAmount = 0.85;

    const rushStart = performance.now();
    await new Promise((res) => {
      const step = (now) => {
        const p = Math.min(1, (now - rushStart) / 780);
        s.root.position.x = -3.4 + p * 4.2;
        s.animate(now / 1000, true);
        this.younes.setFacing(-1);
        this.younes.update(0.016, false);
        if (p < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

    // Shadow grabs ankles, Younes falls flat onto the ground!
    const fallStart = performance.now();
    this.audio.playDistantThud();
    await new Promise((res) => {
      const step = (now) => {
        const p = Math.min(1, (now - fallStart) / 480);
        const ease = p * p;
        // Tip Younes onto his back on the ground with his feet facing LEFT (-X) toward Shadow
        this.younes.bodyPivot.rotation.y = THREE.MathUtils.lerp(-Math.PI / 2, 0, ease);
        this.younes.root.rotation.z = -ease * (Math.PI / 2);
        this.younes.root.position.y = ease * 0.16;
        // Shadow crouches forward grabbing his ankles
        s.root.rotation.z = -ease * 0.34;
        s.root.position.y = -ease * 0.28;
        s.arms[0].rotation.x = -ease * 0.9;
        s.arms[1].rotation.x = -ease * 0.9;
        // Arms reach up & knees bend in panic as he falls
        this.younes.leftArm.rotation.x = -ease * 1.3;
        this.younes.rightArm.rotation.x = -ease * 1.1;
        this.younes.leftElbow.rotation.x = -ease * 0.45;
        this.younes.rightElbow.rotation.x = -ease * 0.35;
        this.younes.leftKnee.rotation.x = ease * 0.3;
        this.younes.rightKnee.rotation.x = ease * 0.2;
        if (p < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

    // Shadow drags fallen Younes by his feet back inside the dark house
    const dragStart = performance.now();
    await new Promise((res) => {
      const step = (now) => {
        const p = Math.min(1, (now - dragStart) / 1650);
        const t = now / 1000;
        this.younes.root.position.x = 1.6 - p * 4.9;
        s.root.position.x = 0.8 - p * 4.9;
        // Struggling bent knees & reaching arms while being dragged by the feet
        this.younes.leftLeg.rotation.x = Math.sin(t * 16) * 0.22;
        this.younes.rightLeg.rotation.x = -Math.sin(t * 16) * 0.22;
        this.younes.leftKnee.rotation.x = 0.25 + Math.max(0, Math.cos(t * 16)) * 0.35;
        this.younes.rightKnee.rotation.x = 0.25 + Math.max(0, -Math.cos(t * 16)) * 0.35;
        this.younes.leftArm.rotation.x = -1.2 + Math.sin(t * 10) * 0.28;
        this.younes.rightArm.rotation.x = -1.1 - Math.sin(t * 10) * 0.28;
        this.renderer.camera.position.x = THREE.MathUtils.lerp(
          this.renderer.camera.position.x,
          this.younes.root.position.x - 0.5,
          0.08
        );
        s.animate(t, true);
        if (p < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

    // Door slams shut -> Black screen -> FIN DEL DEMO
    ext.refs.frontDoor.pivot.rotation.y = 0;
    this.audio.playDoorOpen();
    await this.ui.fadeOut(450);

    this.ended = true;
    document.getElementById('hud').classList.add('hidden');
    const es = document.getElementById('ending-screen');
    es.classList.remove('hidden');
    requestAnimationFrame(() => es.classList.add('active'));
  }

  // =========================================================================
  // MAIN GAME LOOP
  // =========================================================================
  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;
    const room = this.rooms[this.state.currentRoom];

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.glitchAmount > 0) this.glitchAmount = Math.max(0, this.glitchAmount - dt * 1.4);

    // Update active shadow animation
    if (this.activeShadow) {
      const sh = this.activeShadow;
      sh.elapsed += dt;
      sh.entity.animate(elapsed, sh.mode === 'dart');

      if (sh.mode === 'dart') {
        sh.entity.root.position.x += dt * 4.4;
      }

      const fade = sh.elapsed > sh.duration - 0.5
        ? Math.max(0, (sh.duration - sh.elapsed) / 0.5)
        : 1;
      sh.entity.setOpacity(fade);

      if (sh.elapsed >= sh.duration) {
        sh.entity.root.visible = false;
        this.activeShadow = null;
      }
    }

    if (!this.paused && !this.inCutscene && !this.dead && !this.ended) {
      // Lateral Movement: LEFT <-> RIGHT only
      let move = 0;
      if (this.keys['ArrowLeft'] || this.keys['KeyA']) move -= 1;
      if (this.keys['ArrowRight'] || this.keys['KeyD']) move += 1;

      const speed = 3.25;
      if (move !== 0) {
        this.younes.setFacing(move);
        this.younes.root.position.x = THREE.MathUtils.clamp(
          this.younes.root.position.x + move * speed * dt,
          room.minX,
          room.maxX
        );

        this.stepTimer += dt;
        if (this.stepTimer >= 0.38) {
          this.stepTimer = 0;
          this.audio.playFootstep(room.surface);
        }
      } else {
        this.stepTimer = 0.25;
      }

      this.younes.update(dt, move !== 0);

      // Camera smooth horizontal tracking inside wide theatrical room
      this.cameraTargetX = THREE.MathUtils.clamp(
        this.younes.root.position.x,
        room.minX + 2.8,
        room.maxX - 2.8
      );

      // Unpredictable shadow appearances
      this.shadowTimer -= dt;
      if (this.shadowTimer <= 0) {
        this.spawnShadowEncounter();
        this.shadowTimer = 14 + Math.random() * 14;
      }

      // Check closest interactable
      let nearest = null;
      let bestDist = Infinity;
      const px = this.younes.root.position.x;
      for (const item of room.interactables) {
        const d = Math.abs(px - item.x);
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          nearest = item;
        }
      }
      this.activeInteractable = nearest;
      if (nearest) {
        const lbl = typeof nearest.label === 'function' ? nearest.label() : nearest.label;
        this.ui.showPrompt(lbl);
      } else {
        this.ui.showPrompt(null);
      }
    } else if (!this.inCutscene) {
      this.younes.update(dt, false);
    }

    // Smooth camera follow (unless locked in First-Person inspection view)
    if (!this.fpCam) {
      this.renderer.camera.position.x = THREE.MathUtils.lerp(
        this.renderer.camera.position.x,
        this.cameraTargetX,
        Math.min(1, dt * 5.2)
      );
      this.renderer.camera.position.z = THREE.MathUtils.lerp(
        this.renderer.camera.position.z,
        6.4 + this.cameraZoomOffset,
        Math.min(1, dt * 4.0)
      );
    }

    this.renderer.render(room.scene, elapsed, this.glitchAmount);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new IntraCulpamGame();
});
