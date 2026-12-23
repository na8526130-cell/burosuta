import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createBrawlerRig, BrawlerRig } from './brawlerModels';
import { BrawlerId } from './types';

interface LobbyStage3DProps {
  brawlerId: BrawlerId;
  celebrateTrigger?: number;
  onClickStage?: () => void;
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

export const LobbyStage3D: React.FC<LobbyStage3DProps> = ({
  brawlerId,
  celebrateTrigger = 0,
  onClickStage,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const brawlerIdRef = useRef<BrawlerId>(brawlerId);
  const celebrateRef = useRef<number>(celebrateTrigger);
  const swapRequestRef = useRef<((id: BrawlerId) => void) | null>(null);
  const jumpVelRef = useRef<number>(0);
  const rotYRef = useRef<number>(0.22);
  const targetRotYRef = useRef<number>(0.22);
  const draggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartRotRef = useRef<number>(0);
  const movedDistRef = useRef<number>(0);

  useEffect(() => {
    brawlerIdRef.current = brawlerId;
    if (swapRequestRef.current) {
      swapRequestRef.current(brawlerId);
      jumpVelRef.current = 5.4;
      targetRotYRef.current = 0.22;
    }
  }, [brawlerId]);

  useEffect(() => {
    if (celebrateTrigger !== celebrateRef.current) {
      celebrateRef.current = celebrateTrigger;
      jumpVelRef.current = 6.2;
    }
  }, [celebrateTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = isSoftwareWebGL();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 2.35, 7.2);
    camera.lookAt(0, 1.05, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm key + cool sky/ground hemi + dramatic rim light
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3b2f63, 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4d4, 2.3);
    keyLight.position.set(4.5, 7.5, 5.2);
    if (!isSw) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(-4.5, 4.2, -4.5);
    scene.add(rimLight);

    const backWarm = new THREE.DirectionalLight(0xfacc15, 0.85);
    backWarm.position.set(3.5, 2.2, -3.5);
    scene.add(backWarm);

    // Subtle glowing pedestal rim floating flush on the painted arena podium
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, -0.18, 0);
    scene.add(pedestalGroup);

    const ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.06, 12, 40),
      new THREE.MeshStandardMaterial({
        color: 0xffe047,
        emissive: 0xffb703,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        metalness: 0.65,
      }),
    );
    ringOuter.rotation.x = Math.PI / 2;
    pedestalGroup.add(ringOuter);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.56, 0.16, 36),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        roughness: 0.45,
        metalness: 0.25,
        transparent: true,
        opacity: 0.75,
      }),
    );
    disc.position.y = -0.08;
    disc.receiveShadow = true;
    pedestalGroup.add(disc);

    // Floating energy diamond motes around the hero
    const moteCount = 16;
    const motes: THREE.Mesh[] = [];
    const moteGeo = new THREE.OctahedronGeometry(0.08, 0);
    for (let i = 0; i < moteCount; i++) {
      const m = new THREE.Mesh(
        moteGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffe047 : 0x38bdf8,
          transparent: true,
          opacity: 0.78,
        }),
      );
      const angle = (i / moteCount) * Math.PI * 2;
      const radius = 1.65 + (i % 3) * 0.45;
      m.position.set(Math.cos(angle) * radius, 0.4 + (i % 4) * 0.65, Math.sin(angle) * radius);
      m.userData = { angle, radius, speed: 0.45 + (i % 3) * 0.2, phase: i * 0.9 };
      scene.add(m);
      motes.push(m);
    }

    const holder = new THREE.Group();
    holder.position.y = -0.1;
    scene.add(holder);

    let activeRig: BrawlerRig | null = null;
    const disposeRig = (rig: BrawlerRig | null) => {
      if (!rig) return;
      holder.remove(rig.root);
      rig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    };

    const mountBrawler = (id: BrawlerId) => {
      disposeRig(activeRig);
      activeRig = createBrawlerRig(id, 0x38bdf8, false);
      activeRig.root.scale.setScalar(1.22);
      holder.add(activeRig.root);
    };

    mountBrawler(brawlerIdRef.current);
    swapRequestRef.current = mountBrawler;

    let disposed = false;
    let frameId = 0;
    let jumpY = 0;
    let lastTime = performance.now();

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
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      if (!draggingRef.current) {
        rotYRef.current = THREE.MathUtils.damp(rotYRef.current, targetRotYRef.current, 6, dt);
      }

      // Spring jump physics on character switch/tap
      if (jumpY > 0 || jumpVelRef.current > 0) {
        jumpY += jumpVelRef.current * dt;
        jumpVelRef.current -= 19.5 * dt;
        if (jumpY < 0) {
          jumpY = 0;
          jumpVelRef.current = 0;
        }
      }

      if (activeRig) {
        activeRig.root.rotation.y = rotYRef.current;
        activeRig.root.position.y = jumpY;
        activeRig.body.position.y = 0.6 + Math.sin(t * 3.1) * 0.045;
        activeRig.head.rotation.y = Math.sin(t * 1.4) * 0.14;
        activeRig.head.rotation.x = Math.sin(t * 2.1) * 0.045;
        activeRig.weaponArm.rotation.x = Math.sin(t * 2.6) * 0.09 - (jumpY > 0.05 ? 0.35 : 0);
        activeRig.leftLeg.rotation.x = Math.sin(t * 1.55) * 0.05;
        activeRig.rightLeg.rotation.x = -Math.sin(t * 1.55) * 0.05;
      }

      ringOuter.rotation.z = t * 0.55;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const ud = m.userData as { angle: number; radius: number; speed: number; phase: number };
        const a = ud.angle + t * ud.speed;
        m.position.x = Math.cos(a) * ud.radius;
        m.position.z = Math.sin(a) * ud.radius;
        m.position.y = 0.6 + ((i % 4) * 0.55) + Math.sin(t * 2.2 + ud.phase) * 0.25;
        m.rotation.y = t * 1.8 + ud.phase;
        m.rotation.x = t * 1.1;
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
      swapRequestRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposeRig(activeRig);
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartRotRef.current = rotYRef.current;
    movedDistRef.current = 0;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    movedDistRef.current = Math.abs(dx);
    rotYRef.current = dragStartRotRef.current + dx * 0.011;
    targetRotYRef.current = rotYRef.current;
  };

  const onPointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (movedDistRef.current < 8) {
      jumpVelRef.current = 5.6;
      onClickStage?.();
    }
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="3Dファイターステージ（ドラッグで回転、タップでジャンプ）"
    />
  );
};
