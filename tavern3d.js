/**
 * Tavern3D — 100% Unified Q-Version 3D Fantasy Tavern Engine (Three.js r147 + KayKit CC0 GLB)
 *
 * Every visual element shares one cohesive stylized 3D tabletop fantasy aesthetic:
 * - 3 real rigged & animated 3D KayKit characters (兜帽影盗 Rogue_Hooded, 绯红秘法师 Mage,
 *   白骨老千 Skeleton_Rogue) seated in real 3D wooden chairs with skeletal animations
 *   (Sit_Chair_Idle, Throw, Interact, Taunt, Cheer, Hit_A, Death_A).
 * - Full 3D KayKit medieval tavern room: arched stone walls, stocked wooden wall shelves,
 *   stone pillars, crimson hanging banners, wall-mounted flickering torches, oak barrels,
 *   ale kegs, triple candelabra, glowing emerald absinthe & rum bottles, and gold coin stacks.
 * - 100% matching Q-version stylized fantasy illustrated playing cards (♠K, ♥Q, ♦A, ★鬼, 卡背)
 *   drawn with warm parchment, chunky carved oak-and-gold borders, rivets & cel-shaded emblems.
 * - Stylized brass & blued-steel 6-chamber 3D revolver aiming cleanly at any 3D character
 *   across the round oak table (or raising into 3/4 first-person POV) with spinning cylinder,
 *   cocking hammer, muzzle flash, camera recoil, swinging lamp physics & 3D gunsmoke.
 * - 100% offline & file:// untainted (all GLBs embedded via base64 in window.TAVERN_MODELS).
 */
