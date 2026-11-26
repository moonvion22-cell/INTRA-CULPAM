export const ITEM_META = {
  vhs: { name: 'Cinta VHS', icon: '📼', desc: 'Una cinta VHS sin etiqueta.' },
  key1: { name: 'Llave 1', icon: '🗝️', desc: 'Llave metálica fría al tacto.' },
  knife: { name: 'Cuchillo', icon: '🔪', desc: 'Cuchillo de cocina afilado.' },
  doll: { name: 'Muñeca', icon: '🪆', desc: 'Muñeca de trapo antigua y sucia.' },
  batteries: { name: 'Baterías', icon: '🔋', desc: 'Par de pilas en buen estado.' },
  key2: { name: 'Llave 2', icon: '🗝️', desc: 'Segunda llave pesada.' },
  paper918: { name: 'Papel (918)', icon: '📄', desc: 'Nota arrugada. Haz clic para leer.' },
  hook: { name: 'Gancho', icon: '🪝', desc: 'Gancho de pesca metálico.' },
  rope: { name: 'Cuerda', icon: '🪢', desc: 'Cuerda gruesa de jardín.' },
  ropeHook: { name: 'Cuerda+Gancho', icon: '⚓', desc: 'Cuerda atada firmemente al gancho.' },
  key3: { name: 'Llave 3', icon: '🔑', desc: 'La tercera llave sacada del pozo.' },
};

