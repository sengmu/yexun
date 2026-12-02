import { VIEW_H, VIEW_W } from './data';
import type { YexunEngine } from './engine';
import { Vec2, clamp, lerp } from './types';

type ParticleKind = 'dust' | 'moth' | 'ember' | 'wisp' | 'leaf';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  depth: number;
  anchorIdx: number;
  orbitR: number;
  orbitSpeed: number;
}

interface LightAnchor {
  x: number;
  y: number;
  kind: 'lantern' | 'fire';
}

const TAU = Math.PI * 2;
const DUST_COUNT = 18;
const MOTH_COUNT = 10;
const EMBER_COUNT = 0;
const WISP_COUNT = 14;
const LEAF_COUNT = 9;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function rgbaStr(r: number, g: number, b: number, a: number): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${clamp(a, 0, 1).toFixed(3)})`;
}

/**
 * Global atmospheric particle system for 《夜巡》.
 * Simulates Chaoshan night-village floating dust motes, lantern-drawn moths,
 * rising lantern/incense embers, and celadon spirit-realm wisps.
 */
export class AmbientParticleSystem {
  private particles: Particle[] = [];
  private spiritMix = 1.0;
  private initialized = false;
  private lastSceneKey = '';

  private collectAnchors(g: YexunEngine): LightAnchor[] {
    if (g.phase === 'title') {
      return [
        { x: 215, y: 215, kind: 'lantern' },
        { x: 1065, y: 215, kind: 'lantern' },
        { x: 640, y: 520, kind: 'fire' },
      ];
    }
    if (g.phase === 'opening' || g.phase === 'epilogue') {
      return [
        { x: 260, y: 270, kind: 'lantern' },
        { x: 980, y: 290, kind: 'lantern' },
        { x: 620, y: 480, kind: 'fire' },
      ];
    }

    const anchors: LightAnchor[] = [];
    const pushNode = (id: string, dy: number, kind: 'lantern' | 'fire') => {
      if (!g.nodes[id]) return;
      const p: Vec2 = g.npos(id);
      anchors.push({ x: p.x, y: p.y + dy, kind });
    };

    const stage = g.visualStage();
    if (stage === 1) {
      pushNode('lantern', -6, 'lantern');
      anchors.push({ x: 152, y: 205, kind: 'lantern' });
      pushNode('candle', -35, 'fire');
      pushNode('incense', -46, 'fire');
    } else if (stage === 2) {
      pushNode('lampstand', -6, 'lantern');
      pushNode('censer', -10, 'fire');
      pushNode('palanquin', -30, 'lantern');
    } else if (stage === 3) {
      pushNode('hallcenser', -36, 'fire');
      pushNode('oldcenser', -36, 'fire');
      pushNode('bell', -36, 'lantern');
    } else if (stage === 4) {
      pushNode('lampstand', -6, 'lantern');
      pushNode('riverlamp', 6, 'lantern');
      pushNode('shrine', 16, 'fire');
    } else if (stage === 5) {
      pushNode('everlamp', -10, 'fire');
      pushNode('candle', -32, 'fire');
      pushNode('porridge', -18, 'lantern');
    } else if (stage === 6) {
      pushNode('everlamp', -10, 'fire');
      pushNode('censer', -14, 'fire');
      pushNode('lampstand', -6, 'lantern');
      pushNode('palanquin', -24, 'lantern');
    }

    if (anchors.length === 0) {
      anchors.push({ x: g.camX + VIEW_W * 0.5, y: 280, kind: 'lantern' });
    }
    return anchors;
  }

  private isWorldSpace(g: YexunEngine): boolean {
    return (
      g.phase !== 'title' &&
      g.phase !== 'opening' &&
      g.phase !== 'interlude' &&
      g.phase !== 'epilogue' &&
      !(g.phase === 'ending' && g.endingT >= g.endingDuration)
    );
  }

  private spawnParticle(
    kind: ParticleKind,
    g: YexunEngine,
    anchors: LightAnchor[],
    randomAge = false,
  ): Particle {
    const world = this.isWorldSpace(g);
    const left = world ? g.camX - 80 : -60;
    const width = VIEW_W + 160;

    if (kind === 'dust') {
      const maxLife = rand(10.0, 18.0);
      return {
        kind,
        x: left + Math.random() * width,
        y: rand(150, VIEW_H - 95),
        vx: rand(2.8, 7.5),
        vy: rand(-2.5, 2.2),
        size: rand(1.6, 3.0),
        alpha: rand(0.08, 0.18),
        life: randomAge ? Math.random() * maxLife : 0,
        maxLife,
        phase: rand(0, TAU),
        depth: rand(0.65, 1.1),
        anchorIdx: 0,
        orbitR: 0,
        orbitSpeed: 0,
      };
    }

    if (kind === 'moth') {
      const lanternAnchors = anchors.filter((a) => a.kind === 'lantern');
      const pool = lanternAnchors.length > 0 ? lanternAnchors : anchors;
      const idx = Math.floor(Math.random() * pool.length);
      const a = pool[idx] ?? { x: left + width * 0.5, y: 260 };
      const maxLife = rand(14.0, 24.0);
      const orbitR = rand(24, 68);
      const phase = rand(0, TAU);
      return {
        kind,
        x: a.x + Math.cos(phase) * orbitR,
        y: clamp(a.y + Math.sin(phase) * orbitR * 0.62, 145, VIEW_H - 95),
        vx: 0,
        vy: 0,
        size: rand(4.8, 8.2),
        alpha: rand(0.16, 0.30),
        life: randomAge ? Math.random() * maxLife : 0,
        maxLife,
        phase,
        depth: 1.0,
        anchorIdx: idx,
        orbitR,
        orbitSpeed: rand(0.24, 0.48) * (Math.random() < 0.5 ? 1 : -1),
      };
    }

    if (kind === 'ember') {
      const idx = Math.floor(Math.random() * anchors.length);
      const a = anchors[idx] ?? { x: left + width * 0.5, y: 420 };
      const maxLife = rand(3.2, 6.8);
      const age = randomAge ? Math.random() * maxLife : 0;
      const vy = rand(-28.0, -13.0);
      return {
        kind,
        x: a.x + rand(-34, 34),
        y: a.y + rand(-12, 16) + vy * age * 0.6,
        vx: rand(-5.0, 8.0),
        vy,
        size: rand(1.3, 2.8),
        alpha: rand(0.45, 0.82),
        life: age,
        maxLife,
        phase: rand(0, TAU),
        depth: rand(0.85, 1.1),
        anchorIdx: idx,
        orbitR: 0,
        orbitSpeed: 0,
      };
    }

    if (kind === 'leaf') {
      const dirX = g.breeze.config.dirX >= 0 ? 1 : -1;
      const maxLife = rand(8.5, 16.0);
      const spawnX = randomAge
        ? left + Math.random() * width
        : dirX > 0
          ? left + rand(-20, width * 0.55)
          : left + rand(width * 0.45, width + 20);
      return {
        kind,
        x: spawnX,
        y: randomAge ? rand(24, VIEW_H - 120) : rand(-10, 140),
        vx: dirX * rand(8.0, 20.0),
        vy: rand(10.0, 22.0),
        size: rand(4.5, 7.6),
        alpha: rand(0.36, 0.64),
        life: randomAge ? Math.random() * maxLife : 0,
        maxLife,
        phase: rand(0, TAU),
        depth: rand(0.72, 1.18),
        anchorIdx: Math.random() < 0.35 ? 1 : 0, // 0 = ink-jade banyan/bamboo leaf, 1 = autumn ochre tint
        orbitR: rand(0.7, 1.5), // tumble angular speed scalar
        orbitSpeed: rand(0.6, 1.4) * (Math.random() < 0.5 ? 1 : -1),
      };
    }

    // Spirit-realm celadon incense wisp
    const maxLife = rand(6.0, 12.0);
    return {
      kind: 'wisp',
      x: left + Math.random() * width,
      y: randomAge ? rand(50, VIEW_H - 110) : rand(VIEW_H - 150, VIEW_H - 60),
      vx: rand(-4.0, 9.0),
      vy: rand(-16.0, -7.0),
      size: rand(1.8, 3.8),
      alpha: rand(0.16, 0.36),
      life: randomAge ? Math.random() * maxLife : 0,
      maxLife,
      phase: rand(0, TAU),
      depth: rand(0.75, 1.15),
      anchorIdx: 0,
      orbitR: 0,
      orbitSpeed: 0,
    };
  }

  public reseed(g: YexunEngine): void {
    const anchors = this.collectAnchors(g);
    this.particles = [];
    for (let i = 0; i < DUST_COUNT; i++) {
      this.particles.push(this.spawnParticle('dust', g, anchors, true));
    }
    for (let i = 0; i < MOTH_COUNT; i++) {
      this.particles.push(this.spawnParticle('moth', g, anchors, true));
    }
    for (let i = 0; i < EMBER_COUNT; i++) {
      this.particles.push(this.spawnParticle('ember', g, anchors, true));
    }
    for (let i = 0; i < WISP_COUNT; i++) {
      this.particles.push(this.spawnParticle('wisp', g, anchors, true));
    }
    // Spawn sparse drifting Chaoshan courtyard/riverside leaves outdoors (skip indoor Stage 3 ancestral hall)
    const outdoorLeaves = g.visualStage() !== 3 ? LEAF_COUNT : 0;
    for (let i = 0; i < outdoorLeaves; i++) {
      this.particles.push(this.spawnParticle('leaf', g, anchors, true));
    }
    this.spiritMix = g.spirit ? 1.0 : 0.0;
    this.initialized = true;
    this.lastSceneKey = `${g.phase}|${g.chapter}`;
  }

  public update(dt: number, g: YexunEngine): void {
    const sceneKey = `${g.phase}|${g.chapter}`;
    if (!this.initialized || sceneKey !== this.lastSceneKey) {
      this.reseed(g);
    }

    const targetSpirit =
      g.phase === 'title' || g.phase === 'opening' || g.phase === 'interlude' || g.phase === 'epilogue'
        ? 0.25
        : g.spirit
          ? 1.0
          : 0.0;
    this.spiritMix = lerp(this.spiritMix, targetSpirit, clamp(dt * 4.5, 0, 1));

    const motionScale = g.reducedMotion ? 0.22 : 1.0;
    const world = this.isWorldSpace(g);
    const anchors = this.collectAnchors(g);
    const lanternAnchors = anchors.filter((a) => a.kind === 'lantern');
    const mothPool = lanternAnchors.length > 0 ? lanternAnchors : anchors;

    const minX = world ? g.camX - 100 : -80;
    const maxX = world ? g.camX + VIEW_W + 100 : VIEW_W + 80;
    const spanX = maxX - minX;

    // Exact Spirit-Realm stasis: living particles (dust, moths, embers, leaves) brake to near-zero
    // in unison with stage physics/flags/flames via g.spiritTimeScale, while wisps keep floating.
    const realmTempo =
      g.phase === 'title' || g.phase === 'opening' || g.phase === 'epilogue'
        ? 0.85
        : lerp(0.02, 1.0, clamp(g.spiritTimeScale, 0, 1));

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life += dt * (p.kind === 'wisp' ? 1.0 : realmTempo) * motionScale;

      if (p.life >= p.maxLife) {
        this.particles[i] = this.spawnParticle(p.kind, g, anchors, false);
        continue;
      }

      if (p.kind === 'dust') {
        const b = g.sampleBreeze(p.x, p.y, p.phase);
        const driftX = b.x * 11.0 + b.turbulence * 4.5;
        const driftY = b.y * 7.5 + b.flutter * 2.5;
        p.x += (p.vx * 0.4 * b.dirX + driftX) * p.depth * dt * realmTempo * motionScale;
        p.y += (p.vy + driftY) * dt * realmTempo * motionScale;
        if (p.x > maxX) p.x -= spanX;
        else if (p.x < minX) p.x += spanX;
        if (p.y < 140) p.y = VIEW_H - 100;
        else if (p.y > VIEW_H - 80) p.y = 150;
      } else if (p.kind === 'moth') {
        const a = mothPool[p.anchorIdx % mothPool.length];
        if (a) {
          const b = g.sampleBreeze(p.x, p.y, p.phase);
          p.phase += p.orbitSpeed * dt * realmTempo * motionScale;
          const slowDriftX = Math.cos(p.phase * 0.5) * 14.0 + b.x * 9.0;
          const slowDriftY = Math.sin(p.phase * 1.5) * 10.0 + b.y * 5.0;
          const targetX = a.x + Math.sin(p.phase) * p.orbitR + slowDriftX;
          const targetY = clamp(a.y + Math.cos(p.phase * 0.85) * p.orbitR * 0.54 + slowDriftY, 145, VIEW_H - 90);
          const trackK = clamp(dt * 1.8 * realmTempo * motionScale, 0, 1);
          p.x = lerp(p.x, targetX, trackK);
          p.y = lerp(p.y, targetY, trackK);
        }
      } else if (p.kind === 'ember') {
        const b = g.sampleBreeze(p.x, p.y, p.phase);
        const swayX = b.x * 22.0 + b.turbulence * 11.0 + b.flutter * 6.5;
        const swayY = b.y * 10.0;
        p.x += (p.vx * 0.35 + swayX) * dt * realmTempo * motionScale;
        p.y += (p.vy + swayY) * dt * realmTempo * motionScale;
      } else if (p.kind === 'leaf') {
        const b = g.sampleBreeze(p.x, p.y, p.phase);
        // Non-periodic gliding & gentle gust lift across the temple courtyard
        const glideX = b.x * 38.0 + b.turbulence * 15.0 + b.flutter * 8.0;
        const glideLift = -b.gust * 16.0 + b.y * 18.0 + b.flutter * 9.0;
        p.x += (p.vx * 0.3 + glideX) * p.depth * dt * realmTempo * motionScale;
        p.y += (p.vy + glideLift) * p.depth * dt * realmTempo * motionScale;
        p.phase += (p.orbitSpeed + b.flutter * 1.6) * dt * realmTempo * motionScale;
        if (p.x > maxX + 40) p.x = minX - 20;
        else if (p.x < minX - 40) p.x = maxX + 20;
        if (p.y > VIEW_H - 65) {
          this.particles[i] = this.spawnParticle('leaf', g, anchors, false);
        }
      } else {
        // wisp
        const sway = Math.sin(g.fxTime * 0.9 + p.phase) * 10.0;
        p.x += (p.vx + sway) * dt * motionScale;
        p.y += p.vy * dt * motionScale;
        if (p.x > maxX) p.x -= spanX;
        else if (p.x < minX) p.x += spanX;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, g: YexunEngine): void {
    if (!this.initialized) return;

    const world = this.isWorldSpace(g);
    const inDawn = g.chapter === 8 && g.seg6 === 6 && Boolean(g.flags.update1) && !g.spirit;
    const isLow = g.fxQuality === 'low';
    const isHigh = g.fxQuality === 'high';
    const step = g.reducedMotion || isLow ? 2 : 1;
    const glowBoost = isHigh ? 1.24 : isLow ? 0.72 : 1.0;

    ctx.save();
    if (world) {
      ctx.translate(-g.camX, 0);
    }

    const viewLeft = world ? g.camX - 40 : -40;
    const viewRight = world ? g.camX + VIEW_W + 40 : VIEW_W + 40;

    const anchors = this.collectAnchors(g);
    const lanternAnchors = anchors.filter((a) => a.kind === 'lantern');
    const mothPool = lanternAnchors.length > 0 ? lanternAnchors : anchors;
    const animClock =
      g.phase === 'title' || g.phase === 'opening' || g.phase === 'epilogue'
        ? g.fxTime
        : g.livingClock;

    for (let i = 0; i < this.particles.length; i += step) {
      const p = this.particles[i];
      if (isLow && p.kind === 'moth') continue;
      if (p.x < viewLeft || p.x > viewRight || p.y < -20 || p.y > VIEW_H + 20) continue;

      const t = clamp(p.life / p.maxLife, 0, 1);
      // Smooth fade-in and fade-out envelope
      const env = t < 0.16 ? t / 0.16 : t > 0.72 ? (1.0 - t) / 0.28 : 1.0;

      if (p.kind === 'dust') {
        const driftBreath = 0.82 + 0.18 * Math.sin(animClock * 1.1 + p.phase);
        const a = p.alpha * 0.82 * env * driftBreath * glowBoost * (g.phase === 'opening' ? 0.65 : 1.0);
        if (a < 0.01) continue;
        const r = lerp(inDawn ? 245 : 198, 148, this.spiritMix);
        const gr = lerp(inDawn ? 232 : 210, 228, this.spiritMix);
        const b = lerp(inDawn ? 205 : 222, 222, this.spiritMix);

        // Soft feathered mist mote (zero pinpoint star core)
        const hr = p.size * 3.2;
        const dg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, hr);
        dg.addColorStop(0, rgbaStr(r, gr, b, a * 0.68));
        dg.addColorStop(0.45, rgbaStr(r, gr, b, a * 0.28));
        dg.addColorStop(1, rgbaStr(r, gr, b, 0));
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, hr, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'moth') {
        // Slow-drifting translucent breathing insect light-spot around warm lanterns (zero rapid wing strobe)
        const livingVis = clamp(1.0 - this.spiritMix * 0.72, 0.16, 1.0);
        const breath = g.reducedMotion
          ? 0.65
          : 0.5 - 0.5 * Math.cos(animClock * 0.78 + p.phase * 1.7);
        const a = p.alpha * env * livingVis * (0.22 + 0.78 * breath) * glowBoost * (g.phase === 'opening' ? 0.55 : 1.0);
        if (a < 0.012) continue;

        const homeA = mothPool[p.anchorIdx % Math.max(1, mothPool.length)];
        const dist = homeA ? Math.hypot(p.x - homeA.x, p.y - homeA.y) : p.orbitR;
        const lightCatch = clamp(1.0 - dist / Math.max(28, p.orbitR * 1.35), 0.2, 1.0);
        const spotR = p.size * (0.85 + 0.3 * breath);

        const mr = lerp(196, 252, lightCatch);
        const mgCol = lerp(188, 214, lightCatch);
        const mb = lerp(142, 128, lightCatch);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, spotR * 1.7);
        grad.addColorStop(0, rgbaStr(mr, mgCol, mb, a * 0.76));
        grad.addColorStop(0.45, rgbaStr(mr, mgCol, mb, a * 0.32));
        grad.addColorStop(1, rgbaStr(mr, mgCol, mb, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, spotR * 1.7, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'ember') {
        const pulse = g.reducedMotion ? 0.85 : 0.82 + 0.18 * Math.sin(animClock * 2.4 + p.phase);
        const a = p.alpha * 0.78 * env * pulse * lerp(1.0, 0.38, this.spiritMix) * (g.phase === 'opening' ? 0.72 : 1.0);
        if (a < 0.015) continue;

        // Soft diffused Chaoshan lantern/incense warmth (no sharp white star core)
        const r = lerp(246, 162, this.spiritMix * 0.65);
        const gr = lerp(186, 224, this.spiritMix * 0.65);
        const b = lerp(96, 210, this.spiritMix * 0.65);

        const er = p.size * 3.8;
        const eg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, er);
        eg.addColorStop(0, rgbaStr(r, clamp(gr + 22, 0, 255), clamp(b + 24, 0, 255), a * 0.74));
        eg.addColorStop(0.38, rgbaStr(r, gr, b, a * 0.36));
        eg.addColorStop(0.72, rgbaStr(r, gr, b, a * 0.10));
        eg.addColorStop(1, rgbaStr(r, gr, b, 0));
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, er, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'leaf') {
        if (isLow || g.phase === 'title' || g.phase === 'opening') continue;
        const a = p.alpha * env * lerp(1.0, 0.52, this.spiritMix);
        if (a < 0.02) continue;
        const isOchre = p.anchorIdx === 1;
        const lr = lerp(isOchre ? (inDawn ? 178 : 138) : (inDawn ? 78 : 46), 146, this.spiritMix);
        const lg = lerp(isOchre ? (inDawn ? 128 : 96) : (inDawn ? 112 : 78), 212, this.spiritMix);
        const lb = lerp(isOchre ? (inDawn ? 74 : 54) : (inDawn ? 78 : 64), 206, this.spiritMix);
        const tumble = Math.sin(p.phase * 1.35);
        const leafLen = p.size * (g.visualStage() === 4 ? 1.55 : 1.25);
        const leafWid = p.size * (0.34 + 0.24 * Math.abs(tumble));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase * 0.65 + tumble * 0.55);
        ctx.fillStyle = rgbaStr(lr, lg, lb, a);
        ctx.beginPath();
        ctx.moveTo(-leafLen * 0.5, 0);
        ctx.quadraticCurveTo(0, -leafWid, leafLen * 0.5, 0);
        ctx.quadraticCurveTo(0, leafWid, -leafLen * 0.5, 0);
        ctx.fill();
        ctx.restore();
      } else {
        // Spirit-realm celadon incense wisps
        const vis = this.spiritMix;
        if (vis < 0.05) continue;
        const driftPulse = 0.7 + 0.3 * Math.sin(g.fxTime * 1.4 + p.phase);
        const a = p.alpha * env * vis * driftPulse;
        if (a < 0.01) continue;

        const wr = p.size * 3.4;
        const wg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, wr);
        wg.addColorStop(0, rgbaStr(180, 250, 244, a * 0.9));
        wg.addColorStop(0.36, rgbaStr(130, 238, 228, a * 0.34));
        wg.addColorStop(1, rgbaStr(130, 238, 228, 0));
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, wr, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