(function (global) {
  'use strict';

  function createTavern3D(containerEl, callbacks = {}) {
    const THREE = global.THREE;
    if (!THREE || !containerEl) return { supported: false };

    /* ==================== Renderer & Scene ==================== */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2.75));
    renderer.setSize(containerEl.clientWidth || window.innerWidth, containerEl.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputEncoding = THREE.sRGBEncoding;
    containerEl.innerHTML = '';
    containerEl.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    renderer.domElement.style.webkitUserSelect = 'none';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160f0b);
    scene.fog = new THREE.FogExp2(0x160f0b, 0.048);

    const camera = new THREE.PerspectiveCamera(
      44,
      (containerEl.clientWidth || 1280) / Math.max(1, containerEl.clientHeight || 720),
      0.08,
      40
    );

    /* ==================== Warm Stylized Tavern PMREM Environment ==================== */
    function buildTavernEnvMap() {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x21150e);

      const overhead = new THREE.Mesh(
        new THREE.PlaneGeometry(6.0, 6.0),
        new THREE.MeshBasicMaterial({ color: 0xffd792, side: THREE.DoubleSide })
      );
      overhead.position.set(0, 4.8, 0.4);
      overhead.rotation.x = Math.PI / 2;
      envScene.add(overhead);

      const warmTorch = new THREE.Mesh(
        new THREE.PlaneGeometry(5.0, 3.2),
        new THREE.MeshBasicMaterial({ color: 0xff9d42, side: THREE.DoubleSide })
      );
      warmTorch.position.set(-4.2, 2.0, 2.0);
      warmTorch.lookAt(0, 0, 0);
      envScene.add(warmTorch);

      const tealRim = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 2.8),
        new THREE.MeshBasicMaterial({ color: 0x45d1a3, side: THREE.DoubleSide })
      );
      tealRim.position.set(4.4, 2.1, -2.2);
      tealRim.lookAt(0, 0, 0);
      envScene.add(tealRim);

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return rt.texture;
    }
    scene.environment = buildTavernEnvMap();

    /* ==================== Untainted Base64 GLB Loader ==================== */
    const gltfLoader = THREE.GLTFLoader ? new THREE.GLTFLoader() : null;

    function base64ToArrayBuffer(b64) {
      const bin = atob(b64);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    }

    function loadBundledGLB(key, onLoad) {
      if (!gltfLoader || !global.TAVERN_MODELS || !global.TAVERN_MODELS[key]) return;
      try {
        const buf = base64ToArrayBuffer(global.TAVERN_MODELS[key]);
        gltfLoader.parse(buf, '', (gltf) => {
          gltf.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach((m) => {
                  if (m.map) m.map.encoding = THREE.sRGBEncoding;
                  if (typeof m.roughness === 'number') m.roughness = Math.min(0.88, Math.max(0.32, m.roughness));
                  m.needsUpdate = true;
                });
              }
            }
          });
          onLoad(gltf);
        }, (err) => {
          console.warn('[Tavern3D] GLB parse failed for', key, err);
        });
      } catch (e) {
        console.warn('[Tavern3D] GLB decode failed for', key, e);
      }
    }

    /* ==================== Procedural Stylized Textures ==================== */
    function makeSoftGlowTexture(innerRgba, midRgba) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 1, 64, 64, 64);
      grad.addColorStop(0, innerRgba);
      grad.addColorStop(0.45, midRgba);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    function makeStylizedWoodTableTexture() {
      const c = document.createElement('canvas');
      c.width = 1024; c.height = 1024;
      const g = c.getContext('2d');
      const cx = 512, cy = 512;

      // Chunky warm stylized oak planks outer rim (matching KayKit barrel/chair chestnut wood!)
      const rimGrad = g.createRadialGradient(cx, cy, 350, cx, cy, 512);
      rimGrad.addColorStop(0, '#7c4c29');
      rimGrad.addColorStop(0.65, '#5d361b');
      rimGrad.addColorStop(1, '#3b2110');
      g.fillStyle = rimGrad;
      g.fillRect(0, 0, 1024, 1024);

      // Stylized plank seams & chunky hand-painted grain lines
      for (let i = 0; i < 16; i++) {
        const y = i * 64;
        g.strokeStyle = 'rgba(34, 16, 7, 0.42)';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
        g.strokeStyle = 'rgba(218, 152, 86, 0.12)';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, y + 6); g.lineTo(1024, y + 6); g.stroke();
      }

      // Rich stylized crimson-velvet tavern tabletop felt (harmonizes with crimson banners & gold trim!)
      const feltGrad = g.createRadialGradient(cx, cy, 24, cx, cy, 408);
      feltGrad.addColorStop(0, '#6a2622');
      feltGrad.addColorStop(0.58, '#4a1917');
      feltGrad.addColorStop(0.92, '#2d0f0e');
      feltGrad.addColorStop(1, '#1d0908');
      g.beginPath(); g.arc(cx, cy, 408, 0, Math.PI * 2); g.fillStyle = feltGrad; g.fill();

      // Subtle woven fabric speckles
      for (let i = 0; i < 1800; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 400;
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,222,160,0.045)' : 'rgba(0,0,0,0.07)';
        g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 3);
      }

      // Chunky hand-painted golden brass inlay rings & rivets
      g.strokeStyle = '#e2af52';
      g.lineWidth = 8;
      g.beginPath(); g.arc(cx, cy, 405, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(235, 192, 102, 0.42)';
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(cx, cy, 380, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 210, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, 124, 0, Math.PI * 2); g.stroke();

      // 12 chunky brass compass rivets around the rim
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const rx = cx + Math.cos(ang) * 392;
        const ry = cy + Math.sin(ang) * 392;
        g.fillStyle = '#f2c76b';
        g.beginPath(); g.arc(rx, ry, 7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#5a3314';
        g.lineWidth = 2;
        g.stroke();
      }

      // Subtle center tavern compass star
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = 'rgba(235, 188, 96, 0.25)';
      g.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        g.beginPath(); g.moveTo(0, -120); g.lineTo(14, -26); g.lineTo(0, 0); g.stroke();
      }
      g.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }

    function makeStoneFloorTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#2c2420';
      g.fillRect(0, 0, 512, 512);
      const colors = ['#3a312c', '#332a26', '#423732', '#2e2622'];
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 32;
        for (let col = -1; col < 9; col++) {
          g.fillStyle = colors[(row * 3 + col + 8) % colors.length];
          g.fillRect(col * 64 + off + 3, row * 64 + 3, 58, 58);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeStylizedWoodGripTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#6c3618';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = i % 2 === 0 ? 'rgba(38, 16, 6, 0.34)' : 'rgba(176, 98, 48, 0.24)';
        g.lineWidth = 4;
        const x = (i / 40) * 256;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 6, 256); g.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    const smokeTex = makeSoftGlowTexture('rgba(230, 220, 206, 0.38)', 'rgba(165, 152, 138, 0.12)');
    const flashTex = makeSoftGlowTexture('rgba(255, 252, 215, 1.0)', 'rgba(255, 136, 40, 0.78)');
    const sparkTex = makeSoftGlowTexture('rgba(255, 238, 175, 1.0)', 'rgba(248, 170, 68, 0.36)');
    const warmHaloTex = makeSoftGlowTexture('rgba(255, 204, 112, 0.38)', 'rgba(235, 135, 45, 0.10)');
    const tableArtTex = makeStylizedWoodTableTexture();
    const stoneFloorTex = makeStoneFloorTexture();
    const walnutGripTex = makeStylizedWoodGripTexture();

    /* ==================== 100% UNIFIED Q-VERSION STYLIZED ILLUSTRATED CARDS ==================== */
    function roundRectPath(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.lineTo(x + w - r, y);
      g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r);
      g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h);
      g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r);
      g.quadraticCurveTo(x, y, x + r, y);
      g.closePath();
    }

    function drawSparkle(g, x, y, r, color) {
      g.save();
      g.translate(x, y);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, -r);
      g.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
      g.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
      g.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
      g.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
      g.closePath();
      g.fill();
      g.restore();
    }

    function drawChibiSpadeKing(g, cx, cy) {
      // Chunky Q-version Royal Shield Crest
      g.save();
      g.translate(cx, cy + 12);
      g.fillStyle = '#1e3554';
      g.strokeStyle = '#e7b54a';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(0, -112);
      g.lineTo(96, -78);
      g.lineTo(84, 34);
      g.quadraticCurveTo(0, 118, 0, 118);
      g.quadraticCurveTo(-84, 34, -84, 34);
      g.lineTo(-96, -78);
      g.closePath();
      g.fill();
      g.stroke();

      // Inner shield glow
      const sg = g.createRadialGradient(0, -10, 10, 0, 0, 102);
      sg.addColorStop(0, '#366094');
      sg.addColorStop(1, '#15253d');
      g.fillStyle = sg;
      g.beginPath();
      g.moveTo(0, -96);
      g.lineTo(80, -68);
      g.lineTo(70, 26);
      g.quadraticCurveTo(0, 100, 0, 100);
      g.quadraticCurveTo(-70, 26, -70, 26);
      g.lineTo(-80, -68);
      g.closePath();
      g.fill();

      // Bold chunky obsidian-gold Spade emblem in shield center
      g.fillStyle = '#131924';
      g.strokeStyle = '#f8d275';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(0, -48);
      g.bezierCurveTo(64, 4, 62, 54, 16, 46);
      g.lineTo(24, 76);
      g.lineTo(-24, 76);
      g.lineTo(-16, 46);
      g.bezierCurveTo(-62, 54, -64, 4, 0, -48);
      g.closePath();
      g.fill();
      g.stroke();

      // Specular cel highlight on spade
      g.fillStyle = 'rgba(130, 185, 255, 0.34)';
      g.beginPath();
      g.ellipse(-18, 8, 12, 22, -0.35, 0, Math.PI * 2);
      g.fill();

      // Cute chunky 5-point Golden King Crown resting on top!
      g.translate(0, -86);
      const cg = g.createLinearGradient(0, -56, 0, 20);
      cg.addColorStop(0, '#ffea94');
      cg.addColorStop(0.55, '#eab03a');
      cg.addColorStop(1, '#b5781c');
      g.fillStyle = cg;
      g.strokeStyle = '#331d0b';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-64, 18);
      g.lineTo(-76, -42);
      g.lineTo(-34, -12);
      g.lineTo(0, -56);
      g.lineTo(34, -12);
      g.lineTo(76, -42);
      g.lineTo(64, 18);
      g.closePath();
      g.fill();
      g.stroke();

      // Crown rim & inlaid chunky gems
      roundRectPath(g, -66, 8, 132, 22, 10);
      g.fillStyle = '#d69528';
      g.fill();
      g.stroke();
      [[-36, 19, '#ff524f'], [0, 19, '#42e0a8'], [36, 19, '#ff524f']].forEach(([gx, gy, col]) => {
        g.fillStyle = col;
        g.beginPath(); g.arc(gx, gy, 7.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#331d0b'; g.lineWidth = 3; g.stroke();
      });
      drawSparkle(g, 76, -54, 16, '#fff4bf');
      drawSparkle(g, -78, 42, 12, '#ffd978');
      g.restore();
    }

    function drawChibiHeartQueen(g, cx, cy) {
      g.save();
      g.translate(cx, cy + 16);

      // Warm Crimson-Gold Medallion Backdrop
      const mg = g.createRadialGradient(0, -8, 14, 0, 0, 114);
      mg.addColorStop(0, '#a62634');
      mg.addColorStop(1, '#4c1018');
      g.fillStyle = mg;
      g.strokeStyle = '#ebb852';
      g.lineWidth = 9;
      g.beginPath(); g.arc(0, -6, 104, 0, Math.PI * 2); g.fill(); g.stroke();

      // Golden stylized leaf flourishes
      g.strokeStyle = '#f5cb6c';
      g.lineWidth = 6;
      g.beginPath(); g.arc(0, -6, 90, 0.25, Math.PI - 0.25); g.stroke();

      // Plump Glossy Q-Version Ruby Heart
      const hg = g.createRadialGradient(-24, -22, 10, 0, 14, 92);
      hg.addColorStop(0, '#ff8f8c');
      hg.addColorStop(0.45, '#e82e3b');
      hg.addColorStop(1, '#8c101c');
      g.fillStyle = hg;
      g.strokeStyle = '#381014';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(0, 74);
      g.bezierCurveTo(-94, 14, -92, -62, -40, -64);
      g.bezierCurveTo(-12, -64, 0, -34, 0, -24);
      g.bezierCurveTo(0, -34, 12, -64, 40, -64);
      g.bezierCurveTo(92, -62, 94, 14, 0, 74);
      g.closePath();
      g.fill();
      g.stroke();

      // Cartoon glossy highlight bean
      g.fillStyle = 'rgba(255, 232, 232, 0.56)';
      g.beginPath();
      g.ellipse(-36, -30, 16, 10, -0.5, 0, Math.PI * 2);
      g.fill();

      // Cute Chunky Jeweled Queen Tiara sitting jauntily on top!
      g.save();
      g.translate(0, -84);
      const tg = g.createLinearGradient(0, -48, 0, 18);
      tg.addColorStop(0, '#fff0a8');
      tg.addColorStop(0.6, '#f0b842');
      tg.addColorStop(1, '#c48322');
      g.fillStyle = tg;
      g.strokeStyle = '#381a0c';
      g.lineWidth = 6.5;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-56, 16);
      g.lineTo(-64, -24);
      g.lineTo(-28, -4);
      g.lineTo(0, -46);
      g.lineTo(28, -4);
      g.lineTo(64, -24);
      g.lineTo(56, 16);
      g.closePath();
      g.fill();
      g.stroke();

      // Center heart pearl on tiara
      g.fillStyle = '#ff6678';
      g.beginPath(); g.arc(0, -14, 11, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#381a0c'; g.lineWidth = 3.5; g.stroke();
      g.fillStyle = '#fff3c4';
      g.beginPath(); g.arc(0, -48, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(-64, -26, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(64, -26, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();

      drawSparkle(g, 82, -74, 17, '#fff6cc');
      drawSparkle(g, -82, 54, 14, '#ffb5b0');
      g.restore();
    }

    function drawChibiDiamondAce(g, cx, cy) {
      g.save();
      g.translate(cx, cy + 4);

      // Warm Amber-Burgundy Sunburst Medallion
      const bg = g.createRadialGradient(0, 0, 12, 0, 0, 118);
      bg.addColorStop(0, '#c45029');
      bg.addColorStop(0.6, '#6e1f1c');
      bg.addColorStop(1, '#360e10');
      g.fillStyle = bg;
      g.strokeStyle = '#f0be59';
      g.lineWidth = 9;
      g.beginPath(); g.arc(0, 0, 108, 0, Math.PI * 2); g.fill(); g.stroke();

      // Sunburst rays
      g.save();
      g.fillStyle = 'rgba(255, 214, 120, 0.16)';
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -100); g.lineTo(10, -100); g.closePath(); g.fill();
      }
      g.restore();

      // Chunky Multifaceted Q-Version Ruby-Amber Diamond Gem!
      const pts = [[0, -116], [84, 0], [0, 116], [-84, 0]];
      g.strokeStyle = '#33110d';
      g.lineWidth = 9;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      pts.slice(1).forEach(([x, y]) => g.lineTo(x, y));
      g.closePath();
      g.fillStyle = '#e33238';
      g.fill();

      // Cel-shaded facets for juicy 3D stylized crystal look
      const facets = [
        { p: [[0, -116], [84, 0], [0, -14]], c: '#ff7066' },
        { p: [[0, -116], [-84, 0], [0, -14]], c: '#ffab85' },
        { p: [[84, 0], [0, 116], [0, -14]], c: '#a61422' },
        { p: [[-84, 0], [0, 116], [0, -14]], c: '#d92330' }
      ];
      facets.forEach((f) => {
        g.fillStyle = f.c;
        g.beginPath();
        g.moveTo(f.p[0][0], f.p[0][1]);
        g.lineTo(f.p[1][0], f.p[1][1]);
        g.lineTo(f.p[2][0], f.p[2][1]);
        g.closePath();
        g.fill();
      });

      // Center inner glowing lozenge
      g.fillStyle = '#ffd69e';
      g.beginPath();
      g.moveTo(0, -56); g.lineTo(36, -6); g.lineTo(0, 48); g.lineTo(-36, -6); g.closePath();
      g.fill();

      // Crisp outer dark-ink contour
      g.strokeStyle = '#36100c';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      pts.slice(1).forEach(([x, y]) => g.lineTo(x, y));
      g.closePath();
      g.stroke();

      drawSparkle(g, 74, -84, 22, '#fff7cc');
      drawSparkle(g, -78, 72, 16, '#ffd27d');
      drawSparkle(g, -66, -78, 12, '#ffe8b0');
      g.restore();
    }

    function drawChibiSkeletonJoker(g, cx, cy) {
      g.save();
      g.translate(cx, cy + 16);

      // Arcane Emerald & Violet Medallion (matches Mage & Skeleton_Rogue!)
      const bg = g.createRadialGradient(0, -6, 12, 0, 0, 114);
      bg.addColorStop(0, '#2a8f74');
      bg.addColorStop(0.58, '#292154');
      bg.addColorStop(1, '#15102b');
      g.fillStyle = bg;
      g.strokeStyle = '#56e6b8';
      g.lineWidth = 9;
      g.beginPath(); g.arc(0, -6, 106, 0, Math.PI * 2); g.fill(); g.stroke();

      // Cute 3-Prong Purple & Emerald Jester Hat with Gold Bells
      g.strokeStyle = '#24142e';
      g.lineWidth = 7;
      g.lineJoin = 'round';

      // Left purple horn
      g.fillStyle = '#8b4bc7';
      g.beginPath();
      g.moveTo(-48, -32);
      g.quadraticCurveTo(-104, -76, -86, -124);
      g.quadraticCurveTo(-48, -94, -18, -56);
      g.closePath();
      g.fill(); g.stroke();

      // Right emerald horn
      g.fillStyle = '#2dc495';
      g.beginPath();
      g.moveTo(48, -32);
      g.quadraticCurveTo(104, -76, 86, -124);
      g.quadraticCurveTo(48, -94, 18, -56);
      g.closePath();
      g.fill(); g.stroke();

      // Center tall purple-crimson horn
      g.fillStyle = '#d94868';
      g.beginPath();
      g.moveTo(-26, -46);
      g.quadraticCurveTo(-6, -126, 20, -132);
      g.quadraticCurveTo(36, -90, 26, -46);
      g.closePath();
      g.fill(); g.stroke();

      // Shiny golden jester bells
      [[-86, -122], [86, -122], [20, -132]].forEach(([bx, by]) => {
        g.fillStyle = '#ffd666';
        g.beginPath(); g.arc(bx, by, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      });

      // Cute Chunky Q-Version Round Skull Head (KayKit Skeleton_Rogue vibe!)
      const sg = g.createRadialGradient(-16, -10, 12, 0, 10, 72);
      sg.addColorStop(0, '#fff9eb');
      sg.addColorStop(0.75, '#ebe0c5');
      sg.addColorStop(1, '#c4b392');
      g.fillStyle = sg;
      g.strokeStyle = '#2b1b12';
      g.lineWidth = 8;
      g.beginPath();
      g.arc(0, 4, 62, Math.PI * 0.92, Math.PI * 2.08);
      g.lineTo(44, 64);
      g.quadraticCurveTo(0, 82, -44, 64);
      g.closePath();
      g.fill();
      g.stroke();

      // Playful glowing emerald eyes
      [[-24, 4], [24, 4]].forEach(([ex, ey]) => {
        g.fillStyle = '#1b1424';
        g.beginPath(); g.ellipse(ex, ey, 15, 17, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#5effc7';
        g.beginPath(); g.arc(ex + (ex < 0 ? 3 : -3), ey - 2, 7.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(ex + (ex < 0 ? 5 : -1), ey - 5, 3, 0, Math.PI * 2); g.fill();
      });

      // Cute heart-shaped nose socket
      g.fillStyle = '#2b1b12';
      g.beginPath(); g.moveTo(0, 18); g.lineTo(8, 32); g.lineTo(-8, 32); g.closePath(); g.fill();

      // Cheeky wide grin with chunky teeth
      roundRectPath(g, -30, 42, 60, 20, 9);
      g.fillStyle = '#2b1b12'; g.fill();
      g.fillStyle = '#fff8e6';
      for (let i = -20; i <= 20; i += 13) {
        roundRectPath(g, i - 4.5, 45, 9, 14, 3);
        g.fill();
      }

      drawSparkle(g, -88, 22, 16, '#7dffcf');
      drawSparkle(g, 88, 18, 18, '#ffe785');
      g.restore();
    }

    function drawChibiDevilCard(g, cx, cy) {
      g.save();
      g.translate(cx, cy + 16);

      // Fiery volcanic crimson-obsidian medallion
      const bg = g.createRadialGradient(0, -4, 14, 0, 0, 118);
      bg.addColorStop(0, '#ff4d2e');
      bg.addColorStop(0.55, '#8c1018');
      bg.addColorStop(1, '#260408');
      g.fillStyle = bg;
      g.strokeStyle = '#ff9842';
      g.lineWidth = 9;
      g.beginPath(); g.arc(0, -6, 108, 0, Math.PI * 2); g.fill(); g.stroke();

      // Stylized flame halo spikes
      g.fillStyle = 'rgba(255, 194, 72, 0.25)';
      for (let i = 0; i < 10; i++) {
        g.save();
        g.rotate((i / 10) * Math.PI * 2);
        g.beginPath(); g.moveTo(-14, -76); g.lineTo(0, -108); g.lineTo(14, -76); g.closePath(); g.fill();
        g.restore();
      }

      // Chunky Q-version curved golden-crimson devil horns
      g.fillStyle = '#ffba42';
      g.strokeStyle = '#2d0906';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      [-1, 1].forEach((dir) => {
        g.beginPath();
        g.moveTo(dir * 32, -44);
        g.quadraticCurveTo(dir * 92, -62, dir * 78, -124);
        g.quadraticCurveTo(dir * 46, -92, dir * 16, -54);
        g.closePath();
        g.fill(); g.stroke();
      });

      // Cute chunky crimson devil imp head
      const hg = g.createRadialGradient(-16, -12, 10, 0, 6, 72);
      hg.addColorStop(0, '#ff6852');
      hg.addColorStop(0.65, '#c91c22');
      hg.addColorStop(1, '#6e0a10');
      g.fillStyle = hg;
      g.strokeStyle = '#260706';
      g.lineWidth = 8;
      g.beginPath();
      g.arc(0, 2, 62, 0, Math.PI * 2);
      g.fill(); g.stroke();

      // Fierce glowing molten-gold slanted eyes
      [-1, 1].forEach((dir) => {
        g.fillStyle = '#1f0708';
        g.beginPath();
        g.moveTo(dir * 12, -2);
        g.lineTo(dir * 44, -18);
        g.lineTo(dir * 38, 12);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffe566';
        g.beginPath(); g.arc(dir * 27, -2, 7.5, 0, Math.PI * 2); g.fill();
      });

      // Mischievous fanged grin
      g.fillStyle = '#260706';
      g.beginPath();
      g.arc(0, 22, 30, 0.12 * Math.PI, 0.88 * Math.PI);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff8e6';
      [[-18, 28], [18, 28]].forEach(([fx, fy]) => {
        g.beginPath(); g.moveTo(fx - 7, fy); g.lineTo(fx, fy + 16); g.lineTo(fx + 7, fy); g.closePath(); g.fill();
      });

      drawSparkle(g, -86, -86, 18, '#ffe27a');
      drawSparkle(g, 88, 52, 16, '#ff9852');
      g.restore();
    }

    function drawChibiChaosCard(g, cx, cy) {
      g.save();
      g.translate(cx, cy + 12);

      // Electric arcane violet-indigo medallion
      const bg = g.createRadialGradient(0, -4, 12, 0, 0, 118);
      bg.addColorStop(0, '#9645ff');
      bg.addColorStop(0.55, '#461a8c');
      bg.addColorStop(1, '#190a38');
      g.fillStyle = bg;
      g.strokeStyle = '#e0a2ff';
      g.lineWidth = 9;
      g.beginPath(); g.arc(0, -4, 108, 0, Math.PI * 2); g.fill(); g.stroke();

      // Chunky Golden-Magenta Lightning Bolt behind crosshair!
      g.fillStyle = '#ffe159';
      g.strokeStyle = '#240c45';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(16, -98);
      g.lineTo(-42, 4);
      g.lineTo(-2, 4);
      g.lineTo(-22, 92);
      g.lineTo(46, -12);
      g.lineTo(6, -12);
      g.closePath();
      g.fill(); g.stroke();

      // Bold Target Reticle / Revolver Cylinder Ring on top!
      g.strokeStyle = '#ff6bc8';
      g.lineWidth = 8;
      g.beginPath(); g.arc(0, -4, 62, 0, Math.PI * 2); g.stroke();
      [[0, -82, 0, -44], [0, 36, 0, 74], [-78, -4, -40, -4], [40, -4, 78, -4]].forEach(([x1, y1, x2, y2]) => {
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      });

      // Center ruby bullseye dot
      g.fillStyle = '#ff4a68';
      g.strokeStyle = '#fff5cc';
      g.lineWidth = 4;
      g.beginPath(); g.arc(0, -4, 14, 0, Math.PI * 2); g.fill(); g.stroke();

      drawSparkle(g, -82, -74, 18, '#f0b8ff');
      drawSparkle(g, 82, 62, 18, '#ffe77a');
      g.restore();
    }

    let currentLang = 'zh';
    const CARD_META_ZH = {
      K: { pip: '♠K', name: '黑桃 K', col: '#111c2b', accent: '#254c82', badgeBg: '#fffdf7', draw: drawChibiSpadeKing },
      Q: { pip: '♥Q', name: '红心 Q', col: '#d11626', accent: '#b81d2c', badgeBg: '#fff9f8', draw: drawChibiHeartQueen },
      A: { pip: '♦A', name: '方片 A', col: '#d11626', accent: '#c2341b', badgeBg: '#fffaf4', draw: drawChibiDiamondAce },
      JOKER: { pip: '★鬼', name: '万能鬼牌', col: '#0a7353', accent: '#1d8a68', badgeBg: '#effff8', draw: drawChibiSkeletonJoker },
      DEVIL: { pip: '😈魔', name: '恶魔单出', col: '#c40e16', accent: '#e03624', badgeBg: '#fff0ed', draw: drawChibiDevilCard },
      CHAOS: { pip: '⚡混', name: '混沌指枪', col: '#6a1bc4', accent: '#9947eb', badgeBg: '#f8f0ff', draw: drawChibiChaosCard }
    };
    const CARD_META_EN = {
      K: { pip: '♠K', name: 'SPADE K', col: '#111c2b', accent: '#254c82', badgeBg: '#fffdf7', draw: drawChibiSpadeKing },
      Q: { pip: '♥Q', name: 'HEART Q', col: '#d11626', accent: '#b81d2c', badgeBg: '#fff9f8', draw: drawChibiHeartQueen },
      A: { pip: '♦A', name: 'DIAMOND A', col: '#d11626', accent: '#c2341b', badgeBg: '#fffaf4', draw: drawChibiDiamondAce },
      JOKER: { pip: '★JK', name: 'WILD JOKER', col: '#0a7353', accent: '#1d8a68', badgeBg: '#effff8', draw: drawChibiSkeletonJoker },
      DEVIL: { pip: '😈DV', name: 'DEVIL CARD', col: '#c40e16', accent: '#e03624', badgeBg: '#fff0ed', draw: drawChibiDevilCard },
      CHAOS: { pip: '⚡CH', name: 'CHAOS CARD', col: '#6a1bc4', accent: '#9947eb', badgeBg: '#f8f0ff', draw: drawChibiChaosCard }
    };
    function getCardMeta(code) {
      const table = currentLang === 'en' ? CARD_META_EN : CARD_META_ZH;
      return table[code] || table.K;
    }

    function buildStylizedCardMaterial(code, isBack = false) {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 768;
      const g = c.getContext('2d');
      g.scale(512 / 384, 768 / 576);

      if (isBack) {
        // Chunky Stylized Carved Oak & Crimson Wax-Seal Card Back (Matches KayKit Tavern 100%!)
        roundRectPath(g, 4, 4, 376, 568, 26);
        g.fillStyle = '#5a3118';
        g.fill();
        g.lineWidth = 10;
        g.strokeStyle = '#e5b14c';
        g.stroke();

        // Warm oak diagonal planks inside
        g.save();
        roundRectPath(g, 22, 22, 340, 532, 18);
        g.clip();
        const bg = g.createLinearGradient(0, 0, 384, 576);
        bg.addColorStop(0, '#784121');
        bg.addColorStop(0.5, '#592d15');
        bg.addColorStop(1, '#3d1d0c');
        g.fillStyle = bg;
        g.fillRect(0, 0, 384, 576);

        g.strokeStyle = 'rgba(34, 14, 5, 0.35)';
        g.lineWidth = 5;
        for (let i = -300; i < 700; i += 44) {
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 280, 576); g.stroke();
        }
        g.restore();

        // Inner golden filigree border & 4 corner rivets
        roundRectPath(g, 24, 24, 336, 528, 18);
        g.strokeStyle = '#e8ba58';
        g.lineWidth = 6;
        g.stroke();
        [[46, 46], [338, 46], [46, 530], [338, 530]].forEach(([rx, ry]) => {
          g.fillStyle = '#ffd978';
          g.beginPath(); g.arc(rx, ry, 10, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#4a2610'; g.lineWidth = 3.5; g.stroke();
        });

        // Chunky Crimson Wax Seal Centerpiece
        g.fillStyle = '#b52222';
        g.strokeStyle = '#4a0c0c';
        g.lineWidth = 7;
        g.beginPath(); g.arc(192, 288, 86, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = '#f2c35c';
        g.lineWidth = 5;
        g.beginPath(); g.arc(192, 288, 68, 0, Math.PI * 2); g.stroke();

        // Golden mini crown inside wax seal
        g.fillStyle = '#ffe082';
        g.strokeStyle = '#4a1c0a';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(154, 314); g.lineTo(146, 268); g.lineTo(172, 286);
        g.lineTo(192, 252); g.lineTo(212, 286); g.lineTo(238, 268);
        g.lineTo(230, 314); g.closePath();
        g.fill(); g.stroke();
      } else {
        const meta = getCardMeta(code);

        // Chunky Carved Wood Outer Card Frame + Golden Rim
        roundRectPath(g, 4, 4, 376, 568, 26);
        g.fillStyle = '#4d2b15';
        g.fill();
        g.lineWidth = 10;
        g.strokeStyle = '#eab852';
        g.stroke();

        // Bright Warm Cream-Parchment Card Face (super vivid & readable!)
        const pg = g.createLinearGradient(0, 20, 0, 556);
        pg.addColorStop(0, '#fff7e4');
        pg.addColorStop(0.55, '#f5e4be');
        pg.addColorStop(1, '#e6cb95');
        roundRectPath(g, 20, 20, 344, 536, 18);
        g.fillStyle = pg;
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = '#8c5a2b';
        g.stroke();

        // Inner accent frame
        roundRectPath(g, 32, 32, 320, 512, 14);
        g.strokeStyle = 'rgba(176, 124, 56, 0.42)';
        g.lineWidth = 3;
        g.stroke();

        // Draw chunky Q-version center character/emblem illustration!
        meta.draw(g, 192, 294);

        // Top-Left Oversized High-Contrast Suit + Rank Badge (ultra-readable on mobile!)
        roundRectPath(g, 22, 22, 166, 98, 18);
        g.fillStyle = meta.badgeBg;
        g.fill();
        g.lineWidth = 6.5;
        g.strokeStyle = meta.accent;
        g.stroke();
        g.fillStyle = meta.col;
        g.font = currentLang === 'en' && code !== 'K' && code !== 'Q' && code !== 'A'
          ? '900 48px Georgia, "PingFang SC", "Microsoft YaHei", serif'
          : '900 66px Georgia, "PingFang SC", "Microsoft YaHei", serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (currentLang === 'en') g.fillText(meta.pip, 105, 73, 146);
        else g.fillText(meta.pip, 105, 73);

        // Bottom Wooden Nameplate Ribbon (bold & crisp on small screens!)
        roundRectPath(g, 28, 466, 328, 72, 16);
        g.fillStyle = '#2d170b';
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = '#f2c25a';
        g.stroke();
        g.fillStyle = '#fff9e6';
        g.font = currentLang === 'en'
          ? '900 32px "PingFang SC", "Microsoft YaHei", sans-serif'
          : '900 38px "PingFang SC", "Microsoft YaHei", sans-serif';
        if (currentLang === 'en') g.fillText(meta.name, 192, 504, 304);
        else g.fillText(meta.name, 192, 504);

        // Corner Brass Rivets
        [[36, 544], [348, 544]].forEach(([rx, ry]) => {
          g.fillStyle = '#f5ca64';
          g.beginPath(); g.arc(rx, ry, 6.5, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#4a2610'; g.lineWidth = 2.5; g.stroke();
        });
      }

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, fog: false });
    }

    const cardFaceMaterials = {};
    ['K', 'Q', 'A', 'JOKER', 'DEVIL', 'CHAOS'].forEach((k) => { cardFaceMaterials[k] = buildStylizedCardMaterial(k, false); });
    const cardBackMat = buildStylizedCardMaterial('BACK', true);
    const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xdca84c, roughness: 0.36, metalness: 0.58 });

    // Shared bright golden glow border + checkmark badge for selected player hand cards!
    const selOverlayMat = (() => {
      const sc = document.createElement('canvas');
      sc.width = 256; sc.height = 384;
      const sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 384);
      // Outer bright golden glowing border
      sg.shadowColor = '#ffd452';
      sg.shadowBlur = 18;
      sg.lineWidth = 14;
      sg.strokeStyle = '#ffe078';
      roundRectPath(sg, 9, 9, 238, 366, 20);
      sg.stroke();
      sg.shadowBlur = 0;
      sg.lineWidth = 5;
      sg.strokeStyle = '#ffffff';
      roundRectPath(sg, 9, 9, 238, 366, 20);
      sg.stroke();
      // Top-center / bottom-right crisp green-gold checkmark pill
      sg.fillStyle = '#18a86b';
      sg.strokeStyle = '#ffe68c';
      sg.lineWidth = 6;
      sg.beginPath(); sg.arc(210, 336, 30, 0, Math.PI * 2); sg.fill(); sg.stroke();
      sg.strokeStyle = '#ffffff';
      sg.lineWidth = 8;
      sg.lineCap = 'round';
      sg.lineJoin = 'round';
      sg.beginPath();
      sg.moveTo(195, 336); sg.lineTo(206, 348); sg.lineTo(226, 324);
      sg.stroke();
      const sTex = new THREE.CanvasTexture(sc);
      sTex.encoding = THREE.sRGBEncoding;
      return new THREE.MeshBasicMaterial({ map: sTex, transparent: true, fog: false, depthWrite: false });
    })();

    function drawTruthSeal(canvas, code) {
      const sg = canvas.getContext('2d');
      sg.clearRect(0, 0, 128, 128);
      sg.beginPath(); sg.arc(64, 64, 54, 0, Math.PI * 2);
      const isDevil = code === 'DEVIL';
      const isChaos = code === 'CHAOS';
      sg.fillStyle = isDevil ? '#c41418' : (isChaos ? '#6c24bf' : '#128a5e');
      sg.fill();
      sg.lineWidth = 10;
      sg.strokeStyle = isDevil ? '#ffc266' : (isChaos ? '#e8b0ff' : '#85ffd4');
      sg.stroke();
      sg.fillStyle = '#ffffff'; sg.font = '900 68px "PingFang SC", "Microsoft YaHei", sans-serif';
      sg.textAlign = 'center'; sg.textBaseline = 'middle';
      const glyph = currentLang === 'en'
        ? (isDevil ? 'D' : (isChaos ? 'C' : 'T'))
        : (isDevil ? '魔' : (isChaos ? '混' : '真'));
      sg.fillText(glyph, 64, 68);
    }

    function createCardMesh(code, isTruth = false) {
      const geo = new THREE.BoxGeometry(0.32, 0.48, 0.009);
      const frontMat = cardFaceMaterials[code] || cardFaceMaterials.K;
      const mesh = new THREE.Mesh(geo, [cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, frontMat, cardBackMat]);
      mesh.castShadow = true;
      mesh.userData.cardCode = code;
      mesh.userData.isTruth = isTruth;
      if (isTruth || code === 'DEVIL' || code === 'CHAOS') {
        const sc = document.createElement('canvas');
        sc.width = 128; sc.height = 128;
        drawTruthSeal(sc, code);
        const sTex = new THREE.CanvasTexture(sc);
        sTex.encoding = THREE.sRGBEncoding;
        sTex.anisotropy = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
        const badge = new THREE.Mesh(
          new THREE.PlaneGeometry(0.106, 0.106),
          new THREE.MeshBasicMaterial({ map: sTex, transparent: true, fog: false })
        );
        badge.position.set(0.112, 0.192, 0.008);
        badge.userData.sealCode = code;
        badge.userData.sealCanvas = sc;
        badge.userData.sealTex = sTex;
        mesh.add(badge);
      }
      return mesh;
    }

    function setLang(lang) {
      const next = lang === 'en' ? 'en' : 'zh';
      if (next === currentLang) return;
      currentLang = next;
      ['K', 'Q', 'A', 'JOKER', 'DEVIL', 'CHAOS'].forEach((k) => {
        const oldMat = cardFaceMaterials[k];
        if (oldMat && oldMat.map) oldMat.map.dispose();
        if (oldMat) oldMat.dispose();
        cardFaceMaterials[k] = buildStylizedCardMaterial(k, false);
      });
      scene.traverse((obj) => {
        if (obj.isMesh && obj.userData && obj.userData.cardCode && Array.isArray(obj.material) && obj.material.length === 6) {
          obj.material[4] = cardFaceMaterials[obj.userData.cardCode] || cardFaceMaterials.K;
        }
        if (obj.userData && obj.userData.sealCanvas && obj.userData.sealTex) {
          drawTruthSeal(obj.userData.sealCanvas, obj.userData.sealCode);
          obj.userData.sealTex.needsUpdate = true;
        }
      });
    }

    /* ==================== Warm Cozy Stylized Tavern Lighting ==================== */
    scene.add(new THREE.HemisphereLight(0xffd29e, 0x160d09, 0.42));

    const frontFill = new THREE.DirectionalLight(0xffd599, 0.36);
    frontFill.position.set(-1.4, 2.8, 4.2);
    scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(0x4ad4a7, 0.58);
    rimLight.position.set(3.2, 2.8, -3.6);
    scene.add(rimLight);

    // Swinging Overhead Stylized Wrought-Iron & Brass Tavern Pendant Lamp
    const lampPivot = new THREE.Group();
    lampPivot.position.set(0, 4.35, -0.1);
    scene.add(lampPivot);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2526, metalness: 0.75, roughness: 0.42 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xebb952, metalness: 0.82, roughness: 0.28 });

    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.85, 8), ironMat);
    lampCord.position.y = -0.92;
    lampPivot.add(lampCord);
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.44, 0.26, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x302018, metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide })
    );
    lampShade.position.y = -1.90;
    lampPivot.add(lampShade);
    const lampRim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.020, 10, 24), brassMat);
    lampRim.rotation.x = Math.PI / 2;
    lampRim.position.y = -2.02;
    lampPivot.add(lampRim);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe8ae }));
    lampBulb.position.y = -1.96;
    lampPivot.add(lampBulb);
    const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmHaloTex, color: 0xffc872, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    lampHalo.position.y = -2.18;
    lampHalo.scale.set(2.8, 2.2, 1);
    lampPivot.add(lampHalo);

    const mainSpot = new THREE.SpotLight(0xffc268, 2.65, 15, Math.PI * 0.48, 0.78, 1.25);
    mainSpot.position.set(0, -1.98, 0);
    mainSpot.castShadow = true;
    mainSpot.shadow.mapSize.width = 1024;
    mainSpot.shadow.mapSize.height = 1024;
    mainSpot.shadow.bias = -0.0008;
    mainSpot.target.position.set(0, -4.35, 0);
    lampPivot.add(mainSpot);
    lampPivot.add(mainSpot.target);

    const candleLight = new THREE.PointLight(0xff9634, 2.05, 5.4, 1.55);
    candleLight.position.set(-1.16, 0.52, 0.14);
    scene.add(candleLight);

    const leftTorchLight = new THREE.PointLight(0xff8a2b, 2.35, 7.2, 1.45);
    leftTorchLight.position.set(-1.56, 1.98, -2.42);
    scene.add(leftTorchLight);

    const rightTorchLight = new THREE.PointLight(0xff8a2b, 2.35, 7.2, 1.45);
    rightTorchLight.position.set(1.56, 1.98, -2.42);
    scene.add(rightTorchLight);

    const focusLight = new THREE.PointLight(0xffc874, 1.25, 4.8, 1.5);
    focusLight.position.set(0, 1.25, -0.85);
    scene.add(focusLight);

    const revealLight = new THREE.PointLight(0x4ad4a7, 0, 4.4, 1.5);
    revealLight.position.set(0, 0.65, 0.12);
    scene.add(revealLight);

    const muzzleLight = new THREE.PointLight(0xffa43c, 0, 15, 1.3);
    scene.add(muzzleLight);

    /* ==================== REAL 3D KAYKIT MEDIEVAL TAVERN ROOM ==================== */
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    // Cobblestone floor grounding the tavern (y = -0.95)
    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 32),
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, roughness: 0.88, metalness: 0.04 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.95;
    floorMesh.receiveShadow = true;
    roomGroup.add(floorMesh);

    const torchFlames = [];
    function addFlameNode(parent, x, y, z, scale = 1.0) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      // Outer orange flame body
      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.052 * scale, 0.16 * scale, 8),
        new THREE.MeshBasicMaterial({ color: 0xff7b1c, fog: false })
      );
      outer.position.y = 0.05 * scale;
      grp.add(outer);
      // Bright yellow-white core flame
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.028 * scale, 0.10 * scale, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false })
      );
      inner.position.y = 0.03 * scale;
      grp.add(inner);
      parent.add(grp);

      const h = new THREE.Sprite(new THREE.SpriteMaterial({
        map: warmHaloTex, color: 0xff9b2f, transparent: true, opacity: 0.92,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false
      }));
      h.position.set(x, y + 0.06 * scale, z + 0.04);
      h.scale.set(0.68 * scale, 0.72 * scale, 1);
      parent.add(h);
      torchFlames.push({ mesh: grp, halo: h, baseScale: scale, phase: Math.random() * 6.28 });
    }

    // 1. Seamless 3D KayKit Stone-and-Timber Tavern Walls behind the 3 characters
    // Each wall segment is 4.0 units wide x 4.0 tall -> at scale 0.78, width = 3.12
    loadBundledGLB('wall_arched', (gltf) => {
      const centerWall = gltf.scene;
      centerWall.scale.setScalar(0.78);
      centerWall.position.set(0, -0.95, -3.28);
      roomGroup.add(centerWall);
    });

    loadBundledGLB('wall_shelves', (gltf) => {
      const leftWall = gltf.scene;
      leftWall.scale.setScalar(0.78);
      leftWall.position.set(-2.96, -0.95, -2.74);
      leftWall.rotation.y = 0.34;
      roomGroup.add(leftWall);

      const rightWall = leftWall.clone(true);
      rightWall.position.set(2.96, -0.95, -2.74);
      rightWall.rotation.y = -0.34;
      roomGroup.add(rightWall);
    });

    loadBundledGLB('wall_pillar', (gltf) => {
      [-1.56, 1.56].forEach((px) => {
        const p = gltf.scene.clone(true);
        p.scale.setScalar(0.78);
        p.position.set(px, -0.95, -3.14);
        roomGroup.add(p);
      });
    });

    // 2. Real 3D Hanging Crimson Tavern Banners flanking the center arch
    loadBundledGLB('banner_red', (gltf) => {
      [-1.56, 1.56].forEach((bx) => {
        const b = gltf.scene.clone(true);
        b.scale.setScalar(0.68);
        b.position.set(bx, 0.10, -2.96);
        roomGroup.add(b);
      });
    });

    // 3. Real 3D Wall-Mounted Flickering Tavern Torches!
    loadBundledGLB('torch_mounted', (gltf) => {
      [[-1.56, 1.56, -2.74], [1.56, 1.56, -2.74]].forEach(([tx, ty, tz]) => {
        const t = gltf.scene.clone(true);
        t.scale.setScalar(0.68);
        t.position.set(tx, ty, tz);
        roomGroup.add(t);
        addFlameNode(roomGroup, tx, ty + 0.34, tz + 0.25, 1.65);
      });
    });

    // 4. Real 3D Decorated Oak Barrels & Ale Kegs framing the tavern sides
    loadBundledGLB('barrel', (gltf) => {
      const bL = gltf.scene;
      bL.scale.setScalar(0.56);
      bL.position.set(-2.22, -0.95, -0.92);
      bL.rotation.y = 0.45;
      roomGroup.add(bL);

      const bR = bL.clone(true);
      bR.position.set(2.22, -0.95, -0.92);
      bR.rotation.y = -0.52;
      roomGroup.add(bR);
    });

    loadBundledGLB('keg', (gltf) => {
      const kL = gltf.scene;
      kL.scale.setScalar(0.45);
      kL.position.set(-2.40, -0.95, -2.02);
      kL.rotation.y = 0.56;
      roomGroup.add(kL);

      const kR = kL.clone(true);
      kR.position.set(2.40, -0.95, -2.02);
      kR.rotation.y = -0.56;
      roomGroup.add(kR);
    });

    /* ==================== Stylized Warm Oak Round Tavern Table & 3D KayKit Props ==================== */
    const tableGroup = new THREE.Group();
    scene.add(tableGroup);

    const tableDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.74, 1.78, 0.16, 48),
      [
        new THREE.MeshStandardMaterial({ color: 0x4b2b16, roughness: 0.62, metalness: 0.08 }),
        new THREE.MeshStandardMaterial({ map: tableArtTex, roughness: 0.72, metalness: 0.08 }),
        new THREE.MeshStandardMaterial({ color: 0x26150a, roughness: 0.9 })
      ]
    );
    tableDisc.position.y = -0.08;
    tableDisc.receiveShadow = true;
    tableGroup.add(tableDisc);

    // Chunky oak pedestal column beneath table
    const tablePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.56, 0.88, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b2010, roughness: 0.75 })
    );
    tablePedestal.position.y = -0.52;
    tableGroup.add(tablePedestal);

    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(1.40, 0.022, 10, 48), brassMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.010;
    tableGroup.add(brassRing);

    const woodLip = new THREE.Mesh(
      new THREE.TorusGeometry(1.74, 0.060, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0x5c351a, roughness: 0.52, metalness: 0.08 })
    );
    woodLip.rotation.x = Math.PI / 2;
    woodLip.position.y = -0.01;
    tableGroup.add(woodLip);

    // Real 3D KayKit Triple Candelabra on Left Side of Table
    const candleGroup = new THREE.Group();
    candleGroup.position.set(-1.16, 0.0, 0.12);
    tableGroup.add(candleGroup);
    loadBundledGLB('candle_triple', (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(0.46);
      candleGroup.add(m);
    });
    addFlameNode(candleGroup, 0.03, 0.41, 0.0, 0.72);
    addFlameNode(candleGroup, 0.11, 0.32, 0.03, 0.58);
    addFlameNode(candleGroup, -0.05, 0.33, 0.08, 0.56);

    // Real 3D KayKit Emerald Absinthe Potion Bottle & Rum Bottle on Right Side of Table
    const absintheGroup = new THREE.Group();
    absintheGroup.position.set(1.16, 0.0, 0.16);
    tableGroup.add(absintheGroup);
    let absintheMatRef = null;
    loadBundledGLB('bottle_green', (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(0.38);
      m.rotation.y = -0.5;
      m.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          o.material.emissive = new THREE.Color(0x12784e);
          o.material.emissiveIntensity = 0.32;
          absintheMatRef = o.material;
        }
      });
      absintheGroup.add(m);
    });
    loadBundledGLB('bottle_brown', (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(0.35);
      m.position.set(0.20, 0, -0.18);
      m.rotation.y = 0.4;
      absintheGroup.add(m);
    });

    // Real 3D KayKit Gold Coin Stacks on Table Rim
    loadBundledGLB('coin_stack', (gltf) => {
      const cL = gltf.scene;
      cL.scale.setScalar(0.24);
      cL.position.set(-0.92, 0.0, 0.36);
      tableGroup.add(cL);

      const cR = cL.clone(true);
      cR.scale.setScalar(0.22);
      cR.position.set(0.96, 0.0, 0.38);
      cR.rotation.y = 1.2;
      tableGroup.add(cR);
    });

    // Stylized Brass & Oak Target Card Stand (Left-Back, Clear of Player Hand)
    const targetEasel = new THREE.Group();
    targetEasel.position.set(-0.78, 0.01, -0.34);
    targetEasel.rotation.y = 0.28;
    tableGroup.add(targetEasel);
    const easelFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.036, 0.13),
      new THREE.MeshStandardMaterial({ color: 0x5c351a, roughness: 0.55 })
    );
    easelFoot.position.y = 0.018;
    targetEasel.add(easelFoot);
    const easelClip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.05), brassMat);
    easelClip.position.set(0, 0.042, 0.01);
    targetEasel.add(easelClip);
    let targetCardMesh = null;

    function setTargetCard(code) {
      if (targetCardMesh) targetEasel.remove(targetCardMesh);
      targetCardMesh = createCardMesh(code, false);
      targetCardMesh.scale.set(1.06, 1.06, 1);
      targetCardMesh.position.set(0, 0.28, -0.01);
      targetCardMesh.rotation.x = -0.18;
      targetEasel.add(targetCardMesh);
      targetCardMesh.userData.popT = 1.0;
    }

    /* ==================== 3 REAL RIGGED & ANIMATED 3D KAYKIT CHARACTERS ==================== */
    const SEAT_LAYOUT = {
      1: { pos: new THREE.Vector3(-1.50, -0.95, -1.26), rotY: 0.42, modelKey: 'rogue',    scale: 0.83, labelY: 2.38, accent: 0x45d18c },
      2: { pos: new THREE.Vector3(0.0,   -0.95, -1.78), rotY: 0.0,  modelKey: 'mage',     scale: 0.79, labelY: 2.70, accent: 0xb97dff },
      3: { pos: new THREE.Vector3(1.50,  -0.95, -1.26), rotY: -0.42, modelKey: 'skeleton', scale: 0.83, labelY: 2.38, accent: 0xff6e63 }
    };
    const HOLSTER_WEAPONS_RE = /^(Knife|1H_|2H_|Throwable|Spellbook)/i;

    const animalSeats = {};

    // Load shared chair template once, clone under each seated character
    const pendingChairTargets = [];
    let chairTemplate = null;
    loadBundledGLB('chair', (gltf) => {
      chairTemplate = gltf.scene;
      pendingChairTargets.forEach((fn) => fn(chairTemplate));
      pendingChairTargets.length = 0;
    });

    function attachChair(parent) {
      const place = (tpl) => {
        const ch = tpl.clone(true);
        ch.scale.setScalar(1.06);
        ch.position.set(0, 0, -0.14);
        parent.add(ch);
      };
      if (chairTemplate) place(chairTemplate);
      else pendingChairTargets.push(place);
    }

    function playSeatAnim(entry, animNames, once = false, clampEnd = false) {
      if (!entry || !entry.mixer || !entry.clips) return;
      const list = Array.isArray(animNames) ? animNames : [animNames];
      let targetClip = null;
      for (const n of list) {
        if (entry.clips[n]) { targetClip = entry.clips[n]; break; }
      }
      if (!targetClip) return;
      const nextAction = entry.mixer.clipAction(targetClip);
      if (entry.curAction === nextAction && !once) return;

      nextAction.reset();
      nextAction.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
      nextAction.clampWhenFinished = clampEnd || once;
      if (entry.curAction) entry.curAction.fadeOut(0.22);
      nextAction.fadeIn(0.22).play();
      entry.curAction = nextAction;

      if (once && !clampEnd) {
        if (entry.returnTimer) clearTimeout(entry.returnTimer);
        const durMs = Math.max(450, (targetClip.duration || 1.0) * 1000 - 160);
        entry.returnTimer = setTimeout(() => {
          if (entry.alive) playSeatAnim(entry, ['Sit_Chair_Idle', 'Idle'], false, false);
        }, durMs);
      }
    }

    function buildCharacterSeat(seatIdx, cfg) {
      const root = new THREE.Group();
      root.position.copy(cfg.pos);
      root.rotation.y = cfg.rotY;
      scene.add(root);

      // Real 3D wooden tavern chair beneath character
      attachChair(root);

      const actorPivot = new THREE.Group();
      actorPivot.position.set(0, 0.0, 0.04);
      root.add(actorPivot);

      // Warm backlit aura glow behind character (turns emerald when thinking, crimson when aimed at!)
      const auraSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: warmHaloTex, color: 0xffb354, transparent: true, opacity: 0.24,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      auraSprite.position.set(0, 1.56, -0.34);
      auraSprite.scale.set(1.75, 1.75, 1);
      root.add(auraSprite);

      // Physical 3D Q-Version Wax-Seal Card Fan right above the oak table edge (world y = 0.14 -> local y = 1.09)
      const handFan = new THREE.Group();
      handFan.position.set(0, 1.11, 0.56);
      root.add(handFan);

      // Glowing Muse Network Emerald Crystal Node on Table Edge
      const lantern = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.052, 0),
        new THREE.MeshStandardMaterial({ color: 0x4ad4a7, emissive: 0x269974, emissiveIntensity: 0.58, roughness: 0.22, metalness: 0.42 })
      );
      lantern.position.set(0.42, 1.03, 0.62);
      root.add(lantern);

      const labelAnchor = new THREE.Object3D();
      labelAnchor.position.set(0, cfg.labelY || 2.38, 0.06);
      actorPivot.add(labelAnchor);

      const aimAnchor = new THREE.Object3D();
      aimAnchor.position.set(0, 1.64, 0.18);
      actorPivot.add(aimAnchor);

      const entry = {
        seatIdx, root, actorPivot, auraSprite, handFan, lantern, labelAnchor, aimAnchor,
        mixer: null, clips: {}, curAction: null, returnTimer: null, modelRoot: null,
        alive: true, cardCount: 5, thinking: false, speaking: false, locked: false,
        slumpProgress: 0, leanTarget: 0, leanCur: 0, tremble: 0,
        turnYawTarget: 0, turnYawCur: 0
      };

      loadBundledGLB(cfg.modelKey, (gltf) => {
        const model = gltf.scene;
        // Holster combat weapons/staves/spellbooks so characters sit cleanly as unarmed tavern card gamblers!
        model.traverse((o) => {
          if (o.name && HOLSTER_WEAPONS_RE.test(o.name)) o.visible = false;
        });
        model.scale.setScalar(cfg.scale || 0.82);
        model.position.set(0, 0.28, -0.02);
        actorPivot.add(model);
        entry.modelRoot = model;

        if (gltf.animations && gltf.animations.length) {
          entry.mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => { entry.clips[clip.name] = clip; });
          playSeatAnim(entry, ['Sit_Chair_Idle', 'Idle'], false, false);
        }
      });

      updateOpponentCardsMesh(entry, 5);
      return entry;
    }

    function updateOpponentCardsMesh(seatObj, count) {
      seatObj.cardCount = count;
      while (seatObj.handFan.children.length) seatObj.handFan.remove(seatObj.handFan.children[0]);
      if (!seatObj.alive || count <= 0) return;
      const mid = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const c = new THREE.Mesh(
          new THREE.BoxGeometry(0.20, 0.30, 0.007),
          [cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, cardBackMat, cardBackMat]
        );
        c.position.set((i - mid) * 0.075, -Math.abs(i - mid) * 0.012, i * 0.005);
        c.rotation.z = -(i - mid) * 0.11;
        c.rotation.x = -0.22;
        seatObj.handFan.add(c);
      }
    }

    Object.entries(SEAT_LAYOUT).forEach(([k, cfg]) => {
      animalSeats[Number(k)] = buildCharacterSeat(Number(k), cfg);
    });

    /* ==================== STYLIZED CHUNKY BRASS & OAK 6-CHAMBER 3D REVOLVER ==================== */
    const gunRoot = new THREE.Group();
    scene.add(gunRoot);
    const gunPivot = new THREE.Group(); // Local +Z = barrel muzzle forward!
    gunRoot.add(gunPivot);

    const bluedSteelMat = new THREE.MeshStandardMaterial({ color: 0x394659, metalness: 0.85, roughness: 0.24 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x222936, metalness: 0.82, roughness: 0.32 });
    const boreMat = new THREE.MeshBasicMaterial({ color: 0x050508 });
    const walnutMat = new THREE.MeshStandardMaterial({ map: walnutGripTex, metalness: 0.05, roughness: 0.52 });
    const engravedBrassMat = new THREE.MeshStandardMaterial({ color: 0xf0be54, metalness: 0.86, roughness: 0.24 });

    // Chunky stylized octagonal-feel heavy barrel with golden muzzle crown
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.066, 0.80, 12), bluedSteelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.16, 0.53);
    barrel.castShadow = true;
    gunPivot.add(barrel);

    const muzzleBand = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.013, 10, 18), engravedBrassMat);
    muzzleBand.position.set(0, 0.16, 0.90);
    gunPivot.add(muzzleBand);
    const breechBand = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 10, 18), engravedBrassMat);
    breechBand.position.set(0, 0.16, 0.22);
    gunPivot.add(breechBand);

    const muzzleBore = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), boreMat);
    muzzleBore.position.set(0, 0.16, 0.932);
    gunPivot.add(muzzleBore);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.058, 0.094), engravedBrassMat);
    frontSight.position.set(0, 0.224, 0.84);
    frontSight.rotation.x = -0.22;
    gunPivot.add(frontSight);

    const ejectorTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.58, 12), darkSteelMat);
    ejectorTube.rotation.x = Math.PI / 2;
    ejectorTube.position.set(0, 0.088, 0.42);
    gunPivot.add(ejectorTube);

    const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.026, 0.76), darkSteelMat);
    topRib.position.set(0, 0.214, 0.51);
    gunPivot.add(topRib);

    // Frame, Top Strap, Recoil Shield & Brass Trigger Guard
    const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.45), darkSteelMat);
    lowerFrame.position.set(0, 0.015, 0.0);
    gunPivot.add(lowerFrame);
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.42), bluedSteelMat);
    topStrap.position.set(0, 0.24, -0.01);
    gunPivot.add(topStrap);
    const frontYoke = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.18, 0.068), bluedSteelMat);
    frontYoke.position.set(0, 0.118, 0.175);
    gunPivot.add(frontYoke);
    const recoilShield = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.076, 20), engravedBrassMat);
    recoilShield.rotation.x = Math.PI / 2;
    recoilShield.position.set(0, 0.11, -0.19);
    gunPivot.add(recoilShield);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.015, 10, 20, Math.PI * 1.15), engravedBrassMat);
    guard.rotation.y = Math.PI / 2;
    guard.rotation.z = -Math.PI * 0.98;
    guard.position.set(0, -0.062, -0.03);
    gunPivot.add(guard);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.084, 0.028), engravedBrassMat);
    trigger.position.set(0, -0.062, -0.04);
    trigger.rotation.x = 0.35;
    gunPivot.add(trigger);

    // Chunky Warm Chestnut Pistol Grip
    const gripShape = new THREE.Shape();
    gripShape.moveTo(-0.16, 0.06);
    gripShape.quadraticCurveTo(-0.26, -0.08, -0.35, -0.38);
    gripShape.quadraticCurveTo(-0.37, -0.45, -0.28, -0.47);
    gripShape.lineTo(-0.14, -0.44);
    gripShape.quadraticCurveTo(-0.10, -0.22, -0.04, -0.04);
    gripShape.closePath();
    const gripGeo = new THREE.ExtrudeGeometry(gripShape, { depth: 0.112, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.018, bevelThickness: 0.02 });
    gripGeo.translate(0, 0, -0.056);
    gripGeo.rotateY(Math.PI / 2);
    const gripMesh = new THREE.Mesh(gripGeo, walnutMat);
    gripMesh.position.set(0, -0.02, -0.08);
    gunPivot.add(gripMesh);

    const gripMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.165, 12), engravedBrassMat);
    gripMedallion.rotation.z = Math.PI / 2;
    gripMedallion.position.set(0, -0.24, -0.29);
    gunPivot.add(gripMedallion);

    // Rotating 6-Chamber Fluted Cylinder
    const cylinderGroup = new THREE.Group();
    cylinderGroup.position.set(0, 0.11, -0.008);
    gunPivot.add(cylinderGroup);
    const cylBody = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.272, 24), bluedSteelMat);
    cylBody.rotation.x = Math.PI / 2;
    cylinderGroup.add(cylBody);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const cx = Math.cos(ang) * 0.078, cy = Math.sin(ang) * 0.078;
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.033, 12), boreMat);
      bore.position.set(cx, cy, 0.138);
      cylinderGroup.add(bore);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.020, 12), engravedBrassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, cy, -0.139);
      cylinderGroup.add(rim);
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.20, 8), darkSteelMat);
      flute.rotation.x = Math.PI / 2;
      flute.position.set(Math.cos(ang + Math.PI / 6) * 0.125, Math.sin(ang + Math.PI / 6) * 0.125, 0);
      cylinderGroup.add(flute);
    }

    // Articulated Hammer
    const hammerGroup = new THREE.Group();
    hammerGroup.position.set(0, 0.15, -0.22);
    gunPivot.add(hammerGroup);
    const hammerArm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.118, 0.056), bluedSteelMat);
    hammerArm.position.set(0, 0.05, -0.02);
    hammerArm.rotation.x = -0.35;
    hammerGroup.add(hammerArm);
    const hammerSpur = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.082), engravedBrassMat);
    hammerSpur.position.set(0, 0.118, -0.07);
    hammerSpur.rotation.x = 0.45;
    hammerGroup.add(hammerSpur);

    const muzzleSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flashTex, color: 0xffd27a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    muzzleSprite.position.set(0, 0.16, 0.98);
    muzzleSprite.scale.set(0.01, 0.01, 1);
    gunPivot.add(muzzleSprite);

    const muzzleTipNode = new THREE.Object3D();
    muzzleTipNode.position.set(0, 0.16, 0.95);
    gunPivot.add(muzzleTipNode);

    /* ==================== First-Person Stylized 3D Hand Cards & Table Pile ==================== */
    const playerHandGroup = new THREE.Group();
    camera.add(playerHandGroup);
    scene.add(camera);

    const tablePileGroup = new THREE.Group();
    tablePileGroup.position.set(0.02, 0.014, 0.06);
    scene.add(tablePileGroup);

    let playerCardMeshes = [];
    let selectedSet = new Set();
    let hoveredCardIdx = -1;
    let handInteractable = true;

    /* ==================== Responsive Viewport Profile (Mobile Landscape / Portrait / Desktop) ==================== */
    function getLayoutProfile() {
      const w = containerEl.clientWidth || window.innerWidth || 1280;
      const h = containerEl.clientHeight || window.innerHeight || 720;
      const aspect = w / Math.max(1, h);
      if (w > h && h <= 560) {
        // Mobile Landscape (both native landscape & CSS auto-rotated 90deg stage):
        // Large, crystal-clear hand cards at bottom-center while keeping all 3 characters unobstructed!
        return {
          mode: 'mobile-landscape',
          fov: aspect > 2.05 ? 43 : 45,
          camPos: [0, 1.50, 3.22],
          camLook: [0, 0.64, -0.84],
          cardScale: 0.56,
          cardStepX: 0.196,
          cardBaseY: -0.285,
          cardBaseZ: -1.36,
          cardArch: 0.005,
          cardRotZ: 0.026
        };
      }
      if (w < h) {
        // Mobile Portrait fallback (if user manually toggles back to portrait)
        return {
          mode: 'mobile-portrait',
          fov: 58,
          camPos: [0, 1.72, 3.88],
          camLook: [0, 0.52, -0.86],
          cardScale: 0.45,
          cardStepX: 0.132,
          cardBaseY: -0.34,
          cardBaseZ: -1.30,
          cardArch: 0.007,
          cardRotZ: 0.036
        };
      }
      // Desktop / Tablet Landscape
      return {
        mode: 'desktop',
        fov: 44,
        camPos: [0, 1.56, 3.16],
        camLook: [0, 0.56, -0.84],
        cardScale: 0.43,
        cardStepX: 0.146,
        cardBaseY: -0.275,
        cardBaseZ: -1.46,
        cardArch: 0.007,
        cardRotZ: 0.052
      };
    }

    let layoutProfile = getLayoutProfile();
    camera.fov = layoutProfile.fov;
    camera.updateProjectionMatrix();

    function relayoutPlayerHand(immediate = false) {
      const n = playerCardMeshes.length;
      if (!n) return;
      const mid = (n - 1) / 2;
      const p = layoutProfile;
      playerCardMeshes.forEach((mesh, idx) => {
        const offset = idx - mid;
        const baseX = offset * p.cardStepX;
        const baseY = p.cardBaseY - Math.abs(offset) * Math.abs(offset) * p.cardArch;
        const baseZ = p.cardBaseZ + idx * 0.007;
        const baseRotZ = -offset * p.cardRotZ;
        mesh.scale.set(p.cardScale, p.cardScale, 1);
        mesh.userData.baseX = baseX;
        mesh.userData.baseY = baseY;
        mesh.userData.baseZ = baseZ;
        mesh.userData.baseRotZ = baseRotZ;
        mesh.position.x = baseX;
        mesh.rotation.z = baseRotZ;
        if (immediate) {
          mesh.position.set(baseX, baseY - 0.28, baseZ);
          mesh.rotation.set(-0.09, 0, baseRotZ);
        }
      });
    }

    function setPlayerHand(cards, targetCard, selSet) {
      selectedSet = new Set(selSet || []);
      while (playerHandGroup.children.length) playerHandGroup.remove(playerHandGroup.children[0]);
      playerCardMeshes = [];
      const n = cards.length;
      if (!n) return;
      cards.forEach((code, idx) => {
        const isTruth = code === targetCard || code === 'JOKER' || code === 'DEVIL' || code === 'CHAOS';
        const mesh = createCardMesh(code, isTruth);
        mesh.userData.handIdx = idx;
        const selOverlay = new THREE.Mesh(new THREE.PlaneGeometry(0.344, 0.504), selOverlayMat);
        selOverlay.position.set(0, 0, 0.011);
        selOverlay.visible = selectedSet.has(idx);
        mesh.add(selOverlay);
        mesh.userData.selOverlay = selOverlay;
        playerHandGroup.add(mesh);
        playerCardMeshes.push(mesh);
      });
      relayoutPlayerHand(true);
    }

    function syncSelection(selSet) { selectedSet = new Set(selSet || []); }

    /* ==================== Flying 3D Cards, Flips, Smoke & Sparks ==================== */
    const flyingCards = [];
    const pileMeshes = [];
    const activeFlips = [];
    const settlingCards = [];
    const smokeParticles = [];
    const wireOrbs = [];

    function clearTablePile() {
      while (tablePileGroup.children.length) tablePileGroup.remove(tablePileGroup.children[0]);
      pileMeshes.length = 0;
      activeFlips.length = 0;
      settlingCards.length = 0;
    }

    function spawnSmoke(worldPos, count = 10, speed = 0.42, size = 0.32, tint = 0xd6cfc4) {
      for (let i = 0; i < count; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: smokeTex, color: tint, transparent: true, opacity: 0.42, depthWrite: false
        }));
        sp.position.copy(worldPos).add(new THREE.Vector3((Math.random()-0.5)*0.12, (Math.random()-0.5)*0.12, (Math.random()-0.5)*0.12));
        sp.scale.set(size * 0.55, size * 0.55, 1);
        scene.add(sp);
        smokeParticles.push({
          sprite: sp,
          vel: new THREE.Vector3((Math.random()-0.5)*speed, 0.25 + Math.random()*speed*0.9, (Math.random()-0.5)*speed),
          grow: 0.42 + Math.random()*0.35, life: 1.0, decay: 0.45 + Math.random()*0.35
        });
      }
    }

    function spawnSparks(worldPos, count = 18, color = 0xffcb5c) {
      for (let i = 0; i < count; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: sparkTex, color, transparent: true, opacity: 1.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sp.position.copy(worldPos);
        sp.scale.set(0.085, 0.085, 1);
        scene.add(sp);
        smokeParticles.push({
          sprite: sp,
          vel: new THREE.Vector3((Math.random()-0.5)*3.2, 0.8 + Math.random()*2.4, (Math.random()-0.5)*3.2),
          grow: -0.06, life: 1.0, decay: 1.7 + Math.random()*1.1, gravity: -6.2
        });
      }
    }

    function tossCards3D(fromSeatIdx, codes, onDone) {
      return new Promise((resolve) => {
        clearTablePile();
        const startBase = new THREE.Vector3(0, 0.55, 1.45);
        if (fromSeatIdx > 0 && animalSeats[fromSeatIdx]) {
          const seat = animalSeats[fromSeatIdx];
          seat.handFan.getWorldPosition(startBase);
          playSeatAnim(seat, ['Throw', 'Interact'], true, false);
        }
        const n = codes.length;
        if (!n) {
          if (onDone) onDone();
          resolve();
          return;
        }
        const mid = (n - 1) / 2;
        let landed = 0;
        codes.forEach((code, i) => {
          const card = createCardMesh(code, false);
          card.scale.set(0.84, 0.84, 1);
          card.position.copy(startBase);
          card.rotation.set(Math.PI / 2, 0, (Math.random() - 0.5) * 0.4);
          scene.add(card);
          const endLocal = new THREE.Vector3((i - mid) * 0.26, 0.018 + i * 0.008, (Math.random() - 0.5) * 0.04);
          const endWorld = endLocal.clone().add(tablePileGroup.position);
          const endRotZ = (i - mid) * 0.13 + (Math.random() - 0.5) * 0.09;
          flyingCards.push({
            mesh: card, start: startBase.clone(), end: endWorld,
            t: -i * 0.09, dur: 0.25, spinZ: (Math.random() > 0.5 ? 1 : -1) * Math.PI * 1.2,
            endRotZ,
            onLand: () => {
              scene.remove(card);
              card.position.copy(endLocal);
              card.rotation.set(Math.PI / 2, 0, endRotZ);
              tablePileGroup.add(card);
              pileMeshes.push(card);
              spawnSmoke(endWorld, 3, 0.24, 0.22, 0xe8d9be);
              landed++;
              if (landed === n) {
                if (onDone) onDone();
                resolve();
              }
            }
          });
        });
      });
    }

    function slamTable3D(challengerIdx) {
      camState.trauma = Math.max(camState.trauma, 0.28);
      lampPhys.velX += (Math.random() - 0.5) * 0.75;
      lampPhys.velZ += challengerIdx === 1 ? -0.9 : (challengerIdx === 3 ? 0.9 : 0.65);
      if (challengerIdx > 0 && animalSeats[challengerIdx] && animalSeats[challengerIdx].alive) {
        playSeatAnim(animalSeats[challengerIdx], ['Taunt', 'Interact'], true, false);
        animalSeats[challengerIdx].leanTarget = 0.24;
      }
      setCameraMode('inspectPile');
    }

    function settleRevealedPile() {
      if (!pileMeshes.length) return;
      activeFlips.length = 0;
      settlingCards.length = 0;
      const total = pileMeshes.length;
      const mid = (total - 1) / 2;
      pileMeshes.forEach((mesh, i) => {
        if (mesh.userData.revealHalo) {
          mesh.remove(mesh.userData.revealHalo);
          mesh.userData.revealHalo = null;
        }
        settlingCards.push({
          mesh,
          t: 0,
          dur: 0.36,
          startPos: mesh.position.clone(),
          endPos: new THREE.Vector3((i - mid) * 0.28, 0.02 + i * 0.008, (Math.random() - 0.5) * 0.03),
          startRot: new THREE.Vector3(mesh.rotation.x, mesh.rotation.y, mesh.rotation.z),
          endRot: new THREE.Vector3(-Math.PI / 2, 0, (i - mid) * 0.11),
          startScale: mesh.scale.x,
          endScale: 0.86
        });
      });
    }

    function revealPileCards3D(targetCard, onEachReveal, onAllDone, onLiftStart) {
      return new Promise((resolve) => {
        setCameraMode('inspectPile');
        settlingCards.length = 0;
        activeFlips.length = 0;
        if (!pileMeshes.length) {
          if (onAllDone) onAllDone();
          resolve();
          return;
        }
        const total = pileMeshes.length;
        const mid = (total - 1) / 2;
        const isPortrait = layoutProfile.mode === 'mobile-portrait';
        const spreadX = total === 1 ? 0 : (isPortrait ? (total === 2 ? 0.36 : 0.28) : (total === 2 ? 0.52 : 0.45));
        const displayScale = isPortrait ? (total === 3 ? 0.90 : 1.04) : (total === 3 ? 1.16 : 1.26);
        let flipped = 0;

        pileMeshes.forEach((mesh, i) => {
          mesh.rotation.order = 'XYZ';
          const code = mesh.userData.cardCode;
          const isTruth = code === targetCard || code === 'JOKER' || code === 'DEVIL' || code === 'CHAOS';
          const targetPos = new THREE.Vector3((i - mid) * spreadX, isPortrait ? 0.50 : 0.46, 0.12);

          // Backlit halo sprite behind each hovered card (glows warm gold during suspense, explodes into verdict color on flip!)
          if (mesh.userData.revealHalo) mesh.remove(mesh.userData.revealHalo);
          const halo = new THREE.Sprite(new THREE.SpriteMaterial({
            map: warmHaloTex, color: 0xffc864, transparent: true, opacity: 0.0,
            blending: THREE.AdditiveBlending, depthWrite: false, fog: false
          }));
          halo.position.set(0, 0, -0.04);
          halo.scale.set(0.68, 0.86, 1);
          mesh.add(halo);
          mesh.userData.revealHalo = halo;

          activeFlips.push({
            mesh,
            halo,
            idx: i,
            delay: i * 0.56,
            elapsed: 0,
            liftDur: 0.36,
            suspenseDur: 0.32,
            flipDur: 0.50,
            startPos: mesh.position.clone(),
            targetPos,
            startRotX: mesh.rotation.x,
            startRotY: mesh.rotation.y,
            startRotZ: mesh.rotation.z,
            startScale: mesh.scale.x,
            displayScale,
            isTruth,
            code,
            lifted: false,
            signaled: false,
            done: false,
            onLift: () => { if (onLiftStart) onLiftStart(i, total); },
            onReveal: () => { if (onEachReveal) onEachReveal(i, code, isTruth); },
            onDone: () => {
              flipped++;
              if (flipped === total) {
                setTimeout(() => {
                  if (onAllDone) onAllDone();
                  resolve();
                }, 920);
              }
            }
          });
        });
      });
    }

    /* ==================== Muse Network 3D Emerald Telegraph Orbs ==================== */
    let activeTelegraphSeat = null;
    let telegraphOrbTimer = 0;

    function setTelegraphSeat(seatIdx) {
      activeTelegraphSeat = seatIdx;
      Object.values(animalSeats).forEach((s) => {
        s.thinking = (s.seatIdx === seatIdx);
        if (s.thinking && s.alive) {
          playSeatAnim(s, ['Interact', 'Sit_Chair_Idle'], false, false);
        } else if (s.alive && !s.speaking) {
          playSeatAnim(s, ['Sit_Chair_Idle', 'Idle'], false, false);
        }
      });
    }

    function sendWhisperOrb3D(seatIdx) {
      if (!animalSeats[seatIdx]) return;
      const start = new THREE.Vector3(0, 0.30, 1.35);
      const end = new THREE.Vector3();
      animalSeats[seatIdx].lantern.getWorldPosition(end);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: sparkTex, color: 0x4ad4a7, transparent: true, opacity: 0.95,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sp.position.copy(start);
        sp.scale.set(0.16, 0.16, 1);
        scene.add(sp);
        wireOrbs.push({ sprite: sp, start: start.clone(), end: end.clone(), t: -i * 0.08, dur: 0.62 });
      }
      playSeatAnim(animalSeats[seatIdx], ['Interact', 'Taunt'], true, false);
    }

    /* ==================== Camera & Revolver Kinematics ==================== */
    const camState = {
      mode: 'table',
      pos: new THREE.Vector3(...layoutProfile.camPos),
      targetPos: new THREE.Vector3(...layoutProfile.camPos),
      look: new THREE.Vector3(...layoutProfile.camLook),
      targetLook: new THREE.Vector3(...layoutProfile.camLook),
      roll: 0,
      targetRoll: 0,
      deathFall: null,
      mouseX: 0, mouseY: 0, trauma: 0
    };

    const gunState = {
      mode: 'rest',
      pos: new THREE.Vector3(0.54, 0.09, 0.08),
      targetPos: new THREE.Vector3(0.54, 0.09, 0.08),
      quat: new THREE.Quaternion(),
      targetQuat: new THREE.Quaternion(),
      cylAngle: 0, cylVel: 0,
      hammerAngle: 0, targetHammer: 0,
      recoilPitch: 0, recoilBack: 0, flashLife: 0
    };

    const lampPhys = { angleX: 0, angleZ: 0.025, velX: 0, velZ: 0 };

    const _m4 = new THREE.Matrix4();
    const _up = new THREE.Vector3(0, 1, 0);
    function quatPointingFromTo(fromPos, toPos) {
      const away = fromPos.clone().multiplyScalar(2).sub(toPos);
      _m4.lookAt(fromPos, away, _up);
      return new THREE.Quaternion().setFromRotationMatrix(_m4);
    }

    function setGunRest() {
      gunState.mode = 'rest';
      gunState.targetPos.set(0.54, 0.09, 0.08);
      gunState.targetQuat.setFromEuler(new THREE.Euler(0, -0.56, Math.PI / 2, 'YXZ'));
      gunState.targetHammer = 0;
      Object.values(animalSeats).forEach((s) => { s.locked = false; });
    }
    setGunRest();
    gunState.quat.copy(gunState.targetQuat);

    function aimGunAtSeat(seatIdx, showdown = false) {
      if (showdown) settleRevealedPile();
      Object.values(animalSeats).forEach((s) => { s.locked = (s.seatIdx === seatIdx); });
      if (seatIdx === 0 && showdown) {
        gunState.mode = 'showdownSelf';
        setCameraMode('showdownSelf');
        gunState.targetPos.set(0.24, 1.12, 0.96);
        gunState.targetQuat.copy(quatPointingFromTo(gunState.targetPos, new THREE.Vector3(-0.08, 1.38, 3.05)));
        return;
      }
      if (seatIdx > 0 && animalSeats[seatIdx]) {
        const s = animalSeats[seatIdx];
        const sp = s.root.position;
        const aimW = new THREE.Vector3();
        s.aimAnchor.getWorldPosition(aimW);
        focusLight.position.set(sp.x * 0.72, 1.35, sp.z + 0.78);
        focusLight.color.setHex(showdown ? 0xff5a4a : 0xffcc70);
        focusLight.intensity = showdown ? 2.6 : 1.55;

        if (showdown) {
          gunState.mode = 'showdownSeat';
          setCameraMode('showdownSeat', seatIdx);
          const dirToCam = new THREE.Vector3(sp.x * 0.15, 0.58, 1.15).sub(aimW).normalize();
          gunState.targetPos.copy(aimW).addScaledVector(dirToCam, 1.38);
          gunState.targetPos.y = 0.58;
          gunState.targetQuat.copy(quatPointingFromTo(gunState.targetPos, aimW));
          s.tremble = 1.0;
          playSeatAnim(s, ['Hit_A', 'Interact'], true, false);
        } else {
          gunState.mode = 'aimSeat';
          gunState.targetPos.set(0.36, 0.32, 0.04);
          gunState.targetQuat.copy(quatPointingFromTo(gunState.targetPos, aimW));
          playSeatAnim(s, ['Taunt', 'Interact'], true, false);
        }
        focusSpeakers(seatIdx);
        return;
      }
      setGunRest();
    }

    function setCameraMode(mode, focusSeatIdx = 2) {
      camState.mode = mode;
      handInteractable = (mode === 'table');
      if (mode !== 'playerDead') {
        camState.deathFall = null;
        camState.targetRoll = 0;
      }
      if (mode === 'table') {
        camState.targetPos.set(...layoutProfile.camPos);
        camState.targetLook.set(...layoutProfile.camLook);
        focusLight.color.setHex(0xffc874);
        focusLight.intensity = 1.25;
        Object.values(animalSeats).forEach((s) => { s.tremble = 0; });
      } else if (mode === 'chaosPick') {
        settleRevealedPile();
        camState.targetPos.set(...layoutProfile.camPos);
        camState.targetLook.set(...layoutProfile.camLook);
        focusLight.color.setHex(0xc46eff);
        focusLight.intensity = 2.2;
      } else if (mode === 'inspectPile') {
        const isPortrait = layoutProfile.mode === 'mobile-portrait';
        camState.targetPos.set(0.02, isPortrait ? 1.12 : 0.96, isPortrait ? 1.66 : 1.38);
        camState.targetLook.set(0.02, 0.45, 0.08);
        focusLight.position.set(0.02, 1.35, 0.55);
        focusLight.color.setHex(0xffd27a);
        focusLight.intensity = 2.3;
      } else if (mode === 'showdownSelf') {
        camState.targetPos.set(0, 1.44, 2.95);
        camState.targetLook.set(0.04, 1.04, 0.2);
      } else if (mode === 'showdownSeat' && animalSeats[focusSeatIdx]) {
        const sp = animalSeats[focusSeatIdx].root.position;
        const aimW = new THREE.Vector3();
        animalSeats[focusSeatIdx].aimAnchor.getWorldPosition(aimW);
        camState.targetPos.set(sp.x * 0.22, 1.26, 2.18);
        camState.targetLook.copy(aimW).lerp(new THREE.Vector3(0, 0.52, 0), 0.18);
      }
    }

    function focusSpeakers(seatIdx) {
      Object.values(animalSeats).forEach((s) => {
        if (!s.alive) return;
        s.speaking = (s.seatIdx === seatIdx);
        s.leanTarget = s.speaking ? 0.12 : 0;
        s.turnYawTarget = s.speaking ? 0 : (seatIdx === 1 ? 0.20 : (seatIdx === 3 ? -0.20 : 0));
      });
      if (seatIdx > 0 && animalSeats[seatIdx]) {
        const sp = animalSeats[seatIdx].root.position;
        focusLight.position.set(sp.x * 0.72, 1.38, sp.z + 0.78);
      }
    }

    function playSeatEmote3D(seatIdx, emote = 'calm') {
      const s = animalSeats[seatIdx];
      if (!s || !s.alive) return;
      const e = String(emote || 'calm').toLowerCase();
      s.tremble = 0;
      if (e === 'taunt' || e === 'bluff_devil') {
        s.leanTarget = 0.24;
        playSeatAnim(s, ['Taunt', 'Cheer', 'Interact'], true, false);
        if (e === 'bluff_devil') {
          const wp = new THREE.Vector3();
          s.lantern.getWorldPosition(wp);
          spawnSparks(wp, 10, 0xff5a36);
        }
      } else if (e === 'laugh') {
        s.leanTarget = 0.16;
        playSeatAnim(s, ['Cheer', 'Taunt'], true, false);
      } else if (e === 'nervous' || e === 'flinch') {
        s.leanTarget = -0.06;
        s.tremble = e === 'flinch' ? 0.85 : 0.42;
        s.turnYawTarget = seatIdx === 1 ? -0.22 : 0.22;
        playSeatAnim(s, e === 'flinch' ? ['Hit_A', 'Interact'] : ['Interact'], true, false);
        setTimeout(() => { if (s.alive && !s.locked) { s.tremble = 0; s.turnYawTarget = 0; } }, 1600);
      } else if (e === 'stare' || e === 'smirk') {
        s.leanTarget = 0.20;
        s.turnYawTarget = 0;
        playSeatAnim(s, ['Interact', 'Taunt'], true, false);
      } else {
        s.leanTarget = 0.08;
      }
    }

    function spinAndCockGun() {
      gunState.cylVel = 28;
      gunState.targetHammer = -0.82;
    }

    function fireGun3D(loserIdx, isBullet) {
      gunState.targetHammer = 0;
      gunState.hammerAngle = 0.08;
      const mw = new THREE.Vector3();
      muzzleTipNode.getWorldPosition(mw);

      if (isBullet) {
        gunState.recoilPitch = 0.62;
        gunState.recoilBack = 0.28;
        gunState.flashLife = 1.0;
        camState.trauma = 1.0;
        lampPhys.velX += (Math.random() - 0.5) * 1.5;
        lampPhys.velZ += (loserIdx === 1 ? -1.4 : (loserIdx === 3 ? 1.4 : 1.1));
        spawnSparks(mw, 28, 0xffc04d);
        spawnSmoke(mw, 16, 0.7, 0.42, 0xd4cbc0);

        if (loserIdx === 0) {
          // First-Person Death Collapse: violent head snap-back -> sideways slump onto the oak table -> low-angle gaze up at surviving rivals!
          gunState.recoilPitch = 0.78;
          gunState.recoilBack = 0.34;
          gunState.flashLife = 1.25;
          spawnSparks(mw, 36, 0xff5a38);
          spawnSmoke(mw, 22, 0.85, 0.48, 0xc9b9ad);
          camState.mode = 'playerDead';
          handInteractable = false;
          camState.deathFall = {
            elapsed: 0,
            thudPlayed: false,
            dir: Math.random() < 0.5 ? 1 : -1,
            startPos: camState.pos.clone(),
            startLook: camState.look.clone()
          };
          Object.values(animalSeats).forEach((s) => {
            if (s.alive) playSeatAnim(s, ['Cheer', 'Taunt'], true, false);
          });
          // Drop the smoking 3D revolver limp onto the oak tabletop as the player collapses!
          setTimeout(() => {
            if (camState.mode === 'playerDead') {
              gunState.mode = 'rest';
              gunState.targetPos.set(0.32, 0.085, 0.44);
              gunState.targetQuat.setFromEuler(new THREE.Euler(0.05, -0.92, Math.PI / 2, 'YXZ'));
              spawnSmoke(new THREE.Vector3(0.32, 0.14, 0.44), 10, 0.28, 0.34, 0xd8cfc4);
            }
          }, 260);
        } else if (loserIdx > 0 && animalSeats[loserIdx]) {
          const victim = animalSeats[loserIdx];
          victim.alive = false;
          victim.tremble = 0;
          updateOpponentCardsMesh(victim, 0);
          playSeatAnim(victim, ['Death_C_Skeletons', 'Death_A'], true, true);
          const hitPos = new THREE.Vector3();
          victim.aimAnchor.getWorldPosition(hitPos);
          spawnSparks(hitPos, 24, 0xff4238);
          spawnSmoke(hitPos, 14, 0.48, 0.44, 0x5c1916);
        }
      } else {
        gunState.recoilPitch = 0.09;
        camState.trauma = 0.16;
        spawnSparks(mw, 6, 0x4ad4a7);
        if (loserIdx > 0 && animalSeats[loserIdx]) {
          animalSeats[loserIdx].tremble = 0;
          playSeatAnim(animalSeats[loserIdx], ['Cheer', 'Taunt'], true, false);
        }
      }
    }

    function flashAbsinthe3D() {
      if (absintheMatRef) absintheMatRef.emissiveIntensity = 3.2;
      const wp = new THREE.Vector3();
      absintheGroup.getWorldPosition(wp); wp.y += 0.26;
      spawnSparks(wp, 22, 0x4ad4a7);
      revealLight.position.copy(wp);
      revealLight.color.setHex(0x4ad4a7);
      revealLight.intensity = 4.2;
      setTimeout(() => { if (absintheMatRef) absintheMatRef.emissiveIntensity = 0.32; }, 1100);
    }

    function resetTableState(seatsData) {
      clearTablePile();
      setGunRest();
      camState.deathFall = null;
      camState.roll = 0;
      camState.targetRoll = 0;
      camera.up.set(0, 1, 0);
      setCameraMode('table');
      activeTelegraphSeat = null;
      seatsData.forEach((sd) => {
        if (sd.idx > 0 && animalSeats[sd.idx]) {
          const a = animalSeats[sd.idx];
          const isOff = Boolean(sd.seatOff);
          a.alive = sd.alive && !isOff;
          a.slumpProgress = (sd.alive || isOff) ? 0 : 1;
          a.tremble = 0;
          a.locked = false;
          if (a.actorPivot) a.actorPivot.visible = !isOff;
          if (a.auraSprite) a.auraSprite.visible = !isOff;
          if (a.handFan) a.handFan.visible = !isOff;
          if (a.lantern) a.lantern.visible = !isOff;
          if (isOff) {
            updateOpponentCardsMesh(a, 0);
          } else if (sd.alive) {
            playSeatAnim(a, ['Sit_Chair_Idle', 'Idle'], false, false);
            updateOpponentCardsMesh(a, sd.hand ? sd.hand.length : 0);
          } else {
            playSeatAnim(a, ['Death_A_Pose', 'Death_A'], true, true);
            updateOpponentCardsMesh(a, 0);
          }
        }
      });
    }

    /* ==================== Direct Touch/Mouse Gestures (Tap, Horizontal Slide Multi-Select, Lift-to-Select, Flick-Group-to-Play!) ==================== */
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const dragState = {
      active: false,
      pointerId: null,
      cardIdx: -1,
      isStartSelected: false,
      mode: 'pending', // 'pending' | 'horiz-select' | 'vert'
      swipedSet: new Set(),
      startX: 0,
      startY: 0,
      curDy: 0,
      moved: false
    };

    function updateNdcFromEvent(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      const rotated = document.body.classList.contains('force-landscape');
      const w = containerEl.clientWidth || (rotated ? rect.height : rect.width) || 1;
      const h = containerEl.clientHeight || (rotated ? rect.width : rect.height) || 1;
      let sx, sy;
      if (rotated) {
        // #appStage is rotated 90deg clockwise (top-left anchored at physical top-right)
        sx = e.clientY - rect.top;
        sy = rect.right - e.clientX;
      } else {
        sx = e.clientX - rect.left;
        sy = e.clientY - rect.top;
      }
      const nx = (sx / Math.max(1, w)) * 2 - 1;
      const ny = -(sy / Math.max(1, h)) * 2 + 1;
      pointerNdc.set(nx, ny);
      return { sx, sy, nx, ny };
    }

    function onPointerDown(e) {
      const pt = updateNdcFromEvent(e);
      if (handInteractable && playerCardMeshes.length) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(playerCardMeshes, false);
        if (hits.length) {
          const idx = hits[0].object.userData.handIdx;
          dragState.active = true;
          dragState.pointerId = e.pointerId;
          dragState.cardIdx = idx;
          dragState.isStartSelected = selectedSet.has(idx);
          dragState.mode = 'pending';
          dragState.swipedSet = new Set([idx]);
          dragState.startX = pt.sx;
          dragState.startY = pt.sy;
          dragState.curDy = 0;
          dragState.moved = false;
          try { renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        }
      }
      if (camState.mode === 'table' || camState.mode === 'chaosPick') {
        raycaster.setFromCamera(pointerNdc, camera);
        // 1. Direct tap/click on face-down 3D table pile -> instant Call Liar!
        if (camState.mode === 'table' && pileMeshes.length) {
          const pHits = raycaster.intersectObjects(pileMeshes, false);
          if (pHits.length) {
            if (callbacks.onPileClick) callbacks.onPileClick();
            return;
          }
        }
        // 2. Direct tap/click on any 3D seated character -> aim 3D revolver (or pick Chaos target!)
        for (const s of Object.values(animalSeats)) {
          if (!s.alive || !s.modelRoot) continue;
          const hits = raycaster.intersectObject(s.modelRoot, true);
          if (hits.length) {
            if (callbacks.onAnimalClick) callbacks.onAnimalClick(s.seatIdx);
            return;
          }
        }
      }
    }

    function onPointerMove(e) {
      const pt = updateNdcFromEvent(e);
      if (e.pointerType !== 'touch') {
        camState.mouseX = pt.nx;
        camState.mouseY = pt.ny;
      }
      if (dragState.active && e.pointerId === dragState.pointerId) {
        const dy = pt.sy - dragState.startY;
        const dx = pt.sx - dragState.startX;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) dragState.moved = true;

        if (dragState.mode === 'pending' && dist > 14) {
          if (Math.abs(dx) > Math.abs(dy) * 1.12) {
            // Horizontal slide across hand -> smooth multi-card select (up to 3 cards)!
            dragState.mode = 'horiz-select';
            if (callbacks.onCardSetSelected) callbacks.onCardSetSelected(dragState.cardIdx, true);
          } else {
            dragState.mode = 'vert';
          }
        }

        if (dragState.mode === 'horiz-select') {
          dragState.curDy = 0;
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(playerCardMeshes, false);
          if (hits.length) {
            const hitIdx = hits[0].object.userData.handIdx;
            if (!dragState.swipedSet.has(hitIdx)) {
              dragState.swipedSet.add(hitIdx);
              if (callbacks.onCardSetSelected) callbacks.onCardSetSelected(hitIdx, true);
            }
          }
        } else if (dragState.mode === 'vert') {
          dragState.curDy = dy;
        }
        return;
      }
      if (handInteractable && playerCardMeshes.length && e.pointerType !== 'touch') {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(playerCardMeshes, false);
        hoveredCardIdx = hits.length ? hits[0].object.userData.handIdx : -1;
        let pointerCur = hoveredCardIdx >= 0;
        if (!pointerCur && pileMeshes.length && camState.mode === 'table') {
          pointerCur = raycaster.intersectObjects(pileMeshes, false).length > 0;
        }
        renderer.domElement.style.cursor = pointerCur ? 'pointer' : 'default';
      } else {
        hoveredCardIdx = -1;
        renderer.domElement.style.cursor = 'default';
      }
    }

    function onPointerUp(e) {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      const pt = updateNdcFromEvent(e);
      const idx = dragState.cardIdx;
      const mode = dragState.mode;
      const isStartSel = dragState.isStartSelected;
      const dy = pt.sy - dragState.startY;
      dragState.active = false;
      dragState.cardIdx = -1;
      dragState.mode = 'pending';
      dragState.curDy = 0;
      try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}

      // Horizontal slide already selected the swept cards -> never accidentally end turn!
      if (mode === 'horiz-select') return;

      if (mode === 'vert') {
        // Swiping UP an UNSELECTED card -> lifts & SELECTS it (lets you pick 2~3 cards cleanly, NEVER auto-ends turn!)
        if (dy <= -38 && !isStartSel) {
          if (callbacks.onCardSetSelected) callbacks.onCardSetSelected(idx, true);
          return;
        }
        // Swiping UP an ALREADY-SELECTED raised card strongly -> flings the ENTIRE selected 1~3 card group!
        if (dy <= -64 && isStartSel) {
          if (callbacks.onSelectedGroupSwipePlay) callbacks.onSelectedGroupSwipePlay();
          return;
        }
        // Swiping DOWN an already-selected card -> puts it back down (deselects)!
        if (dy >= 34 && isStartSel) {
          if (callbacks.onCardSetSelected) callbacks.onCardSetSelected(idx, false);
          return;
        }
      }

      // Crisp tap -> cleanly toggle select / deselect (zero accidental double-tap misfire!)
      if (callbacks.onCardClick) callbacks.onCardClick(idx);
    }

    function onPointerCancel() {
      dragState.active = false;
      dragState.cardIdx = -1;
      dragState.mode = 'pending';
      dragState.curDy = 0;
    }

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    const _proj = new THREE.Vector3();
    const _selSum = new THREE.Vector3();
    function getSeatScreenPositions() {
      const w = renderer.domElement.clientWidth || window.innerWidth;
      const h = renderer.domElement.clientHeight || window.innerHeight;
      const out = {};
      Object.values(animalSeats).forEach((s) => {
        s.labelAnchor.getWorldPosition(_proj);
        _proj.project(camera);
        out[s.seatIdx] = {
          x: (_proj.x * 0.5 + 0.5) * w,
          y: (0.5 - _proj.y * 0.5) * h,
          visible: _proj.z < 1.0
        };
      });

      // Project centroid right above currently selected 3D hand card(s) for zero-disconnect contextual play pill!
      if (handInteractable && selectedSet.size > 0 && playerCardMeshes.length) {
        _selSum.set(0, 0, 0);
        let cnt = 0;
        playerCardMeshes.forEach((m) => {
          if (selectedSet.has(m.userData.handIdx)) {
            m.getWorldPosition(_proj);
            _selSum.add(_proj);
            cnt++;
          }
        });
        if (cnt > 0) {
          _selSum.divideScalar(cnt);
          // Shift right to the upper edge of the raised card along camera up vector
          _proj.set(0, layoutProfile.mode === 'mobile-landscape' ? 0.11 : 0.14, 0).applyQuaternion(camera.quaternion).add(_selSum);
          _proj.project(camera);
          out._selectedCardAnchor = {
            x: (_proj.x * 0.5 + 0.5) * w,
            y: (0.5 - _proj.y * 0.5) * h,
            visible: _proj.z < 1.0
          };
        }
      }

      // Project exact right-edge midpoint of player's 3D hand so Play / Call Liar sits snugly right beside the cards!
      if (playerCardMeshes.length) {
        const rightCard = playerCardMeshes[playerCardMeshes.length - 1];
        const halfW = 0.16 * layoutProfile.cardScale;
        _proj.set(
          (rightCard.userData.baseX || 0) + halfW,
          rightCard.userData.baseY || layoutProfile.cardBaseY,
          rightCard.userData.baseZ || layoutProfile.cardBaseZ
        );
        playerHandGroup.localToWorld(_proj);
        _proj.project(camera);
        out._handRightAnchor = {
          x: (_proj.x * 0.5 + 0.5) * w,
          y: (0.5 - _proj.y * 0.5) * h,
          visible: _proj.z < 1.0
        };
      }

      // Project center right above the face-down 3D card pile on the table for one-tap Call Liar!
      if (camState.mode === 'table' && pileMeshes.length > 0) {
        _proj.copy(tablePileGroup.position);
        _proj.y += 0.24;
        _proj.project(camera);
        out._pileAnchor = {
          x: (_proj.x * 0.5 + 0.5) * w,
          y: (0.5 - _proj.y * 0.5) * h,
          visible: _proj.z < 1.0
        };
      }

      return out;
    }

    function handleResize() {
      const w = containerEl.clientWidth || window.innerWidth;
      const h = containerEl.clientHeight || window.innerHeight;
      layoutProfile = getLayoutProfile();
      camera.fov = layoutProfile.fov;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (camState.mode === 'table' || camState.mode === 'chaosPick') {
        camState.targetPos.set(...layoutProfile.camPos);
        camState.targetLook.set(...layoutProfile.camLook);
      }
      relayoutPlayerHand(false);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

    /* ==================== Main 60fps Loop ==================== */
    let lastNow = performance.now();
    let ambientSmokeTimer = 0;

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const tSec = now * 0.001;

      // 1. Swinging overhead tavern lamp + flickering 3D torch & candle flames
      const kSpring = 4.6, damping = 0.85;
      const breeze = Math.sin(tSec * 0.85) * 0.032;
      lampPhys.velX += (-kSpring * lampPhys.angleX - damping * lampPhys.velX) * dt;
      lampPhys.velZ += (-kSpring * (lampPhys.angleZ - breeze) - damping * lampPhys.velZ) * dt;
      lampPhys.angleX += lampPhys.velX * dt;
      lampPhys.angleZ += lampPhys.velZ * dt;
      lampPivot.rotation.x = lampPhys.angleX;
      lampPivot.rotation.z = lampPhys.angleZ;

      const flick = 1 + Math.sin(tSec * 11.3) * 0.08 + Math.cos(tSec * 17.7) * 0.05;
      candleLight.intensity = 1.65 * flick;
      leftTorchLight.intensity = 1.85 * (1 + Math.sin(tSec * 9.5) * 0.11);
      rightTorchLight.intensity = 1.85 * (1 + Math.cos(tSec * 10.7) * 0.11);
      torchFlames.forEach((tf) => {
        const f = 1 + Math.sin(tSec * 13.0 + tf.phase) * 0.12;
        tf.mesh.scale.set(0.95 + f * 0.06, 0.90 + f * 0.18, 0.95 + f * 0.06);
        tf.halo.material.opacity = 0.72 * f;
      });

      // 2. Smooth first-person camera + 3D parallax + gunshot trauma shake + First-Person Death Collapse!
      if (camState.deathFall) {
        const df = camState.deathFall;
        df.elapsed += dt;
        const d = df.dir;
        const recoilPos = new THREE.Vector3(df.startPos.x + d * 0.10, df.startPos.y + 0.16, df.startPos.z + 0.28);
        const recoilLook = new THREE.Vector3(df.startLook.x - d * 0.12, df.startLook.y + 0.62, df.startLook.z);
        const slumpPos = new THREE.Vector3(d * 0.92, 0.19, 1.98);
        const slumpLook = new THREE.Vector3(-d * 0.24, 0.72, -0.78);

        if (df.elapsed < 0.22) {
          // Beat 1: Violent head snap-back from bullet impact
          const p = 1 - Math.pow(1 - df.elapsed / 0.22, 3);
          camState.pos.lerpVectors(df.startPos, recoilPos, p);
          camState.look.lerpVectors(df.startLook, recoilLook, p);
          camState.roll = d * 0.22 * p;
        } else if (df.elapsed < 0.88) {
          // Beat 2: Gravity-accelerated sideways collapse onto the oak tabletop
          const q = (df.elapsed - 0.22) / 0.66;
          const fall = q * q * (1.35 - 0.35 * q);
          camState.pos.lerpVectors(recoilPos, slumpPos, Math.min(1, fall));
          camState.look.lerpVectors(recoilLook, slumpLook, Math.min(1, q * (2 - q)));
          camState.roll = d * (0.22 + 1.02 * Math.min(1, fall));
        } else {
          // Beat 3: Heavy wood impact thud + dampened head bounce & limp motionless settle
          if (!df.thudPlayed) {
            df.thudPlayed = true;
            camState.trauma = Math.max(camState.trauma, 0.56);
            lampPhys.velZ += d * 1.45;
            lampPhys.velX += 0.65;
            spawnSmoke(new THREE.Vector3(d * 0.78, 0.12, 1.45), 10, 0.35, 0.28, 0x8f6b4b);
            if (callbacks.onPlayerBodyThud) callbacks.onPlayerBodyThud();
          }
          const post = df.elapsed - 0.88;
          const bounce = Math.sin(post * 16) * Math.exp(-post * 5.2);
          camState.pos.set(slumpPos.x, Math.max(0.14, slumpPos.y + Math.abs(bounce) * 0.085 - Math.min(0.03, post * 0.02)), slumpPos.z);
          camState.look.set(slumpLook.x, slumpLook.y + bounce * 0.06, slumpLook.z);
          camState.roll = d * (1.24 + bounce * 0.075);
        }

        camState.trauma = Math.max(0, camState.trauma - dt * 1.65);
        const sh = camState.trauma * camState.trauma;
        camera.position.set(
          camState.pos.x + (Math.random() - 0.5) * 0.22 * sh,
          camState.pos.y + (Math.random() - 0.5) * 0.22 * sh,
          camState.pos.z
        );
        camera.up.set(Math.sin(camState.roll), Math.cos(camState.roll), 0);
        camera.lookAt(camState.look.x, camState.look.y, camState.look.z);
      } else {
        const camLerp = 1 - Math.exp(-dt * (camState.mode === 'inspectPile' ? 6.2 : 4.8));
        camState.pos.lerp(camState.targetPos, camLerp);
        camState.look.lerp(camState.targetLook, camLerp);
        camState.roll += (camState.targetRoll - camState.roll) * camLerp;
        const lookOffX = camState.mode === 'table' ? camState.mouseX * 0.24 : camState.mouseX * 0.05;
        const lookOffY = camState.mode === 'table' ? camState.mouseY * 0.09 : camState.mouseY * 0.02;
        const breatheY = Math.sin(tSec * 1.4) * 0.012;

        camState.trauma = Math.max(0, camState.trauma - dt * 1.85);
        const sh = camState.trauma * camState.trauma;
        camera.position.set(
          camState.pos.x + (Math.random() - 0.5) * 0.22 * sh,
          camState.pos.y + breatheY + (Math.random() - 0.5) * 0.22 * sh,
          camState.pos.z
        );
        camera.up.set(Math.sin(camState.roll), Math.cos(camState.roll), 0);
        camera.lookAt(camState.look.x + lookOffX, camState.look.y + lookOffY, camState.look.z);
      }

      // 3. Rigged 3D Character Skeletal Mixers, Lean, Head-Turn, Tremble & Auras
      Object.values(animalSeats).forEach((s) => {
        if (s.mixer) s.mixer.update(dt);
        if (s.alive) {
          s.slumpProgress = Math.max(0, s.slumpProgress - dt * 2);
          s.leanCur += (s.leanTarget - s.leanCur) * (1 - Math.exp(-dt * 6));
          s.turnYawCur += (s.turnYawTarget - s.turnYawCur) * (1 - Math.exp(-dt * 5));
          const tr = s.tremble * 0.032;
          s.actorPivot.position.z = 0.04 + s.leanCur * 0.35;
          s.actorPivot.rotation.x = s.leanCur * 0.28 + (Math.random() - 0.5) * tr;
          s.actorPivot.rotation.y = s.turnYawCur + Math.sin(tSec * 0.8 + s.seatIdx) * 0.04;
          s.actorPivot.rotation.z = (Math.random() - 0.5) * tr;

          if (s.locked) {
            s.auraSprite.material.color.setHex(0xff4238);
            s.auraSprite.material.opacity = 0.58 + Math.sin(tSec * 9) * 0.16;
          } else if (s.thinking) {
            s.auraSprite.material.color.setHex(0x4ad4a7);
            s.auraSprite.material.opacity = 0.50 + Math.sin(tSec * 8) * 0.14;
          } else if (s.speaking) {
            s.auraSprite.material.color.setHex(0xffc666);
            s.auraSprite.material.opacity = 0.42;
          } else {
            s.auraSprite.material.color.setHex(0xffaa48);
            s.auraSprite.material.opacity = 0.20;
          }
          s.lantern.rotation.y += dt * (s.thinking ? 4.5 : 0.7);
          s.lantern.material.emissiveIntensity = s.thinking ? (1.5 + Math.sin(tSec * 10) * 0.5) : 0.35;
        } else {
          s.slumpProgress = Math.min(1, s.slumpProgress + dt * 2.5);
          s.auraSprite.material.opacity = 0.04;
          s.lantern.material.emissiveIntensity = 0.02;
        }
      });

      ambientSmokeTimer += dt;
      if (ambientSmokeTimer > 0.72) {
        ambientSmokeTimer = 0;
        spawnSmoke(new THREE.Vector3((Math.random()-0.5)*1.9, 0.18, -0.5 + (Math.random()-0.5)*0.8), 1, 0.12, 0.36, 0xd4c8b8);
      }

      // 4. Muse Network 3D Emerald Telegraph Orbs
      if (activeTelegraphSeat && animalSeats[activeTelegraphSeat]) {
        telegraphOrbTimer += dt;
        if (telegraphOrbTimer > 0.18) {
          telegraphOrbTimer = 0;
          const start = new THREE.Vector3(0, 0.18, 0.05);
          const end = new THREE.Vector3();
          animalSeats[activeTelegraphSeat].lantern.getWorldPosition(end);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: sparkTex, color: 0x4ad4a7, transparent: true, opacity: 0.92,
            blending: THREE.AdditiveBlending, depthWrite: false
          }));
          sp.scale.set(0.14, 0.14, 1);
          scene.add(sp);
          wireOrbs.push({ sprite: sp, start, end, t: 0, dur: 0.65 });
        }
      }
      for (let i = wireOrbs.length - 1; i >= 0; i--) {
        const o = wireOrbs[i];
        o.t += dt / o.dur;
        if (o.t < 0) continue;
        if (o.t >= 1) { scene.remove(o.sprite); wireOrbs.splice(i, 1); continue; }
        o.sprite.position.lerpVectors(o.start, o.end, o.t);
        o.sprite.position.y += Math.sin(o.t * Math.PI) * 0.42;
        o.sprite.material.opacity = Math.sin(o.t * Math.PI) * 0.95;
      }

      // 5. PBR 3D Revolver Kinematics
      const gunLerp = 1 - Math.exp(-dt * 6.5);
      gunState.pos.lerp(gunState.targetPos, gunLerp);
      gunState.quat.slerp(gunState.targetQuat, gunLerp);
      if (Math.abs(gunState.cylVel) > 0.05) {
        gunState.cylAngle += gunState.cylVel * dt;
        gunState.cylVel *= Math.exp(-dt * 2.4);
      }
      cylinderGroup.rotation.z = gunState.cylAngle;
      gunState.hammerAngle += (gunState.targetHammer - gunState.hammerAngle) * (1 - Math.exp(-dt * 18));
      hammerGroup.rotation.x = gunState.hammerAngle;
      gunState.recoilPitch *= Math.exp(-dt * 9.5);
      gunState.recoilBack *= Math.exp(-dt * 10.5);

      const floatSway = gunState.mode !== 'rest' ? Math.sin(tSec * 2.5) * 0.012 : 0;
      gunRoot.position.set(gunState.pos.x, gunState.pos.y + floatSway, gunState.pos.z);
      gunRoot.quaternion.copy(gunState.quat);
      gunPivot.rotation.x = -gunState.recoilPitch;
      gunPivot.position.z = -gunState.recoilBack;

      if (gunState.flashLife > 0.01) {
        gunState.flashLife *= Math.exp(-dt * 18);
        const mw = new THREE.Vector3();
        muzzleTipNode.getWorldPosition(mw);
        muzzleLight.position.copy(mw);
        muzzleLight.intensity = gunState.flashLife * 18;
        muzzleSprite.material.opacity = Math.min(1, gunState.flashLife * 1.4);
        const fs = 0.2 + gunState.flashLife * 0.85;
        muzzleSprite.scale.set(fs, fs, 1);
      } else {
        muzzleLight.intensity = 0;
        muzzleSprite.material.opacity = 0;
      }

      // 6. Player First-Person Q-Version 3D Hand Cards (with golden selection glow & smooth drag lift!)
      const hideHand = camState.mode !== 'table';
      const isVertDrag = dragState.active && dragState.mode === 'vert';
      const dragLift = (isVertDrag && dragState.curDy < -8)
        ? Math.min(0.22, Math.max(0, -dragState.curDy / 280))
        : ((isVertDrag && dragState.isStartSelected && dragState.curDy > 8)
          ? -Math.min(0.11, dragState.curDy / 260)
          : 0);
      const draggingSelectedGroup = isVertDrag && dragState.isStartSelected;
      playerCardMeshes.forEach((m) => {
        const idx = m.userData.handIdx;
        const isSel = selectedSet.has(idx);
        const isHov = hoveredCardIdx === idx && !hideHand;
        if (m.userData.selOverlay) m.userData.selOverlay.visible = isSel && !hideHand;
        const isBeingDragged = isVertDrag && (idx === dragState.cardIdx || (draggingSelectedGroup && isSel));
        const extraLift = isBeingDragged ? dragLift : 0;
        const tgtY = hideHand
          ? (m.userData.baseY - 0.65)
          : (m.userData.baseY + (isSel ? 0.135 : (isHov ? 0.045 : 0)) + extraLift);
        const tgtZ = m.userData.baseZ + (isSel ? 0.095 : (isHov ? 0.035 : 0)) + extraLift * 0.25;
        const tgtRotX = isBeingDragged && extraLift > 0.05
          ? -0.22
          : (isSel ? 0.0 : (isHov ? -0.02 : -0.04));
        const k = 1 - Math.exp(-dt * (isBeingDragged ? 22 : 13));
        m.position.y += (tgtY - m.position.y) * k;
        m.position.z += (tgtZ - m.position.z) * k;
        m.rotation.x += (tgtRotX - m.rotation.x) * k;
      });

      if (targetCardMesh && targetCardMesh.userData.popT > 0) {
        targetCardMesh.userData.popT = Math.max(0, targetCardMesh.userData.popT - dt * 2.2);
        targetCardMesh.rotation.y = targetCardMesh.userData.popT * Math.PI * 2;
      }

      // 7. Flying 3D Cards
      for (let i = flyingCards.length - 1; i >= 0; i--) {
        const f = flyingCards[i];
        f.t += dt / f.dur;
        if (f.t < 0) continue;
        if (f.t >= 1) { f.onLand(); flyingCards.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - f.t, 3);
        f.mesh.position.lerpVectors(f.start, f.end, e);
        f.mesh.position.y += Math.sin(f.t * Math.PI) * 0.48;
        f.mesh.rotation.z = f.endRotZ + (1 - e) * f.spinZ;
      }

      // 8. Dramatic 4-Beat Suspended 3D Reveal Flip (Lift -> Suspense Tremble -> Slow-Mo Flip -> Glowing Hold!)
      revealLight.intensity *= Math.exp(-dt * 2.8);
      for (let i = activeFlips.length - 1; i >= 0; i--) {
        const fl = activeFlips[i];
        fl.elapsed += dt;
        const t = fl.elapsed - fl.delay;
        if (t < 0) continue;

        const tLiftEnd = fl.liftDur;
        const tSuspEnd = tLiftEnd + fl.suspenseDur;
        const tFlipEnd = tSuspEnd + fl.flipDur;

        if (t < tLiftEnd) {
          // Stage 1: Lift smoothly off oak tabletop, back facing player!
          if (!fl.lifted) {
            fl.lifted = true;
            fl.onLift();
          }
          const p = t / fl.liftDur;
          const ease = 1 - Math.pow(1 - p, 3);
          fl.mesh.position.lerpVectors(fl.startPos, fl.targetPos, ease);
          fl.mesh.position.y += Math.sin(p * Math.PI) * 0.14;
          fl.mesh.rotation.x = fl.startRotX + (-0.36 - fl.startRotX) * ease;
          fl.mesh.rotation.y = fl.startRotY + (Math.PI - fl.startRotY) * ease;
          fl.mesh.rotation.z = fl.startRotZ * (1 - ease);
          const sc = fl.startScale + (fl.displayScale - fl.startScale) * ease;
          fl.mesh.scale.set(sc, sc, 1);
          if (fl.halo) {
            fl.halo.position.z = -0.05 * Math.cos(fl.mesh.rotation.y);
            fl.halo.material.opacity = 0.22 * ease;
          }
        } else if (t < tSuspEnd) {
          // Stage 2: Suspense hover tremble right in front of the camera (wax seal glinting!)
          const sp = (t - tLiftEnd) / fl.suspenseDur;
          const jitter = Math.sin(t * 58) * (0.032 + sp * 0.04);
          fl.mesh.position.set(fl.targetPos.x, fl.targetPos.y + 0.02 + Math.sin(t * 34) * 0.012, fl.targetPos.z);
          fl.mesh.rotation.set(-0.36, Math.PI, jitter);
          const sc = fl.displayScale * (1 + sp * 0.05);
          fl.mesh.scale.set(sc, sc, 1);
          if (fl.halo) {
            fl.halo.position.z = 0.05;
            fl.halo.material.color.setHex(0xffc95e);
            fl.halo.material.opacity = 0.28 + sp * 0.22;
          }
          const wp = new THREE.Vector3();
          fl.mesh.getWorldPosition(wp);
          revealLight.position.copy(wp).add(new THREE.Vector3(0, 0.25, 0.55));
          revealLight.color.setHex(0xffcb66);
          revealLight.intensity = Math.max(revealLight.intensity, 2.6 + sp * 1.4);
        } else if (t < tFlipEnd) {
          // Stage 3: Dramatic 180-deg 3D reveal flip toward camera with slight overshoot!
          const p = (t - tSuspEnd) / fl.flipDur;
          // Crisp S-curve with subtle back-overshoot near the end
          const c1 = 1.45;
          const c3 = c1 + 1;
          const easeFlip = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
          const rotY = Math.PI * (1 - easeFlip);
          const popArc = Math.sin(p * Math.PI);
          fl.mesh.position.set(fl.targetPos.x, fl.targetPos.y + popArc * 0.09, fl.targetPos.z + popArc * 0.14);
          fl.mesh.rotation.set(-0.36, rotY, 0);
          const sc = fl.displayScale * (1.05 + popArc * 0.18);
          fl.mesh.scale.set(sc, sc, 1);

          if (fl.halo) fl.halo.position.z = -0.05 * Math.cos(rotY);
          if (p >= 0.44 && !fl.signaled) {
            fl.signaled = true;
            const wp = new THREE.Vector3();
            fl.mesh.getWorldPosition(wp);
            revealLight.position.copy(wp).add(new THREE.Vector3(0, 0.22, 0.65));
            const fxCol = fl.code === 'DEVIL' ? 0xff4518
              : (fl.code === 'CHAOS' ? 0xc26eff
                : (fl.isTruth ? 0x4ad4a7 : 0xff2b20));
            revealLight.color.setHex(fxCol);
            revealLight.intensity = fl.code === 'DEVIL' ? 8.2 : (!fl.isTruth ? 7.4 : (fl.code === 'CHAOS' ? 7.2 : 5.2));
            if (fl.halo) {
              fl.halo.material.color.setHex(fxCol);
              fl.halo.material.opacity = (!fl.isTruth || fl.code === 'DEVIL' || fl.code === 'CHAOS') ? 0.92 : 0.65;
              fl.halo.scale.set(0.88, 1.08, 1);
            }
            spawnSparks(wp, (!fl.isTruth || fl.code === 'DEVIL' || fl.code === 'CHAOS') ? 36 : 16, fxCol);
            if (!fl.isTruth) {
              camState.trauma = Math.max(camState.trauma, 0.42);
              lampPhys.velZ += (fl.idx % 2 === 0 ? 1 : -1) * 0.85;
            } else if (fl.code === 'DEVIL') {
              camState.trauma = Math.max(camState.trauma, 0.62);
              lampPhys.velZ += 1.3;
            } else if (fl.code === 'CHAOS') {
              camState.trauma = Math.max(camState.trauma, 0.44);
            }
            fl.onReveal();
          }
        } else {
          // Stage 4: Keep card hovering brightly face-forward so player savors every revealed card!
          const holdT = t - tFlipEnd;
          fl.mesh.position.set(fl.targetPos.x, fl.targetPos.y + Math.sin(holdT * 3.2 + fl.idx) * 0.012, fl.targetPos.z);
          fl.mesh.rotation.set(-0.36, 0, Math.sin(holdT * 2.2 + fl.idx) * 0.015);
          fl.mesh.scale.set(fl.displayScale, fl.displayScale, 1);
          if (!fl.done) {
            fl.done = true;
            fl.onDone();
          }
        }
      }

      // Smoothly settle face-up revealed cards back onto oak table once showdown begins
      for (let i = settlingCards.length - 1; i >= 0; i--) {
        const sc = settlingCards[i];
        sc.t += dt / sc.dur;
        const p = Math.min(1, sc.t);
        const e = 1 - Math.pow(1 - p, 3);
        sc.mesh.position.lerpVectors(sc.startPos, sc.endPos, e);
        sc.mesh.rotation.set(
          sc.startRot.x + (sc.endRot.x - sc.startRot.x) * e,
          sc.startRot.y + (sc.endRot.y - sc.startRot.y) * e,
          sc.startRot.z + (sc.endRot.z - sc.startRot.z) * e
        );
        const s = sc.startScale + (sc.endScale - sc.startScale) * e;
        sc.mesh.scale.set(s, s, 1);
        if (p >= 1) settlingCards.splice(i, 1);
      }

      // 9. Smoke & Sparks
      for (let i = smokeParticles.length - 1; i >= 0; i--) {
        const p = smokeParticles[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) { scene.remove(p.sprite); smokeParticles.splice(i, 1); continue; }
        if (p.gravity) p.vel.y += p.gravity * dt;
        p.sprite.position.addScaledVector(p.vel, dt);
        const s = Math.max(0.01, p.sprite.scale.x + p.grow * dt);
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = Math.max(0, p.life * 0.48);
      }

      renderer.render(scene, camera);
      if (callbacks.onFrame) callbacks.onFrame(getSeatScreenPositions());
    }
    requestAnimationFrame(animate);

    return {
      supported: true,
      setLang,
      setTargetCard,
      setPlayerHand,
      syncSelection,
      updateOpponentCards(seatIdx, count) {
        if (animalSeats[seatIdx]) updateOpponentCardsMesh(animalSeats[seatIdx], count);
      },
      tossCards3D,
      slamTable3D,
      revealPileCards3D,
      settleRevealedPile,
      clearTablePile,
      setTelegraphSeat,
      sendWhisperOrb3D,
      focusSpeakers,
      playSeatEmote3D,
      aimGunAtSeat,
      setGunRest,
      setCameraMode,
      spinAndCockGun,
      fireGun3D,
      flashAbsinthe3D,
      resetTableState,
      handleResize
    };
  }

  global.createTavern3D = createTavern3D;
})(window);
