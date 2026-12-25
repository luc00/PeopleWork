import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface PictogramParts {
  root: THREE.Group;
  body: THREE.Group;
  hipCenter: THREE.Group;
  frontHip: THREE.Group;
  backHip: THREE.Group;
  frontKnee: THREE.Group;
  backKnee: THREE.Group;
  frontShoulder: THREE.Group;
  backShoulder: THREE.Group;
  frontElbow: THREE.Group;
  backElbow: THREE.Group;
  briefcase: THREE.Group | null;
}

interface ArticulatedPictogramWalker {
  real: PictogramParts;
  refl: PictogramParts;
  shadow: THREE.Mesh;
  speed: number;
  direction: 1 | -1;
  laneZ: number;
  phase: number;
  strideFreq: number;
  x: number;
  boundX: number;
  scale: number;
  hasBriefcase: boolean;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates the iconic rectangular briefcase with a real hollow cutout handle
 * matching the silhouette style of the user's reference pictogram.
 */
function createBriefcaseGeometry(): THREE.ExtrudeGeometry {
  const caseW = 0.34;
  const caseH = 0.26;
  const r = 0.018;

  const shape = new THREE.Shape();
  shape.moveTo(-caseW / 2 + r, -caseH / 2);
  shape.lineTo(caseW / 2 - r, -caseH / 2);
  shape.quadraticCurveTo(caseW / 2, -caseH / 2, caseW / 2, -caseH / 2 + r);
  shape.lineTo(caseW / 2, caseH / 2 - r);
  shape.quadraticCurveTo(caseW / 2, caseH / 2, caseW / 2 - r, caseH / 2);
  // Handle arch rising from top edge
  shape.lineTo(0.088, caseH / 2);
  shape.lineTo(0.088, caseH / 2 + 0.068);
  shape.quadraticCurveTo(0.088, caseH / 2 + 0.095, 0.062, caseH / 2 + 0.095);
  shape.lineTo(-0.062, caseH / 2 + 0.095);
  shape.quadraticCurveTo(-0.088, caseH / 2 + 0.095, -0.088, caseH / 2 + 0.068);
  shape.lineTo(-0.088, caseH / 2);
  shape.lineTo(-caseW / 2 + r, caseH / 2);
  shape.quadraticCurveTo(-caseW / 2, caseH / 2, -caseW / 2, caseH / 2 - r);
  shape.lineTo(-caseW / 2, -caseH / 2 + r);
  shape.quadraticCurveTo(-caseW / 2, -caseH / 2, -caseW / 2 + r, -caseH / 2);

  // Real handle cutout hole
  const hole = new THREE.Path();
  hole.moveTo(-0.046, caseH / 2 + 0.008);
  hole.lineTo(0.046, caseH / 2 + 0.008);
  hole.lineTo(0.046, caseH / 2 + 0.056);
  hole.lineTo(-0.046, caseH / 2 + 0.056);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

interface SharedGeos {
  head: THREE.BufferGeometry;
  torso: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  shin: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  briefcase: THREE.BufferGeometry;
}

const HIP_BASE_Y = 0.824;

function buildPictogramWalker(
  geos: SharedGeos,
  nearMat: THREE.Material,
  farMat: THREE.Material,
  hasBriefcase: boolean
): PictogramParts {
  const root = new THREE.Group();
  const hipCenter = new THREE.Group();
  hipCenter.position.set(0, HIP_BASE_Y, 0);
  root.add(hipCenter);

  // Upper body leans naturally forward along +X (mirrors automatically for left walkers)
  const body = new THREE.Group();
  body.rotation.z = -0.11;
  hipCenter.add(body);

  const torso = new THREE.Mesh(geos.torso, nearMat);
  torso.position.set(0, 0.25, 0);
  torso.scale.set(1.0, 1.0, 0.72);
  body.add(torso);

  // Iconic floating round head matching the user's pictogram
  const head = new THREE.Mesh(geos.head, nearMat);
  head.position.set(0.025, 0.81, 0);
  body.add(head);

  // Build articulated leg (thigh -> knee -> shin with smooth rounded pill foot)
  const buildLeg = (mat: THREE.Material, zOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(0, 0, zOffset);

    const thigh = new THREE.Mesh(geos.thigh, mat);
    thigh.position.set(0, -0.18, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.36, 0);

    const shin = new THREE.Mesh(geos.shin, mat);
    shin.position.set(0, -0.19, 0);
    knee.add(shin);

    hip.add(knee);
    hipCenter.add(hip);
    return { hip, knee };
  };

  // Build articulated arm (shoulder -> elbow -> forearm + optional briefcase)
  const buildArm = (mat: THREE.Material, zOffset: number, attachCase: boolean) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.015, 0.45, zOffset);

    const upper = new THREE.Mesh(geos.upperArm, mat);
    upper.position.set(0, -0.13, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);

    const lower = new THREE.Mesh(geos.forearm, mat);
    lower.position.set(0, -0.12, 0);
    elbow.add(lower);

    let caseGroup: THREE.Group | null = null;
    if (attachCase) {
      caseGroup = new THREE.Group();
      caseGroup.position.set(0, -0.285, 0);
      const caseMesh = new THREE.Mesh(geos.briefcase, mat);
      caseMesh.position.set(0, -0.155, 0);
      caseGroup.add(caseMesh);
      elbow.add(caseGroup);
    }

    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, caseGroup };
  };

  const backLeg = buildLeg(farMat, -0.09);
  const frontLeg = buildLeg(nearMat, 0.09);

  // Briefcase hangs on the near/front arm so it stays super crisp and recognizable
  const backArm = buildArm(farMat, -0.145, false);
  const frontArm = buildArm(nearMat, 0.145, hasBriefcase);

  return {
    root,
    body,
    hipCenter,
    frontHip: frontLeg.hip,
    backHip: backLeg.hip,
    frontKnee: frontLeg.knee,
    backKnee: backLeg.knee,
    frontShoulder: frontArm.shoulder,
    backShoulder: backArm.shoulder,
    frontElbow: frontArm.elbow,
    backElbow: backArm.elbow,
    briefcase: frontArm.caseGroup,
  };
}