export class GameUI {
  constructor(audio, onStateChange) {
    this.audio = audio;
    this.onStateChange = onStateChange;

    this.hud = document.getElementById('hud');
    this.roomLabel = document.getElementById('room-label');
    this.hpBar = document.getElementById('hp-bar');
    this.hpValue = document.getElementById('hp-value');
    this.interactPrompt = document.getElementById('interact-prompt');
    this.interactText = document.getElementById('interact-text');
    this.dialogueBox = document.getElementById('dialogue-box');
    this.dialogueSpeaker = document.getElementById('dialogue-speaker');
    this.dialogueText = document.getElementById('dialogue-text');
    this.inventorySlots = document.getElementById('inventory-slots');
    this.selectedHint = document.getElementById('selected-item-hint');
    this.btnCombine = document.getElementById('btn-combine');
    this.damageFlash = document.getElementById('damage-flash');
    this.fadeOverlay = document.getElementById('fade-overlay');

    this.modalBackdrop = document.getElementById('modal-backdrop');
    this.modalTitle = document.getElementById('modal-title');
    this.modalDesc = document.getElementById('modal-desc');
    this.modalBody = document.getElementById('modal-body');
    this.modalClose = document.getElementById('modal-close');

    // First-person overlay elements
    this.fpOverlay = document.getElementById('fp-overlay');
    this.fpTitle = document.getElementById('fp-title');
    this.fpSubtitle = document.getElementById('fp-subtitle');
    this.fpCanvas = document.getElementById('fp-canvas');
    this.fpWellControls = document.getElementById('fp-well-controls');
    this.wellStatusText = document.getElementById('well-status-text');
    this.wellDepthBar = document.getElementById('well-depth-bar');
    this.btnWellAction = document.getElementById('btn-well-action');
    this.btnFpCancel = document.getElementById('btn-fp-cancel');
    this.fpCleanup = null;

    this.selectedItem = null;
    this.combineMode = false;
    this.modalOpen = false;
    this.dialogueTimer = null;
    this.vhsAnimId = null;

    this.modalClose.addEventListener('click', () => this.closeModal());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.modalOpen) this.closeModal();
        else if (this.fpCleanup) this.closeFirstPerson();
      }
    });
  }

  setRoomName(name) {
    this.roomLabel.textContent = name;
  }

  setHP(hp) {
    const clamped = Math.max(0, Math.min(100, hp));
    this.hpBar.style.width = `${clamped}%`;
    this.hpValue.textContent = `${clamped}`;
  }

  flashDamage() {
    this.damageFlash.classList.add('active');
    setTimeout(() => this.damageFlash.classList.remove('active'), 320);
  }

  async fadeOut(ms = 750) {
    this.fadeOverlay.classList.add('visible');
    await new Promise((r) => setTimeout(r, ms));
  }

  async fadeIn(ms = 650) {
    this.fadeOverlay.classList.remove('visible');
    await new Promise((r) => setTimeout(r, ms));
  }

  showPrompt(text) {
    if (!text) {
      this.interactPrompt.classList.add('hidden');
      return;
    }
    this.interactText.textContent = text;
    this.interactPrompt.classList.remove('hidden');
  }

  showDialogue(text, speaker = '', duration = 3400) {
    if (this.dialogueTimer) clearTimeout(this.dialogueTimer);
    if (speaker) {
      this.dialogueSpeaker.textContent = speaker;
      this.dialogueSpeaker.classList.remove('hidden');
    } else {
      this.dialogueSpeaker.classList.add('hidden');
    }
    this.dialogueText.textContent = text;
    this.dialogueBox.classList.remove('hidden');

    if (duration > 0) {
      this.dialogueTimer = setTimeout(() => {
        this.dialogueBox.classList.add('hidden');
      }, duration);
    }
  }

  hideDialogue() {
    if (this.dialogueTimer) clearTimeout(this.dialogueTimer);
    this.dialogueBox.classList.add('hidden');
  }

  renderInventory(inventory, onCombine) {
    this.inventorySlots.innerHTML = '';

    if (this.selectedItem && !inventory.includes(this.selectedItem)) {
      this.selectedItem = null;
      this.combineMode = false;
    }

    const canCombineAnything = inventory.includes('rope') && inventory.includes('hook');
    if (
      canCombineAnything &&
      (this.selectedItem === 'rope' || this.selectedItem === 'hook')
    ) {
      this.btnCombine.classList.remove('hidden');
      this.btnCombine.textContent = this.combineMode ? 'SELECCIONA EL OTRO' : 'COMBINAR [C]';
    } else {
      this.btnCombine.classList.add('hidden');
      this.combineMode = false;
    }

    this.btnCombine.onclick = () => {
      if (!this.selectedItem) return;
      this.combineMode = !this.combineMode;
      this.renderInventory(inventory, onCombine);
    };

    if (inventory.length === 0) {
      this.selectedHint.textContent = 'Inventario vacío';
      return;
    }

    if (this.selectedItem) {
      const meta = ITEM_META[this.selectedItem];
      this.selectedHint.textContent = `${meta.name}: ${meta.desc}`;
    } else {
      this.selectedHint.textContent = 'Haz clic en un objeto para seleccionarlo';
    }

    inventory.forEach((itemId, idx) => {
      const meta = ITEM_META[itemId];
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      if (this.selectedItem === itemId) slot.classList.add('selected');
      if (
        this.combineMode &&
        itemId !== this.selectedItem &&
        ((this.selectedItem === 'rope' && itemId === 'hook') ||
          (this.selectedItem === 'hook' && itemId === 'rope'))
      ) {
        slot.classList.add('combine-target');
      }

      slot.title = `[${idx + 1}] ${meta.name} — ${meta.desc}`;
      slot.innerHTML = `
        <span class="inv-icon">${meta.icon}</span>
        <span class="inv-name">${meta.name}</span>
      `;

      slot.addEventListener('click', () => {
        if (this.combineMode && itemId !== this.selectedItem) {
          if (
            (this.selectedItem === 'rope' && itemId === 'hook') ||
            (this.selectedItem === 'hook' && itemId === 'rope')
          ) {
            this.combineMode = false;
            onCombine();
            return;
          }
        }

        if (this.selectedItem === itemId && itemId === 'paper918') {
          this.openPaperNote('918');
          return;
        }

        this.selectedItem = this.selectedItem === itemId ? null : itemId;
        this.combineMode = false;
        this.audio.playKeypadBeep(500);
        this.renderInventory(inventory, onCombine);
      });

      this.inventorySlots.appendChild(slot);
    });
  }

  openModal(title, desc, buildFn) {
    this.modalOpen = true;
    this.modalTitle.textContent = title;
    this.modalDesc.textContent = desc;
    this.modalBody.innerHTML = '';
    buildFn(this.modalBody);
    this.modalBackdrop.classList.remove('hidden');
    this.onStateChange?.(true);
  }

  closeModal() {
    if (this.vhsAnimId) {
      cancelAnimationFrame(this.vhsAnimId);
      this.vhsAnimId = null;
    }
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
    this.modalBody.innerHTML = '';
    this.onStateChange?.(false);
  }

  openMirrorView() {
    this.openModal(
      'ESPEJO EMPAÑADO',
      'Al acercarte al cristal sucio, distingues unos trazos grabados bajo la humedad...',
      (body) => {
        const div = document.createElement('div');
        div.className = 'mirror-view';
        div.textContent = '1 - 2 - 3';
        body.appendChild(div);
      }
    );
  }

  openPaperNote(code = '918') {
    this.openModal(
      'NOTA ARRUGADA',
      'Alguien escribió estos números con prisa.',
      (body) => {
        const div = document.createElement('div');
        div.className = 'paper-note';
        div.innerHTML = `<div class="big-code">${code}</div><div>No lo olvides.</div>`;
        body.appendChild(div);
      }
    );
  }

  openKeypad({ title, desc, expectedCode, onSuccess }) {
    this.openModal(title, desc, (body) => {
      let current = '';
      const display = document.createElement('div');
      display.className = 'keypad-display';
      display.textContent = '---';
      body.appendChild(display);

      const grid = document.createElement('div');
      grid.className = 'keypad-grid';

      const feedback = document.createElement('div');
      feedback.className = 'modal-feedback';

      const updateDisplay = () => {
        display.textContent = current.padEnd(expectedCode.length, '-');
      };

      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'BORRAR', '0', 'ABRIR'];
      keys.forEach((k) => {
        const btn = document.createElement('button');
        btn.className = 'kp-btn';
        if (k === 'BORRAR') btn.classList.add('action');
        if (k === 'ABRIR') btn.classList.add('action', 'confirm');
        btn.textContent = k;
        btn.addEventListener('click', () => {
          if (k === 'BORRAR') {
            this.audio.playKeypadBeep(380);
            current = '';
            feedback.textContent = '';
            updateDisplay();
          } else if (k === 'ABRIR') {
            if (current === expectedCode) {
              this.audio.playUnlock();
              feedback.className = 'modal-feedback ok';
              feedback.textContent = 'Código correcto.';
              setTimeout(() => {
                this.closeModal();
                onSuccess();
              }, 450);
            } else {
              this.audio.playErrorBuzzer();
              feedback.className = 'modal-feedback';
              feedback.textContent = 'Código incorrecto.';
              current = '';
              updateDisplay();
            }
          } else {
            if (current.length < expectedCode.length) {
              this.audio.playKeypadBeep(620 + Number(k) * 20);
              current += k;
              feedback.textContent = '';
              updateDisplay();
            }
          }
        });
        grid.appendChild(btn);
      });

      body.appendChild(grid);
      body.appendChild(feedback);
    });
  }

  openVHSPlayback() {
    this.audio.playVHSStatic(2.2);
    this.openModal(
      'TELEVISOR ANTIGUO — VHS',
      'La cinta gira con un chirrido eléctrico. Entre la estática aparece una transmisión distorsionada...',
      (body) => {
        const crt = document.createElement('div');
        crt.className = 'crt-screen';

        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        canvas.className = 'vhs-canvas';
        crt.appendChild(canvas);

        const code = document.createElement('div');
        code.className = 'vhs-code-reveal';
        code.textContent = '4 - 5 - 6';
        crt.appendChild(code);

        const cap = document.createElement('div');
        cap.className = 'vhs-caption';
        cap.textContent = 'PLAY ►  00:04:56  [INTERFERENCIA]';
        crt.appendChild(cap);

        body.appendChild(crt);

        const ctx = canvas.getContext('2d');
        const drawNoise = () => {
          const img = ctx.createImageData(canvas.width, canvas.height);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            const v = Math.random() * 255;
            d[i] = v;
            d[i + 1] = v;
            d[i + 2] = v;
            d[i + 3] = 255;
          }
          ctx.putImageData(img, 0, 0);
          // Horizontal tracking tear
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(0, Math.random() * 170, 320, 4 + Math.random() * 8);
          this.vhsAnimId = requestAnimationFrame(drawNoise);
        };
        drawNoise();
      }
    );
  }

  openColorTVPuzzle(onSuccess) {
    // Colors intentionally scrambled (NOT in 1-2-3-4 order!)
    // Correct sequence from hallway: AZUL -> VERDE -> MORADO -> ROJO
    const scrambled = [
      { id: 'red', bg: '#a82828', pitch: 320 },
      { id: 'purple', bg: '#7b3aa8', pitch: 440 },
      { id: 'blue', bg: '#2864b8', pitch: 520 },
      { id: 'green', bg: '#2b8a4e', pitch: 620 },
    ];
    const targetOrder = ['blue', 'green', 'purple', 'red'];

    this.openModal(
      'TELEVISOR DE LA SALA',
      'La pantalla muestra cuatro señales de color sin numerar. Pulsa la secuencia correcta.',
      (body) => {
        let entered = [];
        const grid = document.createElement('div');
        grid.className = 'color-tv-grid';

        const dotsWrap = document.createElement('div');
        dotsWrap.className = 'sequence-dots';
        const dots = [];
        for (let i = 0; i < 4; i++) {
          const dot = document.createElement('div');
          dot.className = 'seq-dot';
          dotsWrap.appendChild(dot);
          dots.push(dot);
        }

        const feedback = document.createElement('div');
        feedback.className = 'modal-feedback';

        const resetProgress = () => {
          entered = [];
          dots.forEach((d) => d.classList.remove('filled'));
        };

        scrambled.forEach((btnData) => {
          const btn = document.createElement('button');
          btn.className = 'color-btn';
          btn.style.background = btnData.bg;
          btn.addEventListener('click', () => {
            btn.classList.add('pressed');
            setTimeout(() => btn.classList.remove('pressed'), 160);
            this.audio.playKeypadBeep(btnData.pitch);

            entered.push(btnData.id);
            dots[entered.length - 1].classList.add('filled');
            feedback.textContent = '';

            if (entered.length === 4) {
              const ok = entered.every((v, i) => v === targetOrder[i]);
              if (ok) {
                this.audio.playUnlock();
                feedback.className = 'modal-feedback ok';
                feedback.textContent = 'Secuencia aceptada. Algo se ha destrabado en el armario.';
                setTimeout(() => {
                  this.closeModal();
                  onSuccess();
                }, 700);
              } else {
                this.audio.playErrorBuzzer();
                feedback.className = 'modal-feedback';
                feedback.textContent = 'Secuencia errónea. Inténtalo de nuevo.';
                resetProgress();
              }
            }
          });
          grid.appendChild(btn);
        });

        body.appendChild(grid);
        body.appendChild(dotsWrap);
        body.appendChild(feedback);
      }
    );
  }

  closeFirstPerson() {
    if (this.fpCleanup) {
      const fn = this.fpCleanup;
      this.fpCleanup = null;
      fn(false);
    }
    this.fpOverlay.classList.add('hidden');
    this.fpCanvas.classList.add('hidden');
    this.fpWellControls.classList.add('hidden');
  }

  /**
   * First-person close-up inspection banner (e.g. inspecting pig without knife, or peering down well).
   */
  openFirstPersonInspect({ title, subtitle, onCancel }) {
    this.closeFirstPerson();
    this.fpTitle.textContent = title;
    this.fpSubtitle.textContent = subtitle;
    this.fpCanvas.classList.add('hidden');
    this.fpWellControls.classList.add('hidden');
    this.fpOverlay.classList.remove('hidden');

    const handleCancel = () => {
      this.closeFirstPerson();
    };
    this.btnFpCancel.onclick = handleCancel;
    this.fpCleanup = () => {
      onCancel?.();
    };
  }

  /**
   * First-person knife tracing mini-game directly over the 3D roasted pig inside the oven.
   */
  openPigKnifeTrace({ onComplete, onCancel }) {
    this.closeFirstPerson();
    this.fpTitle.textContent = 'ABRIR EL CERDO COCIDO';
    this.fpSubtitle.textContent = 'Mantén presionado y desliza el cuchillo siguiendo la línea punteada (0%)';
    this.fpWellControls.classList.add('hidden');
    this.fpCanvas.classList.remove('hidden');
    this.fpOverlay.classList.remove('hidden');

    const canvas = this.fpCanvas;
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // 18 sequential waypoints forming an incision curve across the center of the pig
    const totalPts = 18;
    const getPathPoints = () => {
      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.53;
      const span = Math.min(canvas.width * 0.34, 300);
      const pts = [];
      for (let i = 0; i < totalPts; i++) {
        const t = i / (totalPts - 1);
        const x = cx - span * 0.5 + t * span;
        const y = cy + Math.sin(t * Math.PI) * 52 - 12;
        pts.push({ x, y });
      }
      return pts;
    };

    let progressIdx = 0;
    let pointer = { x: canvas.width * 0.35, y: canvas.height * 0.55, down: false };
    let lastSoundAt = 0;
    let animId = 0;
    let finished = false;

    const onDown = (e) => {
      const p = e.touches ? e.touches[0] : e;
      pointer.x = p.clientX;
      pointer.y = p.clientY;
      pointer.down = true;
    };
    const onMove = (e) => {
      const p = e.touches ? e.touches[0] : e;
      pointer.x = p.clientX;
      pointer.y = p.clientY;
      if (!pointer.down || finished) return;

      const pts = getPathPoints();
      const target = pts[progressIdx];
      if (!target) return;
      const dist = Math.hypot(pointer.x - target.x, pointer.y - target.y);
      if (dist < 46) {
        progressIdx++;
        const pct = Math.round((progressIdx / totalPts) * 100);
        this.fpSubtitle.textContent = `Mantén presionado y sigue el trazo con el cuchillo (${pct}%)`;

        const now = performance.now();
        if (now - lastSoundAt > 210) {
          lastSoundAt = now;
          this.audio.playKnifeCut();
        }

        if (progressIdx >= totalPts) {
          finished = true;
          this.audio.playUnlock();
          setTimeout(() => {
            cleanup(true);
            this.fpOverlay.classList.add('hidden');
            this.fpCanvas.classList.add('hidden');
            onComplete?.();
          }, 350);
        }
      }
    };
    const onUp = () => {
      pointer.down = false;
    };

    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', onDown, { passive: true });
    canvas.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pts = getPathPoints();

      // Dashed guide curve
      ctx.save();
      ctx.setLineDash([10, 9]);
      ctx.strokeStyle = 'rgba(240, 220, 185, 0.78)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();

      // Completed crimson incision line
      if (progressIdx > 1) {
        ctx.save();
        ctx.strokeStyle = '#b81d1d';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(180, 15, 15, 0.8)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        for (let i = 0; i < progressIdx; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Next checkpoint pulse
      if (progressIdx < totalPts) {
        const nxt = pts[progressIdx];
        const pulse = 11 + Math.sin(performance.now() * 0.008) * 3;
        ctx.fillStyle = 'rgba(255, 210, 130, 0.9)';
        ctx.beginPath();
        ctx.arc(nxt.x, nxt.y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1b0b08';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Custom knife pointer
      ctx.save();
      ctx.translate(pointer.x, pointer.y);
      ctx.rotate(pointer.down ? -0.52 : -0.35);
      // Blade
      ctx.fillStyle = '#d7dee6';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(54, -10);
      ctx.lineTo(50, 7);
      ctx.closePath();
      ctx.fill();
      // Handle
      ctx.fillStyle = '#241812';
      ctx.fillRect(52, -7, 36, 13);
      ctx.restore();

      animId = requestAnimationFrame(draw);
    };
    draw();

    const cleanup = (done = false) => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousedown', onDown);
      canvas.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('touchstart', onDown);
      canvas.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      if (!done) onCancel?.();
    };

    this.btnFpCancel.onclick = () => this.closeFirstPerson();
    this.fpCleanup = cleanup;
  }

  /**
   * First-person well rope-and-hook fishing interaction.
   */
  openWellFishing({ onDepthChange, onHooked, onComplete, onCancel }) {
    this.closeFirstPerson();
    this.fpTitle.textContent = 'POZO PROFUNDO';
    this.fpSubtitle.textContent = 'Observas el fondo del pozo desde arriba...';
    this.fpCanvas.classList.add('hidden');
    this.fpWellControls.classList.remove('hidden');
    this.fpOverlay.classList.remove('hidden');

    let depth = 0; // 0 = top, 1 = bottom
    let phase = 'lowering'; // 'lowering' | 'reeling' | 'done'
    let holding = false;
    let animId = 0;
    let lastTime = performance.now();

    this.wellDepthBar.style.width = '0%';
    this.wellStatusText.textContent = 'Mantén presionado para bajar el gancho hacia la llave';
    this.btnWellAction.textContent = 'MANTENER PARA BAJAR EL GANCHO';

    const startHold = (e) => {
      e.preventDefault();
      holding = true;
    };
    const endHold = () => {
      holding = false;
    };
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        e.preventDefault();
        holding = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        holding = false;
      }
    };

    this.btnWellAction.addEventListener('mousedown', startHold);
    window.addEventListener('mouseup', endHold);
    this.btnWellAction.addEventListener('touchstart', startHold, { passive: false });
    window.addEventListener('touchend', endHold);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (holding && phase === 'lowering') {
        depth = Math.min(1, depth + dt * 0.48);
        onDepthChange?.(depth, false);
        this.wellDepthBar.style.width = `${Math.round(depth * 100)}%`;

        if (depth >= 1) {
          phase = 'reeling';
          holding = false;
          this.audio.playMetallicClink();
          onHooked?.();
          this.wellStatusText.textContent = '¡La llave se ha enganchado! La cuerda pesa... ¡Recógela!';
          this.btnWellAction.textContent = 'MANTENER PARA RECOGER LA CUERDA';
        }
      } else if (holding && phase === 'reeling') {
        depth = Math.max(0, depth - dt * 0.42);
        onDepthChange?.(depth, true);
        this.wellDepthBar.style.width = `${Math.round(depth * 100)}%`;

        if (depth <= 0.02) {
          phase = 'done';
          this.audio.playUnlock();
          cleanup(true);
          this.fpOverlay.classList.add('hidden');
          this.fpWellControls.classList.add('hidden');
          onComplete?.();
          return;
        }
      }

      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);

    const cleanup = (done = false) => {
      cancelAnimationFrame(animId);
      this.btnWellAction.removeEventListener('mousedown', startHold);
      window.removeEventListener('mouseup', endHold);
      this.btnWellAction.removeEventListener('touchstart', startHold);
      window.removeEventListener('touchend', endHold);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (!done) onCancel?.();
    };

    this.btnFpCancel.onclick = () => this.closeFirstPerson();
    this.fpCleanup = cleanup;
  }
}
