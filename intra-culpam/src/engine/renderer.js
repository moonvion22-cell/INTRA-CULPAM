import * as THREE from 'three';

/**
 * Custom 3D Renderer with Depth-Aware Cinematic Depth of Field (DoF).
 * Keeps the playable plane (z = 0) crystal sharp while subtly blurring
 * Capa 3 foreground parallax objects and gently softening deep backgrounds.
 */
export class HorrorRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 2.35;

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.25, 45);
    this.camera.position.set(0, 1.68, 6.4);
    this.focusDistOverride = null;

    // Offscreen render target with DepthTexture for DoF pass
    const w = Math.floor(window.innerWidth * Math.min(window.devicePixelRatio, 2));
    const h = Math.floor(window.innerHeight * Math.min(window.devicePixelRatio, 2));

    this.depthTex = new THREE.DepthTexture(w, h);
    this.depthTex.type = THREE.UnsignedIntType;

    this.renderTarget = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthTexture: this.depthTex,
      depthBuffer: true,
    });

    // Fullscreen post-processing quad
    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.postUniforms = {
      tDiffuse: { value: this.renderTarget.texture },
      tDepth: { value: this.depthTex },
      uResolution: { value: new THREE.Vector2(w, h) },
      uCameraNear: { value: this.camera.near },
      uCameraFar: { value: this.camera.far },
      uFocusDist: { value: 6.4 },
      uTime: { value: 0 },
      uGlitch: { value: 0 },
    };

    const postMat = new THREE.ShaderMaterial({
      uniforms: this.postUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        #include <packing>
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform float uFocusDist;
        uniform float uTime;
        uniform float uGlitch;
        varying vec2 vUv;

        float getLinearDepth(vec2 uv) {
          float fragCoordZ = texture2D(tDepth, uv).x;
          float viewZ = perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
          return -viewZ;
        }

        float rand(vec2 co) {
          return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
        }

        void main() {
          vec2 uv = vUv;

          // Optional shadow encounter glitch jitter
          if (uGlitch > 0.001) {
            float bar = step(0.82, rand(vec2(floor(uv.y * 28.0), floor(uTime * 24.0))));
            uv.x += (rand(vec2(uv.y, uTime)) - 0.5) * 0.035 * uGlitch * (0.4 + bar);
          }

          float depth = getLinearDepth(uv);
          float diff = depth - uFocusDist;

          // Keep playable plane (diff around -1.45 .. +1.65) sharp.
          // Foreground closer than focus (diff < -1.55) blurs stronger for parallax DoF.
          float fgCoc = clamp((-diff - 1.55) / 2.2, 0.0, 1.0);
          float bgCoc = clamp((diff - 2.3) / 6.5, 0.0, 0.35);
          float blurAmount = max(fgCoc * 1.0, bgCoc);

          vec4 col = texture2D(tDiffuse, uv);

          if (blurAmount > 0.02) {
            vec2 texel = (1.0 / uResolution) * (blurAmount * 5.2);
            vec4 sum = col * 0.20;
            sum += texture2D(tDiffuse, uv + vec2( texel.x,  0.0)) * 0.12;
            sum += texture2D(tDiffuse, uv + vec2(-texel.x,  0.0)) * 0.12;
            sum += texture2D(tDiffuse, uv + vec2( 0.0,  texel.y)) * 0.12;
            sum += texture2D(tDiffuse, uv + vec2( 0.0, -texel.y)) * 0.12;
            sum += texture2D(tDiffuse, uv + vec2( texel.x,  texel.y) * 0.85) * 0.08;
            sum += texture2D(tDiffuse, uv + vec2(-texel.x,  texel.y) * 0.85) * 0.08;
            sum += texture2D(tDiffuse, uv + vec2( texel.x, -texel.y) * 0.85) * 0.08;
            sum += texture2D(tDiffuse, uv + vec2(-texel.x, -texel.y) * 0.85) * 0.08;
            col = mix(col, sum, clamp(blurAmount * 1.15, 0.0, 1.0));
          }

          // Subtle shadow chromatic split during glitch
          if (uGlitch > 0.02) {
            float r = texture2D(tDiffuse, uv + vec2(0.004 * uGlitch, 0.0)).r;
            float b = texture2D(tDiffuse, uv - vec2(0.004 * uGlitch, 0.0)).b;
            col.r = mix(col.r, r, 0.7);
            col.b = mix(col.b, b, 0.7);
          }

          // Subtle organic film grain
          float grain = (rand(uv * uTime) - 0.5) * 0.028;
          col.rgb += grain;

          gl_FragColor = col;
        }
      `,
      depthWrite: false,
      depthTest: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
    this.postScene.add(quad);

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    const rw = Math.floor(w * dpr);
    const rh = Math.floor(h * dpr);
    this.renderTarget.setSize(rw, rh);
    this.postUniforms.uResolution.value.set(rw, rh);
  }

  render(scene, time, glitch = 0) {
    this.postUniforms.uTime.value = time;
    this.postUniforms.uGlitch.value = glitch;
    // Focus on playable plane z = 0 in lateral view, or override during first-person views
    this.postUniforms.uFocusDist.value =
      this.focusDistOverride !== null ? this.focusDistOverride : this.camera.position.z;

    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(scene, this.camera);

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}
