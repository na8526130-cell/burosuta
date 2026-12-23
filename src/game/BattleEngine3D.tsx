import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audio } from './audio';
import { BrawlerRig, createBrawlerRig } from './brawlerModels';
import { BRAWLERS, BRAWLER_MAP, MODE_MAP, getBrawlerStats } from './data';
import { RoomMember, mpClient } from './multiplayerClient';
import {
  BattleHudSnapshot,
  BrawlerId,
  FloatingDamageText,
  GameModeId,
  MatchResult,
} from './types';

export interface MultiplayerMatchContext {
  roomCode: string;
  playerId: string;
  members: RoomMember[];
}

interface BattleEngine3DProps {
  modeId: GameModeId;
  playerBrawlerId: BrawlerId;
  playerLevel: number;
  playerName: string;
  playerGadget: string | null;
  playerStarPower: string | null;
  playerGears: string[];
  playerHyperOwned: boolean;
  autoAimAssist: boolean;
  fixedJoystick: boolean;
  multiplayer?: MultiplayerMatchContext;
  onFinish: (result: MatchResult) => void;
  onExit: () => void;
}

interface Obstacle {
  x: number;
  z: number;
  w: number;
  d: number;
  kind: 'wall' | 'box' | 'bush' | 'crate';
  hp: number;
  maxHp: number;
  mesh: THREE.Mesh;
  destroyed: boolean;
}

interface Pickup {
  id: number;
  kind: 'gem' | 'cube';
  x: number;
  z: number;
  vy: number;
  y: number;
  mesh: THREE.Mesh;
  collected: boolean;
}

interface Projectile {
  ownerId: string;
  team: 'blue' | 'red' | 'solo';
  kind: 'shell' | 'bullet' | 'sniper' | 'lob' | 'spike_orb' | 'spike_shard' | 'super_shell' | 'super_bullet' | 'super_bomb' | 'thorn_zone';
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  damage: number;
  radius: number;
  range: number;
  traveled: number;
  isSuper: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
  warningMesh?: THREE.Mesh;
  dead: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  mesh: THREE.Mesh;
}

interface Fighter {
  id: string;
  name: string;
  brawlerId: BrawlerId;
  team: 'blue' | 'red' | 'solo';
  isPlayer: boolean;
  isRemote: boolean;
  remoteTargetX: number;
  remoteTargetZ: number;
  remoteTargetRotY: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  reloadSec: number;
  superCharge: number;
  hyperCharge: number;
  hyperActiveRemaining: number;
  gadgetCharges: number;
  gadgetCooldown: number;
  gems: number;
  cubes: number;
  bountyStars: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  alive: boolean;
  respawnTimer: number;
  spawnX: number;
  spawnZ: number;
  hitFlash: number;
  dashTimer: number;
  dashVx: number;
  dashVz: number;
  slowTimer: number;
  regenDelay: number;
  aiThinkTimer: number;
  aiTargetX: number;
  aiTargetZ: number;
  aiStrafeDir: number;
  lastDamagedBy: string | null;
  rig: BrawlerRig;
  overheadEl: HTMLDivElement | null;
  hpFillEl: HTMLDivElement | null;
  hpTextEl: HTMLDivElement | null;
  badgeEl: HTMLDivElement | null;
  inBush: boolean;
}

const isSoftwareWebGL = (): boolean => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function makeArenaGroundTexture(modeId: GameModeId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (modeId === 'brawl_ball') {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#36b54a' : '#2ea043';
      ctx.fillRect(0, i * 64, 512, 64);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 508);
  } else if (modeId === 'gem_grab') {
    ctx.fillStyle = '#c88753';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,214,153,0.16)' : 'rgba(92,45,18,0.12)';
        ctx.fillRect(x * 64, y * 64, 64, 64);
      }
    }
  } else if (modeId === 'showdown') {
    ctx.fillStyle = '#d99a4e';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,230,170,0.15)' : 'rgba(130,68,20,0.11)';
        ctx.fillRect(x * 64, y * 64, 64, 64);
      }
    }
  } else {
    ctx.fillStyle = '#b97e56';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,220,180,0.16)' : 'rgba(72,40,22,0.13)';
        ctx.fillRect(x * 64, y * 64, 64, 64);
      }
    }
  }

  // Subtle tile cracks / speckles
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,10,5,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 6, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(modeId === 'showdown' ? 6 : 4, modeId === 'showdown' ? 6 : 6);
  return tex;
}

const _projVec = new THREE.Vector3();