export function WalkingPeopleBackground() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.Fog(0xffffff, 8.0, 23);

    const camera = new THREE.PerspectiveCamera(
      36,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      60
    );
    camera.position.set(0, 1.48, 9.4);
    camera.lookAt(0, 0.56, 0);

    // Soft monochrome lighting gives subtle sculptural rounding while keeping pictogram crisp
    const ambient = new THREE.AmbientLight(0xffffff, 0.92);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(3, 8, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf0f0f0, 0.45);
    rimLight.position.set(-4, 5, -5);
    scene.add(rimLight);

    const geos: SharedGeos = {
      head: new THREE.SphereGeometry(0.18, 20, 18),
      torso: new THREE.CapsuleGeometry(0.18, 0.4, 10, 18),
      thigh: new THREE.CapsuleGeometry(0.088, 0.36, 8, 14),
      shin: new THREE.CapsuleGeometry(0.084, 0.38, 8, 14),
      upperArm: new THREE.CapsuleGeometry(0.072, 0.26, 8, 12),
      forearm: new THREE.CapsuleGeometry(0.068, 0.24, 8, 12),
      briefcase: createBriefcaseGeometry(),
    };
    const allGeometries: THREE.BufferGeometry[] = Object.values(geos);
    const allMaterials: THREE.Material[] = [];

    // Translucent white glossy floor separating real walkers and inverted mirror reflections
    const floorGeo = new THREE.PlaneGeometry(46, 28);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    allGeometries.push(floorGeo);
    allMaterials.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.renderOrder = 2;
    scene.add(floor);

    // Subtle architectural monochrome perspective grid
    const grid = new THREE.GridHelper(36, 24, 0xd0d0d0, 0xe6e6e6);
    grid.position.y = 0.004;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.6;
        m.depthWrite = false;
        m.polygonOffset = true;
        m.polygonOffsetFactor = -1;
        m.polygonOffsetUnits = -1;
        allMaterials.push(m);
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.6;
      grid.material.depthWrite = false;
      grid.material.polygonOffset = true;
      grid.material.polygonOffsetFactor = -1;
      grid.material.polygonOffsetUnits = -1;
      allMaterials.push(grid.material);
    }
    allGeometries.push(grid.geometry);
    grid.renderOrder = 3;
    scene.add(grid);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.05, 0.56);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    allGeometries.push(shadowGeo);
    allMaterials.push(shadowMat);

    // Pure monochrome materials (near limbs darker, far limbs lighter for instant depth readability)
    const darkSet = {
      near: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.78, metalness: 0.02 }),
      far: new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.82, metalness: 0.02 }),
    };
    const midSet = {
      near: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.78, metalness: 0.02 }),
      far: new THREE.MeshStandardMaterial({ color: 0x6c6c6c, roughness: 0.82, metalness: 0.02 }),
    };
    const reflNearMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      roughness: 0.8,
      metalness: 0.02,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const reflFarMat = new THREE.MeshStandardMaterial({
      color: 0x5c5c5c,
      roughness: 0.82,
      metalness: 0.02,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    allMaterials.push(darkSet.near, darkSet.far, midSet.near, midSet.far, reflNearMat, reflFarMat);

    const configs: {
      x: number;
      z: number;
      dir: 1 | -1;
      speed: number;
      phase: number;
      scale: number;
      hasBriefcase: boolean;
      tone: 'dark' | 'mid';
    }[] = [
      { x: -5.4, z: -0.6, dir: 1, speed: 1.05, phase: 0.0, scale: 1.02, hasBriefcase: true, tone: 'dark' },
      { x: -2.0, z: -2.1, dir: -1, speed: 0.88, phase: 1.7, scale: 0.94, hasBriefcase: true, tone: 'mid' },
      { x: 1.4, z: -1.1, dir: 1, speed: 1.12, phase: 3.1, scale: 1.04, hasBriefcase: true, tone: 'dark' },
      { x: 4.8, z: -2.9, dir: -1, speed: 0.82, phase: 4.3, scale: 0.9, hasBriefcase: false, tone: 'mid' },
      { x: -4.2, z: -3.8, dir: 1, speed: 0.96, phase: 0.9, scale: 0.92, hasBriefcase: true, tone: 'mid' },
      { x: 3.1, z: -0.1, dir: -1, speed: 1.08, phase: 2.4, scale: 1.0, hasBriefcase: true, tone: 'dark' },
      { x: -0.7, z: -4.6, dir: 1, speed: 0.78, phase: 5.0, scale: 0.88, hasBriefcase: false, tone: 'mid' },
      { x: 6.5, z: -1.8, dir: -1, speed: 0.98, phase: 1.2, scale: 0.96, hasBriefcase: true, tone: 'dark' },
    ];

    const walkers: ArticulatedPictogramWalker[] = configs.map((cfg) => {
      const mSet = cfg.tone === 'dark' ? darkSet : midSet;
      const real = buildPictogramWalker(geos, mSet.near, mSet.far, cfg.hasBriefcase);
      const refl = buildPictogramWalker(geos, reflNearMat, reflFarMat, cfg.hasBriefcase);

      real.root.scale.set(cfg.dir * cfg.scale, cfg.scale, cfg.scale);
      real.root.position.set(cfg.x, 0, cfg.z);
      real.root.renderOrder = 4;

      // Mirror twin upside-down directly beneath the glossy floor plane
      refl.root.scale.set(cfg.dir * cfg.scale, -cfg.scale, cfg.scale);
      refl.root.position.set(cfg.x, -0.015, cfg.z);
      refl.root.renderOrder = 1;

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(cfg.x, 0.008, cfg.z);
      shadow.scale.setScalar(cfg.scale);
      shadow.renderOrder = 3;

      scene.add(refl.root);
      scene.add(shadow);
      scene.add(real.root);

      return {
        real,
        refl,
        shadow,
        speed: cfg.speed,
        direction: cfg.dir,
        laneZ: cfg.z,
        phase: cfg.phase,
        // Match stride frequency linearly to speed so feet stay grounded with no moonwalking
        strideFreq: cfg.speed * 3.85,
        x: cfg.x,
        boundX: 9.8 + Math.abs(cfg.z) * 1.1,
        scale: cfg.scale,
        hasBriefcase: cfg.hasBriefcase,
      };
    });

    const applyNaturalGait = (p: PictogramParts, cycle: number, hasBriefcase: boolean) => {
      const frontSwing = Math.sin(cycle);
      const backSwing = -frontSwing;

      // Hip swing: +Z moves hanging leg forward (+X), -Z moves leg backward (-X)
      const frontHipAngle = frontSwing * 0.56;
      const backHipAngle = backSwing * 0.56;

      // Knee bends naturally backward (-Z) during swing/recovery phase
      const frontKneeBend = Math.max(0, Math.cos(cycle + 0.35)) * 0.72 + 0.05;
      const backKneeBend = Math.max(0, -Math.cos(cycle + 0.35)) * 0.72 + 0.05;

      // Arms swing naturally opposite the legs; elbow bends forward (+Z)
      const frontShoulderAngle = backSwing * (hasBriefcase ? 0.36 : 0.5);
      const backShoulderAngle = frontSwing * 0.52;

      const frontElbowAngle = hasBriefcase
        ? 0.22 + Math.max(0, backSwing) * 0.24
        : 0.32 + Math.max(0, backSwing) * 0.52;
      const backElbowAngle = 0.32 + Math.max(0, frontSwing) * 0.52;

      // Double-frequency vertical bob: drops on widest stride, lifts on passing mid-stance
      const strideBob = Math.abs(Math.cos(cycle)) * 0.046;
      const hipDrop = (1 - Math.cos(frontHipAngle)) * 0.14;
      p.hipCenter.position.y = HIP_BASE_Y + strideBob - hipDrop;

      // Subtle forward-leaning rhythm
      p.body.rotation.z = -0.12 - Math.abs(frontSwing) * 0.03;

      p.frontHip.rotation.z = frontHipAngle;
      p.backHip.rotation.z = backHipAngle;
      p.frontKnee.rotation.z = -frontKneeBend;
      p.backKnee.rotation.z = -backKneeBend;

      p.frontShoulder.rotation.z = frontShoulderAngle;
      p.backShoulder.rotation.z = backShoulderAngle;
      p.frontElbow.rotation.z = frontElbowAngle;
      p.backElbow.rotation.z = backElbowAngle;

      // Keep briefcase hanging nearly upright with subtle natural trailing inertia
      if (p.briefcase) {
        p.briefcase.rotation.z =
          -(frontShoulderAngle + frontElbowAngle) * 0.85 - Math.sin(cycle - 0.5) * 0.12;
      }
    };

    const updateWalker = (w: ArticulatedPictogramWalker, t: number) => {
      const cycle = t * w.strideFreq + w.phase;
      applyNaturalGait(w.real, cycle, w.hasBriefcase);
      applyNaturalGait(w.refl, cycle, w.hasBriefcase);

      w.real.root.position.x = w.x;
      w.refl.root.position.x = w.x;
      w.shadow.position.x = w.x;
      const shadowScale = w.scale * (0.9 + Math.abs(Math.sin(cycle)) * 0.18);
      w.shadow.scale.setScalar(shadowScale);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Initial crisp frame
    walkers.forEach((w) => updateWalker(w, 0));
    renderer.render(scene, camera);

    let lastTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(Math.max((now - lastTime) / 1000, 0), 0.1);
      lastTime = now;
      elapsed += delta;

      walkers.forEach((w) => {
        w.x += w.direction * w.speed * delta;
        if (w.direction === 1 && w.x > w.boundX) w.x = -w.boundX;
        if (w.direction === -1 && w.x < -w.boundX) w.x = w.boundX;
        updateWalker(w, elapsed);
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!prefersReducedMotion) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      allGeometries.forEach((g) => g.dispose());
      allMaterials.forEach((m) => m.dispose());
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden opacity-[0.28]"
    />
  );
}
