import * as THREE from 'three';
import { BRAWLER_MAP } from './data';
import { BrawlerId } from './types';

export interface BrawlerRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponArm: THREE.Group;
  teamRing: THREE.Mesh;
  superRing: THREE.Mesh;
  hyperAura: THREE.Mesh;
  meshes: THREE.Mesh[];
}

function makeMat(color: string | number, roughness = 0.48, metalness = 0.08, emissive?: string | number, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive !== undefined ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
}

function addPart(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, meshes: THREE.Mesh[], x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  meshes.push(m);
  return m;
}

export function createBrawlerRig(id: BrawlerId, teamColor = 0x22c55e, showRings = true): BrawlerRig {
  const def = BRAWLER_MAP[id];
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.6;
  root.add(body);

  const meshes: THREE.Mesh[] = [];
  const primary = makeMat(def.primaryColor, 0.42, 0.12);
  const secondary = makeMat(def.secondaryColor, 0.58, 0.06);
  const accent = makeMat(def.accentColor, 0.25, 0.72);
  const skinMat = id === 'speek' ? makeMat('#22c55e', 0.68, 0.02) : makeMat('#ffcca8', 0.62, 0.02);
  const darkMat = makeMat('#1d1730', 0.35, 0.35);
  const whiteMat = makeMat('#f8fafc', 0.3, 0.05);
  const metalMat = makeMat('#94a3b8', 0.24, 0.85);

  // Subtle grounded contact shadow
  const shadowGeo = new THREE.CircleGeometry(0.92, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b0718,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Team ground ring (battle mode)
  const teamRingGeo = new THREE.RingGeometry(0.82, 1.02, 32);
  const teamRingMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: showRings ? 0.85 : 0,
    depthWrite: false,
  });
  const teamRing = new THREE.Mesh(teamRingGeo, teamRingMat);
  teamRing.rotation.x = -Math.PI / 2;
  teamRing.position.y = 0.04;
  root.add(teamRing);

  // Super ready glowing ring
  const superRingGeo = new THREE.RingGeometry(1.06, 1.24, 6);
  const superRingMat = new THREE.MeshBasicMaterial({
    color: 0xffde2e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const superRing = new THREE.Mesh(superRingGeo, superRingMat);
  superRing.rotation.x = -Math.PI / 2;
  superRing.position.y = 0.055;
  root.add(superRing);

  // Hypercharge aura cylinder
  const hyperGeo = new THREE.CylinderGeometry(1.05, 1.25, 2.35, 16, 1, true);
  const hyperMat = new THREE.MeshBasicMaterial({
    color: 0xc026d3,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hyperAura = new THREE.Mesh(hyperGeo, hyperMat);
  hyperAura.position.y = 1.2;
  root.add(hyperAura);

  // Scale slightly by archetype
  const bulk = id === 'brudo' ? 1.18 : id === 'piperla' ? 0.94 : id === 'speek' ? 0.96 : 1.0;

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.26 * bulk, 0.56, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.26 * bulk, 0.56, 0);
  root.add(leftLeg, rightLeg);

  const legGeo = new THREE.CylinderGeometry(0.15 * bulk, 0.14 * bulk, 0.36, 10);
  const bootGeo = new THREE.BoxGeometry(0.28 * bulk, 0.2, 0.42 * bulk);
  addPart(leftLeg, legGeo, darkMat, meshes, 0, -0.18, 0);
  addPart(leftLeg, bootGeo, secondary, meshes, 0, -0.44, 0.06);
  addPart(rightLeg, legGeo, darkMat, meshes, 0, -0.18, 0);
  addPart(rightLeg, bootGeo, secondary, meshes, 0, -0.44, 0.06);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.46 * bulk, 0.5 * bulk, 0.78, 12);
  addPart(body, torsoGeo, primary, meshes, 0, 0.38, 0);

  // Belt / trim detail
  const beltGeo = new THREE.CylinderGeometry(0.515 * bulk, 0.515 * bulk, 0.14, 12);
  addPart(body, beltGeo, darkMat, meshes, 0, 0.08, 0);
  const buckleGeo = new THREE.BoxGeometry(0.22 * bulk, 0.16, 0.14);
  addPart(body, buckleGeo, accent, meshes, 0, 0.08, 0.48 * bulk);

  // Shoulder pads / vest detail
  const collarGeo = new THREE.TorusGeometry(0.36 * bulk, 0.09, 8, 16);
  addPart(body, collarGeo, secondary, meshes, 0, 0.76, 0, Math.PI / 2, 0, 0);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.05, 0);
  body.add(head);

  const headGeo = new THREE.SphereGeometry(0.48 * (id === 'speek' ? 1.06 : 1), 16, 14);
  addPart(head, headGeo, skinMat, meshes, 0, 0.12, 0);

  // Eyes (bold Brawl-style cartoon eyes)
  const eyeGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const pupilGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const eyeOffset = id === 'speek' ? 0.17 : 0.16;
  const eyeY = 0.14;
  const eyeZ = 0.42;
  if (id === 'speek') {
    addPart(head, eyeGeo, darkMat, meshes, -eyeOffset, eyeY, eyeZ);
    addPart(head, eyeGeo, darkMat, meshes, eyeOffset, eyeY, eyeZ);
  } else {
    addPart(head, eyeGeo, whiteMat, meshes, -eyeOffset, eyeY, eyeZ);
    addPart(head, eyeGeo, whiteMat, meshes, eyeOffset, eyeY, eyeZ);
    addPart(head, pupilGeo, darkMat, meshes, -eyeOffset, eyeY, eyeZ + 0.06);
    addPart(head, pupilGeo, darkMat, meshes, eyeOffset, eyeY, eyeZ + 0.06);
  }

  // Left idle arm
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56 * bulk, 0.62, 0);
  body.add(leftArm);
  addPart(leftArm, new THREE.CylinderGeometry(0.13 * bulk, 0.12 * bulk, 0.52, 8), skinMat, meshes, 0, -0.2, 0.06, 0.3, 0, 0.2);
  addPart(leftArm, new THREE.SphereGeometry(0.15 * bulk, 8, 8), secondary, meshes, -0.05, -0.45, 0.16);

  // Right weapon arm
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.56 * bulk, 0.62, 0.06);
  body.add(weaponArm);
  addPart(weaponArm, new THREE.CylinderGeometry(0.13 * bulk, 0.12 * bulk, 0.44, 8), skinMat, meshes, 0, -0.1, 0.2, Math.PI / 2.2, 0, -0.15);

  // Character-specific headgear & signature weapon
  if (id === 'rikot') {
    // Spiky violet ponytail / visor cap
    addPart(head, new THREE.SphereGeometry(0.51, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), primary, meshes, 0, 0.18, -0.03);
    addPart(head, new THREE.ConeGeometry(0.24, 0.62, 8), primary, meshes, 0, 0.34, -0.46, -1.1, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.56, 0.12, 0.32), secondary, meshes, 0, 0.32, 0.42, 0.12, 0, 0);
    // Bandana scarf
    addPart(body, new THREE.TorusGeometry(0.42, 0.11, 8, 16), accent, meshes, 0, 0.72, 0.02, Math.PI / 2, 0, 0);
    // Chunky shotgun
    addPart(weaponArm, new THREE.BoxGeometry(0.22, 0.22, 0.96), metalMat, meshes, 0, -0.06, 0.64);
    addPart(weaponArm, new THREE.BoxGeometry(0.26, 0.18, 0.36), secondary, meshes, 0, -0.1, 0.34);
    addPart(weaponArm, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), accent, meshes, 0, -0.04, 1.12, Math.PI / 2, 0, 0);
  } else if (id === 'kolton') {
    // Crimson quiff hair + cool sunglasses visor
    addPart(head, new THREE.BoxGeometry(0.62, 0.28, 0.72), primary, meshes, 0, 0.52, 0.08, -0.15, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.66, 0.16, 0.14), darkMat, meshes, 0, 0.2, 0.44);
    // Dual revolvers (main right + offhand left)
    addPart(weaponArm, new THREE.BoxGeometry(0.15, 0.19, 0.68), metalMat, meshes, 0, -0.04, 0.55);
    addPart(weaponArm, new THREE.BoxGeometry(0.16, 0.18, 0.2), accent, meshes, 0, -0.12, 0.28);
    addPart(leftArm, new THREE.BoxGeometry(0.15, 0.19, 0.64), metalMat, meshes, -0.05, -0.4, 0.48);
  } else if (id === 'brudo') {
    // Big pompadour + nose ring + massive shoulder plates
    addPart(head, new THREE.BoxGeometry(0.76, 0.42, 0.76), darkMat, meshes, 0, 0.54, 0.1, -0.22, 0, 0);
    addPart(head, new THREE.TorusGeometry(0.11, 0.032, 6, 12), accent, meshes, 0, 0.02, 0.51);
    addPart(body, new THREE.SphereGeometry(0.32, 10, 8), accent, meshes, -0.58 * bulk, 0.72, 0);
    addPart(body, new THREE.SphereGeometry(0.32, 10, 8), accent, meshes, 0.58 * bulk, 0.72, 0);
    // Heavy double-barrel
    addPart(weaponArm, new THREE.BoxGeometry(0.34, 0.26, 0.92), metalMat, meshes, 0.04, -0.06, 0.66);
    addPart(weaponArm, new THREE.BoxGeometry(0.3, 0.24, 0.36), accent, meshes, 0.04, -0.08, 0.26);
  } else if (id === 'dinabom') {
    // Miner helmet with glowing lamp + white beard + dynamite stick
    addPart(head, new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), accent, meshes, 0, 0.24, 0);
    addPart(head, new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), makeMat('#fef08a', 0.2, 0.1, '#fef08a', 0.9), meshes, 0, 0.48, 0.44, Math.PI / 2, 0, 0);
    addPart(head, new THREE.SphereGeometry(0.34, 10, 8), whiteMat, meshes, 0, -0.22, 0.32);
    // Dynamite bundle
    const tntMat = makeMat('#ef4444', 0.4, 0.1);
    addPart(weaponArm, new THREE.CylinderGeometry(0.14, 0.14, 0.56, 10), tntMat, meshes, 0, 0.05, 0.46, 0.5, 0, 0.3);
    addPart(weaponArm, new THREE.SphereGeometry(0.11, 8, 8), makeMat('#fde047', 0.2, 0, '#ff8800', 1.4), meshes, -0.08, 0.3, 0.62);
  } else if (id === 'piperla') {
    // Elegant flared parasol skirt + blonde bun + sniper umbrella
    addPart(body, new THREE.ConeGeometry(0.76, 0.62, 14), primary, meshes, 0, 0.06, 0);
    addPart(head, new THREE.SphereGeometry(0.46, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), accent, meshes, 0, 0.22, -0.04);
    addPart(head, new THREE.SphereGeometry(0.24, 10, 8), accent, meshes, 0, 0.44, -0.34);
    addPart(head, new THREE.BoxGeometry(0.36, 0.16, 0.16), secondary, meshes, 0, 0.54, 0.12);
    // Long Gunbrella
    addPart(weaponArm, new THREE.CylinderGeometry(0.065, 0.08, 1.38, 10), metalMat, meshes, 0, -0.03, 0.85, Math.PI / 2, 0, 0);
    addPart(weaponArm, new THREE.ConeGeometry(0.26, 0.34, 10), secondary, meshes, 0, -0.03, 1.2, -Math.PI / 2, 0, 0);
  } else if (id === 'speek') {
    // Cute cactus flower crown + spikes + thorny orb
    addPart(head, new THREE.ConeGeometry(0.18, 0.34, 6), secondary, meshes, 0, 0.64, 0);
    addPart(head, new THREE.ConeGeometry(0.14, 0.28, 6), secondary, meshes, -0.18, 0.56, 0.08, 0, 0, 0.6);
    addPart(head, new THREE.ConeGeometry(0.14, 0.28, 6), secondary, meshes, 0.18, 0.56, 0.08, 0, 0, -0.6);
    // Vest
    addPart(body, new THREE.CylinderGeometry(0.51, 0.52, 0.64, 12), makeMat('#7c3aed', 0.55, 0.06), meshes, 0, 0.36, 0);
    // Smiling mouth
    addPart(head, new THREE.SphereGeometry(0.07, 8, 6), darkMat, meshes, 0, -0.04, 0.46);
    // Spiky cactus orb held in hand
    const orb = addPart(weaponArm, new THREE.IcosahedronGeometry(0.26, 0), makeMat('#4ade80', 0.5, 0.05), meshes, 0, 0.02, 0.54);
    addPart(orb, new THREE.ConeGeometry(0.07, 0.2, 5), accent, meshes, 0, 0.28, 0);
    addPart(orb, new THREE.ConeGeometry(0.07, 0.2, 5), accent, meshes, 0.26, 0, 0, 0, 0, -Math.PI / 2);
  }

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    weaponArm,
    teamRing,
    superRing,
    hyperAura,
    meshes,
  };
}