export const BattleEngine3D: React.FC<BattleEngine3DProps> = ({
  modeId,
  playerBrawlerId,
  playerLevel,
  playerName,
  playerGadget,
  playerStarPower,
  playerGears,
  playerHyperOwned,
  autoAimAssist,
  fixedJoystick,
  multiplayer,
  onFinish,
  onExit,
}) => {
  const modeDef = MODE_MAP[modeId];
  const mountRef = useRef<HTMLDivElement>(null);
  const overheadLayerRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);

  // Input refs (updated by keyboard, mouse, and virtual joysticks without re-renders)
  const keysRef = useRef<Record<string, boolean>>({});
  const moveStickRef = useRef<{ active: boolean; dx: number; dy: number; originX: number; originY: number; pointerId: number | null }>({
    active: false, dx: 0, dy: 0, originX: 0, originY: 0, pointerId: null,
  });
  const aimStickRef = useRef<{ active: boolean; dx: number; dy: number; pointerId: number | null }>({
    active: false, dx: 0, dy: 0, pointerId: null,
  });
  const triggerAttackRef = useRef(false);
  const triggerSuperRef = useRef(false);
  const triggerGadgetRef = useRef(false);
  const triggerHyperRef = useRef(false);
  const mouseWorldDirRef = useRef<{ x: number; z: number; valid: boolean }>({ x: 0, z: -1, valid: false });

  // Visual knob positions (minimal throttled UI update)
  const [moveKnob, setMoveKnob] = useState({ x: 0, y: 0, active: false });
  const [aimKnob, setAimKnob] = useState({ x: 0, y: 0, active: false });
  const [hud, setHud] = useState<BattleHudSnapshot>({
    modeId,
    timeRemaining: modeDef.timerSeconds,
    blueScore: 0,
    redScore: 0,
    aliveCount: modeId === 'showdown' ? 8 : 6,
    countdownSeconds: 0,
    countdownTeam: null,
    playerHp: 3800,
    playerMaxHp: 3800,
    playerAmmo: 3,
    maxAmmo: 3,
    superCharge: 0,
    hyperCharge: 0,
    hyperActiveRemaining: 0,
    gadgetCharges: 3,
    gadgetCooldown: 0,
    playerGems: 0,
    playerCubes: 0,
    hasBall: false,
    respawnTimer: 0,
    kills: 0,
    bannerText: 'バトルスタート！',
    bannerColor: '#ffe047',
    inBush: false,
    killFeed: [],
    damageTexts: [],
  });

  useEffect(() => {
    const container = mountRef.current;
    const overheadLayer = overheadLayerRef.current;
    if (!container || !overheadLayer) return;

    finishedRef.current = false;
    audio.battleStart();

    const isSw = isSoftwareWebGL();
    const arenaHalfW = modeId === 'showdown' ? 24 : 15;
    const arenaHalfD = modeId === 'showdown' ? 24 : 21;

    const scene = new THREE.Scene();
    const bgHex =
      modeId === 'brawl_ball' ? 0x164e63 : modeId === 'gem_grab' ? 0x2e1065 : modeId === 'showdown' ? 0x7c2d12 : 0x1e3a8a;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 42, 86);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 130);
    camera.position.set(0, 21, 22);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Lighting
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x312e81, 1.05));
    const keyLight = new THREE.DirectionalLight(0xfff7dc, 2.0);
    keyLight.position.set(16, 30, 18);
    if (!isSw) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -28;
      keyLight.shadow.camera.right = 28;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rim.position.set(-14, 12, -16);
    scene.add(rim);

    // Arena ground + extended skirt
    const groundTex = makeArenaGroundTexture(modeId);
    groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(arenaHalfW * 2, arenaHalfD * 2),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.88, metalness: 0.04 }),
    );
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const skirt = new THREE.Mesh(
      new THREE.PlaneGeometry(arenaHalfW * 2 + 60, arenaHalfD * 2 + 60),
      new THREE.MeshStandardMaterial({
        color: modeId === 'brawl_ball' ? 0x1e5c34 : modeId === 'gem_grab' ? 0x6b3f2a : 0x7c4a21,
        roughness: 0.95,
      }),
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.08;
    scene.add(skirt);

    // Border fence/walls
    const fenceMat = new THREE.MeshStandardMaterial({
      color: modeId === 'brawl_ball' ? 0x1e293b : 0x5c3420,
      roughness: 0.7,
      metalness: 0.2,
    });
    const addBorder = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), fenceMat);
      m.position.set(x, 1.1, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    };
    addBorder(-arenaHalfW - 0.8, 0, 1.6, arenaHalfD * 2 + 3.2);
    addBorder(arenaHalfW + 0.8, 0, 1.6, arenaHalfD * 2 + 3.2);
    addBorder(0, -arenaHalfD - 0.8, arenaHalfW * 2 + 1.6, 1.6);
    addBorder(0, arenaHalfD + 0.8, arenaHalfW * 2 + 1.6, 1.6);

    // Mode-specific arena centerpieces
    const gemMineGlow = modeId === 'gem_grab'
      ? new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.8, 0.35, 8),
          new THREE.MeshStandardMaterial({ color: 0x3b0764, emissive: 0xa21caf, emissiveIntensity: 0.9, roughness: 0.3 }),
        )
      : null;
    if (gemMineGlow) {
      gemMineGlow.position.set(0, 0.17, 0);
      scene.add(gemMineGlow);
    }

    // Center star for Bounty
    const centerStar = modeId === 'bounty'
      ? new THREE.Mesh(
          new THREE.OctahedronGeometry(0.75, 0),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.7 }),
        )
      : null;
    if (centerStar) {
      centerStar.position.set(0, 1.0, 0);
      scene.add(centerStar);
    }

    // Brawl Ball goals + ball
    let ball = {
      x: 0, z: 0, vx: 0, vz: 0, carrierId: null as string | null,
      mesh: null as THREE.Mesh | null,
    };
    const goalHalfW = 4.6;
    if (modeId === 'brawl_ball') {
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
      const midLine = new THREE.Mesh(new THREE.PlaneGeometry(arenaHalfW * 2, 0.28), lineMat);
      midLine.rotation.x = -Math.PI / 2;
      midLine.position.y = 0.03;
      scene.add(midLine);
      const circle = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.6, 36), lineMat);
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 0.03;
      scene.add(circle);

      const addGoal = (z: number, color: number) => {
        const gm = new THREE.Mesh(
          new THREE.BoxGeometry(goalHalfW * 2, 0.18, 2.2),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 }),
        );
        gm.position.set(0, 0.09, z);
        scene.add(gm);
        const postGeo = new THREE.CylinderGeometry(0.28, 0.28, 2.4, 12);
        const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.3 });
        const pL = new THREE.Mesh(postGeo, postMat);
        pL.position.set(-goalHalfW, 1.2, z > 0 ? arenaHalfD - 0.3 : -arenaHalfD + 0.3);
        const pR = new THREE.Mesh(postGeo, postMat);
        pR.position.set(goalHalfW, 1.2, z > 0 ? arenaHalfD - 0.3 : -arenaHalfD + 0.3);
        scene.add(pL, pR);
      };
      addGoal(arenaHalfD - 1.1, 0x38bdf8); // Blue goal (bottom)
      addGoal(-arenaHalfD + 1.1, 0xf43f5e); // Red goal (top)

      const ballCanvas = document.createElement('canvas');
      ballCanvas.width = 128; ballCanvas.height = 128;
      const bctx = ballCanvas.getContext('2d')!;
      bctx.fillStyle = '#ffffff';
      bctx.fillRect(0, 0, 128, 128);
      bctx.fillStyle = '#18181b';
      for (let i = 0; i < 6; i++) {
        bctx.beginPath();
        bctx.arc((i * 41) % 128, ((i * 53) % 100) + 14, 15, 0, Math.PI * 2);
        bctx.fill();
      }
      const ballTex = new THREE.CanvasTexture(ballCanvas);
      ballTex.colorSpace = THREE.SRGBColorSpace;
      const bMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 16, 14),
        new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.35, metalness: 0.08 }),
      );
      bMesh.position.set(0, 0.75, 0);
      bMesh.castShadow = true;
      scene.add(bMesh);
      ball.mesh = bMesh;
    }

    // Showdown poison ring mesh
    let poisonRadius = arenaHalfW * 1.48;
    const poisonGroup = new THREE.Group();
    if (modeId === 'showdown') {
      const poisonMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1, 3.2, 48), poisonMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.25;
      ring.scale.set(poisonRadius, poisonRadius, 1);
      poisonGroup.add(ring);
      poisonGroup.userData.ring = ring;
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 3.5, 48, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }),
      );
      wall.position.y = 1.75;
      wall.scale.set(poisonRadius, 1, poisonRadius);
      poisonGroup.add(wall);
      poisonGroup.userData.wall = wall;
      scene.add(poisonGroup);
    }

    // Obstacles & Bushes (warm golden wheat grass on desert maps matching official reference!)
    const obstacles: Obstacle[] = [];
    const wallMat = new THREE.MeshStandardMaterial({
      color: modeId === 'brawl_ball' ? 0x64748b : 0x9c6644,
      roughness: 0.72,
    });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
    const bushMat = new THREE.MeshStandardMaterial({
      color: modeId === 'brawl_ball' ? 0x22c55e : 0xfbbf24,
      roughness: 0.85,
      transparent: true,
      opacity: 0.94,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.16,
      roughness: 0.52,
    });

    const addObstacle = (x: number, z: number, kind: Obstacle['kind']) => {
      if (kind === 'bush') {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 2.1), bushMat.clone());
        mesh.position.set(x, 0.68, z);
        mesh.receiveShadow = true;
        scene.add(mesh);
        obstacles.push({ x, z, w: 2.1, d: 2.1, kind, hp: 9999, maxHp: 9999, mesh, destroyed: false });
      } else if (kind === 'crate') {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), crateMat);
        mesh.position.set(x, 0.88, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        obstacles.push({ x, z, w: 1.75, d: 1.75, kind, hp: 4200, maxHp: 4200, mesh, destroyed: false });
      } else {
        const mat = kind === 'wall' ? wallMat : boxMat;
        const h = kind === 'wall' ? 2.15 : 1.75;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, h, 2.05), mat);
        mesh.position.set(x, h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        obstacles.push({ x, z, w: 2.05, d: 2.05, kind, hp: 9999, maxHp: 9999, mesh, destroyed: false });
      }
    };

    // Symmetrical Brawl-inspired map layouts
    if (modeId === 'showdown') {
      const blocks: [number, number][] = [
        [-7, -6], [7, -6], [-7, 6], [7, 6],
        [-13, 0], [13, 0], [0, -13], [0, 13],
        [-14, -14], [14, -14], [-14, 14], [14, 14],
        [-5, -14], [5, -14], [-5, 14], [5, 14],
      ];
      blocks.forEach(([x, z]) => addObstacle(x, z, 'wall'));
      const bushes: [number, number][] = [
        [0, -6], [0, 6], [-6, 0], [6, 0],
        [-11, -10], [11, -10], [-11, 10], [11, 10],
        [-18, -5], [18, -5], [-18, 5], [18, 5],
      ];
      bushes.forEach(([x, z]) => addObstacle(x, z, 'bush'));
      const crates: [number, number][] = [
        [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5],
        [-10, -3], [10, -3], [-10, 3], [10, 3],
        [-16, -11], [16, -11], [-16, 11], [16, 11],
      ];
      crates.forEach(([x, z]) => addObstacle(x, z, 'crate'));
    } else {
      const walls: [number, number][] = [
        [-6.2, -5.5], [6.2, -5.5], [-6.2, 5.5], [6.2, 5.5],
        [-10.5, 0], [10.5, 0],
        [-2.2, -11.5], [2.2, -11.5], [-2.2, 11.5], [2.2, 11.5],
      ];
      walls.forEach(([x, z]) => addObstacle(x, z, modeId === 'brawl_ball' ? 'box' : 'wall'));
      const bushes: [number, number][] = [
        [-8.4, -2.5], [-8.4, 2.5], [8.4, -2.5], [8.4, 2.5],
        [-4.2, 0], [4.2, 0],
        [-9.2, -9.5], [9.2, -9.5], [-9.2, 9.5], [9.2, 9.5],
      ];
      bushes.forEach(([x, z]) => addObstacle(x, z, 'bush'));
    }

    // Create fighters
    const fighters: Fighter[] = [];
    overheadLayer.innerHTML = '';

    const botPool: BrawlerId[] = BRAWLERS.map((b) => b.id);
    const botNames = ['ケンタ', 'ユイ', 'リュウ', 'サクラ', 'ハルト', 'ミナ', 'タクヤ', 'アオイ', 'ソラ'];

    const createFighter = (
      id: string,
      name: string,
      brawlerId: BrawlerId,
      team: Fighter['team'],
      isPlayer: boolean,
      spawnX: number,
      spawnZ: number,
      level: number,
    ) => {
      const stats = getBrawlerStats(brawlerId, level);
      const def = BRAWLER_MAP[brawlerId];
      const ringColor = isPlayer ? 0x22c55e : team === 'blue' ? 0x38bdf8 : 0xf43f5e;
      const rig = createBrawlerRig(brawlerId, ringColor, true);
      rig.root.position.set(spawnX, 0, spawnZ);
      scene.add(rig.root);

      // Overhead DOM health bar
      const el = document.createElement('div');
      el.className = 'pointer-events-none absolute -translate-x-1/2 -translate-y-full flex flex-col items-center';
      el.style.left = '-999px';
      el.style.top = '-999px';

      const nameDiv = document.createElement('div');
      nameDiv.className = 'text-[11px] font-black leading-none mb-0.5 text-stroke-sm whitespace-nowrap';
      nameDiv.style.color = isPlayer ? '#ffe047' : team === 'blue' ? '#7dd3fc' : '#fda4af';
      nameDiv.textContent = name;
      el.appendChild(nameDiv);

      const badge = document.createElement('div');
      badge.className = 'hidden text-[11px] font-black leading-none mb-0.5 px-1.5 py-0.5 rounded bg-[#180c2e]/90 border border-white/40 whitespace-nowrap';
      el.appendChild(badge);

      const barWrap = document.createElement('div');
      barWrap.className = 'w-14 h-3 rounded-[4px] bg-[#180c2e] border-[2px] border-[#180c2e] overflow-hidden relative shadow';
      const fill = document.createElement('div');
      fill.className = 'h-full transition-none';
      fill.style.width = '100%';
      fill.style.background = isPlayer
        ? 'linear-gradient(180deg,#74ff52 0%,#16a34a 100%)'
        : team === 'blue'
          ? 'linear-gradient(180deg,#60a5fa 0%,#2563eb 100%)'
          : 'linear-gradient(180deg,#fb7185 0%,#dc2626 100%)';
      const hpText = document.createElement('div');
      hpText.className = 'absolute inset-0 flex items-center justify-center text-[9px] font-black text-white leading-none tabular-nums';
      hpText.textContent = String(stats.hp);
      barWrap.appendChild(fill);
      barWrap.appendChild(hpText);
      el.appendChild(barWrap);
      overheadLayer.appendChild(el);

      const f: Fighter = {
        id,
        name,
        brawlerId,
        team,
        isPlayer,
        isRemote: false,
        remoteTargetX: spawnX,
        remoteTargetZ: spawnZ,
        remoteTargetRotY: spawnZ > 0 ? Math.PI : 0,
        x: spawnX,
        z: spawnZ,
        vx: 0,
        vz: 0,
        rotY: spawnZ > 0 ? Math.PI : 0,
        hp: isPlayer && playerGears.includes('shield') ? stats.hp + 900 : stats.hp,
        maxHp: isPlayer && playerGears.includes('shield') ? stats.hp + 900 : stats.hp,
        ammo: 3,
        maxAmmo: 3,
        reloadSec: def.reloadSec,
        superCharge: 0,
        hyperCharge: 0,
        hyperActiveRemaining: 0,
        gadgetCharges: isPlayer && !playerGadget && playerLevel < 7 ? 0 : 3,
        gadgetCooldown: 0,
        gems: 0,
        cubes: 0,
        bountyStars: modeId === 'bounty' ? 2 : 0,
        kills: 0,
        deaths: 0,
        damageDealt: 0,
        alive: true,
        respawnTimer: 0,
        spawnX,
        spawnZ,
        hitFlash: 0,
        dashTimer: 0,
        dashVx: 0,
        dashVz: 0,
        slowTimer: 0,
        regenDelay: 0,
        aiThinkTimer: Math.random() * 0.4,
        aiTargetX: 0,
        aiTargetZ: 0,
        aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
        lastDamagedBy: null,
        rig,
        overheadEl: el,
        hpFillEl: fill,
        hpTextEl: hpText,
        badgeEl: badge,
        inBush: false,
      };
      fighters.push(f);
      return f;
    };

    let player: Fighter;
    const myMpMember = multiplayer?.members.find((m) => m.id === multiplayer.playerId);
    const otherMpMembers = multiplayer
      ? multiplayer.members.filter((m) => m.id !== multiplayer.playerId)
      : [];

    if (modeId === 'showdown') {
      const spawns: [number, number][] = [
        [0, 17],
        [-17, 13], [17, 13],
        [-19, 0], [19, 0],
        [-16, -15], [16, -15],
        [0, -18],
      ];
      player = createFighter(
        multiplayer?.playerId ?? 'player',
        playerName,
        playerBrawlerId,
        'solo',
        true,
        spawns[0][0],
        spawns[0][1],
        playerLevel,
      );
      for (let i = 1; i < spawns.length; i++) {
        const remote = otherMpMembers[i - 1];
        if (remote) {
          const rf = createFighter(
            remote.id,
            remote.name,
            remote.brawlerId,
            'solo',
            false,
            spawns[i][0],
            spawns[i][1],
            Math.max(1, remote.level),
          );
          rf.isRemote = true;
        } else {
          const bId = botPool[(i + Math.floor(Math.random() * botPool.length)) % botPool.length];
          createFighter(
            `bot_${i}`,
            botNames[i - 1],
            bId,
            'solo',
            false,
            spawns[i][0],
            spawns[i][1],
            Math.max(1, playerLevel - 1 + (i % 3)),
          );
        }
      }
    } else {
      const blueSpawns: [number, number][] = [
        [0, arenaHalfD - 4.2],
        [-6, arenaHalfD - 4.5],
        [6, arenaHalfD - 4.5],
      ];
      const redSpawns: [number, number][] = [
        [0, -arenaHalfD + 4.2],
        [-6, -arenaHalfD + 4.5],
        [6, -arenaHalfD + 4.5],
      ];

      const playerTeam: 'blue' | 'red' = myMpMember?.team === 'red' ? 'red' : 'blue';
      const blueRemotes = otherMpMembers.filter((m) => m.team !== 'red');
      const redRemotes = otherMpMembers.filter((m) => m.team === 'red');

      let blueIdx = 0;
      let redIdx = 0;
      const mySpawn = playerTeam === 'blue' ? blueSpawns[blueIdx++] : redSpawns[redIdx++];
      player = createFighter(
        multiplayer?.playerId ?? 'player',
        playerName,
        playerBrawlerId,
        playerTeam,
        true,
        mySpawn[0],
        mySpawn[1],
        playerLevel,
      );

      for (const m of blueRemotes) {
        if (blueIdx >= blueSpawns.length) break;
        const sp = blueSpawns[blueIdx++];
        const rf = createFighter(m.id, m.name, m.brawlerId, 'blue', false, sp[0], sp[1], Math.max(1, m.level));
        rf.isRemote = true;
      }
      while (blueIdx < blueSpawns.length) {
        const sp = blueSpawns[blueIdx];
        createFighter(
          `ally_${blueIdx}`,
          botNames[blueIdx % botNames.length],
          botPool[blueIdx % botPool.length],
          'blue',
          false,
          sp[0],
          sp[1],
          Math.max(1, playerLevel),
        );
        blueIdx++;
      }

      for (const m of redRemotes) {
        if (redIdx >= redSpawns.length) break;
        const sp = redSpawns[redIdx++];
        const rf = createFighter(m.id, m.name, m.brawlerId, 'red', false, sp[0], sp[1], Math.max(1, m.level));
        rf.isRemote = true;
      }
      while (redIdx < redSpawns.length) {
        const sp = redSpawns[redIdx];
        createFighter(
          `enemy_${redIdx}`,
          botNames[(redIdx + 3) % botNames.length],
          botPool[(redIdx + 3) % botPool.length],
          'red',
          false,
          sp[0],
          sp[1],
          Math.max(1, playerLevel),
        );
        redIdx++;
      }
    }

    const resolveTeamWin = (blueWon: boolean) => {
      return player.team === 'red' ? !blueWon : blueWon;
    };

    // Dynamic arrays
    const pickups: Pickup[] = [];
    const projectiles: Projectile[] = [];
    const particles: Particle[] = [];
    const damageTexts: FloatingDamageText[] = [];
    const killFeed: { id: number; text: string; color: string; ttl: number }[] = [];
    let nextId = 1;

    // Match state
    let timeRemaining = modeDef.timerSeconds;
    let gemSpawnTimer = 1.6;
    let countdownSeconds = 0;
    let countdownTeam: 'blue' | 'red' | null = null;
    let blueGoals = 0;
    let redGoals = 0;
    let blueStars = 0;
    let redStars = 0;
    let centerStarClaimed = false;
    let bannerText: string | null = 'バトルスタート！';
    let bannerColor = '#ffe047';
    let bannerTimer = 1.8;
    let screenShake = 0;
    let goalResetTimer = 0;
    let superReadyPlayed = false;

    const showBanner = (text: string, color = '#ffe047', dur = 1.8) => {
      bannerText = text;
      bannerColor = color;
      bannerTimer = dur;
    };

    const addKillFeed = (text: string, color: string) => {
      killFeed.unshift({ id: nextId++, text, color, ttl: 3.4 });
      if (killFeed.length > 3) killFeed.pop();
    };

    const spawnDamageText = (x: number, y: number, z: number, text: string, color: string, scale = 1) => {
      _projVec.set(x, y, z).project(camera);
      const sx = (_projVec.x * 0.5 + 0.5) * container.clientWidth;
      const sy = (-_projVec.y * 0.5 + 0.5) * container.clientHeight;
      damageTexts.push({ id: nextId++, x: sx, y: sy, text, color, scale, life: 0.65 });
      if (damageTexts.length > 18) damageTexts.shift();
    };

    const spawnParticles = (x: number, y: number, z: number, color: number, count = 7, speed = 7) => {
      const geo = new THREE.OctahedronGeometry(0.22, 0);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        const a = Math.random() * Math.PI * 2;
        const s = (0.4 + Math.random() * 0.8) * speed;
        particles.push({
          x, y, z,
          vx: Math.cos(a) * s,
          vy: 2.5 + Math.random() * 4.5,
          vz: Math.sin(a) * s,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          size: 0.7 + Math.random() * 0.6,
          mesh,
        });
      }
    };

    const spawnPickup = (kind: Pickup['kind'], x: number, z: number, launch = true) => {
      const color = kind === 'gem' ? 0xd946ef : 0x4ade80;
      const geo = kind === 'gem' ? new THREE.OctahedronGeometry(0.48, 0) : new THREE.BoxGeometry(0.72, 0.72, 0.72);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.72,
        roughness: 0.18,
        metalness: 0.3,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.7, z);
      mesh.castShadow = true;
      scene.add(mesh);
      pickups.push({
        id: nextId++,
        kind,
        x,
        z,
        vy: launch ? 5.2 : 0,
        y: launch ? 0.8 : 0.7,
        mesh,
        collected: false,
      });
    };

    const isBlocked = (x: number, z: number, r: number, ignoreCrates = false): Obstacle | null => {
      for (const ob of obstacles) {
        if (ob.destroyed || ob.kind === 'bush') continue;
        if (ignoreCrates && ob.kind === 'crate') continue;
        const hw = ob.w / 2 + r;
        const hd = ob.d / 2 + r;
        if (Math.abs(x - ob.x) < hw && Math.abs(z - ob.z) < hd) return ob;
      }
      return null;
    };

    const resolveObstaclePush = (entity: { x: number; z: number }, r: number) => {
      for (const ob of obstacles) {
        if (ob.destroyed || ob.kind === 'bush') continue;
        const dx = entity.x - ob.x;
        const dz = entity.z - ob.z;
        const ox = ob.w / 2 + r - Math.abs(dx);
        const oz = ob.d / 2 + r - Math.abs(dz);
        if (ox > 0 && oz > 0) {
          if (ox < oz) entity.x += dx >= 0 ? ox : -ox;
          else entity.z += dz >= 0 ? oz : -oz;
        }
      }
      entity.x = THREE.MathUtils.clamp(entity.x, -arenaHalfW + r, arenaHalfW - r);
      entity.z = THREE.MathUtils.clamp(entity.z, -arenaHalfD + r, arenaHalfD - r);
    };

    const isEnemy = (a: Fighter, b: Fighter) => {
      if (a.id === b.id) return false;
      if (modeId === 'showdown') return true;
      return a.team !== b.team;
    };

    const damageFighter = (target: Fighter, dmg: number, attacker: Fighter | null, knockX = 0, knockZ = 0) => {
      if (!target.alive || finishedRef.current) return;
      const bDefTarget = BRAWLER_MAP[target.brawlerId];
      let mult = target.hyperActiveRemaining > 0 ? 1 - bDefTarget.hyperShieldPct / 100 : 1;
      if (target.isPlayer && playerStarPower === 'tough_guy' && target.hp <= target.maxHp * 0.4) {
        mult *= 0.7;
      }
      const dmgGearBoost = attacker?.isPlayer && playerGears.includes('damage') && attacker.hp <= attacker.maxHp * 0.5 ? 1.15 : 1;
      const finalDmg = Math.max(1, Math.round(dmg * mult * dmgGearBoost));
      target.hp -= finalDmg;
      target.hitFlash = 0.14;
      target.regenDelay = 2.6;
      if (knockX !== 0 || knockZ !== 0) {
        target.x += knockX;
        target.z += knockZ;
        resolveObstaclePush(target, 0.72);
      }
      if (attacker) {
        attacker.damageDealt += finalDmg;
        target.lastDamagedBy = attacker.id;
        attacker.superCharge = Math.min(1, attacker.superCharge + Math.min(0.28, finalDmg / 4200));
        attacker.hyperCharge = Math.min(1, attacker.hyperCharge + Math.min(0.16, finalDmg / 7800));
        if (attacker.isPlayer) {
          audio.hit();
          spawnDamageText(target.x, 2.3, target.z, String(finalDmg), attacker.hyperActiveRemaining > 0 ? '#f0abfc' : '#ffe047', finalDmg > 950 ? 1.25 : 1);
        } else if (target.isPlayer) {
          spawnDamageText(target.x, 2.3, target.z, `-${finalDmg}`, '#fb7185', 1);
          screenShake = Math.max(screenShake, 0.22);
        }
      } else if (target.isPlayer) {
        spawnDamageText(target.x, 2.3, target.z, `-${finalDmg}`, '#4ade80', 0.9);
      }

      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        target.deaths += 1;
        target.respawnTimer = modeId === 'showdown' ? 999 : 3.2;
        target.rig.root.visible = false;
        if (target.overheadEl) target.overheadEl.style.display = 'none';
        spawnParticles(target.x, 1.1, target.z, target.team === 'blue' ? 0x38bdf8 : 0xf43f5e, 14, 10);
        if (target.isPlayer || attacker?.isPlayer) {
          audio.explode();
          screenShake = Math.max(screenShake, 0.42);
        }

        const killer = fighters.find((f) => f.id === target.lastDamagedBy);
        if (killer) {
          killer.kills += 1;
          addKillFeed(`${killer.name} が ${target.name} を撃破！`, killer.team === 'blue' || killer.isPlayer ? '#7dd3fc' : '#fda4af');
        }

        // Drop ball
        if (ball.carrierId === target.id) {
          ball.carrierId = null;
          ball.x = target.x;
          ball.z = target.z;
          ball.vx = 0;
          ball.vz = 0;
        }

        // Drop gems
        if (modeId === 'gem_grab' && target.gems > 0) {
          const dropCount = target.gems;
          target.gems = 0;
          for (let i = 0; i < dropCount; i++) {
            const ang = (i / Math.max(1, dropCount)) * Math.PI * 2;
            spawnPickup('gem', target.x + Math.cos(ang) * 1.1, target.z + Math.sin(ang) * 1.1, true);
          }
        }

        // Drop cubes in showdown
        if (modeId === 'showdown') {
          const drop = Math.max(1, Math.min(4, Math.ceil((target.cubes + 1) / 2)));
          for (let i = 0; i < drop; i++) {
            const ang = (i / drop) * Math.PI * 2;
            spawnPickup('cube', target.x + Math.cos(ang) * 1.1, target.z + Math.sin(ang) * 1.1, true);
          }
          const aliveFighters = fighters.filter((f) => f.alive);
          if (target.isPlayer) {
            finishMatch(false, aliveFighters.length + 1);
          } else if (aliveFighters.length === 1 && player.alive) {
            finishMatch(true, 1);
          }
        }

        // Bounty stars
        if (modeId === 'bounty') {
          if (target.team === 'red') blueStars += target.bountyStars;
          else redStars += target.bountyStars;
          if (killer) killer.bountyStars = Math.min(7, killer.bountyStars + 1);
          target.bountyStars = 2;
          if (blueStars >= 20) finishMatch(resolveTeamWin(true));
          else if (redStars >= 20) finishMatch(resolveTeamWin(false));
        }
      }
    };

    const spawnProjectile = (
      owner: Fighter,
      dirX: number,
      dirZ: number,
      isSuper: boolean,
    ) => {
      const def = BRAWLER_MAP[owner.brawlerId];
      const stats = getBrawlerStats(owner.brawlerId, owner.isPlayer ? playerLevel : 3);
      const hyperDmgMult = owner.hyperActiveRemaining > 0 ? 1 + def.hyperDmgPct / 100 : 1;
      const ambushBonus = owner.isPlayer && playerStarPower === 'ambush' && owner.inBush && owner.brawlerId === 'piperla' ? 1.28 : 1;
      const dmgBoost = (1 + owner.cubes * 0.1) * hyperDmgMult * ambushBonus;
      const baseDmg = stats.damage * dmgBoost;
      const baseSuperDmg = stats.superDamage * dmgBoost + (owner.isPlayer && playerStarPower === 'demolition' && owner.brawlerId === 'dinabom' ? 1600 : 0);
      const baseAngle = Math.atan2(dirX, dirZ);

      // Muzzle flash burst matching Brawl Stars combat VFX
      spawnParticles(owner.x + dirX * 1.15, 1.15, owner.z + dirZ * 1.15, isSuper ? 0xffe047 : 0xfff8c2, isSuper ? 7 : 4, 5);

      // Brawl Ball kick when holding ball
      if (modeId === 'brawl_ball' && ball.carrierId === owner.id) {
        ball.carrierId = null;
        const speed = isSuper ? 27 : 18;
        ball.vx = dirX * speed;
        ball.vz = dirZ * speed;
        audio.shoot('shell');
        if (isSuper) owner.superCharge = 0;
        return;
      }

      if (owner.isPlayer) {
        if (isSuper) audio.superCast();
        else audio.shoot(def.projectileType);
      }

      // Special Supers
      if (isSuper) {
        owner.superCharge = 0;
        if (owner.brawlerId === 'brudo') {
          // Bull charge dash
          owner.dashTimer = 0.52;
          owner.dashVx = dirX * 22;
          owner.dashVz = dirZ * 22;
          spawnParticles(owner.x, 1, owner.z, 0xf59e0b, 12, 8);
          return;
        }
        if (owner.brawlerId === 'piperla') {
          // Jump escape + leave bomb
          const warn = new THREE.Mesh(
            new THREE.RingGeometry(2.2, 2.5, 24),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
          );
          warn.rotation.x = -Math.PI / 2;
          warn.position.set(owner.x, 0.08, owner.z);
          scene.add(warn);
          const bombMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.7 }),
          );
          bombMesh.position.set(owner.x, 0.6, owner.z);
          scene.add(bombMesh);
          projectiles.push({
            ownerId: owner.id, team: owner.team, kind: 'super_bomb',
            x: owner.x, z: owner.z, y: 0.6, vx: 0, vz: 0,
            startX: owner.x, startZ: owner.z, targetX: owner.x, targetZ: owner.z,
            damage: baseDmg * 1.45, radius: 3.1, range: 0, traveled: 0, isSuper: true,
            life: 0.55, maxLife: 0.55, mesh: bombMesh, warningMesh: warn, dead: false,
          });
          owner.x += dirX * 6.5;
          owner.z += dirZ * 6.5;
          resolveObstaclePush(owner, 0.72);
          spawnParticles(owner.x, 1.2, owner.z, 0x38bdf8, 10, 7);
          return;
        }
        if (owner.brawlerId === 'speek') {
          const tx = owner.x + dirX * Math.min(def.range, 9.5);
          const tz = owner.z + dirZ * Math.min(def.range, 9.5);
          const m = new THREE.Mesh(
            new THREE.CircleGeometry(3.4, 24),
            new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
          );
          m.rotation.x = -Math.PI / 2;
          m.position.set(tx, 0.09, tz);
          scene.add(m);
          projectiles.push({
            ownerId: owner.id, team: owner.team, kind: 'thorn_zone',
            x: tx, z: tz, y: 0.1, vx: 0, vz: 0,
            startX: tx, startZ: tz, targetX: tx, targetZ: tz,
            damage: baseDmg * 0.42, radius: 3.4, range: 0, traveled: 0, isSuper: true,
            life: 4.5, maxLife: 4.5, mesh: m, dead: false,
          });
          return;
        }
      }

      const pellets = isSuper ? def.superPellets : def.pellets;
      const spread = isSuper
        ? owner.brawlerId === 'rikot' ? (owner.hyperActiveRemaining > 0 ? 0.85 : 0.65) : 0.14
        : def.spreadRad;
      const speed = def.projectileSpeed * (isSuper ? 1.15 : 1) * (owner.isPlayer && playerStarPower === 'magnum_special' ? 1.11 : 1);
      const range = def.range * (isSuper ? 1.15 : 1) * (owner.isPlayer && playerStarPower === 'magnum_special' ? 1.11 : 1);
      const color = isSuper ? 0xffe047 : owner.isPlayer || owner.team === 'blue' ? 0x38bdf8 : 0xfb7185;

      for (let i = 0; i < pellets; i++) {
        const offset = pellets === 1 ? 0 : ((i / (pellets - 1)) - 0.5) * spread;
        const a = baseAngle + offset;
        const vx = Math.sin(a) * speed;
        const vz = Math.cos(a) * speed;

        const isLob = def.projectileType === 'lob';
        const tx = owner.x + Math.sin(a) * Math.min(range, 10.5);
        const tz = owner.z + Math.cos(a) * Math.min(range, 10.5);

        const size = isSuper ? (isLob ? 0.62 : 0.34) : def.projectileType === 'spike_orb' ? 0.36 : 0.25;
        const geo = isLob ? new THREE.CylinderGeometry(size * 0.8, size * 0.8, size * 1.4, 10) : new THREE.SphereGeometry(size, 8, 8);
        const mat = new THREE.MeshStandardMaterial({
          color: isLob ? 0xef4444 : color,
          emissive: color,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(owner.x, 1.1, owner.z);
        scene.add(mesh);

        let warningMesh: THREE.Mesh | undefined;
        if (isLob) {
          warningMesh = new THREE.Mesh(
            new THREE.RingGeometry(isSuper ? 2.8 : 1.7, isSuper ? 3.2 : 2.0, 20),
            new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
          );
          warningMesh.rotation.x = -Math.PI / 2;
          warningMesh.position.set(tx, 0.08, tz);
          scene.add(warningMesh);
        }

        projectiles.push({
          ownerId: owner.id,
          team: owner.team,
          kind: isSuper
            ? isLob ? 'super_bomb' : owner.brawlerId === 'rikot' ? 'super_shell' : 'super_bullet'
            : def.projectileType,
          x: owner.x,
          z: owner.z,
          y: 1.1,
          vx,
          vz,
          startX: owner.x,
          startZ: owner.z,
          targetX: tx,
          targetZ: tz,
          damage: isSuper ? baseSuperDmg : baseDmg,
          radius: isLob ? (isSuper ? 3.4 : 2.2) : size + 0.42,
          range,
          traveled: 0,
          isSuper,
          life: isLob ? 0.72 : range / speed + 0.1,
          maxLife: isLob ? 0.72 : range / speed + 0.1,
          mesh,
          warningMesh,
          dead: false,
        });
      }
    };

    const useGadget = (f: Fighter) => {
      if (!f.alive || f.gadgetCharges <= 0 || f.gadgetCooldown > 0) return;
      f.gadgetCharges -= 1;
      f.gadgetCooldown = 7;
      if (f.isPlayer) audio.superReady();

      if (f.brawlerId === 'rikot') {
        f.dashTimer = 0.24;
        f.dashVx = Math.sin(f.rotY) * 20;
        f.dashVz = Math.cos(f.rotY) * 20;
      } else if (f.brawlerId === 'kolton') {
        f.ammo = f.maxAmmo;
      } else if (f.brawlerId === 'brudo') {
        f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.25));
      } else if (f.brawlerId === 'dinabom' || f.brawlerId === 'speek') {
        const shards = 8;
        for (let i = 0; i < shards; i++) {
          const a = (i / shards) * Math.PI * 2;
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
          );
          m.position.set(f.x, 1.0, f.z);
          scene.add(m);
          projectiles.push({
            ownerId: f.id, team: f.team, kind: 'spike_shard',
            x: f.x, z: f.z, y: 1, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19,
            startX: f.x, startZ: f.z, targetX: 0, targetZ: 0,
            damage: 640, radius: 0.5, range: 6.5, traveled: 0, isSuper: false,
            life: 0.4, maxLife: 0.4, mesh: m, dead: false,
          });
        }
      } else {
        const gdx = Math.sin(f.rotY);
        const gdz = Math.cos(f.rotY);
        spawnProjectile(f, gdx, gdz, false);
        if (multiplayer && f.isPlayer) mpClient.sendBattleShoot(gdx, gdz, false);
      }
      spawnParticles(f.x, 1.1, f.z, 0x4ade80, 10, 7);
    };

    const finishMatch = (victory: boolean, placement?: number, draw = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (multiplayer) mpClient.sendMatchEnd();
      if (victory) audio.victory();
      else audio.defeat();

      let trophyDelta = 0;
      if (modeId === 'showdown') {
        const p = placement ?? 4;
        trophyDelta = p === 1 ? 10 : p === 2 ? 8 : p === 3 ? 6 : p === 4 ? 4 : p <= 6 ? 1 : -3;
      } else {
        trophyDelta = draw ? 0 : victory ? 8 : -3;
      }
      const coinsEarned = victory ? 65 + player.kills * 8 : 25 + player.kills * 5;
      const xpEarned = victory ? 95 + player.kills * 10 : 45 + player.kills * 6;

      const blueFinal = modeId === 'brawl_ball' ? blueGoals : modeId === 'bounty' ? blueStars : fighters.filter((f) => f.team === 'blue').reduce((s, f) => s + f.gems, 0);
      const redFinal = modeId === 'brawl_ball' ? redGoals : modeId === 'bounty' ? redStars : fighters.filter((f) => f.team === 'red').reduce((s, f) => s + f.gems, 0);

      onFinish({
        modeId,
        brawlerId: playerBrawlerId,
        victory,
        draw,
        placement,
        playerScore: player.team === 'red' ? redFinal : blueFinal,
        enemyScore: player.team === 'red' ? blueFinal : redFinal,
        kills: player.kills,
        deaths: player.deaths,
        damageDealt: player.damageDealt,
        trophyDelta,
        coinsEarned,
        xpEarned,
        isStarPlayer: victory && player.damageDealt >= 1500,
      });
    };

    const findNearestEnemy = (f: Fighter, maxDist = 20): Fighter | null => {
      let best: Fighter | null = null;
      let bestD = maxDist * maxDist;
      for (const other of fighters) {
        if (!other.alive || !isEnemy(f, other)) continue;
        if (other.inBush && Math.hypot(other.x - f.x, other.z - f.z) > 4.2) continue;
        const d2 = (other.x - f.x) ** 2 + (other.z - f.z) ** 2;
        if (d2 < bestD) {
          bestD = d2;
          best = other;
        }
      }
      return best;
    };

    const resetBallPositions = () => {
      ball.carrierId = null;
      ball.x = 0; ball.z = 0; ball.vx = 0; ball.vz = 0;
      for (const f of fighters) {
        f.alive = true;
        f.hp = f.maxHp;
        f.x = f.spawnX;
        f.z = f.spawnZ;
        f.respawnTimer = 0;
        f.rig.root.visible = true;
        if (f.overheadEl) f.overheadEl.style.display = 'flex';
      }
    };

    // Keyboard & mouse listeners
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'e' || k === 'q') triggerSuperRef.current = true;
      if (k === 'f' || k === ' ') {
        triggerGadgetRef.current = true;
        e.preventDefault();
      }
      if (k === 'r') triggerHyperRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const vec = new THREE.Vector3(nx, ny, 0.5).unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      if (Math.abs(dir.y) > 0.001) {
        const dist = -camera.position.y / dir.y;
        const wx = camera.position.x + dir.x * dist;
        const wz = camera.position.z + dir.z * dist;
        const dx = wx - player.x;
        const dz = wz - player.z;
        const len = Math.hypot(dx, dz);
        if (len > 0.1) {
          mouseWorldDirRef.current = { x: dx / len, z: dz / len, valid: true };
        }
      }
    };
    const onCanvasMouseDown = (e: MouseEvent) => {
      if (e.button === 0) triggerAttackRef.current = true;
      else if (e.button === 2) triggerSuperRef.current = true;
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onCanvasMouseDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // Subscribe to real-time multiplayer events when inside a room/matchmade battle
    const unsubMp: (() => void)[] = [];
    if (multiplayer) {
      unsubMp.push(
        mpClient.on('peer_state', (data) => {
          const f = fighters.find((x) => x.id === data.peerId);
          if (!f || f.isPlayer) return;
          f.isRemote = true;
          f.remoteTargetX = data.x;
          f.remoteTargetZ = data.z;
          f.remoteTargetRotY = data.rotY;
          f.maxHp = Math.max(1, data.maxHp);
          f.hp = Math.max(0, Math.min(f.maxHp, data.hp));
          f.alive = data.alive;
          f.gems = data.gems;
          f.cubes = data.cubes;
          f.bountyStars = data.bountyStars;
          if (!f.alive) {
            f.rig.root.visible = false;
            if (f.overheadEl) f.overheadEl.style.display = 'none';
          } else {
            if (f.overheadEl) f.overheadEl.style.display = 'flex';
          }
        }),
      );
      unsubMp.push(
        mpClient.on('peer_shoot', (data) => {
          const f = fighters.find((x) => x.id === data.peerId);
          if (!f || f.isPlayer || !f.alive) return;
          f.rotY = Math.atan2(data.dirX, data.dirZ);
          spawnProjectile(f, data.dirX, data.dirZ, data.isSuper);
        }),
      );
      unsubMp.push(
        mpClient.on('peer_left', (peerId) => {
          const f = fighters.find((x) => x.id === peerId);
          if (!f || f.isPlayer) return;
          f.isRemote = false;
          addKillFeed(`${f.name} が切断（AIに切替）`, '#fbbf24');
        }),
      );
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    let netAccum = 0;
    let camX = player.x;
    let camZ = player.z;
    let tickAccumulator = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 8);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed || finishedRef.current) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) bannerText = null;
      }

      if (goalResetTimer > 0) {
        goalResetTimer -= dt;
        if (goalResetTimer <= 0) resetBallPositions();
      } else {
        // Match clock
        timeRemaining = Math.max(0, timeRemaining - dt);
        if (timeRemaining <= 0) {
          if (modeId === 'brawl_ball') {
            if (blueGoals > redGoals) finishMatch(resolveTeamWin(true));
            else if (redGoals > blueGoals) finishMatch(resolveTeamWin(false));
            else finishMatch(true, undefined, true);
          } else if (modeId === 'bounty') {
            finishMatch(resolveTeamWin(blueStars >= redStars));
          } else if (modeId === 'gem_grab') {
            const bg = fighters.filter((f) => f.team === 'blue').reduce((s, f) => s + f.gems, 0);
            const rg = fighters.filter((f) => f.team === 'red').reduce((s, f) => s + f.gems, 0);
            finishMatch(resolveTeamWin(bg >= rg));
          } else {
            finishMatch(player.alive, fighters.filter((f) => f.alive).length);
          }
          return;
        }
      }

      // Gem Grab spawning + countdown
      if (modeId === 'gem_grab') {
        if (gemMineGlow) gemMineGlow.rotation.y = t * 1.1;
        gemSpawnTimer -= dt;
        if (gemSpawnTimer <= 0 && pickups.filter((p) => !p.collected).length < 10) {
          gemSpawnTimer = 6.2;
          const ang = Math.random() * Math.PI * 2;
          spawnPickup('gem', Math.cos(ang) * 1.2, Math.sin(ang) * 1.2, true);
        }
        const blueG = fighters.filter((f) => f.team === 'blue').reduce((s, f) => s + f.gems, 0);
        const redG = fighters.filter((f) => f.team === 'red').reduce((s, f) => s + f.gems, 0);
        if (blueG >= 10 && blueG > redG) {
          if (countdownTeam !== 'blue') {
            countdownTeam = 'blue';
            countdownSeconds = 15;
            showBanner(player.team === 'red' ? '敵カウントダウン！' : 'カウントダウン開始！', player.team === 'red' ? '#fb7185' : '#38bdf8', 1.7);
          } else {
            countdownSeconds -= dt;
            if (countdownSeconds <= 0) finishMatch(resolveTeamWin(true));
          }
        } else if (redG >= 10 && redG > blueG) {
          if (countdownTeam !== 'red') {
            countdownTeam = 'red';
            countdownSeconds = 15;
            showBanner(player.team === 'red' ? 'カウントダウン開始！' : '敵カウントダウン！', player.team === 'red' ? '#38bdf8' : '#fb7185', 1.7);
          } else {
            countdownSeconds -= dt;
            if (countdownSeconds <= 0) finishMatch(resolveTeamWin(false));
          }
        } else {
          countdownTeam = null;
          countdownSeconds = 0;
        }
      }

      // Showdown poison shrink
      if (modeId === 'showdown') {
        poisonRadius = Math.max(4.5, poisonRadius - dt * 0.24);
        const ring = poisonGroup.userData.ring as THREE.Mesh | undefined;
        const wall = poisonGroup.userData.wall as THREE.Mesh | undefined;
        if (ring) ring.scale.set(poisonRadius, poisonRadius, 1);
        if (wall) wall.scale.set(poisonRadius, 1, poisonRadius);

        tickAccumulator += dt;
        if (tickAccumulator >= 1.0) {
          tickAccumulator = 0;
          for (const f of fighters) {
            if (!f.alive) continue;
            if (Math.hypot(f.x, f.z) > poisonRadius) {
              damageFighter(f, 520, null);
            }
          }
        }
      }

      if (centerStar && !centerStarClaimed) {
        centerStar.rotation.y = t * 2.1;
        centerStar.position.y = 1.0 + Math.sin(t * 3.5) * 0.18;
      }

      // Player input & movement
      if (player.alive && goalResetTimer <= 0) {
        let mx = 0;
        let mz = 0;
        if (keysRef.current['w'] || keysRef.current['arrowup']) mz -= 1;
        if (keysRef.current['s'] || keysRef.current['arrowdown']) mz += 1;
        if (keysRef.current['a'] || keysRef.current['arrowleft']) mx -= 1;
        if (keysRef.current['d'] || keysRef.current['arrowright']) mx += 1;
        if (moveStickRef.current.active) {
          mx = moveStickRef.current.dx;
          mz = moveStickRef.current.dy;
        }
        const mLen = Math.hypot(mx, mz);
        if (mLen > 0.01) {
          const pDef = BRAWLER_MAP[player.brawlerId];
          const spdGear = playerGears.includes('speed') && player.inBush ? 1.15 : 1;
          const spdSp = playerStarPower === 'slick_boots' && player.brawlerId === 'kolton' ? 1.13 : 1;
          const spdHyper = player.hyperActiveRemaining > 0 ? 1 + pDef.hyperSpeedPct / 100 : 1;
          const finalSpd = pDef.moveSpeed * spdGear * spdSp * spdHyper * (player.slowTimer > 0 ? 0.65 : 1);
          player.vx = (mx / Math.max(1, mLen)) * finalSpd;
          player.vz = (mz / Math.max(1, mLen)) * finalSpd;
          player.rotY = Math.atan2(player.vx, player.vz);
        } else {
          player.vx = 0;
          player.vz = 0;
        }

        if (triggerHyperRef.current) {
          triggerHyperRef.current = false;
          if (player.hyperCharge >= 1 && (playerHyperOwned || playerLevel >= 11)) {
            player.hyperCharge = 0;
            player.hyperActiveRemaining = 5.5;
            audio.hyperActivate();
            showBanner('ハイパーチャージ発動！', '#e879f9', 1.6);
            spawnParticles(player.x, 1.3, player.z, 0xc026d3, 18, 9);
          }
        }
        if (triggerGadgetRef.current) {
          triggerGadgetRef.current = false;
          useGadget(player);
        }

        if (triggerAttackRef.current && player.ammo >= 1) {
          triggerAttackRef.current = false;
          player.ammo -= 1;
          player.regenDelay = 2.2;
          let dirX = mouseWorldDirRef.current.x;
          let dirZ = mouseWorldDirRef.current.z;
          if (aimStickRef.current.active && Math.hypot(aimStickRef.current.dx, aimStickRef.current.dy) > 0.15) {
            const al = Math.hypot(aimStickRef.current.dx, aimStickRef.current.dy);
            dirX = aimStickRef.current.dx / al;
            dirZ = aimStickRef.current.dy / al;
          } else if (autoAimAssist || !mouseWorldDirRef.current.valid) {
            const near = findNearestEnemy(player, BRAWLER_MAP[player.brawlerId].range + 2);
            if (near) {
              const dl = Math.hypot(near.x - player.x, near.z - player.z);
              if (dl > 0.01) {
                dirX = (near.x - player.x) / dl;
                dirZ = (near.z - player.z) / dl;
              }
            }
          }
          player.rotY = Math.atan2(dirX, dirZ);
          spawnProjectile(player, dirX, dirZ, false);
          if (multiplayer) mpClient.sendBattleShoot(dirX, dirZ, false);
        } else {
          triggerAttackRef.current = false;
        }

        if (triggerSuperRef.current && player.superCharge >= 1) {
          triggerSuperRef.current = false;
          let dirX = Math.sin(player.rotY);
          let dirZ = Math.cos(player.rotY);
          const near = findNearestEnemy(player, BRAWLER_MAP[player.brawlerId].range + 3);
          if (near) {
            const dl = Math.hypot(near.x - player.x, near.z - player.z);
            if (dl > 0.01) { dirX = (near.x - player.x) / dl; dirZ = (near.z - player.z) / dl; }
          } else if (mouseWorldDirRef.current.valid) {
            dirX = mouseWorldDirRef.current.x;
            dirZ = mouseWorldDirRef.current.z;
          }
          player.rotY = Math.atan2(dirX, dirZ);
          spawnProjectile(player, dirX, dirZ, true);
          if (multiplayer) mpClient.sendBattleShoot(dirX, dirZ, true);
        } else {
          triggerSuperRef.current = false;
        }

        if (player.superCharge >= 1 && !superReadyPlayed) {
          superReadyPlayed = true;
          audio.superReady();
        } else if (player.superCharge < 1) {
          superReadyPlayed = false;
        }
      }

      // Update fighters
      for (const f of fighters) {
        if (!f.alive) {
          if (modeId !== 'showdown') {
            f.respawnTimer -= dt;
            if (f.respawnTimer <= 0) {
              f.alive = true;
              f.hp = f.maxHp;
              f.ammo = f.maxAmmo;
              f.x = f.spawnX;
              f.z = f.spawnZ;
              f.rig.root.visible = true;
              if (f.overheadEl) f.overheadEl.style.display = 'flex';
            }
          }
          continue;
        }

        // Reload & Regen & Cooldowns
        if (f.ammo < f.maxAmmo) {
          f.ammo = Math.min(f.maxAmmo, f.ammo + dt / f.reloadSec);
        }
        if (f.gadgetCooldown > 0) f.gadgetCooldown = Math.max(0, f.gadgetCooldown - dt);
        if (f.hyperActiveRemaining > 0) f.hyperActiveRemaining = Math.max(0, f.hyperActiveRemaining - dt);
        if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
        if (f.regenDelay > 0) f.regenDelay -= dt;
        else if (f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.13 * dt));
        }

        // Remote player smooth interpolation (skip Bot AI)
        if (f.isRemote) {
          const prevX = f.x;
          const prevZ = f.z;
          f.x = THREE.MathUtils.damp(f.x, f.remoteTargetX, 14, dt);
          f.z = THREE.MathUtils.damp(f.z, f.remoteTargetZ, 14, dt);
          f.vx = (f.x - prevX) / Math.max(dt, 0.001);
          f.vz = (f.z - prevZ) / Math.max(dt, 0.001);
          f.rotY = f.remoteTargetRotY;
        }

        // Bot AI
        if (!f.isPlayer && !f.isRemote && goalResetTimer <= 0) {
          f.aiThinkTimer -= dt;
          const enemy = findNearestEnemy(f, 15);
          const def = BRAWLER_MAP[f.brawlerId];
          if (f.aiThinkTimer <= 0) {
            f.aiThinkTimer = 0.45 + Math.random() * 0.4;
            if (Math.random() < 0.35) f.aiStrafeDir *= -1;
            if (modeId === 'brawl_ball') {
              if (ball.carrierId === f.id) {
                f.aiTargetX = 0;
                f.aiTargetZ = f.team === 'blue' ? -arenaHalfD + 2 : arenaHalfD - 2;
              } else {
                f.aiTargetX = ball.x;
                f.aiTargetZ = ball.z;
              }
            } else if (modeId === 'gem_grab') {
              const p = pickups.find((pk) => !pk.collected);
              if (f.gems >= 4 && f.hp < f.maxHp * 0.65) {
                f.aiTargetX = f.spawnX;
                f.aiTargetZ = f.spawnZ;
              } else if (p) {
                f.aiTargetX = p.x;
                f.aiTargetZ = p.z;
              } else {
                f.aiTargetX = (Math.random() - 0.5) * 10;
                f.aiTargetZ = (Math.random() - 0.5) * 8;
              }
            } else if (modeId === 'showdown') {
              if (Math.hypot(f.x, f.z) > poisonRadius - 3) {
                f.aiTargetX = 0; f.aiTargetZ = 0;
              } else {
                const p = pickups.find((pk) => !pk.collected);
                if (p) { f.aiTargetX = p.x; f.aiTargetZ = p.z; }
                else if (enemy) { f.aiTargetX = enemy.x; f.aiTargetZ = enemy.z; }
                else { f.aiTargetX = (Math.random() - 0.5) * 16; f.aiTargetZ = (Math.random() - 0.5) * 16; }
              }
            } else {
              if (enemy) { f.aiTargetX = enemy.x; f.aiTargetZ = enemy.z; }
              else { f.aiTargetX = (Math.random() - 0.5) * 12; f.aiTargetZ = (Math.random() - 0.5) * 12; }
            }
          }

          let dx = f.aiTargetX - f.x;
          let dz = f.aiTargetZ - f.z;
          const dist = Math.hypot(dx, dz);
          if (enemy && Math.hypot(enemy.x - f.x, enemy.z - f.z) < def.range * 0.85 && ball.carrierId !== f.id) {
            // Strafe around target
            const ex = enemy.x - f.x;
            const ez = enemy.z - f.z;
            const el = Math.max(0.1, Math.hypot(ex, ez));
            dx = -ez * f.aiStrafeDir / el;
            dz = ex * f.aiStrafeDir / el;
          } else if (dist > 0.4) {
            dx /= dist; dz /= dist;
          } else {
            dx = 0; dz = 0;
          }
          const spd = def.moveSpeed * 0.72 * (f.slowTimer > 0 ? 0.65 : 1);
          f.vx = dx * spd;
          f.vz = dz * spd;

          if (enemy) {
            const ex = enemy.x - f.x;
            const ez = enemy.z - f.z;
            const el = Math.hypot(ex, ez);
            if (el < def.range + 1 && f.ammo >= 1 && Math.random() < dt * 1.45) {
              f.rotY = Math.atan2(ex, ez);
              const useSup = f.superCharge >= 1 && Math.random() < 0.45;
              if (!useSup) f.ammo -= 1;
              spawnProjectile(f, ex / el, ez / el, useSup);
            }
          } else if (Math.hypot(f.vx, f.vz) > 0.1) {
            f.rotY = Math.atan2(f.vx, f.vz);
          }

          // AI Brawl ball kick to goal
          if (modeId === 'brawl_ball' && ball.carrierId === f.id) {
            const goalZ = f.team === 'blue' ? -arenaHalfD + 1 : arenaHalfD - 1;
            if (Math.abs(f.z - goalZ) < 10) {
              const gx = 0 - f.x;
              const gz = goalZ - f.z;
              const gl = Math.hypot(gx, gz);
              spawnProjectile(f, gx / gl, gz / gl, false);
            }
          }
        }

        // Dash or normal motion
        if (f.dashTimer > 0) {
          f.dashTimer -= dt;
          f.x += f.dashVx * dt;
          f.z += f.dashVz * dt;
          // Bull charge hit & break walls
          if (f.brawlerId === 'brudo') {
            for (const ob of obstacles) {
              if (!ob.destroyed && ob.kind !== 'bush' && Math.abs(f.x - ob.x) < ob.w / 2 + 1.1 && Math.abs(f.z - ob.z) < ob.d / 2 + 1.1) {
                ob.destroyed = true;
                ob.mesh.visible = false;
                spawnParticles(ob.x, 1, ob.z, 0xb45309, 9, 8);
              }
            }
            for (const other of fighters) {
              if (other.alive && isEnemy(f, other) && Math.hypot(other.x - f.x, other.z - f.z) < 1.6) {
                damageFighter(other, 950, f, Math.sign(f.dashVx) * 1.1, Math.sign(f.dashVz) * 1.1);
              }
            }
          }
        } else if (!f.isRemote) {
          f.x += f.vx * dt;
          f.z += f.vz * dt;
        }
        if (!f.isRemote) resolveObstaclePush(f, 0.72);

        // Bush check
        f.inBush = obstacles.some(
          (ob) => ob.kind === 'bush' && !ob.destroyed && Math.abs(f.x - ob.x) < ob.w / 2 + 0.3 && Math.abs(f.z - ob.z) < ob.d / 2 + 0.3,
        );

        // Rig visual update
        const speedNow = Math.hypot(f.vx, f.vz);
        f.rig.root.position.set(f.x, 0, f.z);
        f.rig.root.rotation.y = f.rotY;
        const hidden = f.inBush && !f.isPlayer && isEnemy(player, f) && Math.hypot(f.x - player.x, f.z - player.z) > 4.2;
        f.rig.root.visible = !hidden;
        if (speedNow > 0.5) {
          const swing = Math.sin(t * 14) * 0.55;
          f.rig.leftLeg.rotation.x = swing;
          f.rig.rightLeg.rotation.x = -swing;
          f.rig.body.position.y = 0.6 + Math.abs(Math.cos(t * 14)) * 0.08;
        } else {
          f.rig.leftLeg.rotation.x = 0;
          f.rig.rightLeg.rotation.x = 0;
          f.rig.body.position.y = 0.6 + Math.sin(t * 3.5) * 0.03;
        }
        (f.rig.superRing.material as THREE.MeshBasicMaterial).opacity = f.superCharge >= 1 ? 0.88 : 0;
        f.rig.superRing.rotation.z = t * 2.4;
        (f.rig.hyperAura.material as THREE.MeshBasicMaterial).opacity = f.hyperActiveRemaining > 0 ? 0.34 : 0;
        f.rig.hyperAura.rotation.y = -t * 5;

        if (f.hitFlash > 0) {
          f.hitFlash -= dt;
          f.rig.meshes.forEach((m) => ((m.material as THREE.MeshStandardMaterial).emissive?.setHex(0xffffff)));
          f.rig.meshes.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.65; });
        } else {
          f.rig.meshes.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0; });
        }

        // Bounty center star pickup
        if (centerStar && !centerStarClaimed && Math.hypot(f.x, f.z) < 1.55) {
          centerStarClaimed = true;
          centerStar.visible = false;
          if (f.team === 'blue') blueStars += 1;
          else redStars += 1;
          if (f.isPlayer) audio.pickupGem();
        }

        // Project overhead health bar
        if (f.overheadEl && !hidden) {
          f.overheadEl.style.display = 'flex';
          _projVec.set(f.x, 3.05, f.z).project(camera);
          const sx = (_projVec.x * 0.5 + 0.5) * container.clientWidth;
          const sy = (-_projVec.y * 0.5 + 0.5) * container.clientHeight;
          f.overheadEl.style.left = `${sx}px`;
          f.overheadEl.style.top = `${sy}px`;
          if (f.hpFillEl) f.hpFillEl.style.width = `${Math.max(0, (f.hp / f.maxHp) * 100)}%`;
          if (f.hpTextEl) f.hpTextEl.textContent = String(f.hp);
          if (f.badgeEl) {
            if (modeId === 'gem_grab' && f.gems > 0) {
              f.badgeEl.className = 'text-[11px] font-black leading-none mb-0.5 px-1.5 py-0.5 rounded bg-fuchsia-900/90 border border-fuchsia-300 text-fuchsia-200 whitespace-nowrap';
              f.badgeEl.textContent = `◆ ${f.gems}`;
            } else if (modeId === 'showdown' && f.cubes > 0) {
              f.badgeEl.className = 'text-[11px] font-black leading-none mb-0.5 px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-300 text-emerald-200 whitespace-nowrap';
              f.badgeEl.textContent = `■ ${f.cubes}`;
            } else if (modeId === 'bounty') {
              f.badgeEl.className = 'text-[11px] font-black leading-none mb-0.5 px-1.5 py-0.5 rounded bg-amber-900/90 border border-amber-300 text-amber-200 whitespace-nowrap';
              f.badgeEl.textContent = `★ ${f.bountyStars}`;
            } else {
              f.badgeEl.className = 'hidden';
            }
          }
        } else if (f.overheadEl) {
          f.overheadEl.style.display = 'none';
        }
      }

      // Fade bushes player is inside
      for (const ob of obstacles) {
        if (ob.kind === 'bush' && !ob.destroyed) {
          const nearPlayer = Math.abs(player.x - ob.x) < ob.w / 2 + 1.5 && Math.abs(player.z - ob.z) < ob.d / 2 + 1.5;
          (ob.mesh.material as THREE.MeshStandardMaterial).opacity = nearPlayer ? 0.42 : 0.94;
        }
      }

      // Brawl ball physics
      if (modeId === 'brawl_ball' && ball.mesh && goalResetTimer <= 0) {
        if (ball.carrierId) {
          const carrier = fighters.find((f) => f.id === ball.carrierId);
          if (carrier && carrier.alive) {
            ball.x = carrier.x + Math.sin(carrier.rotY) * 1.1;
            ball.z = carrier.z + Math.cos(carrier.rotY) * 1.1;
          } else {
            ball.carrierId = null;
          }
        } else {
          ball.x += ball.vx * dt;
          ball.z += ball.vz * dt;
          ball.vx *= Math.pow(0.28, dt);
          ball.vz *= Math.pow(0.28, dt);
          if (Math.abs(ball.x) > arenaHalfW - 0.8) {
            ball.vx *= -0.7;
            ball.x = THREE.MathUtils.clamp(ball.x, -arenaHalfW + 0.8, arenaHalfW - 0.8);
          }
          if (Math.abs(ball.z) > arenaHalfD - 0.8) {
            if (Math.abs(ball.x) < goalHalfW) {
              if (ball.z < 0) {
                blueGoals += 1;
                audio.goal();
                showBanner(player.team === 'red' ? '失点！ 青チーム得点！' : 'ゴール！ 青チーム得点！', player.team === 'red' ? '#fb7185' : '#38bdf8', 2.0);
                if (blueGoals >= 2) finishMatch(resolveTeamWin(true));
                else goalResetTimer = 1.6;
              } else {
                redGoals += 1;
                audio.goal();
                showBanner(player.team === 'red' ? 'ゴール！ 赤チーム得点！' : '失点！ 赤チーム得点！', player.team === 'red' ? '#38bdf8' : '#fb7185', 2.0);
                if (redGoals >= 2) finishMatch(resolveTeamWin(false));
                else goalResetTimer = 1.6;
              }
            } else {
              ball.vz *= -0.7;
              ball.z = THREE.MathUtils.clamp(ball.z, -arenaHalfD + 0.8, arenaHalfD - 0.8);
            }
          }
          // Pick up ball
          for (const f of fighters) {
            if (f.alive && Math.hypot(f.x - ball.x, f.z - ball.z) < 1.25) {
              ball.carrierId = f.id;
              break;
            }
          }
        }
        ball.mesh.position.set(ball.x, 0.75, ball.z);
        ball.mesh.rotation.x += (ball.vz * dt) * 1.1;
        ball.mesh.rotation.z -= (ball.vx * dt) * 1.1;
      }

      // Pickups update
      for (const pk of pickups) {
        if (pk.collected) continue;
        if (pk.y > 0.7 || pk.vy > 0) {
          pk.y += pk.vy * dt;
          pk.vy -= 18 * dt;
          if (pk.y < 0.7) { pk.y = 0.7; pk.vy = 0; }
        }
        pk.mesh.position.set(pk.x, pk.y + Math.sin(t * 4 + pk.id) * 0.14, pk.z);
        pk.mesh.rotation.y = t * 2.4;
        for (const f of fighters) {
          if (!f.alive) continue;
          if (Math.hypot(f.x - pk.x, f.z - pk.z) < 1.35) {
            pk.collected = true;
            scene.remove(pk.mesh);
            if (pk.kind === 'gem') f.gems += 1;
            else {
              f.cubes += 1;
              f.maxHp += 400;
              f.hp = Math.min(f.maxHp, f.hp + 400);
            }
            if (f.isPlayer) audio.pickupGem();
            spawnParticles(pk.x, 1, pk.z, pk.kind === 'gem' ? 0xd946ef : 0x4ade80, 6, 5);
            break;
          }
        }
      }

      // Projectiles update
      for (const pr of projectiles) {
        if (pr.dead) continue;
        pr.life -= dt;

        if (pr.kind === 'thorn_zone') {
          if (Math.random() < dt * 8) {
            for (const f of fighters) {
              if (!f.alive) continue;
              const owner = fighters.find((x) => x.id === pr.ownerId);
              if (owner && isEnemy(owner, f) && Math.hypot(f.x - pr.x, f.z - pr.z) < pr.radius) {
                damageFighter(f, pr.damage * 0.45, owner);
                f.slowTimer = 0.4;
              }
            }
          }
          if (pr.life <= 0) {
            pr.dead = true;
            scene.remove(pr.mesh);
          }
          continue;
        }

        if (pr.kind === 'lob' || pr.kind === 'super_bomb') {
          const prog = 1 - Math.max(0, pr.life / pr.maxLife);
          pr.x = THREE.MathUtils.lerp(pr.startX, pr.targetX, prog);
          pr.z = THREE.MathUtils.lerp(pr.startZ, pr.targetZ, prog);
          pr.y = 0.8 + Math.sin(prog * Math.PI) * 5.2;
          pr.mesh.position.set(pr.x, pr.y, pr.z);
          pr.mesh.rotation.x += dt * 10;
          if (pr.life <= 0) {
            pr.dead = true;
            scene.remove(pr.mesh);
            if (pr.warningMesh) scene.remove(pr.warningMesh);
            spawnParticles(pr.x, 0.9, pr.z, 0xf97316, 14, 9);
            const owner = fighters.find((x) => x.id === pr.ownerId) ?? null;
            if (owner?.isPlayer || Math.hypot(player.x - pr.x, player.z - pr.z) < 8) audio.explode();
            screenShake = Math.max(screenShake, 0.25);
            for (const f of fighters) {
              if (f.alive && owner && isEnemy(owner, f) && Math.hypot(f.x - pr.x, f.z - pr.z) < pr.radius) {
                damageFighter(f, pr.damage, owner);
              }
            }
            for (const ob of obstacles) {
              if (ob.destroyed) continue;
              if (ob.kind === 'crate' && Math.hypot(ob.x - pr.x, ob.z - pr.z) < pr.radius + 0.8) {
                ob.hp -= pr.damage;
                if (ob.hp <= 0) {
                  ob.destroyed = true; ob.mesh.visible = false;
                  spawnPickup('cube', ob.x, ob.z, true);
                }
              } else if (pr.kind === 'super_bomb' && ob.kind !== 'bush' && Math.hypot(ob.x - pr.x, ob.z - pr.z) < pr.radius) {
                ob.destroyed = true; ob.mesh.visible = false;
              }
            }
          }
          continue;
        }

        // Straight projectiles
        pr.x += pr.vx * dt;
        pr.z += pr.vz * dt;
        pr.traveled += Math.hypot(pr.vx * dt, pr.vz * dt);
        pr.mesh.position.set(pr.x, pr.y, pr.z);

        const hitOb = isBlocked(pr.x, pr.z, 0.25);
        if (hitOb) {
          if (hitOb.kind === 'crate') {
            hitOb.hp -= pr.damage;
            if (hitOb.hp <= 0) {
              hitOb.destroyed = true;
              hitOb.mesh.visible = false;
              spawnParticles(hitOb.x, 1, hitOb.z, 0x854d0e, 9, 7);
              spawnPickup('cube', hitOb.x, hitOb.z, true);
            }
            pr.dead = true;
          } else if (pr.isSuper && (pr.kind === 'super_shell' || pr.kind === 'super_bullet')) {
            hitOb.destroyed = true;
            hitOb.mesh.visible = false;
            spawnParticles(hitOb.x, 1, hitOb.z, 0xb45309, 8, 7);
          } else {
            pr.dead = true;
          }
        }

        const owner = fighters.find((x) => x.id === pr.ownerId) ?? null;
        if (!pr.dead) {
          for (const f of fighters) {
            if (!f.alive || !owner || !isEnemy(owner, f)) continue;
            if (Math.hypot(f.x - pr.x, f.z - pr.z) < pr.radius + 0.65) {
              const distMult = pr.kind === 'sniper' ? 0.45 + Math.min(1, pr.traveled / pr.range) * 0.85 : 1;
              damageFighter(
                f,
                pr.damage * distMult,
                owner,
                pr.kind === 'super_shell' ? Math.sign(pr.vx) * 0.9 : 0,
                pr.kind === 'super_shell' ? Math.sign(pr.vz) * 0.9 : 0,
              );
              spawnParticles(pr.x, 1.1, pr.z, pr.isSuper ? 0xffe047 : 0xffffff, 4, 5);
              if (pr.kind !== 'super_bullet') pr.dead = true;
              break;
            }
          }
        }

        if (pr.dead || pr.life <= 0 || pr.traveled >= pr.range) {
          if (pr.kind === 'spike_orb') {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              const sm = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
              sm.position.set(pr.x, 1.0, pr.z);
              sm.rotation.set(Math.PI / 2, 0, -a);
              scene.add(sm);
              projectiles.push({
                ownerId: pr.ownerId, team: pr.team, kind: 'spike_shard',
                x: pr.x, z: pr.z, y: 1.0, vx: Math.sin(a) * 18, vz: Math.cos(a) * 18,
                startX: pr.x, startZ: pr.z, targetX: 0, targetZ: 0,
                damage: pr.damage * 0.48, radius: 0.42, range: 5.5, traveled: 0, isSuper: false,
                life: 0.34, maxLife: 0.34, mesh: sm, dead: false,
              });
            }
          }
          pr.dead = true;
          scene.remove(pr.mesh);
        }
      }

      // Prune dead projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (projectiles[i].dead) projectiles.splice(i, 1);
      }

      // Particles update
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vy -= 18 * dt;
        pt.mesh.position.set(pt.x, Math.max(0.1, pt.y), pt.z);
        pt.mesh.scale.setScalar(pt.size * (pt.life / pt.maxLife));
      }

      // Floating damage texts & kill feed aging
      for (let i = damageTexts.length - 1; i >= 0; i--) {
        damageTexts[i].life -= dt;
        damageTexts[i].y -= 42 * dt;
        if (damageTexts[i].life <= 0) damageTexts.splice(i, 1);
      }
      for (let i = killFeed.length - 1; i >= 0; i--) {
        killFeed[i].ttl -= dt;
        if (killFeed[i].ttl <= 0) killFeed.splice(i, 1);
      }

      // Camera smooth follow + shake
      camX = THREE.MathUtils.damp(camX, THREE.MathUtils.clamp(player.x, -arenaHalfW + 8, arenaHalfW - 8), 7, dt);
      camZ = THREE.MathUtils.damp(camZ, THREE.MathUtils.clamp(player.z, -arenaHalfD + 8, arenaHalfD - 10), 7, dt);
      const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 1.4 : 0;
      const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 1.1 : 0;
      screenShake = Math.max(0, screenShake - dt * 1.6);
      camera.position.set(camX + shakeX, 20.5 + shakeY, camZ + 17.5);
      camera.lookAt(camX, 0, camZ - 0.8);

      // Send local player state at ~15Hz in multiplayer matches
      if (multiplayer) {
        netAccum += dt;
        if (netAccum >= 0.066) {
          netAccum = 0;
          mpClient.sendBattleState({
            x: player.x,
            z: player.z,
            rotY: player.rotY,
            hp: player.hp,
            maxHp: player.maxHp,
            alive: player.alive,
            gems: player.gems,
            cubes: player.cubes,
            bountyStars: player.bountyStars,
          });
        }
      }

      // Throttled HUD snapshot push (~18Hz)
      hudAccum += dt;
      if (hudAccum >= 0.055) {
        hudAccum = 0;
        const blueScore =
          modeId === 'brawl_ball' ? blueGoals
            : modeId === 'bounty' ? blueStars
              : fighters.filter((f) => f.team === 'blue').reduce((s, f) => s + f.gems, 0);
        const redScore =
          modeId === 'brawl_ball' ? redGoals
            : modeId === 'bounty' ? redStars
              : fighters.filter((f) => f.team === 'red').reduce((s, f) => s + f.gems, 0);
        setHud({
          modeId,
          timeRemaining,
          blueScore: player.team === 'red' ? redScore : blueScore,
          redScore: player.team === 'red' ? blueScore : redScore,
          aliveCount: fighters.filter((f) => f.alive).length,
          countdownSeconds,
          countdownTeam,
          playerHp: player.hp,
          playerMaxHp: player.maxHp,
          playerAmmo: player.ammo,
          maxAmmo: player.maxAmmo,
          superCharge: player.superCharge,
          hyperCharge: player.hyperCharge,
          hyperActiveRemaining: player.hyperActiveRemaining,
          gadgetCharges: player.gadgetCharges,
          gadgetCooldown: player.gadgetCooldown,
          playerGems: player.gems,
          playerCubes: player.cubes,
          hasBall: ball.carrierId === player.id,
          respawnTimer: player.alive ? 0 : player.respawnTimer,
          kills: player.kills,
          bannerText,
          bannerColor,
          inBush: player.inBush,
          killFeed: killFeed.map((k) => ({ id: k.id, text: k.text, color: k.color })),
          damageTexts: damageTexts.map((d) => ({ ...d })),
        });
      }

      renderer.render(scene, camera);
      if (isSw) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      unsubMp.forEach((fn) => fn());
      if (multiplayer) mpClient.sendMatchEnd();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onCanvasMouseDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      groundTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [modeId, playerBrawlerId, playerLevel, playerName, autoAimAssist, fixedJoystick, multiplayer]);

  // Virtual joystick pointer handlers
  const handleMoveStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    moveStickRef.current = {
      active: true,
      dx: 0,
      dy: 0,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
    setMoveKnob({ x: 0, y: 0, active: true });
  };
  const handleMoveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!moveStickRef.current.active || moveStickRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - moveStickRef.current.originX;
    const dy = e.clientY - moveStickRef.current.originY;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    moveStickRef.current.dx = (dx * scale) / maxR;
    moveStickRef.current.dy = (dy * scale) / maxR;
    setMoveKnob({ x: dx * scale, y: dy * scale, active: true });
  };
  const handleMoveEnd = () => {
    moveStickRef.current.active = false;
    moveStickRef.current.dx = 0;
    moveStickRef.current.dy = 0;
    moveStickRef.current.pointerId = null;
    setMoveKnob({ x: 0, y: 0, active: false });
  };

  const handleAimStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    aimStickRef.current = { active: true, dx: 0, dy: 0, pointerId: e.pointerId };
    setAimKnob({ x: 0, y: 0, active: true });
  };
  const handleAimDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!aimStickRef.current.active || aimStickRef.current.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxR = 36;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    aimStickRef.current.dx = (dx * scale) / maxR;
    aimStickRef.current.dy = (dy * scale) / maxR;
    setAimKnob({ x: dx * scale, y: dy * scale, active: true });
  };
  const handleAimEnd = () => {
    triggerAttackRef.current = true;
    aimStickRef.current.active = false;
    aimStickRef.current.pointerId = null;
    setAimKnob({ x: 0, y: 0, active: false });
  };

  const mins = Math.floor(hud.timeRemaining / 60);
  const secs = Math.floor(hud.timeRemaining % 60);
  const superReady = hud.superCharge >= 1;
  const hyperReady = hud.hyperCharge >= 1;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c1438]">
      {/* Dedicated WebGL container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Overhead health bars */}
      <div ref={overheadLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden z-10" />

      {/* Floating damage numbers */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {hud.damageTexts.map((d) => (
          <div
            key={d.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-brawl font-black text-stroke-md tabular-nums"
            style={{
              left: `${d.x}px`,
              top: `${d.y}px`,
              color: d.color,
              fontSize: `${22 * d.scale}px`,
              opacity: Math.min(1, d.life * 2.2),
            }}
          >
            {d.text}
          </div>
        ))}
      </div>

      {/* Top scoreboard bar (authentic Brawl Stars HUD) */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex items-start justify-between px-4">
        {/* Exit button */}
        <button
          onClick={() => {
            audio.click();
            onExit();
          }}
          className="pointer-events-auto brawl-btn brawl-btn-slate rounded-xl px-3.5 py-2 text-xs font-black text-white whitespace-nowrap shrink-0"
        >
          撤退
        </button>

        {/* Center score / alive counter */}
        <div className="flex flex-col items-center gap-1">
          {modeId === 'showdown' ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[#180c2e]/85 border-[3px] border-[#180c2e] px-5 py-1.5 shadow-[0_4px_0_#090418]">
              <span className="text-xs font-black text-emerald-300">残りファイター</span>
              <span className="font-brawl text-3xl text-yellow-300 text-stroke-md tabular-nums leading-none">
                {hud.aliveCount}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="skew-brawl flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#1d4ed8] border-[3px] border-[#180c2e] px-4 py-1 shadow-[0_4px_0_#090418]">
                <span className="unskew-brawl font-brawl text-2xl text-white text-stroke-md tabular-nums leading-none">
                  {hud.blueScore}
                </span>
              </div>
              <div className="rounded-xl bg-[#180c2e]/90 border-[3px] border-[#180c2e] px-3 py-1.5 shadow-[0_4px_0_#090418]">
                <span className="font-brawl text-lg text-white tabular-nums leading-none">
                  {mins}:{String(secs).padStart(2, '0')}
                </span>
              </div>
              <div className="skew-brawl flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#fb7185] to-[#be123c] border-[3px] border-[#180c2e] px-4 py-1 shadow-[0_4px_0_#090418]">
                <span className="unskew-brawl font-brawl text-2xl text-white text-stroke-md tabular-nums leading-none">
                  {hud.redScore}
                </span>
              </div>
            </div>
          )}

          {hud.countdownTeam && (
            <div
              className="rounded-xl px-4 py-1 border-[3px] border-[#180c2e] font-brawl text-xl text-white text-stroke-md tabular-nums animate-pop-in"
              style={{ background: hud.countdownTeam === 'blue' ? '#0284c7' : '#e11d48' }}
            >
              残り {Math.ceil(hud.countdownSeconds)} 秒
            </div>
          )}
        </div>

        {/* Kill feed right */}
        <div className="flex flex-col items-end gap-1 min-w-[140px]">
          <div className="rounded-xl bg-[#180c2e]/80 border-2 border-[#180c2e] px-3 py-1 text-xs font-black text-yellow-200 tabular-nums">
            撃破 {hud.kills}
          </div>
          {hud.killFeed.map((k) => (
            <div
              key={k.id}
              className="rounded-lg bg-[#180c2e]/82 px-2.5 py-0.5 text-[11px] font-black whitespace-nowrap"
              style={{ color: k.color }}
            >
              {k.text}
            </div>
          ))}
        </div>
      </div>

      {/* Center announcement banner */}
      {hud.bannerText && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center">
          <div
            className="skew-brawl rounded-2xl border-[4px] border-[#180c2e] bg-[#180c2e]/88 px-7 py-2 shadow-[0_6px_0_#090418] animate-pop-in"
          >
            <span
              className="unskew-brawl block font-brawl-jp text-2xl sm:text-3xl font-black text-stroke-lg"
              style={{ color: hud.bannerColor }}
            >
              {hud.bannerText}
            </span>
          </div>
        </div>
      )}

      {/* Respawn overlay */}
      {hud.respawnTimer > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/30">
          <div className="rounded-2xl border-[4px] border-[#180c2e] bg-[#180c2e]/92 px-8 py-4 text-center shadow-[0_6px_0_#090418]">
            <div className="text-sm font-black text-rose-300">やられてしまった！</div>
            <div className="font-brawl text-4xl text-yellow-300 text-stroke-lg tabular-nums">
              {Math.ceil(hud.respawnTimer)}
            </div>
            <div className="text-xs font-bold text-white/80">リスポーン中…</div>
          </div>
        </div>
      )}

      {/* Bottom twin-stick HUD (Brawl Stars exact layout) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex items-end justify-between px-5 sm:px-8">
        {/* Left: Blue virtual movement joystick */}
        <div className="flex flex-col items-start gap-2">
          <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-[#180c2e]/75 px-2.5 py-1 text-[11px] font-black text-sky-200 border border-white/15">
            <span>WASD 移動</span>
            <span>·</span>
            <span>クリック 攻撃</span>
            <span>·</span>
            <span>E 必殺</span>
            <span>·</span>
            <span>F ガジェット</span>
            <span>·</span>
            <span>R ハイパー</span>
          </div>
          <div
            onPointerDown={handleMoveStart}
            onPointerMove={handleMoveDrag}
            onPointerUp={handleMoveEnd}
            onPointerCancel={handleMoveEnd}
            className="pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border-[4px] border-sky-300/70 bg-sky-900/35 shadow-[0_4px_0_rgba(0,0,0,0.45)] cursor-pointer"
          >
            <div
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-full border-[3.5px] border-[#180c2e] bg-gradient-to-b from-[#60efff] to-[#2563eb] shadow-[0_4px_0_#0f172a]"
              style={{ transform: `translate(${moveKnob.x}px, ${moveKnob.y}px)` }}
            />
          </div>
        </div>

        {/* Center: Player 3-bar Ammo gauge + HP */}
        <div className="hidden md:flex flex-col items-center gap-1.5 pb-1">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => {
              const fill = Math.max(0, Math.min(1, hud.playerAmmo - idx));
              return (
                <div
                  key={idx}
                  className="h-4 w-16 rounded-md border-[3px] border-[#180c2e] bg-[#180c2e]/90 overflow-hidden shadow-[0_2px_0_#090418]"
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${fill * 100}%`,
                      background: fill >= 1 ? 'linear-gradient(180deg,#ff9a3c 0%,#ff5e00 100%)' : '#94a3b8',
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-xs font-black text-white text-stroke-sm tabular-nums">
            <span>HP {hud.playerHp} / {hud.playerMaxHp}</span>
            {hud.inBush && <span className="text-emerald-300">・隠密中</span>}
            {hud.hasBall && <span className="text-yellow-300">・ボール保持</span>}
          </div>
        </div>

        {/* Right: Hypercharge + Gadget + Super + Attack stick */}
        <div className="pointer-events-auto relative flex items-end gap-3">
          {/* Hypercharge button */}
          <button
            onClick={() => { triggerHyperRef.current = true; }}
            disabled={!hyperReady}
            className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-full border-[3.5px] border-[#180c2e] shadow-[0_4px_0_#090418] transition-transform ${
              hyperReady
                ? 'bg-gradient-to-b from-[#f0abfc] via-[#a855f7] to-[#6b21a8] scale-105 cursor-pointer animate-battle-glow'
                : 'bg-[#1e1b38]/85 opacity-70 cursor-default'
            }`}
            title="ハイパーチャージ (R)"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill={hyperReady ? '#fef08a' : '#94a3b8'}>
              <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" stroke="#180c2e" strokeWidth="1.5" />
            </svg>
            <span className="text-[9px] font-black text-white tabular-nums leading-none">
              {hud.hyperActiveRemaining > 0 ? '発動中' : `${Math.round(hud.hyperCharge * 100)}%`}
            </span>
          </button>

          {/* Gadget button */}
          <button
            onClick={() => { triggerGadgetRef.current = true; }}
            disabled={hud.gadgetCharges <= 0 || hud.gadgetCooldown > 0}
            className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-full border-[3.5px] border-[#180c2e] shadow-[0_4px_0_#090418] ${
              hud.gadgetCharges > 0 && hud.gadgetCooldown <= 0
                ? 'bg-gradient-to-b from-[#74ff52] to-[#16a34a] cursor-pointer active:scale-95'
                : 'bg-[#1e293b]/85 opacity-75 cursor-default'
            }`}
            title="ガジェット (F)"
          >
            <span className="font-brawl text-lg text-white text-stroke-sm leading-none">
              {hud.gadgetCooldown > 0 ? Math.ceil(hud.gadgetCooldown) : 'G'}
            </span>
            <span className="text-[10px] font-black text-yellow-200 leading-none">残{hud.gadgetCharges}</span>
          </button>

          {/* Yellow Super button */}
          <button
            onClick={() => { triggerSuperRef.current = true; }}
            disabled={!superReady}
            className={`relative flex h-20 w-20 flex-col items-center justify-center rounded-full border-[4px] border-[#180c2e] shadow-[0_5px_0_#090418] transition-transform ${
              superReady
                ? 'bg-gradient-to-b from-[#ffef5e] via-[#ffc400] to-[#d97706] scale-105 cursor-pointer animate-battle-glow active:scale-95'
                : 'bg-[#2a2346]/85 opacity-80 cursor-default'
            }`}
            title="必殺技 (E)"
          >
            <svg viewBox="0 0 24 24" className="w-8 h-8" fill={superReady ? '#ffffff' : '#94a3b8'}>
              <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" stroke="#180c2e" strokeWidth="1.6" />
            </svg>
            <span className="text-[10px] font-black text-white text-stroke-sm leading-none tabular-nums">
              {superReady ? '必殺!' : `${Math.round(hud.superCharge * 100)}%`}
            </span>
          </button>

          {/* Red Attack joystick / button */}
          <div
            onPointerDown={handleAimStart}
            onPointerMove={handleAimDrag}
            onPointerUp={handleAimEnd}
            onPointerCancel={handleAimEnd}
            className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border-[4px] border-rose-300/75 bg-rose-900/35 shadow-[0_5px_0_rgba(0,0,0,0.45)] cursor-pointer"
          >
            <div
              className="flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center rounded-full border-[4px] border-[#180c2e] bg-gradient-to-b from-[#ff6b72] via-[#e62632] to-[#9f1239] shadow-[0_4px_0_#4c0519]"
              style={{ transform: `translate(${aimKnob.x}px, ${aimKnob.y}px)` }}
            >
              <span className="font-brawl-jp text-sm font-black text-white text-stroke-sm">攻撃</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
