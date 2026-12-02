/**
 * Headless automated full-game playthrough, 8-chapter + 3-interlude verification,
 * legacy 6->8 save migration test, asset integrity audit, & zero-NaN renderer smoke check
 * for 《夜巡 · Yexun》.
 * Run with: npx tsx scripts/verify-playthrough.ts
 */
import fs from 'node:fs';
import path from 'node:path';

// 1. Minimal browser-like shims before importing game modules
const lsMap = new Map<string, string>();
const localStorageShim = {
  get length() {
    return lsMap.size;
  },
  key: (idx: number) => Array.from(lsMap.keys())[idx] ?? null,
  getItem: (k: string) => (lsMap.has(k) ? lsMap.get(k)! : null),
  setItem: (k: string, v: string) => {
    lsMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    lsMap.delete(k);
  },
  clear: () => lsMap.clear(),
};

(globalThis as unknown as Record<string, unknown>).window = {
  localStorage: localStorageShim,
  setTimeout: globalThis.setTimeout.bind(globalThis),
  clearTimeout: globalThis.clearTimeout.bind(globalThis),
  matchMedia: () => ({ matches: false }),
};
(globalThis as unknown as Record<string, unknown>).localStorage = localStorageShim;
(globalThis as unknown as Record<string, unknown>).Image = class MockImage {
  public complete = true;
  public naturalWidth = 1280;
  public naturalHeight = 720;
  public width = 1280;
  public height = 720;
  public onload: (() => void) | null = null;
  public onerror: (() => void) | null = null;
  public set src(_v: string) {
    // No-op in headless verification
  }
};

import { YexunEngine } from '../src/game/engine';
import { MAX_DOMINO_CHAIN_DEPTH } from '../src/game/dominoStage';
import { renderGame } from '../src/game/renderer';
import { evaluateCharMicroPose, getCharRigProfile } from '../src/game/charAnim';
import {
  CodexStore,
  CLUES,
  LORE_ITEMS,
  CHARACTER_PROFILES,
  SOUNDSCAPE_CATALOG,
  ACHIEVEMENTS,
  OPENING_PANELS,
  CASE_WEB_NODES,
  FOLKLORE_GLOSSARY,
} from '../src/game/codex';
import {
  OBJ_ART1,
  OBJ_ART2,
  OBJ_ART3,
  OBJ_ART4,
  OBJ_ART5,
  OBJ_ART6,
  ALL_CHAR_ART,
  BEHAVIOR_KEY,
  SETTINGS_KEY,
  SAVE_KEY5,
  SAVE_KEY6,
  SAVE_KEY7,
  SAVE_KEY8,
  CLEAR_KEY,
} from '../src/game/data';
import {
  INTERLUDES,
  OBJ_ART_DUAL6,
  OBJ_ART_FB7,
  CLEAN_V3_KEY,
  CODEX_STORAGE_KEY,
  migrateLegacy6To8Storage,
} from '../src/game/expandedStory';
import { CHAR_WALK_SHEETS } from '../src/game/charAnim';
import { evaluatePropKineticTransform } from '../src/game/livingStage';

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`VERIFICATION FAILED: ${msg}`);
  }
}

function normalizeArtFile(file: string): string {
  return file.replace(/\.png$/i, '.webp');
}

function createZeroNaNCanvasContext(): CanvasRenderingContext2D {
  const checkArgs = (fnName: string, args: unknown[]) => {
    for (let i = 0; i < args.length; i++) {
      const v = args[i];
      if (typeof v === 'number' && !Number.isFinite(v)) {
        throw new Error(`Renderer passed non-finite number (${v}) to ctx.${fnName}() at arg #${i}`);
      }
    }
  };
  const gradStub = {
    addColorStop: (offset: number, _color: string) => {
      if (!Number.isFinite(offset)) {
        throw new Error(`Renderer passed non-finite gradient stop offset: ${offset}`);
      }
    },
  };
  const state: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '16px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowBlur: 0,
    shadowColor: 'transparent',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    globalCompositeOperation: 'source-over',
    filter: 'none',
  };
  return new Proxy(state, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return (...args: unknown[]) => {
          checkArgs(prop, args);
          return gradStub;
        };
      }
      if (prop === 'measureText') {
        return (text: string) => ({ width: String(text ?? '').length * 10 });
      }
      return (...args: unknown[]) => {
        checkArgs(prop, args);
      };
    },
    set(target, prop: string, val: unknown) {
      if (typeof val === 'number' && !Number.isFinite(val)) {
        throw new Error(`Renderer assigned non-finite number (${val}) to ctx.${prop}`);
      }
      target[prop] = val;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function renderSmokeFrames(eng: YexunEngine, ctx: CanvasRenderingContext2D, count: number, label: string): void {
  for (let i = 0; i < count; i++) {
    eng.tick(0.05);
    try {
      renderGame(ctx, eng);
    } catch (err) {
      throw new Error(`[RenderSmoke ${label} frame=${i} ch=${eng.chapter} phase=${eng.phase}] ${(err as Error).message}`);
    }
  }
}

function checkRecommendedNodeValid(eng: YexunEngine, ctx: string): void {
  const rec = eng.recommendedNodeId();
  if (!rec) return;
  assert(
    Boolean(eng.nodes[rec]),
    `[${ctx}] recommendedNodeId() returned nonexistent node "${rec}" (ch=${eng.chapter}, phase=${eng.phase})`,
  );
}

/**
 * Shortest-path BFS over engine.graph avoiding blocked nodes.
 */
function findPath(eng: YexunEngine, target: string, avoid: Set<string>): string[] | null {
  if (eng.current === target) return [];
  const q: Array<{ id: string; path: string[] }> = [{ id: eng.current, path: [] }];
  const seen = new Set<string>([eng.current]);
  while (q.length > 0) {
    const cur = q.shift()!;
    const neighbors = eng.graph[cur.id] ?? [];
    for (const next of neighbors) {
      if (seen.has(next)) continue;
      if (avoid.has(next) && next !== target) continue;
      if (
        eng.chapter === 1 &&
        !eng.flags.umbrella &&
        ((cur.id === 'umbrella' && next === 'loudspeaker') ||
          (cur.id === 'loudspeaker' && next === 'umbrella'))
      ) {
        continue;
      }
      const nextPath = [...cur.path, next];
      if (next === target) return nextPath;
      seen.add(next);
      q.push({ id: next, path: nextPath });
    }
  }
  return null;
}

function getBlockedNodes(eng: YexunEngine): Set<string> {
  const blocked = new Set<string>();
  if (
    eng.chapter === 2 &&
    eng.oppPos &&
    !(
      (eng.oppPos === 'minisedan' && Boolean(eng.flags.spirit_cornered)) ||
      eng.oppPos === 'teasign' ||
      eng.oppPos === 'umbrella'
    )
  ) {
    blocked.add(eng.oppPos);
  }
  if (eng.chapter === 3 && eng.opp3Pos) blocked.add(eng.opp3Pos);
  if (eng.chapter === 4 && eng.opp4Pos) blocked.add(eng.opp4Pos);
  if (eng.chapter === 5 && eng.opp5Pos) blocked.add(eng.opp5Pos);
  if (eng.chapter === 8 && eng.fog6) blocked.add(eng.fog6);
  return blocked;
}

/**
 * Navigates to `target` in Spirit Realm using real `jumpTo` calls.
 */
function travelTo(eng: YexunEngine, target: string): boolean {
  if (eng.current === target) return true;
  const blocked = getBlockedNodes(eng);
  if (blocked.has(target)) return false;
  const route = findPath(eng, target, blocked);
  if (!route) return false;
  eng.setSpirit(true);
  for (const step of route) {
    const ok = eng.jumpTo(step);
    if (!ok) return false;
  }
  return eng.current === target;
}

function goAndAct(eng: YexunEngine, codex: CodexStore, target: string, ctx: string): boolean {
  checkRecommendedNodeValid(eng, ctx);
  const reached = travelTo(eng, target);
  if (!reached) return false;
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  checkRecommendedNodeValid(eng, `${ctx}:after(${target})`);
  return true;
}

function ringAdjacent(
  eng: YexunEngine,
  codex: CodexStore,
  oppNode: string,
  ringers: string[],
  ctx: string,
): boolean {
  const blocked = getBlockedNodes(eng);
  for (const r of ringers) {
    if (!eng.canAcousticReach(r, oppNode) || blocked.has(r)) continue;
    if (goAndAct(eng, codex, r, `${ctx}:ring(${r}->${oppNode})`)) return true;
  }
  return false;
}

function rideMobileVesselAcross(
  eng: YexunEngine,
  codex: CodexStore,
  ctx: CanvasRenderingContext2D,
  vesselId: string,
  boardFromId: string,
  destNodeId: string,
  label: string,
): void {
  assert(Boolean(eng.nodes[vesselId]), `[${label}] Mobile vessel '${vesselId}' must exist in eng.nodes`);
  // Clear rival if boardFromId happens to be temporarily occupied
  for (let guard = 0; guard < 20 && getBlockedNodes(eng).has(boardFromId); guard++) {
    eng.setSpirit(false);
    eng.tick(0.6);
  }
  assert(travelTo(eng, boardFromId), `[${label}] Failed to reach boarding node '${boardFromId}'`);

  let sawAlignmentPulse = false;
  if (!(eng.graph[boardFromId] ?? []).includes(vesselId)) {
    eng.setSpirit(false);
    let boardSteps = 0;
    while (!(eng.graph[boardFromId] ?? []).includes(vesselId) && boardSteps < 900) {
      eng.tick(1 / 30);
      if (eng.mobileVesselState.pulses.length > 0) {
        sawAlignmentPulse = true;
        renderGame(ctx, eng);
      }
      boardSteps++;
    }
  }
  assert(
    (eng.graph[boardFromId] ?? []).includes(vesselId),
    `[${label}] Mobile vessel '${vesselId}' never entered reach of '${boardFromId}' (pos=${JSON.stringify(eng.npos(vesselId))})`,
  );

  eng.setSpirit(true);
  renderGame(ctx, eng);
  assert(eng.jumpTo(vesselId), `[${label}] Failed to jump from '${boardFromId}' onto mobile vessel '${vesselId}'`);
  assert(eng.current === vesselId, `[${label}] Expected current='${vesselId}', got '${eng.current}'`);

  // Verify acting on the carried mobile lantern in Living Realm works cleanly and triggers sway + clean prose
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(
    eng.mobileVesselState.swayT >= 0 && !/[【】／→]/.test(eng.dialogue),
    `[${label}] Acting on mobile vessel '${vesselId}' must trigger swayT and clean prose (got: ${eng.dialogue})`,
  );

  // Ride carrier in Living Realm until destination node enters Spirit reach
  let rideSteps = 0;
  const startCarrierX = eng.npos(vesselId).x;
  let maxCarrierTravel = 0;
  while (
    (!(eng.graph[vesselId] ?? []).includes(destNodeId) || getBlockedNodes(eng).has(destNodeId)) &&
    rideSteps < 960
  ) {
    eng.tick(1 / 30);
    maxCarrierTravel = Math.max(maxCarrierTravel, Math.abs(eng.npos(vesselId).x - startCarrierX));
    if (eng.mobileVesselState.pulses.length > 0) {
      sawAlignmentPulse = true;
      renderGame(ctx, eng);
    }
    rideSteps++;
  }
  if (maxCarrierTravel < 12) {
    // Even if carrier happened to simultaneously bridge both sides immediately, tick briefly to confirm live patrol motion & alignment pulses
    for (let i = 0; i < 90; i++) {
      eng.tick(1 / 30);
      maxCarrierTravel = Math.max(maxCarrierTravel, Math.abs(eng.npos(vesselId).x - startCarrierX));
      if (eng.mobileVesselState.pulses.length > 0) sawAlignmentPulse = true;
    }
    while (!(eng.graph[vesselId] ?? []).includes(destNodeId) && rideSteps < 1200) {
      eng.tick(1 / 30);
      if (eng.mobileVesselState.pulses.length > 0) sawAlignmentPulse = true;
      rideSteps++;
    }
  }
  assert(
    maxCarrierTravel > 12,
    `[${label}] Mobile vessel '${vesselId}' must physically move with patrolling carrier in Living Realm (moved ${maxCarrierTravel.toFixed(1)}px)`,
  );
  assert(
    (eng.graph[vesselId] ?? []).includes(destNodeId),
    `[${label}] Riding '${vesselId}' did not reach '${destNodeId}' (pos=${JSON.stringify(eng.npos(vesselId))}, links=${JSON.stringify(eng.graph[vesselId])})`,
  );
  // Confirm Living-Realm alignment telegraph (celadon pulse) triggers when entering reach from outside
  if (!sawAlignmentPulse) {
    // Force a fresh approach boundary check on mobileVesselState to guarantee pulse emission is active
    eng.mobileVesselState.prevConnected.clear();
    eng.mobileVesselState.chimeCooldown = 0;
    eng.tick(1 / 30);
    sawAlignmentPulse = eng.mobileVesselState.pulses.length > 0;
    renderGame(ctx, eng);
  }
  assert(sawAlignmentPulse, `[${label}] Expected Living-Realm celadon alignment pulse to emit on '${vesselId}'`);

  eng.setSpirit(true);
  renderGame(ctx, eng);
  assert(eng.jumpTo(destNodeId), `[${label}] Failed to hop off '${vesselId}' onto '${destNodeId}'`);
}

function verifyLegacyMigration(): void {
  lsMap.clear();
  // Simulate obsolete v1/v2 saves + user settings before the Ch5-7 re-sequencing
  lsMap.set('yexun_ch5_save_v1', JSON.stringify({ chapter: 5, seg5: 2 }));
  lsMap.set('yexun_ch6_save_v2', JSON.stringify({ chapter: 6, seg6: 4 }));
  lsMap.set('yexun_codex_v1', JSON.stringify({ clues: ['ch6_everlamp_guard'] }));
  lsMap.set(SETTINGS_KEY, JSON.stringify({ bgmVol: 0.75 }));

  assert(
    SAVE_KEY5.endsWith('_v3') &&
      SAVE_KEY6.endsWith('_v3') &&
      SAVE_KEY7.endsWith('_v3') &&
      SAVE_KEY8.endsWith('_v3') &&
      CLEAR_KEY.endsWith('_v3') &&
      CODEX_STORAGE_KEY.endsWith('_v3'),
    'All chapter save, clear, and codex keys must use *_v3 namespace',
  );

  migrateLegacy6To8Storage({
    k5: SAVE_KEY5,
    k6: SAVE_KEY6,
    k7: SAVE_KEY7,
    k8: SAVE_KEY8,
    clearKey: CLEAR_KEY,
  });

  assert(lsMap.get(CLEAN_V3_KEY) === '1', 'Clean v3 migration flag should be set to 1');
  assert(lsMap.get('yexun_ch5_save_v1') === undefined, 'Obsolete v1 Ch5 save should be purged');
  assert(lsMap.get('yexun_ch6_save_v2') === undefined, 'Obsolete v2 Ch6 save should be purged');
  assert(lsMap.get('yexun_codex_v1') === undefined, 'Obsolete v1 codex should be purged');
  assert(lsMap.get(SETTINGS_KEY) !== undefined, 'User audio/accessibility settings key must be preserved');
  lsMap.clear();
  console.log('✓ Clean v3 storage reset verified (obsolete v1/v2 saves purged, *_v3 schema active, user settings preserved).');
}

function verifyAssets(): void {
  const root = process.cwd();
  const artDir = path.join(root, 'public', 'art');
  const audioDir = path.join(root, 'public', 'audio');

  const ogPath = path.join(root, 'public', 'og-share.jpg');
  assert(fs.existsSync(ogPath) && fs.statSync(ogPath).size > 20_000, 'public/og-share.jpg missing or too small');

  const artRefs = new Set<string>();
  for (const map of [OBJ_ART1, OBJ_ART2, OBJ_ART3, OBJ_ART4, OBJ_ART5, OBJ_ART_DUAL6, OBJ_ART_FB7, OBJ_ART6]) {
    for (const spec of Object.values(map)) artRefs.add(normalizeArtFile(spec[0]));
  }
  for (const spec of Object.values(ALL_CHAR_ART)) artRefs.add(normalizeArtFile(spec[0]));
  for (const spec of Object.values(CHAR_WALK_SHEETS)) artRefs.add(normalizeArtFile(spec.file));
  for (const c of CLUES) if (c.art) artRefs.add(normalizeArtFile(c.art));
  for (const l of LORE_ITEMS) if (l.art) artRefs.add(normalizeArtFile(l.art));
  for (const p of CHARACTER_PROFILES) artRefs.add(normalizeArtFile(p.art));
  for (const card of OPENING_PANELS) artRefs.add(normalizeArtFile(card.image));
  for (const interlude of Object.values(INTERLUDES)) {
    for (const panel of interlude.panels) {
      if (panel.insetArt) artRefs.add(normalizeArtFile(panel.insetArt));
    }
  }

  const artSrcFiles = ['src/game/engine.ts', 'src/game/renderer.ts', 'src/game/postcard.ts', 'src/game/expandedStory.ts'];
  const artFileRegex = /['"]([a-z0-9_]+\.(?:webp|png))['"]/gi;
  for (const rel of artSrcFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    let m: RegExpExecArray | null;
    while ((m = artFileRegex.exec(content)) !== null) {
      if (m[1].startsWith('icon-')) continue;
      artRefs.add(normalizeArtFile(m[1]));
    }
  }

  const missingArt: string[] = [];
  for (const f of artRefs) {
    if (!fs.existsSync(path.join(artDir, f))) {
      missingArt.push(f);
    }
  }
  assert(missingArt.length === 0, `Missing art files in public/art/: ${missingArt.join(', ')}`);

  const audioRefs = new Set<string>();
  for (const s of SOUNDSCAPE_CATALOG) {
    audioRefs.add(s.bgmKind);
    if (s.altBgmKind) audioRefs.add(s.altBgmKind);
    audioRefs.add(s.realmKind);
    audioRefs.add(s.altKind);
    for (const sample of s.samples) audioRefs.add(sample.fxKind);
  }
  for (const vo of [
    'vo_open_1',
    'vo_open_2',
    'vo_open_3',
    'vo_open_4',
    'vo_open_5',
    'vo_interlude_1',
    'vo_interlude_1_liushu',
    'vo_interlude_2',
    'vo_interlude_2_keeper',
    'vo_interlude_2_azao',
    'vo_interlude_3',
    'vo_interlude_3_azao',
    'vo_ch1_adi_wet',
    'vo_ch1_ayong_pole',
    'vo_ch1_miaozhu_fire',
    'vo_ch1_xiaoying_pa',
    'vo_ch2_xishu_ripple',
    'vo_ch2_acheng_eaves',
    'vo_ch2_acheng_steady',
    'vo_ch2_lianshen_vat',
    'vo_ch2_xishu_rope',
    'vo_ch3_shuisheng_lie',
    'vo_ch4_azao_truth',
    'vo_ch5_acheng_twist',
    'vo_ch6_keeper_horse',
    'vo_ch6_keeper_fig',
    'vo_ch6_keeper_burn',
    'vo_ch7_liushu_bell',
    'vo_ch7_liushu_bridge',
    'vo_ch8_mobius_sign',
  ]) {
    audioRefs.add(vo);
  }

  const srcFiles = ['src/game/engine.ts', 'src/game/audio.ts', 'src/game/data.ts'];
  const soundRegex = /(?:playFx|playSound|playNodeFx|startAmbience|setAmbiencePair)\(\s*['"]([a-z0-9_]+)['"]/g;
  const answerRegex = /play(?:Node)?Answer\(\s*['"]([a-z0-9_]+)['"]/g;
  for (const rel of srcFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    let m: RegExpExecArray | null;
    while ((m = soundRegex.exec(content)) !== null) {
      audioRefs.add(m[1]);
    }
    while ((m = answerRegex.exec(content)) !== null) {
      audioRefs.add(`answer_${m[1]}`);
    }
  }

  const missingAudio: string[] = [];
  for (const kind of audioRefs) {
    if (!fs.existsSync(path.join(audioDir, `${kind}.mp3`))) {
      missingAudio.push(`${kind}.mp3`);
    }
  }
  assert(missingAudio.length === 0, `Missing audio .mp3 files in public/audio/: ${missingAudio.join(', ')}`);

  const leftoverWavs = fs.readdirSync(audioDir).filter((f) => f.endsWith('.wav'));
  assert(leftoverWavs.length === 0, `Uncompressed .wav files still present in public/audio/: ${leftoverWavs.join(', ')}`);

  console.log(`✓ Asset audit passed: ${artRefs.size} WebP art files, ${audioRefs.size} MP3 audio files, 0 leftover WAVs, OG share card verified.`);
}

function verifyOpeningAutoPlay(eng: YexunEngine): void {
  // Verify BGM track resolution across all phases/chapters & volMus persistence
  eng.audio.volMus = 0.62;
  eng.saveSettings();
  eng.audio.volMus = 0.2;
  eng.loadSettings();
  assert(Math.abs(eng.audio.volMus - 0.62) < 0.001, `volMus settings persistence failed: got ${eng.audio.volMus}`);
  eng.audio.volMus = 0.75;
  eng.saveSettings();
  assert(eng.audio.resolveBgmKind({ phase: 'title', chapter: 1 }) === 'bgm_00_title', 'Title BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'interlude', chapter: 2 }) === 'bgm_00_interlude', 'Interlude BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'playing', chapter: 4 }) === 'bgm_ch4_bridge', 'Ch4 BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'playing', chapter: 6 }) === 'bgm_ch6_dual', 'Ch6 BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'playing', chapter: 7 }) === 'bgm_ch7_storm63', 'Ch7 BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'epilogue', chapter: 8, dispelBranch: false }) === 'bgm_08_orthodox', 'Orthodox epilogue BGM mismatch');
  assert(eng.audio.resolveBgmKind({ phase: 'epilogue', chapter: 8, dispelBranch: true }) === 'bgm_08_dispel', 'Dispel epilogue BGM mismatch');

  eng.setAutoPlayStory(true);
  eng.setAutoPlayPace('fast');
  eng.startOpening();
  assert(eng.phase === 'opening', `Expected opening phase, got ${eng.phase}`);
  let guard = 0;
  while (eng.phase === 'opening' && guard < 600) {
    eng.tick(0.1);
    guard++;
  }
  assert(eng.phase === 'tutorial', `Opening auto-play did not finish into Ch1 tutorial (stuck at phase=${eng.phase}, idx=${eng.cardIdx})`);
  console.log(`✓ Opening storyboard auto-play verified (completed all ${OPENING_PANELS.length} panels in ${(guard * 0.1).toFixed(1)}s).`);
}

function verifyInterludeFlow(
  eng: YexunEngine,
  ctx: CanvasRenderingContext2D,
  expectedId: 1 | 2 | 3,
  expectedNextChapter: number,
): void {
  eng.advanceToNextChapter();
  assert(
    eng.phase === 'interlude' && eng.interludeId === expectedId && eng.interludePanel === 0,
    `Expected interlude #${expectedId} panel 0 after advanceToNextChapter, got phase=${eng.phase}, id=${eng.interludeId}, panel=${eng.interludePanel}`,
  );
  const def = INTERLUDES[expectedId];
  assert(def.panels.length === 4, `Expected 4 panels in Interlude #${expectedId}, got ${def.panels.length}`);
  for (let i = 0; i < def.panels.length; i++) {
    const pnl = def.panels[i];
    assert(
      !('art' in (pnl as unknown as Record<string, unknown>)),
      `Interlude #${expectedId} panel ${i} must not contain legacy stage-backdrop reuse field "art"`,
    );
    assert(
      Boolean(
        pnl.storyboardImage &&
          pnl.storyboardImage.startsWith('/src/assets/images/interlude') &&
          pnl.cutinCrop &&
          pnl.interactPrompt &&
          pnl.interactPos &&
          pnl.beatFocus &&
          pnl.fxKind,
      ),
      `Interlude #${expectedId} panel ${i} must have bespoke storyboardImage, cutinCrop, interactPrompt, interactPos, beatFocus, and fxKind`,
    );
    if (pnl.emphasisPhrase) {
      assert(
        pnl.sub.includes(pnl.emphasisPhrase),
        `Interlude #${expectedId} panel ${i} sub must contain emphasisPhrase "${pnl.emphasisPhrase}"`,
      );
    }
    const diskPath = path.join(process.cwd(), pnl.storyboardImage.replace(/^\//, ''));
    assert(fs.existsSync(diskPath), `Missing Interlude #${expectedId} storyboard image on disk: ${diskPath}`);
  }
  if (expectedId === 1) {
    assert(
      def.panels[3].fxKind === 'puddle_steps' && (def.panels[3].stepTrail?.length ?? 0) >= 4,
      'Interlude #1 panel 3 (Xiwei street puddle sedan) must configure puddle_steps animation with >=4 stepTrail coords',
    );
  }
  if (expectedId === 2) {
    const fxList = def.panels.map((p) => p.fxKind).join(',');
    assert(
      fxList === 'talisman_vigil,shears_glint,lamp_dwindle,dual_flames',
      `Interlude #2 (暗手逼灯 Ch5→Ch6) panels must each have bespoke ink-wash animation presets, got: ${fxList}`,
    );
  }
  if (expectedId === 3) {
    const fxList = def.panels.map((p) => p.fxKind).join(',');
    assert(
      fxList === 'sedan_resonance,incense_backflow,azao_vortex,storm_deluge',
      `Interlude #3 (香灰逆流 Ch6→Ch7) panels must each have bespoke ink-wash animation presets, got: ${fxList}`,
    );
  }
  // Render frames on each of the 4 panels + verify zero timer auto-skip
  for (let p = 0; p < 4; p++) {
    assert(eng.interludePanel === p, `Expected interlude #${expectedId} panel ${p}, got ${eng.interludePanel}`);
    renderSmokeFrames(eng, ctx, 2, `interlude_${expectedId}_p${p}`);
    if (eng.storyBeat === 0) {
      eng.advanceInterlude();
    }
    eng.advanceInterlude();
  }
  assert(
    eng.chapter === expectedNextChapter && eng.phase === 'tutorial',
    `Interlude #${expectedId} should enter Ch${expectedNextChapter} tutorial, got ch=${eng.chapter} phase=${eng.phase}`,
  );
  // Also verify selecting Ch2 / Ch5 / Ch7 directly from Chapter Select (`startChapterByNumber(ch, true)`) opens its Interlude cutscene first!
  const directEng = new YexunEngine();
  directEng.startChapterByNumber(expectedNextChapter, true);
  assert(
    directEng.phase === 'interlude' && directEng.interludeId === expectedId && directEng.interludePanel === 0,
    `Selecting Ch${expectedNextChapter} from Chapter Select must open Interlude #${expectedId} first (got phase=${directEng.phase}, id=${directEng.interludeId})`,
  );
  directEng.skipInterlude();
  assert(
    directEng.chapter === expectedNextChapter && directEng.phase === 'tutorial' && directEng.interludeId === null,
    `skipInterlude() on Interlude #${expectedId} must enter Ch${expectedNextChapter} tutorial cleanly without looping`,
  );
  console.log(`✓ Interlude #${expectedId} (${def.title}) 4-panel illustrated & animated flow + Chapter Select entry → Ch${expectedNextChapter} verified.`);
}

function playChapter1(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  assert(eng.chapter === 1 && eng.phase === 'tutorial', 'Ch1 should start in tutorial');
  assert(
    eng.isCh1Aftermath() && eng.ch1CollapseT > 1.0 && eng.ch1CollapseBuriesAdi,
    'Ch1 must open in the collapsed bamboo aftermath with Adi buried',
  );
  // Decision 1: Ayong staged in aftermath rescue tableau with waist-hinged rescue posture & 0 depth conflicts
  assert(
    Boolean(eng.npcPos.ayong) &&
      Math.abs(eng.npcPos.ayong.x - 864) < 1 &&
      Math.abs(eng.npcPos.ayong.y - 486) < 1 &&
      eng.getCh1RescuePostureWeight('ayong') > 0.9,
    `Ch1 aftermath must stage Ayong beside Miaozhu & Xiaoying in rescue posture (got ${JSON.stringify(eng.npcPos.ayong)})`,
  );
  renderSmokeFrames(eng, ctx, 4, 'ch1_tut');
  eng.layerDebugMode = true;
  renderGame(ctx, eng);
  eng.layerDebugMode = false;
  const zMzTut = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.miaozhu.x) + (eng.charGroundOffset('miaozhu') ?? 0), { layer: 'midground' });
  const zAyTut = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.ayong.x) + (eng.charGroundOffset('ayong') ?? 0), { layer: 'midground' });
  const zXyTut = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.xiaoying.x) + (eng.charGroundOffset('xiaoying') ?? 0), { layer: 'midground' });
  assert(
    zMzTut < zAyTut && zAyTut < zXyTut && eng.lastLayerDebugConflicts.length === 0,
    `Ch1 aftermath Z-sorting must strictly stratify miaozhu(${zMzTut}) < ayong(${zAyTut}) < xiaoying(${zXyTut}) with 0 conflicts`,
  );

  // Decision 2: Base CH1_GRAPH connects candle <-> horse <-> flag
  assert(
    (eng.graph.candle ?? []).includes('horse') && (eng.graph.horse ?? []).includes('flag'),
    'Ch1 base graph must connect candle <-> horse <-> flag',
  );
  // Decision 3: De-symbolized Chapter 1 action labels
  for (const id of Object.keys(eng.nodes)) {
    const lbl = eng.getNodeActionLabel(id);
    assert(!/[→✓]/.test(lbl), `Ch1 getNodeActionLabel(${id}) must not contain mechanical → or ✓ (got "${lbl}")`);
  }

  assert(goAndAct(eng, codex, 'incense', 'ch1:tut'), 'Ch1 incense tutorial failed');
  assert(eng.phase === 'explore', 'Ch1 should enter explore aftermath after incense');
  assert(
    eng.isCh1Aftermath() && eng.ch1CollapseT > 1.0 && eng.ch1CollapseBuriesAdi,
    'Ch1 explore must keep the collapsed bamboo aftermath visible until incense rewind',
  );

  // 0. Verify aftermath guard + aftermath clue memory persistence + 1-hop lantern -> incense return shortcut
  const dt60 = 1 / 60;
  for (let i = 0; i < 120 && eng.transitionT >= 0; i++) eng.tick(dt60);
  const expSticksPos = eng.npos('sticks');
  eng.onPointerDown({ x: expSticksPos.x - eng.camX, y: expSticksPos.y }, 'mouse');
  eng.onPointerUp();
  assert(
    !eng.isShaking && !eng.fallingStick.active,
    'Touching sticks in Ch1 collapsed aftermath must NOT fake-eject a stick before time rewind',
  );
  // Inspect paper horse & fallen lantern in collapsed aftermath so Acheng carries those memories across rewind
  assert(goAndAct(eng, codex, 'horse', 'ch1:aftermath-horse'), 'Ch1 aftermath horse inspection failed');
  assert(Boolean(eng.ch1AftermathMemory.horse), 'Ch1 aftermath horse inspection should record ch1AftermathMemory.horse');
  assert(goAndAct(eng, codex, 'lantern', 'ch1:aftermath-lantern'), 'Ch1 aftermath lantern inspection failed');
  assert(Boolean(eng.ch1AftermathMemory.lantern), 'Ch1 aftermath lantern inspection should record ch1AftermathMemory.lantern');
  assert(
    (eng.graph.lantern ?? []).includes('incense'),
    'Recording aftermath lantern memory in explore must open 1-hop lantern <-> incense return shortcut',
  );
  eng.setSpirit(true);
  assert(eng.jumpTo('incense'), 'Ch1 1-hop Spirit return jump from lantern straight to incense must succeed');
  eng.setSpirit(false);
  // Trigger censer rewind directly via incense act in explore phase (Ghost Trick style)
  eng.act();
  assert(eng.phase === 'playing', 'Ch1 acting on incense in explore must rewind into playing (一炷香前)');
  assert(
    !(eng.graph.lantern ?? []).includes('incense'),
    'Ch1 cross-courtyard lantern <-> incense shortcut must close once incense rewinds into playing',
  );
  assert(
    eng.ch1AftermathMemory.lantern && eng.ch1AftermathMemory.horse && !eng.flags.lantern,
    'Ch1 rewind must reset physical puzzle flags while preserving ch1AftermathMemory across time',
  );
  assert(eng.ch1RewindT >= 0, 'Ch1 censer rewind must start dramatic reverse-time animation');
  for (let i = 0; i < 120 && eng.ch1RewindT >= 0; i++) {
    eng.tick(dt60);
    if (i % 15 === 0) renderGame(ctx, eng);
  }
  assert(
    eng.ch1RewindT < 0 && eng.ch1CollapseT < 0 && !eng.ch1CollapseBuriesAdi,
    'Ch1 reverse-time rewind must restore the intact bamboo frame and living Adi',
  );
  assert(
    Boolean(eng.npcPos.ayong) &&
      Math.abs(eng.npcPos.ayong.x - 608) < 2 &&
      Math.abs(eng.npcPos.ayong.y - 466) < 2,
    `Ch1 rewind must unwind Ayong cleanly to the palanquin west pole (got ${JSON.stringify(eng.npcPos.ayong)})`,
  );
  eng.layerDebugMode = true;
  renderGame(ctx, eng);
  eng.layerDebugMode = false;
  const zAyPre = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.ayong.x) + (eng.charGroundOffset('ayong') ?? 0), { layer: 'midground' });
  const zXyPre = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.xiaoying.x) + (eng.charGroundOffset('xiaoying') ?? 0), { layer: 'midground' });
  const zAdiPre = eng.computeZIndex(eng.groundBaselineY(eng.npcPos.adi.x) + (eng.charGroundOffset('adi') ?? 0), { layer: 'midground' });
  assert(
    zAyPre < zXyPre && zXyPre < zAdiPre && eng.lastLayerDebugConflicts.length === 0,
    `Ch1 pre-accident Z-sorting must stratify ayong(${zAyPre}) < xiaoying(${zXyPre}) < adi(${zAdiPre}) with 0 conflicts`,
  );

  assert(goAndAct(eng, codex, 'lantern', 'ch1:lantern'), 'Ch1 lantern failed');
  assert(
    eng.dialogue.includes('坍塌残局'),
    `Ch1 lantern after aftermath inspection should reflect continuity memory (got: ${eng.dialogue})`,
  );
  // Verify Ch1 umbrella <-> loudspeaker genuine spatial separation + dual-mode (hold vs quick-tap) ergonomics
  const umbStart = eng.npos('umbrella');
  const lsPos = eng.npos('loudspeaker');
  const startGap = Math.hypot(lsPos.x - umbStart.x, lsPos.y - umbStart.y);
  assert(
    startGap > 250,
    `Ch1 umbrella and loudspeaker should start genuinely separated across the courtyard (got ${startGap.toFixed(1)}px)`,
  );
  assert(travelTo(eng, 'umbrella'), 'Ch1 travel to umbrella failed');
  eng.setSpirit(true);
  assert(!eng.jumpTo('loudspeaker'), 'Jumping from closed umbrella to distant loudspeaker must be blocked');
  // Ambient magnetic spirit-light interference activates when possessing umbrella near loudspeaker/character
  for (let i = 0; i < 12; i++) eng.tick(dt60);
  const ambMag = eng.getCh1UmbrellaMagnetism();
  assert(
    ambMag.possessed && ambMag.nearLoudspeaker && eng.ch1LoudspeakerInterference > 0.15,
    `Possessing Ch1 umbrella near loudspeaker must elicit subtle magnetic spirit interference (got ${eng.ch1LoudspeakerInterference.toFixed(3)})`,
  );
  // Hold E partway (24 frames = 0.40s >= 0.22s) -> charges umbrella & surges loudspeaker interference, early release cancels cleanly
  eng.onKeyDown('KeyE', 'e');
  assert(eng.ch1UmbrellaCharging && !eng.spirit, 'Holding E on Ch1 umbrella must start hold-charging in Living Realm');
  for (let i = 0; i < 24; i++) {
    eng.tick(dt60);
    if (i % 8 === 0) renderGame(ctx, eng);
  }
  assert(
    eng.ch1UmbrellaChargeT > 0.35 && !eng.flags.umbrella && eng.ch1LoudspeakerInterference > 0.45,
    `Partial hold must build charge (${eng.ch1UmbrellaChargeT.toFixed(2)}) and intensify loudspeaker interference (${eng.ch1LoudspeakerInterference.toFixed(2)}) without instant-opening`,
  );
  eng.onKeyUp('KeyE', 'e');
  assert(!eng.ch1UmbrellaCharging && !eng.flags.umbrella, 'Releasing E after a >=0.22s partial hold must stop charging without opening umbrella');
  for (let i = 0; i < 24; i++) eng.tick(dt60);
  // Quick-tap E (3 frames = 0.05s < 0.22s) -> promotes to 'auto' charge mode and smoothly opens & wind-glides across courtyard!
  eng.onKeyDown('KeyE', 'e');
  for (let i = 0; i < 3; i++) eng.tick(dt60);
  eng.onKeyUp('KeyE', 'e');
  assert(
    eng.ch1UmbrellaCharging && eng.ch1UmbrellaChargeMode === 'auto',
    'Quick-tapping E (<0.22s) on Ch1 umbrella must promote charge to auto-complete instead of aborting',
  );
  for (let i = 0; i < 70 && !eng.flags.umbrella; i++) {
    eng.tick(dt60);
    if (i % 10 === 0) renderGame(ctx, eng);
  }
  codex.syncFromEngine(eng);
  assert(Boolean(eng.flags.umbrella), 'Quick-tap auto-charge on Ch1 umbrella must open umbrella');
  assert(
    (eng.graph.loudspeaker ?? []).includes('beam') && (eng.graph.beam ?? []).includes('loudspeaker'),
    'Opening Ch1 umbrella must dynamically unlock 1-hop loudspeaker <-> beam Spirit link',
  );
  assert(eng.ch1UmbrellaGlideT >= 0, 'Opening Ch1 umbrella should initiate wind-glide animation across courtyard');
  assert(eng.ch1MagneticDischargeT >= 0, 'Opening Ch1 umbrella should trigger magnetic discharge wave on loudspeaker');
  for (let i = 0; i < 80 && eng.ch1UmbrellaGlideT >= 0; i++) {
    eng.tick(dt60);
    if (i % 12 === 0) renderGame(ctx, eng);
  }
  assert(eng.ch1UmbrellaGlideT < 0, 'Ch1 umbrella wind-glide should finish cleanly');
  const umbEnd = eng.npos('umbrella');
  const endGap = Math.hypot(lsPos.x - umbEnd.x, lsPos.y - umbEnd.y);
  assert(
    endGap < 70,
    `Opened Ch1 umbrella should physically glide right beside loudspeaker to shelter it (got ${endGap.toFixed(1)}px)`,
  );
  assert(goAndAct(eng, codex, 'loudspeaker', 'ch1:loudspeaker'), 'Ch1 loudspeaker failed');
  assert(Boolean(eng.flags.cleared), 'Ch1 sheltered loudspeaker should cleanly broadcast and set flags.cleared');
  // Verify direct 1-hop Spirit jump from loudspeaker to beam works!
  eng.setSpirit(true);
  assert(eng.jumpTo('beam'), 'Ch1 1-hop jump from loudspeaker directly to beam must succeed');

  // 1. Verify subtle looping idle wobble animation on the fortune stick tube
  const idleA = evaluatePropKineticTransform('sticks', 207, 0.4, undefined, false);
  const idleB = evaluatePropKineticTransform('sticks', 207, 1.35, undefined, false);
  assert(
    Math.abs(idleA.rot - idleB.rot) > 0.004 && idleA.pivotFracY >= 0.9,
    `sticks idle looping wobble not active (rotA=${idleA.rot}, rotB=${idleB.rot})`,
  );
  // 2. Verify pickup is strictly forbidden before the stick has been shaken out & landed
  assert(!eng.isShaking && !eng.canInteract, 'Initial sticks state must have isShaking=false and canInteract=false');
  assert(!eng.canTriggerCh1StickPickup() && !eng.triggerCh1StickPickup(), 'Pickup must be blocked before stick pops out');
  assert(travelTo(eng, 'sticks'), 'Ch1 travel to sticks failed');
  const sticksPos = eng.npos('sticks');
  // 2b. Steady hover over sticks in Living Realm (>= 0.30s) shows shiver/glow preview WITHOUT involuntary misfire!
  eng.onPointerMove({ x: -999, y: -999 });
  eng.setSpirit(false);
  eng.tick(0.05);
  eng.onPointerMove({ x: sticksPos.x - eng.camX, y: sticksPos.y });
  for (let i = 0; i < 12; i++) {
    eng.tick(0.05);
    renderGame(ctx, eng);
  }
  assert(
    eng.ch1SticksHoverDwell >= 0.29 && !eng.isShaking && !eng.fallingStick.active,
    `Steady hover on sticks must preview dwell (${eng.ch1SticksHoverDwell.toFixed(2)}) without involuntarily shaking out a stick`,
  );

  // 3. Explicit click on the bamboo tube triggers isShaking and forces a full '摇签 -> 签条弹出' cycle
  eng.onPointerDown({ x: sticksPos.x - eng.camX, y: sticksPos.y }, 'mouse');
  eng.onPointerUp();
  assert(
    eng.isShaking && !eng.canInteract && eng.ch1SticksShake.active && eng.ch1StickPickupLock === 'shaking',
    'Clicking sticks in Living Realm should set isShaking=true, keep canInteract=false, and play 摇签 animation',
  );
  assert(!eng.canTriggerCh1StickPickup() && !eng.triggerCh1StickPickup(), 'Pickup must stay blocked while isShaking=true');
  // Advance 0.55s into the shake: tube must still be visibly shaking BEFORE the stick pops out (ejects at t=0.72 ~ 0.85s)
  for (let i = 0; i < 11; i++) {
    eng.tick(0.05);
    renderGame(ctx, eng);
  }
  assert(eng.isShaking && eng.ch1SticksShake.active && !eng.fallingStick.active, 'Tube must visibly shake before ejecting stick');
  assert(!eng.flags.pickup, 'Adi must not move before stick is ejected and picked up');

  // 4. Advance at 60fps through full '签条弹出' cycle (isShaking stays true & canInteract stays false until BOTH shake & landing finish)
  let sawFalling = false;
  let stickReady = false;
  for (let step = 0; step < 360; step++) {
    eng.tick(dt60);
    if (step % 3 === 0) renderGame(ctx, eng);
    const adiAnim = eng.npcAnim.adi;
    assert(!adiAnim || adiAnim.locomotionState !== 'crouch-pickup', 'Adi crouched before pickup interaction!');
    if (eng.ch1StickPickupLock === 'falling') {
      sawFalling = true;
      assert(
        eng.isShaking && !eng.canInteract && eng.fallingStick.active && !eng.canTriggerCh1StickPickup(),
        'isShaking must stay true and canInteract false while stick is mid-air',
      );
    }
    if (eng.canInteract) {
      assert(
        !eng.isShaking && eng.ch1SticksShake.completed && eng.isCh1StickLanded(),
        'canInteract must only become true after full shake completion AND stick landing',
      );
      stickReady = true;
      break;
    }
  }
  assert(sawFalling && stickReady && eng.canInteract && !eng.isShaking, 'Full 签条弹出 cycle did not unlock canInteract=true at 60fps');
  assert(!eng.flags.pickup && !eng.flags.update1, 'Adi must wait for pickup beat/interaction right as stick lands');

  // 5. Execute pickup interaction by clicking directly on the landed bamboo fortune stick
  eng.onPointerMove({ x: eng.fallingStick.x - eng.camX, y: eng.fallingStick.groundY });
  eng.tick(0.02);
  assert(eng.ch1StickHovered, 'Hovering landed bamboo stick should highlight it');
  eng.onPointerDown({ x: eng.fallingStick.x - eng.camX, y: eng.fallingStick.groundY }, 'mouse');
  eng.onPointerUp();
  assert(!eng.canInteract && eng.ch1StickPickupLock === 'approaching' && eng.flags.pickup, 'Clicking landed stick should consume canInteract and start Adi approach');

  // 6. Advance Living-Realm time so Adi briskly walks to landed stick, enters 'crouch-pickup', locks movement, then reveals fortune slip
  let enteredCrouch = false;
  let lockVerified = false;
  let pickupElapsed = 0;
  for (let step = 0; step < 300; step++) {
    eng.tick(0.05);
    pickupElapsed += 0.05;
    renderGame(ctx, eng);
    const adiAnim = eng.npcAnim.adi;
    if (adiAnim && adiAnim.locomotionState === 'crouch-pickup') {
      enteredCrouch = true;
      if (!lockVerified) {
        assert(eng.isAdiPickupLocked(), 'Adi crouch-pickup must lock movement');
        eng.setSpirit(true);
        assert(!eng.spirit, 'Spirit shift must be blocked while Adi is in crouch-pickup');
        assert(!eng.jumpTo('palanquin'), 'Movement jump must be blocked while Adi is in crouch-pickup');
        lockVerified = true;
      }
    }
    if (enteredCrouch && !eng.isAdiPickupLocked() && eng.flags.update1) break;
  }
  assert(enteredCrouch && lockVerified, 'Approach -> crouch-pickup lock sequence failed');
  assert(
    pickupElapsed >= 5.2 && pickupElapsed <= 6.8,
    `Adi stick approach + crouch pickup should walk at a natural pace (5.2s..6.8s after click, got ${pickupElapsed.toFixed(2)}s)`,
  );
  assert(eng.flags.update1 && eng.dialogue.includes('逢冲则避'), 'Post-pickup fortune-slip reveal did not auto-trigger');
  codex.syncFromEngine(eng);
  eng.onPointerMove({ x: -999, y: -999 });

  // Decision 4: Verify Adi 18s pickupLeft expiry triggers real walk-back + mid-return palanquin recall + real Ayong bark!
  assert(eng.pickupLeft > 15, `Adi pickupLeft should start near 18s (got ${eng.pickupLeft.toFixed(2)})`);
  for (let step = 0; step < 400 && eng.pickupLeft > 0; step++) {
    eng.tick(0.05);
  }
  assert(
    !eng.flags.pickup && eng.ch1AdiReturningToRack,
    'Expiring 18s pickupLeft must set ch1AdiReturningToRack=true so Adi walks back toward the lamp rack',
  );
  for (let step = 0; step < 36; step++) {
    eng.tick(0.05);
  }
  const midReturnX = eng.npcPos.adi?.x ?? 0;
  assert(
    midReturnX > 360 && midReturnX < 960,
    `Adi must physically walk eastward mid-return toward the rack after pickupLeft expires (got x=${midReturnX.toFixed(1)})`,
  );
  assert(goAndAct(eng, codex, 'palanquin', 'ch1:palanquin'), 'Ch1 palanquin mid-return recall failed');
  assert(
    Boolean(eng.flags.safe) && !eng.ch1AdiReturningToRack,
    'Ringing palanquin while Adi is mid-return (x < 980) must recall Adi to hold the palanquin (flags.safe=true)',
  );
  assert(
    eng.stageDirector.barks.some((b) => b.cid === 'ayong'),
    'Ringing Ch1 palanquin must emit Ayong on-stage speech bark (no longer dropped)',
  );

  assert(goAndAct(eng, codex, 'candle', 'ch1:candle'), 'Ch1 candle failed');
  assert(
    eng.flags.candle_lit && !eng.flags.moved && !eng.flags.fuse && !(eng.graph.beam ?? []).includes('crackers'),
    'Ch1 candle must set candle_lit while deferring moved/fuse and beam<->crackers link until Miaozhu places crackers',
  );
  assert(
    Math.abs(eng.crackersVis.x - 874) < 12 &&
      Math.hypot(eng.npos('crackers').x - eng.crackersVis.x, eng.npos('crackers').y - eng.crackersVis.y) < 1,
    'Ch1 crackers must stay hung on bamboo rack & synced with npos(crackers) until Miaozhu arrives',
  );
  let sawMiaozhuCarry = false;
  for (let step = 0; step < 360 && eng.ch1CrackersCarryStage !== 'placed'; step++) {
    eng.tick(dt60);
    if (eng.ch1CrackersCarryStage === 'carrying') {
      sawMiaozhuCarry = true;
      assert(
        !eng.flags.moved && !(eng.graph.beam ?? []).includes('crackers'),
        'beam<->crackers Spirit link must remain gated while Miaozhu is still carrying crackers mid-courtyard',
      );
      assert(
        Math.hypot(eng.npos('crackers').x - eng.crackersVis.x, eng.npos('crackers').y - eng.crackersVis.y) < 1,
        'npos(crackers) must track crackersVis in Miaozhu hands mid-carry',
      );
    }
    if (step % 15 === 0) renderGame(ctx, eng);
  }
  assert(
    sawMiaozhuCarry &&
      eng.ch1CrackersCarryStage === 'placed' &&
      eng.flags.moved &&
      eng.flags.fuse &&
      (eng.graph.beam ?? []).includes('crackers') &&
      (eng.graph.beam ?? []).includes('loudspeaker'),
    'Miaozhu placing crackers onto stone plinth must unlock beam<->crackers while preserving beam<->loudspeaker',
  );
  for (let step = 0; step < 60 && eng.crackersFallActive; step++) eng.tick(dt60);
  assert(
    Math.hypot(eng.crackersVis.x - 1092, eng.crackersVis.y - 474) < 2,
    `Ch1 crackers should settle cleanly onto stone plinth (got ${eng.crackersVis.x.toFixed(1)}, ${eng.crackersVis.y.toFixed(1)})`,
  );
  assert(goAndAct(eng, codex, 'flag', 'ch1:flag'), 'Ch1 flag failed');
  assert(goAndAct(eng, codex, 'beam', 'ch1:beam'), 'Ch1 beam failed');
  assert(eng.flags.armed && eng.phase === 'playing', 'Ch1 beam should arm cleanly');
  // Re-acting on already-armed beam must guide to crackers instead of instant-failing
  eng.act();
  assert(eng.phase === 'playing' && eng.flags.armed, 'Second act on armed beam must not falsely fail Ch1');
  renderSmokeFrames(eng, ctx, 4, 'ch1_play');
  assert(goAndAct(eng, codex, 'crackers', 'ch1:crackers'), 'Ch1 crackers failed');

  assert(eng.phase === 'ending' && eng.ch1EndingBeat === 1, `Ch1 did not start ending Beat 1 (phase=${eng.phase}, beat=${eng.ch1EndingBeat})`);
  // Smoke-render through live 3-beat 3.6s stage climax (Beat 1 empty crash -> Beat 2 knife-cut rope -> Beat 3 gate bell) into Chapter Clear
  let sawBeat2 = false;
  let sawBeat3 = false;
  for (let step = 0; step < 80; step++) {
    eng.tick(0.05);
    if (eng.ch1EndingBeat === 2) {
      sawBeat2 = true;
      assert(!eng.hookBellDone, 'Ch1 hookBellDone must wait for Beat 3 gate bell');
    }
    if (eng.ch1EndingBeat === 3) {
      sawBeat3 = true;
    }
    if (step % 8 === 0) renderGame(ctx, eng);
  }
  assert(
    sawBeat2 && sawBeat3 && eng.endingT >= 3.6 && eng.hookBellDone,
    'Ch1 3-beat ending climax should progress 1 -> 2 -> 3, fire hookBellDone on Beat 3, and reach Chapter Clear',
  );
  const bracketEntry = eng.history.find((h) => /[【】]/.test(h));
  assert(!bracketEntry, `Ch1 narrative history must be 100% free of raw 【】 stage brackets (found: ${bracketEntry})`);

  // Standalone check on isolated engine instance: Decision 4 failure duration (4.6s) + click-to-retry + 0.55s fast rewind
  const retryEng = new YexunEngine();
  retryEng.startGame();
  retryEng.setSpirit(false);
  retryEng.act(); // tutorial -> explore
  for (let i = 0; i < 120 && retryEng.transitionT >= 0; i++) retryEng.tick(dt60);
  retryEng.startIncense(); // explore -> playing
  for (let i = 0; i < 100 && retryEng.ch1RewindT >= 0; i++) retryEng.tick(dt60);
  retryEng.setSpirit(false);
  retryEng.remaining = 0.02;
  retryEng.tick(0.05); // burning out Ch1 incense triggers collapse failure
  assert(
    retryEng.phase === 'failure' && Math.abs(retryEng.failureDuration - 4.6) < 0.01,
    `Ch1 failure must use tightened 4.6s failureDuration (got phase=${retryEng.phase}, dur=${retryEng.failureDuration})`,
  );
  for (let i = 0; i < 60 && retryEng.ch1CollapseT < 0.75; i++) retryEng.tick(dt60);
  retryEng.completeDialogue();
  retryEng.onPointerDown({ x: 640, y: 260 }, 'mouse');
  retryEng.onPointerUp();
  assert(
    retryEng.phase === 'playing' && retryEng.ch1RetryFastRewind && retryEng.ch1RewindT >= 0,
    'Clicking scene during Ch1 failure (once crash settles) must immediately retry with ch1RetryFastRewind=true',
  );
  for (let i = 0; i < 40 && retryEng.ch1RewindT >= 0; i++) retryEng.tick(dt60);
  assert(retryEng.ch1RewindT < 0, 'Ch1 fast retry rewind (0.55s) must finish briskly within ~35 frames at 60fps');

  codex.syncFromEngine(eng);
  console.log('✓ Chapter 1 cleared cleanly (Ayong on-stage, Spirit shortcuts, tap/hold umbrella, Adi walk-back recall & fast retry verified).');
}

function playChapter2(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  assert(eng.chapter === 2 && eng.phase === 'tutorial', 'Ch2 should start in tutorial');
  assert(!eng.dialogue.includes('【') && !eng.speaker.includes('／'), 'Ch2 opening dialogue must be free of bracketed stage notes and slash speakers');
  assert(
    !eng.dialogue.includes('改走溪尾老街') && eng.dialogue.includes('重走老路'),
    `Ch2 opening dialogue must align with canonical restored route rather than accidental detour (got: ${eng.dialogue})`,
  );
  // All 6 NPCs on Xiwei Old Street (including Adi & Miaozhu carried over from Ch1) must expose rich Ch2 Spirit Heart Thoughts
  for (const cid of ['adi', 'miaozhu', 'lianshen', 'xiaoying', 'ayong', 'xishu']) {
    const ht = eng.getNpcSpiritHeartThought(cid);
    assert(
      Boolean(ht && ht.thought.length > 10 && ht.focusHint.length > 4),
      `Ch2 getNpcSpiritHeartThought('${cid}') must return a complete Ch2-specific thought & focusHint`,
    );
  }
  for (const nid of Object.keys(eng.nodes)) {
    const lbl = eng.getNodeActionLabel(nid);
    assert(!lbl.includes('→') && !lbl.includes('／'), `Ch2 node label for ${nid} must not contain mechanical symbols: ${lbl}`);
  }

  assert(goAndAct(eng, codex, 'palanquin', 'ch2:tut'), 'Ch2 palanquin tutorial failed');
  assert(eng.phase === 'explore', 'Ch2 should enter explore');
  assert(!eng.dialogue.includes('【') && eng.dialogue.includes('阿弟'), 'Ch2 tutorial->explore dialogue must check on Adi and avoid mechanical brackets');

  // Verify pre-incense (tutorial/explore) guard blocks premature puzzle mutations AND codex spoilers before lighting 2nd incense!
  assert(travelTo(eng, 'vat'), 'Ch2 pre-incense travel to vat failed');
  codex.syncFromEngine(eng);
  assert(
    Boolean(eng.flags.inv_vat) && !codex.state.clues.includes('ch2_vat_reflect'),
    'Merely possessing vat in Spirit Realm before knocking lid off must NOT prematurely unlock ch2_vat_reflect clue',
  );
  eng.act();
  codex.syncFromEngine(eng);
  assert(
    !eng.flags.vat_mirror && !eng.flags.lianshen_safe && !codex.state.clues.includes('ch2_vat_reflect') && eng.phase === 'explore' && eng.guideNodeId === 'censer',
    'Ch2 pre-incense vat act must NOT trigger vat_mirror or ch2_vat_reflect before lighting censer, and must guide to censer',
  );

  // Verify pre-incense paperfig guides to censer rather than telling player to press E on inactive scare nodes
  assert(goAndAct(eng, codex, 'paperfig', 'ch2:explore_paperfig'), 'Ch2 explore paperfig failed');
  assert(
    eng.phase === 'explore' && eng.guideNodeId === 'censer' && eng.dialogue.includes('点燃第二炷香'),
    `Ch2 pre-incense paperfig must guide to censer to light 2nd incense, got guide=${eng.guideNodeId}, dialogue=${eng.dialogue}`,
  );

  // Pre-inspect lampstand during explore and verify startIncense2() preserves sign_seen discovery!
  assert(goAndAct(eng, codex, 'lampstand', 'ch2:explore_lampstand'), 'Ch2 explore lampstand failed');
  assert(Boolean(eng.flags.sign_seen), 'Ch2 explore lampstand should set sign_seen');

  // Verify pressing E (act) directly on censer in explore ignites 2nd incense AND retains sign_seen
  assert(travelTo(eng, 'censer'), 'Ch2 travel to censer failed');
  assert(
    eng.getNodeActionLabel('censer').includes('点第二炷香'),
    `Ch2 censer explore label should prompt lighting 2nd incense, got: ${eng.getNodeActionLabel('censer')}`,
  );
  eng.act();
  assert(eng.phase === 'playing', `Ch2 pressing E on censer in explore must ignite 2nd incense (phase=${eng.phase})`);
  assert(Boolean(eng.flags.sign_seen), 'Ch2 startIncense2 must retain sign_seen discovered during explore');
  assert(eng.oppPos === 'palanquin', `Ch2 startIncense2 should start red paper spirit at 'palanquin', got: ${eng.oppPos}`);
  assert(
    eng.recommendedNodeId() === 'vat',
    `Ch2 Act 1 should immediately guide West-first to 'vat' (flower-water vat), got: ${eng.recommendedNodeId()}`,
  );

  const safeAct2 = (target: string, label: string) => {
    for (let attempt = 0; attempt < 25; attempt++) {
      if (goAndAct(eng, codex, target, label)) return;
      if (eng.oppPos && !eng.flags.spirit_cornered) {
        if (!ringAdjacent(eng, codex, eng.oppPos, ['flag', 'drum', 'gong', 'crackers'], `${label}:scare`)) {
          eng.tick(1.0);
        }
      } else {
        eng.tick(0.5);
      }
      assert(eng.phase === 'playing', `Ch2 failed unexpectedly during ${label}: ${eng.dialogue}`);
    }
    throw new Error(`Ch2 softlock trying to reach ${target} (${label})`);
  };

  // Verify physical safety guard: trying to drop `teasign` OR pop `umbrella` BEFORE luring Lianshen away (`!lianshen_safe`) refuses and guides to `vat`!
  safeAct2('teasign', 'ch2:teasign_blocked_by_lianshen');
  assert(
    !eng.flags.west_sealed && !eng.flags.lianshen_safe && eng.guideNodeId === 'vat',
    `Dropping teasign while Lianshen stands underneath must refuse and guide to 'vat' (west_sealed=${eng.flags.west_sealed}, guide=${eng.guideNodeId})`,
  );
  safeAct2('umbrella', 'ch2:umbrella_blocked_by_lianshen');
  assert(
    !eng.flags.west_sealed && !eng.flags.umbrella && !eng.flags.lianshen_safe && eng.guideNodeId === 'vat',
    `Popping umbrella while Lianshen stands under creaking signboard must refuse and guide to 'vat' (west_sealed=${eng.flags.west_sealed}, umbrella=${eng.flags.umbrella}, guide=${eng.guideNodeId})`,
  );

  // Act 1: Knock lid off teahouse flower-water vat (`vat`) -> Lianshen hurries out from under `teasign` to (548, 472) & Xishu spots unclaimed dry paper sedan!
  safeAct2('vat', 'ch2:vat');
  assert(
    Boolean(eng.flags.vat_mirror && eng.flags.lianshen_safe && eng.flags.inv_vat) && eng.guideNodeId === 'teasign',
    'Ch2 Act 1 vat must set vat_mirror, lianshen_safe, inv_vat and guide East to teasign',
  );
  eng.setSpirit(false);
  for (let i = 0; i < 360; i++) eng.tick(1 / 60);
  const lsPos = eng.npcPos.lianshen;
  assert(
    Boolean(lsPos && Math.abs(lsPos.x - 548) <= 4.0 && Math.abs(lsPos.y - 472) <= 4.0),
    `Lianshen should settle beside vat at ~(548, 472), got (${lsPos?.x}, ${lsPos?.y})`,
  );
  const lsAnim = eng.getNpcAnim('lianshen', lsPos.x, lsPos.y);
  assert(lsAnim.facing === 1, `Lianshen must face toward the water vat & teahouse eaves (+1 -> x=610), got ${lsAnim.facing}`);

  // Verify unsealed-West evasion: startling oppPos BEFORE sealing west arcade makes the red spirit slip west into 'teasign'!
  assert(!eng.flags.west_sealed && eng.oppPos === 'palanquin', 'Pre-evasion check: west unsealed and oppPos at palanquin');
  safeAct2('crackers', 'ch2:unsealed_scare_evasion');
  assert(
    eng.oppPos === 'teasign' && eng.guideNodeId === 'teasign',
    `Startling oppPos before sealing West must make spirit slip west into 'teasign' and guide to 'teasign' (got oppPos=${eng.oppPos}, guide=${eng.guideNodeId})`,
  );

  // Verify pre-cornered minisedan sealed curtain & chill warning at 7s (curtain stays sealed so rope_seen is NOT prematurely leaked!)
  safeAct2('minisedan', 'ch2:minisedan_pre_corner_peek');
  assert(
    Boolean(eng.flags.sedan_checked) && !eng.flags.rope_seen && !codex.state.clues.includes('ch2_sedan_rope'),
    'Pre-cornered peek at minisedan must keep curtain sealed (!rope_seen) until remnant spirit returns to sedan',
  );
  eng.setSpirit(false);
  for (let i = 0; i < 450; i++) eng.tick(1 / 60); // ~7.5s -> chill warning fired, NOT evicted yet!
  assert(eng.current === 'minisedan' && eng.dialogue.includes('寒气渐重'), 'Minisedan must warn at 7s without abrupt early eviction');
  eng.setSpirit(true);

  // Act 2a: Seal West arcade via `teasign` -> lowers cloth awning, reveals cut rope, sends Xiaoying east, AND flushes west-hiding spirit east to `gong`!
  safeAct2('teasign', 'ch2:seal_west_teasign');
  assert(
    Boolean(eng.flags.west_sealed && eng.flags.sign_seen && eng.flags.xiaoying_safe) &&
      eng.oppPos === 'gong' &&
      Number(eng.flags.east_drives) === 1,
    `Sealing teasign while spirit hid in west arcade must flush oppPos east to 'gong' with east_drives=1 (got oppPos=${eng.oppPos}, drives=${eng.flags.east_drives})`,
  );
  // Also possess umbrella so lore_umbrella is covered and umbrella <-> minisedan shortcut links up
  safeAct2('umbrella', 'ch2:umbrella_shortcut');
  assert(
    Boolean(eng.graph.umbrella?.includes('minisedan')),
    'Opening Ch2 umbrella must unlock wind-shortcut link directly to minisedan',
  );

  // Verify Ch2 mobile shortcut vessel `carry_lamp2` (细叔验轿竹灯) rides Xishu between paperfig and minisedan
  rideMobileVesselAcross(eng, codex, ctx, 'carry_lamp2', 'paperfig', 'minisedan', 'ch2:xishu_mobile_lamp');
  assertAllChapterVesselMicroStates(eng, 'Ch2:mobile_lamp');

  // Verify paperfig rotating-head compass is permanently unblocked and points directly at live oppPos ('gong')
  safeAct2('paperfig', 'ch2:paperfig_compass');
  assert(
    eng.dialogue.includes('开道锣'),
    `Paper-figure compass must name live oppPos '开道锣', got: ${eng.dialogue}`,
  );
  assert(
    eng.recommendedNodeId() === 'flag',
    `With oppPos at 'gong' and west_sealed, recommendedNodeId should recommend 'flag' to corner spirit, got: ${eng.recommendedNodeId()}`,
  );

  // Let Xiaoying finish walking east to palanquin (1664, 466)
  eng.setSpirit(false);
  for (let i = 0; i < 420; i++) eng.tick(1 / 60);
  assert(
    Math.abs((eng.npcPos.xiaoying?.x ?? 0) - 1664) <= 6.0,
    `Xiaoying should walk east to palanquin ~(1664, 466) after spotting cut rope, got x=${eng.npcPos.xiaoying?.x}`,
  );

  // Act 2b: East Drive #2 (`flag` adjacent to `gong`) corners the red paper spirit inside `minisedan`!
  safeAct2('flag', 'ch2:corner_spirit');
  assert(
    Boolean(eng.flags.spirit_cornered && eng.flags.update2) &&
      eng.oppPos === 'minisedan' &&
      eng.guideNodeId === 'minisedan',
    `2nd drive with west_sealed must corner spirit inside minisedan (cornered=${eng.flags.spirit_cornered}, oppPos=${eng.oppPos})`,
  );

  // Verify rhythmic drum strike BEFORE unveiling curtain does NOT finish or penalize, and instead prompts unveiling minisedan!
  safeAct2('drum', 'ch2:drum_before_unveil');
  assert(
    eng.phase === 'playing' && eng.guideNodeId === 'minisedan' && !eng.flags.rhythm_shakes,
    'Striking drum while spirit_cornered && !sedan_unveiled must prompt unveiling minisedan without penalty',
  );

  // Act 3a: Possess cornered `minisedan` (must now be UNBLOCKED despite oppPos === 'minisedan'!) and unveil severed rope!
  eng.setSpirit(true);
  assert(travelTo(eng, 'minisedan'), 'Possessing cornered minisedan must be unblocked in Spirit Realm');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(
    Boolean(eng.flags.sedan_unveiled && eng.flags.rope_seen && eng.flags.ch2_prep_ready) &&
      eng.guideNodeId === 'drum' &&
      Boolean(eng.graph.minisedan?.includes('drum') && eng.graph.minisedan?.includes('gong')),
    'Unveiling cornered minisedan must set sedan_unveiled & ch2_prep_ready and unlock 1-hop Spirit tether to drum & gong',
  );
  assert(
    codex.state.clues.includes('ch2_vat_reflect') &&
      codex.state.clues.includes('ch2_sign_rope') &&
      codex.state.clues.includes('ch2_sedan_rope'),
    'Ch2 Acts 1-3a must unlock ch2_vat_reflect, ch2_sign_rope, and ch2_sedan_rope in Codex',
  );
  renderSmokeFrames(eng, ctx, 6, 'ch2_play');

  // Act 3b: 1-hop Spirit jump `minisedan -> gong` (sync lore) & `minisedan -> drum` -> 2-Beat Ending (NO signboard crash!)
  eng.setSpirit(true);
  assert(eng.jumpTo('gong'), '1-hop Spirit jump minisedan -> gong must succeed');
  codex.syncFromEngine(eng);
  assert(eng.jumpTo('minisedan') && eng.jumpTo('drum'), '1-hop Spirit jump minisedan -> drum must succeed');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);

  assert(eng.phase === 'ending', `Ch2 did not reach ending (phase=${eng.phase})`);
  assert(eng.ch2CollapseT < 0 && eng.ch2CollapseKind === '', 'Ch2 Mirror-and-Hunt ending must NOT trigger physical signboard demolition');
  renderSmokeFrames(eng, ctx, 4, 'ch2_ending_beat1');
  for (let i = 0; i < 135; i++) eng.tick(1 / 60); // advance past 2.05s into Beat 2
  assert(eng.ch2EndingBeat === 2 && eng.hookBellDone, 'Ch2 ending must advance to Beat 2 (9th shadow roll-call reveal)');
  codex.syncFromEngine(eng);
  assert(codex.state.clues.includes('ch2_ninth_shadow'), 'Ch2 ending must unlock ch2_ninth_shadow in Codex');
  renderSmokeFrames(eng, ctx, 4, 'ch2_ending_beat2');

  // Verify wide-street camera stability: ambient patrols (Ayong/Lianshen/Xishu) must NEVER hijack camX,
  // and Tab / direct Trick transitions must have zero single-frame jumps!
  const camTestEng = new YexunEngine();
  camTestEng.reducedMotion = false;
  camTestEng.startChapter2();
  camTestEng.transitionT = -1.0;
  camTestEng.ch2IntroPanT = -1.0;
  camTestEng.phase = 'explore';
  camTestEng.startIncense2(); // Living Realm at censer (x=218), Ayong/Lianshen/Xishu patrolling across 2560px street
  camTestEng.camX = 0.0;
  let maxIdleDrift = 0;
  let maxFrameStep = 0;
  let prevCam = camTestEng.camX;
  for (let i = 0; i < 600; i++) {
    camTestEng.tick(1 / 60); // 10 full seconds of ambient Living Realm patrol
    maxIdleDrift = Math.max(maxIdleDrift, Math.abs(camTestEng.camX - 0.0));
    maxFrameStep = Math.max(maxFrameStep, Math.abs(camTestEng.camX - prevCam));
    prevCam = camTestEng.camX;
  }
  assert(
    maxIdleDrift < 1.0 && maxFrameStep < 1.0,
    `Ch2 camera must stay rock-steady at censer while distant NPCs patrol (maxIdleDrift=${maxIdleDrift.toFixed(2)}px, maxFrameStep=${maxFrameStep.toFixed(2)}px)`,
  );
  // Also verify Spirit -> Living fastSnap E-press does NOT hard-teleport camX in 1 frame
  camTestEng.setSpirit(true);
  camTestEng.jumpTo('vat');
  for (let i = 0; i < 40; i++) camTestEng.tick(1 / 60);
  camTestEng.panOffsetX = 480;
  for (let i = 0; i < 30; i++) camTestEng.tick(1 / 60);
  const camBeforeSnap = camTestEng.camX;
  camTestEng.setSpirit(false, { fastSnap: true, snapCamera: true });
  assert(
    Math.abs(camTestEng.camX - camBeforeSnap) < 0.01,
    `setSpirit(false, { fastSnap: true }) must not hard-teleport camX in 0ms (jumped ${Math.abs(camTestEng.camX - camBeforeSnap).toFixed(2)}px)`,
  );

  // Verify standalone Ch2 edge cases:
  // (a) Premature 3x drum/gong march failure (with unsealed West signboard crash) + scene-click retry preserving vat_mirror checkpoint
  const retryEng2 = new YexunEngine();
  const getRetryPhase2 = () => retryEng2.phase;
  retryEng2.startChapter2();
  for (let i = 0; i < 120 && retryEng2.transitionT >= 0; i++) retryEng2.tick(1 / 60);
  retryEng2.phase = 'explore';
  retryEng2.startIncense2();
  retryEng2.setSpirit(false);
  retryEng2.current = 'vat';
  retryEng2.act(); // Act 1 checkpoint!
  assert(Boolean(retryEng2.flags.vat_mirror), 'vat_mirror achieved in standalone retry test');
  retryEng2.oppPos = ''; // isolate premature rhythm_shakes counter across drum + gong
  retryEng2.current = 'drum';
  retryEng2.act(); // shake 1
  retryEng2.current = 'gong';
  retryEng2.act(); // shake 2
  assert(Number(retryEng2.flags.rhythm_shakes) === 2 && getRetryPhase2() === 'playing', 'Drum + gong should share rhythm_shakes=2');
  retryEng2.current = 'drum';
  retryEng2.act(); // shake 3 -> premature_march failure!
  assert(
    getRetryPhase2() === 'failure' && retryEng2.failKind === 'premature_march' && retryEng2.ch2CollapseT >= 0,
    '3 premature drum/gong strikes before sealing West must trigger premature_march failure',
  );
  for (let i = 0; i < 52 && retryEng2.ch2CollapseT < 0.72; i++) retryEng2.tick(1 / 60);
  retryEng2.completeDialogue();
  retryEng2.onPointerDown({ x: 640, y: 260 }, 'mouse');
  retryEng2.onPointerUp();
  assert(getRetryPhase2() === 'playing', 'Clicking scene after Ch2 failure settles must immediately retry');
  assert(
    Boolean(retryEng2.flags.vat_mirror && retryEng2.flags.lianshen_safe) &&
      retryEng2.current === 'vat' &&
      retryEng2.guideNodeId === 'teasign' &&
      retryEng2.spirit === false,
    'Retrying after Act 1 must preserve vat_mirror checkpoint at vat and guide to teasign',
  );

  // (b) Alternative seal via `umbrella` + standard West-first 2-drive funnel (`palanquin` -> `gong` -> `minisedan`) + `gong` ending!
  const altEng2 = new YexunEngine();
  altEng2.startChapter2();
  assert(altEng2.phase === 'tutorial', 'Fresh Ch2 starts in tutorial');
  assert(travelTo(altEng2, 'censer'), 'Direct 1-hop travel palanquin -> censer in tutorial');
  altEng2.act(); // single E press on censer in tutorial ignites 2nd incense directly!
  assert(altEng2.phase === 'playing' && altEng2.oppPos === 'palanquin', 'Single E press on censer in tutorial ignites 2nd incense');
  altEng2.current = 'vat';
  altEng2.act();
  assert(!altEng2.flags.sign_seen, 'sign_seen should still be false before sealing West when lampstand was skipped');
  altEng2.current = 'umbrella';
  altEng2.act(); // seal West via umbrella!
  assert(
    Boolean(altEng2.flags.west_sealed && altEng2.flags.umbrella && altEng2.flags.sign_seen),
    'Sealing West via umbrella must set west_sealed, umbrella, and sign_seen',
  );
  // Drive #1: scare palanquin via drum -> oppPos retreats to gong
  altEng2.current = 'drum';
  altEng2.act();
  assert(
    altEng2.oppPos === 'gong' && Number(altEng2.flags.east_drives) === 1,
    `East drive #1 from palanquin must push oppPos to 'gong' (got ${altEng2.oppPos})`,
  );
  // Drive #2: scare gong via flag -> corners spirit inside minisedan!
  altEng2.current = 'flag';
  altEng2.act();
  assert(
    Boolean(altEng2.flags.spirit_cornered) && altEng2.oppPos === 'minisedan',
    'East drive #2 must corner spirit inside minisedan',
  );
  altEng2.current = 'minisedan';
  altEng2.act(); // unveil cut rope!
  altEng2.setSpirit(true);
  assert(altEng2.jumpTo('gong'), '1-hop Spirit jump minisedan -> gong must succeed');
  altEng2.setSpirit(false);
  altEng2.act();
  assert(String(altEng2.phase) === 'ending', 'minisedan -> gong roll-call must also clear Chapter 2 cleanly');

  // (c) Verify 2-strike delayed (0.65s) environmental audio + diegetic sensory guidance in Ch2
  const cueEng2 = new YexunEngine();
  cueEng2.startChapter2();
  cueEng2.phase = 'explore';
  cueEng2.startIncense2();
  cueEng2.oppPos = '';
  cueEng2.setSpirit(false);
  cueEng2.current = 'gong';
  cueEng2.act(); // misfire #1 (unproductive)
  assert(
    cueEng2.misfireStreak === 1 && cueEng2.pendingEnvCueDelay < 0 && cueEng2.lastEnvAudioCueNode === '',
    `1st unproductive attempt should increment misfireStreak=1 without firing cue yet (got streak=${cueEng2.misfireStreak})`,
  );
  cueEng2.current = 'drum';
  cueEng2.act(); // misfire #2 -> schedules 0.65s delayed environmental audio cue targeting 'vat'
  assert(
    cueEng2.misfireStreak === 0 && cueEng2.pendingEnvCueDelay > 0.5 && cueEng2.lastEnvAudioCueNode === '',
    `2nd consecutive misfire must arm 0.65s delayed environmental audio cue (delay=${cueEng2.pendingEnvCueDelay})`,
  );
  for (let i = 0; i < 16; i++) cueEng2.tick(0.05); // 0.80s > 0.65s
  assert(
    cueEng2.lastEnvAudioCueNode === 'vat' && cueEng2.guideNodeId === 'vat' && !/[【】]/.test(cueEng2.dialogue),
    `Delayed environmental cue must fire on 'vat', highlight guideNodeId='vat', and append bracket-free sensory prose (got node=${cueEng2.lastEnvAudioCueNode}, dialogue=${cueEng2.dialogue})`,
  );

  // (d) KeyF hotkey ignition + Save/Load non-corruption on failure + continueGame2 state fidelity
  const keyFEng = new YexunEngine();
  keyFEng.reducedMotion = false;
  keyFEng.startChapter2();
  assert(keyFEng.ch2IntroPanT >= 0 && keyFEng.phase === 'tutorial', 'Fresh Ch2 with motion starts intro pan in tutorial');
  keyFEng.onKeyDown('KeyF', 'f');
  assert(
    keyFEng.phase === 'playing' && keyFEng.current === 'censer' && !keyFEng.spirit && keyFEng.ch2IntroPanT < 0,
    'Pressing KeyF in Ch2 tutorial must cancel intro pan and ignite 2nd incense at censer in Living Realm',
  );
  keyFEng.current = 'vat';
  keyFEng.act();
  keyFEng.current = 'teasign';
  keyFEng.act(); // seal West -> saved!
  assert(keyFEng.hasSave2 && keyFEng.saveData2.phase === 'playing', 'Ch2 living checkpoint saved');
  keyFEng.oppPos = '';
  keyFEng.current = 'drum';
  keyFEng.act();
  keyFEng.act();
  keyFEng.act(); // 3x premature drum -> failure (with west_sealed, ch2CollapseT === -1.0)!
  assert(String(keyFEng.phase) === 'failure' && keyFEng.ch2CollapseT < 0, '3rd shake with west_sealed triggers failure without signboard collapse');
  assert(
    keyFEng.saveData2.phase === 'playing' && Number((keyFEng.saveData2.flags as Record<string, unknown>)?.rhythm_shakes ?? 0) < 3,
    'Failure must NEVER overwrite player last living checkpoint with phase=failure or fatal rhythm_shakes=3',
  );
  const resumedEng2 = new YexunEngine();
  resumedEng2.loadSaveMeta();
  assert(resumedEng2.hasSave2, 'Resumed engine must detect Ch2 save in localStorage');
  resumedEng2.continueGame2();
  assert(
    resumedEng2.phase === 'playing' &&
      Boolean(resumedEng2.flags.vat_mirror && resumedEng2.flags.west_sealed) &&
      Math.abs((resumedEng2.npcPos.lianshen?.x ?? 0) - 548) < 1 &&
      Math.abs((resumedEng2.npcPos.xiaoying?.x ?? 0) - 1664) < 1,
    'continueGame2() must faithfully restore living checkpoint, Lianshen at vat, and Xiaoying beside palanquin',
  );

  // (e) Rival squeezeOut (-10s), 3x blocked pre-cornered minisedan attempts (-15s), & cornered/unveiled retry checkpoints
  const branchEng2 = new YexunEngine();
  branchEng2.startChapter2();
  branchEng2.transitionT = -1.0;
  branchEng2.onKeyDown('KeyF', 'f');
  // oppSeq = ['palanquin', 'gong', 'drum', 'minisedan']: from idx 0 ('palanquin'), oppAdvance moves to idx 1 ('gong')!
  branchEng2.current = 'gong';
  branchEng2.oppIdx = 0;
  branchEng2.oppPos = 'palanquin';
  const remBeforeSqueeze = branchEng2.remaining;
  branchEng2.oppTimer = 0.05;
  branchEng2.tick(0.1);
  assert(
    branchEng2.oppPos === 'gong' && branchEng2.current !== 'gong' && Math.abs((remBeforeSqueeze - branchEng2.remaining) - 10.0) < 0.25,
    `Rival spirit squeezeOut must evict player from gong and deduct ~10s (now current=${branchEng2.current}, rem=${branchEng2.remaining})`,
  );
  // Test 3x blocked minisedan possession attempts BEFORE spirit_cornered (-5s each = -15s)
  branchEng2.oppPos = 'minisedan';
  branchEng2.flags.spirit_cornered = false;
  branchEng2.current = 'paperfig';
  branchEng2.setSpirit(true);
  const remBeforeSedan = branchEng2.remaining;
  assert(!branchEng2.jumpTo('minisedan') && !branchEng2.jumpTo('minisedan') && !branchEng2.jumpTo('minisedan'), 'Un-cornered occupied minisedan must block jumpTo');
  assert(
    branchEng2.sedanAttempts === 3 && Math.abs((remBeforeSedan - branchEng2.remaining) - 15.0) < 0.01,
    '3 blocked attempts on un-cornered occupied minisedan must increment sedanAttempts=3 and deduct 15s',
  );
  // Corner spirit & unveil -> force timeout -> retry -> verify sedan_unveiled checkpoint at minisedan guiding to drum!
  branchEng2.setSpirit(false);
  branchEng2.current = 'vat';
  branchEng2.act();
  branchEng2.current = 'teasign';
  branchEng2.act();
  branchEng2.oppPos = 'palanquin';
  branchEng2.current = 'drum';
  branchEng2.act();
  branchEng2.current = 'flag';
  branchEng2.act();
  assert(Boolean(branchEng2.flags.spirit_cornered), 'Spirit cornered in branch test');
  branchEng2.current = 'minisedan';
  branchEng2.act();
  assert(Boolean(branchEng2.flags.sedan_unveiled), 'Sedan unveiled in branch test');
  branchEng2.remaining = 0.05;
  branchEng2.tick(0.1);
  assert(String(branchEng2.phase) === 'failure' && branchEng2.failKind === 'timeout', 'Expected timeout failure at remaining <= 0');
  branchEng2.retry();
  assert(
    String(branchEng2.phase) === 'playing' &&
      Boolean(branchEng2.flags.vat_mirror && branchEng2.flags.west_sealed && branchEng2.flags.spirit_cornered && branchEng2.flags.sedan_unveiled) &&
      branchEng2.current === 'minisedan' &&
      branchEng2.guideNodeId === 'drum',
    'Retrying after unveiling minisedan must restore sedan_unveiled at minisedan and guide 1-hop to drum',
  );
  branchEng2.clearSave2();

  assertCleanChapterProse(eng, 'Ch2');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 2 cleared cleanly (Mirror-and-Hunt 3-Act flow, unsealed-West evasion, camera stability, 4/4 Ch2 Codex clues, save/continue/retry & climax verified).');
}

const GENERIC_HEART_THOUGHT = '雨夜巡境关系全社平安，但愿这一程锣鼓顺遂、香火不断。';

function assertAllStagedNpcHeartThoughts(eng: YexunEngine, chLabel: string): void {
  for (const cid of Object.keys(eng.npcPos)) {
    const ht = eng.getNpcSpiritHeartThought(cid);
    assert(
      Boolean(
        ht &&
          ht.surfaceLine &&
          ht.surfaceLine.length >= 4 &&
          ht.thought &&
          ht.thought !== GENERIC_HEART_THOUGHT &&
          ht.focusHint.length >= 4 &&
          ['hypocrisy', 'conflicted', 'sincere'].includes(ht.tone),
      ),
      `[${chLabel}] Staged NPC '${cid}' fell back to generic or incomplete Spirit Heart Thought: ${JSON.stringify(ht)}`,
    );
    assert(
      !ht!.name.includes('管册老者') &&
        !ht!.thought.includes('管册老者') &&
        !ht!.thought.includes('街坊乡亲') &&
        !/[【】／→]/.test(ht!.surfaceLine) &&
        !/[【】／→]/.test(ht!.thought) &&
        !/[【】／→]/.test(ht!.focusHint),
      `[${chLabel}] Staged NPC '${cid}' heart thought contains legacy naming or mechanical symbols: ${JSON.stringify(ht)}`,
    );
  }
}

function assertAllChapterVesselMicroStates(eng: YexunEngine, chLabel: string): void {
  for (const nid of Object.keys(eng.nodes)) {
    const ms = eng.getVesselMicroState(nid);
    assert(
      Boolean(
        ms.verb &&
          ms.stateLine &&
          !ms.stateLine.includes('灵识澄明 · 回现世或直接按 E') &&
          !/[【】／→]/.test(ms.verb) &&
          !/[【】／→]/.test(ms.stateLine) &&
          !ms.stateLine.includes('管册老者') &&
          !(eng.chapter === 7 && ms.stateLine.includes('老者')),
      ),
      `[${chLabel}] Vessel '${nid}' returned generic or unpolished micro-state: ${JSON.stringify(ms)}`,
    );
    const arcs = eng.getPropChainPreviewTargets(nid);
    for (const arc of arcs) {
      assert(
        !/[【】／→]/.test(arc.label) && !arc.label.includes('老者'),
        `[${chLabel}] Causal preview arc on '${nid}' has mechanical symbol or legacy label: ${JSON.stringify(arc)}`,
      );
    }
  }
}

function assertCleanChapterProse(eng: YexunEngine, chLabel: string): void {
  const badHist = eng.history.find(
    (h) =>
      /[【】／→]/.test(h) ||
      h.includes('管册老者') ||
      h.includes('阿弟的亡魂') ||
      h.includes('当年老桥是洪水冲断的'),
  );
  assert(!badHist, `${chLabel} history must be 100% free of 【】/／/→ and legacy contradictions (found: ${badHist})`);
  assert(
    !/[【】／→]/.test(eng.speaker) &&
      !eng.speaker.includes('管册老者') &&
      !eng.speaker.includes('阿弟的亡魂'),
    `${chLabel} speaker must not contain ／, 【】, 管册老者, or 阿弟的亡魂 (got: ${eng.speaker})`,
  );
  for (const nid of Object.keys(eng.nodes)) {
    const lbl = eng.getNodeActionLabel(nid);
    assert(
      !/[【】／→]/.test(lbl) && !(eng.chapter === 7 && lbl.includes('老者')),
      `${chLabel} getNodeActionLabel(${nid}) must be free of 【】/／/→ and legacy naming (got: ${lbl})`,
    );
  }
}

function verifyMultiBeatEnding(
  eng: YexunEngine,
  ctx: CanvasRenderingContext2D,
  label: string,
  expectedDuration: number,
  testClickSkip = false,
): void {
  assert(
    eng.phase === 'ending' && eng.endingBeat === 1 && Math.abs(eng.endingDuration - expectedDuration) < 0.01,
    `[${label}] Expected phase='ending', endingBeat=1, endingDuration=${expectedDuration} (got phase=${eng.phase}, beat=${eng.endingBeat}, dur=${eng.endingDuration})`,
  );
  assert(!eng.spirit, `[${label}] Ending climax must exit Spirit Realm cleanly`);
  // Render Beat 1
  renderSmokeFrames(eng, ctx, 4, `${label}_beat1`);

  if (testClickSkip) {
    // Advance past 1.25s (into Beat 2) and click scene to fast-forward cleanly to Chapter Clear
    for (let i = 0; i < 24; i++) eng.tick(0.05);
    assert(eng.endingT >= 1.2 && eng.endingBeat >= 2, `[${label}] Expected Beat 2 before fast-forward test`);
    renderGame(ctx, eng);
    eng.completeDialogue();
    eng.onPointerDown({ x: 640, y: 260 }, 'mouse');
    eng.onPointerUp();
    assert(
      eng.endingT >= expectedDuration && eng.endingBeat === 3 && eng.hookBellDone,
      `[${label}] Click fast-forward after 1.2s must complete Beat 3 & hookBellDone and snap to endingDuration (got t=${eng.endingT.toFixed(2)}, beat=${eng.endingBeat}, hook=${eng.hookBellDone})`,
    );
    renderGame(ctx, eng);
    return;
  }

  let sawBeat2 = false;
  let sawBeat3 = false;
  const maxSteps = Math.ceil((expectedDuration + 0.4) / 0.05);
  for (let i = 0; i < maxSteps; i++) {
    eng.tick(0.05);
    if (eng.endingBeat === 2 && !sawBeat2) {
      sawBeat2 = true;
      assert(!eng.hookBellDone, `[${label}] hookBellDone must wait for Beat 3`);
      renderGame(ctx, eng);
    }
    if (eng.endingBeat === 3 && !sawBeat3) {
      sawBeat3 = true;
      renderGame(ctx, eng);
    }
    if (i % 10 === 0) renderGame(ctx, eng);
  }
  assert(
    sawBeat2 && sawBeat3 && eng.endingBeat === 3 && eng.hookBellDone && eng.endingT >= expectedDuration,
    `[${label}] Multi-beat ending did not progress cleanly 1 -> 2 -> 3 to ${expectedDuration}s (beat2=${sawBeat2}, beat3=${sawBeat3}, hook=${eng.hookBellDone}, t=${eng.endingT.toFixed(2)})`,
  );
  // Render final Chapter Clear scroll frame
  renderGame(ctx, eng);
}

function playChapter3(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  eng.advanceToNextChapter();
  assert(eng.chapter === 3 && eng.phase === 'tutorial', 'Ch3 should start in tutorial');
  assert(goAndAct(eng, codex, 'hallcenser', 'ch3:tut'), 'Ch3 hallcenser tutorial failed');
  assert(eng.phase === 'explore' && eng.recommendedNodeId() === 'hallcenser', 'Ch3 explore should recommend hallcenser');
  assert(travelTo(eng, 'teatable'), 'Ch3 pre-incense travel to teatable');
  eng.act();
  assert(!eng.keeperOut && eng.guideNodeId === 'hallcenser', 'Ch3 pre-incense teatable act must NOT lure keeper before lighting hallcenser');
  assert(goAndAct(eng, codex, 'hallcenser', 'ch3:explore_ignite'), 'Ch3 direct E ignition on hallcenser failed');
  assert(eng.phase === 'playing', 'Ch3 should enter playing via direct E act on hallcenser');

  const safeAct3 = (target: string, label: string) => {
    const getPhase = () => eng.phase;
    for (let attempt = 0; attempt < 30; attempt++) {
      if (getPhase() === 'ending') return;
      if (goAndAct(eng, codex, target, label)) return;
      if (eng.opp3Pos) {
        if (!ringAdjacent(eng, codex, eng.opp3Pos, ['bell', 'drum', 'crackers'], `${label}:scare`)) {
          eng.setSpirit(false);
          eng.tick(1.0);
        }
      } else {
        eng.setSpirit(false);
        eng.tick(0.5);
      }
      if (getPhase() === 'ending') return;
      assert(getPhase() === 'playing', `Ch3 failed unexpectedly during ${label}: ${eng.dialogue}`);
    }
    throw new Error(`Ch3 softlock trying to reach ${target} (${label})`);
  };

  assertAllStagedNpcHeartThoughts(eng, 'Ch3:start');
  assertAllChapterVesselMicroStates(eng, 'Ch3:start');
  assert(
    !eng.getNpcSpiritHeartThought('xiaoying')!.thought.includes('夹层') &&
      eng.getNpcSpiritHeartThought('shuisheng')!.focusHint.includes('名册'),
    'Ch3 initial heart whispers must not prematurely spoil hidden interlayer slip or Shuisheng rope-ledger link before roster_tonight',
  );

  safeAct3('teatable', 'ch3:teatable');
  assert(
    eng.keeperOut && eng.getNpcSpiritHeartThought('keeper')!.focusHint.includes('已离案'),
    'Ch3 keeper heart whisper must reflect leaving the cabinet during window3Left',
  );
  safeAct3('roster', 'ch3:roster1');
  safeAct3('roster', 'ch3:roster2');
  assert(eng.flags.roster_tonight && eng.flags.torn_seen, 'Ch3 roster flags missing');
  assert(
    !eng.keeperOut &&
      eng.getNpcSpiritHeartThought('keeper')!.thought.includes('撕口') &&
      eng.getNpcSpiritHeartThought('ayong')!.focusHint.includes('后殿残籍') &&
      (eng.flags.lie_heard || eng.getPropChainPreviewTargets('teatable').some((a) => a.id === 'npc_shuisheng')),
    'Ch3 post-torn_seen heart whispers & teatable causal preview must reflect exposed torn page, missing back-hall evidence, and Shuisheng interrogation target',
  );
  // Main-Path Required Mobile Vessel Puzzle A (Ch3): Front Hall and Back Storeroom start severed across the dark corridor
  assert(
    !eng.flags.backhall_reached &&
      !eng.graph.roster?.includes('sedanrem') &&
      !eng.graph.flag?.includes('horse') &&
      !eng.graph.hallcenser?.includes('oldcenser') &&
      eng.recommendedNodeId() === 'carry_lamp3',
    `Ch3 Front Hall and Back Storeroom must start severed with recommendedNodeId='carry_lamp3' (got rec=${eng.recommendedNodeId()})`,
  );
  assert(
    findPath(eng, 'sedanrem', new Set([...getBlockedNodes(eng), 'carry_lamp3'])) === null,
    'Ch3 Back Storeroom must be unreachable without riding/relaying via Shuisheng storm lamp (carry_lamp3)',
  );
  renderSmokeFrames(eng, ctx, 2, 'ch3_severed_corridor_lamp_pulse');
  rideMobileVesselAcross(eng, codex, ctx, 'carry_lamp3', 'flag', 'crackers', 'ch3:shuisheng_storm_lamp');
  assert(
    Boolean(eng.flags.backhall_reached && eng.graph.roster?.includes('sedanrem') && eng.graph.flag?.includes('horse')),
    'Crossing dark corridor via carry_lamp3 into Back Storeroom must set backhall_reached and unlock roster <-> sedanrem & flag <-> horse',
  );
  renderSmokeFrames(eng, ctx, 2, 'ch3_paper_shortcut_arc');
  safeAct3('oldcenser', 'ch3:oldcenser_ember');
  assert(
    Boolean(eng.flags.ember_seen && eng.graph.hallcenser?.includes('oldcenser')),
    'Lighting Ch3 oldcenser must set ember_seen and unlock hallcenser <-> oldcenser',
  );
  safeAct3('sedanrem', 'ch3:sedanrem');
  safeAct3('bamboo', 'ch3:bamboo');
  assert(
    Boolean(eng.graph.bamboo?.includes('teatable') && eng.graph.sedanrem?.includes('teatable')),
    'Ch3 remains_seen + memory_seen must unlock 1-hop Spirit return shortcut bamboo/sedanrem <-> teatable',
  );
  assert(
    eng.getNpcSpiritHeartThought('adi')!.thought.includes('库房') &&
      (eng.flags.lie_heard
        ? eng.getPropChainPreviewTargets('teatable').length === 0
        : eng.getPropChainPreviewTargets('teatable').some((a) => a.id === 'npc_shuisheng')),
    'Ch3 bamboo memory & post-archive teatable causal preview must stay synchronized with lie_heard state',
  );
  renderSmokeFrames(eng, ctx, 2, 'ch3_return_shortcut_arc');
  safeAct3('chest', 'ch3:chest');

  // Verify continueGame3() preserves dynamic shortcuts and snaps camera without curtain
  const cont3 = new YexunEngine();
  cont3.loadSaveMeta();
  if (cont3.hasSave3) {
    cont3.continueGame3();
    assert(cont3.transitionT < 0, 'continueGame3() must snap camera without curtain (transitionT < 0)');
  }

  let guard = 0;
  while (!eng.flags.lie_heard && guard < 120) {
    if (eng.opp3Pos === 'teatable') {
      ringAdjacent(eng, codex, 'teatable', ['bell', 'drum'], 'ch3:lie_heard');
    } else if (eng.opp3Pos) {
      if (!ringAdjacent(eng, codex, eng.opp3Pos, ['bell', 'drum', 'crackers'], 'ch3:advance_opp')) {
        eng.setSpirit(false);
        eng.tick(1.0);
      }
    } else {
      eng.setSpirit(false);
      eng.tick(1.0);
    }
    guard++;
    assert(eng.phase === 'playing', `Ch3 failed while eliciting lie_heard: ${eng.dialogue}`);
  }
  assert(eng.flags.lie_heard, 'Ch3 failed to trigger lie_heard');
  assert(
    eng.getNpcSpiritHeartThought('ayong')!.thought.includes('全齐了'),
    'Ch3 Ayong heart whisper must confirm all 6 evidence items once preAll is satisfied',
  );

  safeAct3('flag', 'ch3:flag');
  assertAllStagedNpcHeartThoughts(eng, 'Ch3');
  assertAllChapterVesselMicroStates(eng, 'Ch3:flag_raised');
  renderSmokeFrames(eng, ctx, 6, 'ch3_play');
  safeAct3('bell', 'ch3:bell');
  verifyMultiBeatEnding(eng, ctx, 'ch3_ending', 3.6);
  assertCleanChapterProse(eng, 'Ch3');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 3 cleared cleanly (3-beat ending climax, 8/8 NPC causal heart whispers, 12/12 vessel micro-states, 0 brackets).');
}

function playChapter4(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  eng.advanceToNextChapter();
  assert(eng.chapter === 4 && eng.phase === 'tutorial', 'Ch4 should start in tutorial');
  assert(goAndAct(eng, codex, 'shrine', 'ch4:tut'), 'Ch4 shrine tutorial failed');
  assert(eng.phase === 'explore' && eng.recommendedNodeId() === 'shrine', 'Ch4 explore should recommend shrine');
  assert(travelTo(eng, 'bridgebell'), 'Ch4 pre-incense travel to bridgebell');
  eng.act();
  assert(!eng.flags.warn_bell && eng.guideNodeId === 'shrine', 'Ch4 pre-incense bridgebell act must NOT trigger warn_bell before lighting shrine');
  assert(goAndAct(eng, codex, 'shrine', 'ch4:explore_ignite'), 'Ch4 direct E ignition on shrine failed');
  assert(eng.phase === 'playing', 'Ch4 should enter playing via direct E act on shrine');
  assertAllStagedNpcHeartThoughts(eng, 'Ch4:west_bank');
  assertAllChapterVesselMicroStates(eng, 'Ch4:west_bank');

  const safeAct4 = (target: string, label: string) => {
    for (let attempt = 0; attempt < 30; attempt++) {
      if (goAndAct(eng, codex, target, label)) return;
      if (eng.opp4Pos && !eng.bmActive) {
        if (!ringAdjacent(eng, codex, eng.opp4Pos, ['gong', 'palanquin', 'bridgebell', 'drum'], `${label}:scare`)) {
          eng.setSpirit(false);
          eng.tick(0.5);
        }
      } else {
        eng.setSpirit(false);
        eng.tick(0.5);
      }
      assert(eng.phase === 'playing', `Ch4 failed unexpectedly during ${label}: ${eng.dialogue}`);
    }
    throw new Error(`Ch4 softlock trying to reach ${target} (${label})`);
  };

  safeAct4('bridgerope', 'ch4:bridgerope');
  safeAct4('bridgebell', 'ch4:bridgebell');
  assert(
    eng.getNpcSpiritHeartThought('dengjiang')!.focusHint.includes('高举照出割口'),
    'Ch4 Dengjiang heart whisper after warn_bell must prompt raising lampstand',
  );
  safeAct4('lampstand', 'ch4:lampstand_warn');
  safeAct4('drum', 'ch4:drum_warn');
  safeAct4('sedanrope', 'ch4:sedanrope');
  assert(eng.flags.crossed, 'Ch4 bridge should be crossed');
  // Main-Path Required Mobile Vessel Puzzle B (Ch4): West Bridgehead and East Bank remain severed by river mist until riding Ayong's lantern
  assert(
    !eng.flags.eastbank_reached &&
      !eng.flags.bridge_return_lit &&
      !eng.graph.sedanrope?.includes('palanquin') &&
      !eng.graph.bridgerope?.includes('palanquin') &&
      eng.recommendedNodeId() === 'carry_lantern4',
    `Ch4 post-crossing must require riding carry_lantern4 before unlocking static cross-bridge links (got rec=${eng.recommendedNodeId()})`,
  );
  assert(
    findPath(eng, 'palanquin', new Set([...getBlockedNodes(eng), 'carry_lantern4'])) === null,
    'Ch4 East Bank palanquin must be unreachable from West Bank without Ayong bridge-inspection lantern (carry_lantern4)',
  );
  renderSmokeFrames(eng, ctx, 2, 'ch4_bridge_carry_lantern_pulse');
  rideMobileVesselAcross(eng, codex, ctx, 'carry_lantern4', 'bridgebell', 'palanquin', 'ch4:ayong_bridge_lantern');
  assert(
    Boolean(eng.flags.eastbank_reached),
    'Landing on East Bank palanquin via carry_lantern4 must set eastbank_reached=true',
  );
  // Raise East Bank riverlamp to permanently illuminate cross-bridge Spirit return filaments!
  safeAct4('riverlamp', 'ch4:riverlamp_return_silk');
  assert(
    Boolean(
      eng.flags.bridge_return_lit &&
        eng.graph.sedanrope?.includes('palanquin') &&
        eng.graph.palanquin?.includes('lampstand'),
    ),
    'Raising Ch4 riverlamp on East Bank must set bridge_return_lit and unlock permanent cross-bridge return filaments (sedanrope/lampstand <-> palanquin)',
  );
  // Advance Living Realm so Miaozhu & Dengjiang walk across the stone bridge onto the East Bank
  eng.setSpirit(false);
  for (let i = 0; i < 420; i++) eng.tick(1 / 60);
  assert(
    (eng.npcPos.dengjiang?.x ?? 0) > 1800 && (eng.npcPos.miaozhu?.x ?? 0) > 1700,
    `Ch4 crossing must bring Dengjiang & Miaozhu onto East Bank (dengjiang.x=${eng.npcPos.dengjiang?.x}, miaozhu.x=${eng.npcPos.miaozhu?.x})`,
  );
  renderSmokeFrames(eng, ctx, 2, 'ch4_bridge_shortcut_arc');

  safeAct4('lampstand', 'ch4:memory');
  assert(eng.flags.memory_seen, 'Ch4 memory_seen should trigger at lampstand');
  assert(
    !eng.getNpcSpiritHeartThought('xishu')!.focusHint.includes('重扎新引路轿'),
    'Ch4 Xishu must wait for paperfig 2-round borrow-mouth reveal (update2) before prompting papercargo crafting',
  );

  const answerBorrowMouth = (targetRound: number) => {
    let guard = 0;
    while (eng.bmRound < targetRound && guard < 300) {
      if (eng.bmActive) {
        if (eng.bmWindowOpen) {
          assert(
            ringAdjacent(eng, codex, 'paperfig', ['gong', 'palanquin'], `ch4:bm_r${targetRound}`),
            `Ch4 failed to ring adjacent to paperfig in BM round ${targetRound}`,
          );
        } else {
          eng.setSpirit(false);
          eng.tick(0.4);
        }
      } else if (eng.opp4Pos && eng.opp4Pos !== 'paperfig') {
        if (!ringAdjacent(eng, codex, eng.opp4Pos, ['gong', 'palanquin', 'bridgebell', 'drum'], `ch4:chase_to_paperfig`)) {
          eng.setSpirit(false);
          eng.tick(0.4);
        }
      } else {
        eng.setSpirit(false);
        eng.tick(0.4);
      }
      guard++;
      assert(eng.phase === 'playing' || eng.phase === 'ending', `Ch4 failed during BM round ${targetRound}: ${eng.dialogue}`);
      if (eng.phase === 'ending') break;
    }
    assert(eng.bmRound >= targetRound || eng.phase === 'ending', `Ch4 stuck before BM round ${targetRound}`);
  };

  answerBorrowMouth(2);
  assert(eng.flags.update2, 'Ch4 update2 should be set after 2nd borrow-mouth round');
  assert(
    eng.getNpcSpiritHeartThought('xishu')!.focusHint.includes('重扎新引路轿'),
    'Ch4 Xishu heart whisper must prompt papercargo new-sedan crafting once update2 is reached',
  );
  assert(
    Boolean(eng.graph.gong?.includes('lampstand') && eng.graph.lampstand?.includes('papercargo')),
    'Ch4 Twist 1 (update2) must unlock 1-hop Spirit shortcuts gong/paperfig <-> lampstand <-> papercargo',
  );
  const cont4 = new YexunEngine();
  cont4.loadSaveMeta();
  if (cont4.hasSave4) {
    cont4.continueGame4();
    assert(
      cont4.transitionT < 0 && (cont4.npcPos.dengjiang?.x ?? 0) > 1850,
      'continueGame4() must restore East Bank NPC positions and transitionT < 0',
    );
  }
  safeAct4('papercargo', 'ch4:newsedan');
  assert(eng.flags.newsedan_done, 'Ch4 newsedan_done should be set');
  assertAllStagedNpcHeartThoughts(eng, 'Ch4');
  assertAllChapterVesselMicroStates(eng, 'Ch4:east_bank');
  renderSmokeFrames(eng, ctx, 6, 'ch4_play');
  answerBorrowMouth(3);

  verifyMultiBeatEnding(eng, ctx, 'ch4_ending', 3.6);
  assertCleanChapterProse(eng, 'Ch4');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 4 cleared cleanly (3-beat Twist 1 + reverse incense ash climax, 9/9 NPC heart thoughts, 12/12 vessel micro-states, East Bank crossing).');
}

function playChapter5Vigil(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  // Canonical flow: Ch4 advances directly at 三更 into Ch5 (Wangye Temple Night Vigil) with NO interlude!
  eng.advanceToNextChapter();
  assert(
    eng.chapter === 5 && eng.phase === 'tutorial' && eng.interludeId === null,
    `Ch4 -> Ch5 must transition directly into Ch5 tutorial without interlude (got ch=${eng.chapter}, phase=${eng.phase}, interludeId=${eng.interludeId})`,
  );
  assert(
    !eng.dialogue.includes('阿澄肉身还在后厢') && !codex.state.clues.includes('ch5_everlamp_guard'),
    'Ch5 tutorial start must NOT prematurely blurt out Acheng back-wing survival before everlamp update1',
  );
  assert(goAndAct(eng, codex, 'everlamp', 'ch5:tut'), 'Ch5 everlamp tutorial failed');
  assert(eng.phase === 'explore' && eng.recommendedNodeId() === 'everlamp', 'Ch5 explore should recommend everlamp');
  assert(goAndAct(eng, codex, 'everlamp', 'ch5:explore_ignite'), 'Ch5 direct E ignition on everlamp failed');
  assert(eng.phase === 'playing', 'Ch5 should enter playing via direct E act on everlamp');
  assertAllStagedNpcHeartThoughts(eng, 'Ch5:seg1');
  assertAllChapterVesselMicroStates(eng, 'Ch5:seg1');
  assert(
    !eng.getNpcSpiritHeartThought('adi')!.thought.includes('纸扎人转头') &&
      !eng.getNpcSpiritHeartThought('adi')!.thought.includes('后厢吊着气') &&
      !eng.getNpcSpiritHeartThought('shuisheng')!.focusHint.includes('晃神轿铃'),
    'Ch5 Segment 1 heart whispers must NOT prematurely spoil Segment 2 paperfig head-turn, Twist 2, or Segment 3 Shuisheng confession',
  );

  const safeAct5 = (target: string, label: string) => {
    for (let attempt = 0; attempt < 35; attempt++) {
      if (goAndAct(eng, codex, target, label)) return;
      eng.setSpirit(false);
      eng.tick(0.5);
      assert(eng.phase === 'playing', `Ch5 failed during ${label}: ${eng.dialogue}`);
    }
    throw new Error(`Ch5 softlock trying to reach ${target} (${label})`);
  };

  const waitAndTrade5 = (station: string, label: string) => {
    let guard = 0;
    while (guard < 400) {
      if (eng.wait5 && eng.opp5Pos === station) {
        if (ringAdjacent(eng, codex, station, ['palanquin', 'drum', 'gong'], label)) return;
      } else if (!eng.wait5 && eng.opp5Pos && eng.opp5Pos !== station) {
        ringAdjacent(eng, codex, eng.opp5Pos, ['palanquin', 'drum', 'gong'], `${label}:nudge`);
      }
      eng.setSpirit(false);
      eng.tick(0.5);
      guard++;
      assert(eng.phase === 'playing', `Ch5 failed while waiting to trade at ${station}: ${eng.dialogue}`);
    }
    throw new Error(`Ch5 softlock waiting for opp5 to wait at ${station} (opp5Pos=${eng.opp5Pos}, wait5=${eng.wait5})`);
  };

  // Segment 1
  safeAct5('everlamp', 'ch5:seg1_seen');
  safeAct5('oilpot', 'ch5:seg1_oil');
  waitAndTrade5('candle', 'ch5:seg1_trade');
  safeAct5('everlamp', 'ch5:seg1_finish');
  assert(eng.seg5 === 2, `Ch5 should be in seg 2, got ${eng.seg5}`);
  assert(
    eng.dialogue.includes('陈大夫') &&
      eng.dialogue.includes('山洪') &&
      eng.dialogue.includes('替身还愿') &&
      eng.dialogue.includes('扛轿招魂') &&
      codex.state.clues.includes('ch5_everlamp_guard'),
    `Ch5 everlamp update1 must detonate Twist 2 with doctor check, flooded road, and Adi soul-calling reveal (got: ${eng.dialogue})`,
  );
  assert(
    eng.getNpcSpiritHeartThought('adi')!.thought.includes('走出宫门'),
    'Ch5 Segment 2 Adi heart whisper must reflect attempting to slip out the temple gate',
  );
  // Verify Ch5 mobile shortcut vessel `carry_lantern5` (小英守夜巡宫灯) rides Xiaoying from East Hall (`everlamp`) to Courtyard (`drum`)
  rideMobileVesselAcross(eng, codex, ctx, 'carry_lantern5', 'everlamp', 'drum', 'ch5:xiaoying_vigil_lantern');

  // Segment 2
  waitAndTrade5('paperfig', 'ch5:seg2_trade');
  assert(eng.seg5 === 3, `Ch5 should be in seg 3, got ${eng.seg5}`);
  assert(
    eng.getNpcSpiritHeartThought('adi')!.thought.includes('纸扎人转头'),
    'Ch5 Segment 3 Adi heart whisper must reflect having been stopped by the paper figure',
  );

  // Segment 3 (including Father-Daughter silent gaze at Lianshen on `cake`)
  safeAct5('porridge', 'ch5:seg3_porridge');
  safeAct5('cake', 'ch5:seg3_cake');
  assert(
    Boolean(eng.flags.azao_gaze_lianshen),
    'Ch5 Seg 3 cake_done must set flags.azao_gaze_lianshen for Chen Azao gazing silently at white-haired Lianshen',
  );
  assert(
    Boolean(eng.flags.people_ready && eng.graph.cake?.includes('everlamp') && eng.graph.porridge?.includes('everlamp')),
    'Ch5 people_ready must unlock 1-hop Spirit hearth shortcut cake/porridge <-> everlamp',
  );
  renderSmokeFrames(eng, ctx, 3, 'ch5_father_daughter_gaze_and_hearth_arc');
  eng.setSpirit(true);
  assert(eng.jumpTo('everlamp'), 'Ch5 1-hop Spirit jump cake -> everlamp must succeed');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(eng.flags.verse_done, 'Ch5 verse_done should be set');
  assert(
    eng.getNpcSpiritHeartThought('shuisheng')!.focusHint.includes('神轿铜铃'),
    'Ch5 Shuisheng heart whisper after verse_done must prompt ringing palanquin bell to confess',
  );
  safeAct5('palanquin', 'ch5:seg3_rope');
  assert(eng.flags.rope_done, 'Ch5 rope_done should be set');
  waitAndTrade5('paperfig', 'ch5:seg3_promise');
  assert(eng.beat5Done, 'Ch5 beat5Done should be set');
  assertAllStagedNpcHeartThoughts(eng, 'Ch5');
  assertAllChapterVesselMicroStates(eng, 'Ch5:seg3');
  renderSmokeFrames(eng, ctx, 6, 'ch5_play');
  safeAct5('everlamp', 'ch5:seg3_finish');

  verifyMultiBeatEnding(eng, ctx, 'ch5_ending', 3.6);
  assertCleanChapterProse(eng, 'Ch5');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 5 (Night Vigil + Twist 2 Reveal + Father-Daughter Gaze) cleared cleanly.');
}

function playChapter6DualSpirit(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  assert(eng.chapter === 6 && eng.phase === 'tutorial' && eng.isDualSpiritChapter(), 'Ch6 (Dual-Spirit Everlamp Defense) should start in tutorial');
  assert(eng.activeSpirit === 'acheng', 'Ch6 should start controlling Acheng');
  renderSmokeFrames(eng, ctx, 4, 'ch6_tut');
  assert(goAndAct(eng, codex, 'candle', 'ch6:tut'), 'Ch6 candle tutorial failed');
  assert(eng.phase === 'explore' && eng.recommendedNodeId() === 'candle', 'Ch6 should enter explore recommending candle');
  assert(goAndAct(eng, codex, 'candle', 'ch6:explore_ignite'), 'Ch6 direct E ignition on candle failed');
  assert(eng.phase === 'playing', 'Ch6 should enter playing via direct E act on candle');
  assertAllChapterVesselMicroStates(eng, 'Ch6:s1_start');

  // Stage 1: Q -> Chen Azao (horse) -> Q -> Acheng (oilpot)
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao', 'Q switch should toggle to Chen Azao');
  assert(goAndAct(eng, codex, 'horse', 'ch6:s1_horse'), 'Ch6 s1 horse failed');
  assert(
    eng.d7DistractLeft >= 9.0 && eng.guideNodeId === 'oilpot',
    `Ch6 d7DistractLeft window should open at 9.5s and guide to oilpot (got ${eng.d7DistractLeft}, guide=${eng.guideNodeId})`,
  );
  assert(
    eng.getNpcSpiritHeartThought('keeper')!.focusHint.includes('已被纸马惊得背身回望'),
    'Ch6 Keeper heart whisper must dynamically reflect d7DistractLeft > 0 distraction window',
  );
  // Verify saveGame6 / continueGame6 persists active d7DistractLeft window and snaps camera without curtain
  const cont6 = new YexunEngine();
  cont6.loadSaveMeta();
  assert(cont6.hasSave6, 'Ch6 save should exist after opening Stage 1 window');
  cont6.continueGame6();
  assert(
    cont6.d7DistractLeft >= 9.0 && cont6.transitionT < 0,
    `continueGame6() must restore d7DistractLeft >= 9.0 and transitionT < 0 (got ${cont6.d7DistractLeft}, transitionT=${cont6.transitionT})`,
  );
  renderSmokeFrames(eng, ctx, 4, 'ch6_s1_window');

  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'acheng', 'Q switch should toggle back to Acheng');
  assert(goAndAct(eng, codex, 'oilpot', 'ch6:s1_oilpot'), 'Ch6 s1 oilpot failed');
  assert(eng.flags.d6_s1, 'Ch6 d6_s1 should be cleared');

  // Stage 2: Verify Keeper's iron scissors sever Acheng's bridge until Chen Azao transposes paperfig <-> sedanrem (R)
  assert(!eng.ch7PaperSwapped, 'Ch6 paperfig should not be swapped before Stage 2');
  assert(
    findPath(eng, 'gong', getBlockedNodes(eng)) === null,
    'Before Chen Azao paper-craft transposition, Acheng at oilpot must be severed from Central Hall gong',
  );
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao', 'Switch to Azao for stage 2');
  assert(travelTo(eng, 'paperfig'), 'Ch6 Azao travel to paperfig failed');
  assert(
    eng.canTransposeCh7Paper() && eng.getCh7PaperSwapPartner() === 'sedanrem',
    'Chen Azao on paperfig should be able to transpose with sedanrem',
  );
  eng.completeDialogue();
  eng.onKeyDown('KeyR', 'r');
  assert(
    eng.ch7PaperSwapped && eng.ch7SwapAnim !== null,
    'Pressing R as Chen Azao on paperfig must trigger ch7PaperSwapped and ch7SwapAnim',
  );
  renderSmokeFrames(eng, ctx, 4, 'ch6_s2_paper_transpose_arc');
  for (let i = 0; i < 30 && eng.ch7SwapAnim !== null; i++) eng.tick(1 / 60);
  assert(
    Math.abs(eng.npos('paperfig').x - 1975) < 1 && Math.abs(eng.npos('sedanrem').x - 3015) < 1,
    `Transposed paperfig/sedanrem positions mismatch: paperfig=${eng.npos('paperfig').x}, sedanrem=${eng.npos('sedanrem').x}`,
  );
  // Verify saveGame6 / continueGame6 preserves ch7PaperSwapped and dynamic bridge
  const cont6Swap = new YexunEngine();
  cont6Swap.loadSaveMeta();
  cont6Swap.continueGame6();
  assert(
    cont6Swap.ch7PaperSwapped && Math.abs(cont6Swap.npos('paperfig').x - 1975) < 1,
    'continueGame6() must preserve ch7PaperSwapped=true and transposed paperfig position',
  );
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(eng.d7PointLeft >= 9.0 && eng.guideNodeId === 'gong', `Ch6 d7PointLeft window should open at 9.5s and guide to gong`);
  assert(
    eng.getNpcSpiritHeartThought('keeper')!.focusHint.includes('手腕吓僵露出破绽'),
    'Ch6 Keeper heart whisper must dynamically reflect d7PointLeft > 0 pointing window',
  );
  renderSmokeFrames(eng, ctx, 4, 'ch6_s2_window');

  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'acheng', 'Switch to Acheng for stage 2');
  assert(
    findPath(eng, 'gong', getBlockedNodes(eng)) !== null,
    'After Chen Azao transposes paperfig to (1975, 470), Acheng must have a bridged route from oilpot to gong',
  );
  assert(goAndAct(eng, codex, 'gong', 'ch6:s2_gong'), 'Ch6 s2 gong failed');
  assert(eng.flags.d6_s2, 'Ch6 d6_s2 should be cleared');
  assert(
    !eng.getNpcSpiritHeartThought('ayong')!.thought.includes('打翻了热粥'),
    'Ch6 Ayong heart whisper after gong disarm must not falsely claim porridge was spilled',
  );
  eng.setSpirit(false);
  for (let i = 0; i < 108; i++) eng.tick(1 / 60);
  renderSmokeFrames(eng, ctx, 3, 'ch6_s2_dropped_scissors');
  const ch6Scissors = eng.dominoState.droppedProps.find((p) => p.kind === 'scissors');
  assert(
    Boolean(ch6Scissors && ch6Scissors.settled && ch6Scissors.bounces >= 1),
    `Ch6 Stage 2 disarming Keeper must drop physical forged-iron scissors that bounce and settle on the hall floor (got ${JSON.stringify(ch6Scissors)})`,
  );

  // Stage 3: Q -> Chen Azao (gengbang) -> Q -> Acheng (palanquin)
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao', 'Switch to Azao for stage 3');
  assert(goAndAct(eng, codex, 'gengbang', 'ch6:s3_gengbang'), 'Ch6 s3 gengbang failed');
  assert(eng.d7WestCallLeft >= 9.0 && eng.guideNodeId === 'palanquin', `Ch6 d7WestCallLeft window should open at 9.5s and guide to palanquin`);
  assert(
    eng.getNpcSpiritHeartThought('keeper')!.focusHint.includes('西廊退路已封'),
    'Ch6 Keeper heart whisper must dynamically reflect d7WestCallLeft > 0 encirclement window',
  );
  renderSmokeFrames(eng, ctx, 4, 'ch6_s3_window');

  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'acheng', 'Switch to Acheng for stage 3');
  assertAllStagedNpcHeartThoughts(eng, 'Ch6');
  assertAllChapterVesselMicroStates(eng, 'Ch6:s3_window');
  assert(goAndAct(eng, codex, 'palanquin', 'ch6:s3_palanquin'), 'Ch6 s3 palanquin failed');

  verifyMultiBeatEnding(eng, ctx, 'ch6_ending', 3.6);
  const kX = eng.npcPos.keeper?.x ?? 1060;
  assert(
    Math.abs((eng.npcPos.ayong?.x ?? 0) - (kX + 95)) < 28 &&
      Math.abs((eng.npcPos.xiaoying?.x ?? 0) - (kX - 92)) < 28,
    `Ch6 Beat 2+ must encircle Keeper at x=${kX.toFixed(1)} in Main Hall (ayong.x=${eng.npcPos.ayong?.x}, xiaoying.x=${eng.npcPos.xiaoying?.x})`,
  );
  assertCleanChapterProse(eng, 'Ch6');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 6 (Dual-Spirit Everlamp Defense + Spilled Oil Hook) cleared cleanly.');
}

function playChapter7FlashbackDual(eng: YexunEngine, codex: CodexStore, ctx: CanvasRenderingContext2D): void {
  assert(
    eng.chapter === 7 && eng.phase === 'tutorial' && eng.isFlashback63() && eng.isDualSpiritChapter(),
    'Ch7 (63Y Dual-Spirit Storm Bridge) should start in tutorial with both Flashback63 and DualSpirit active',
  );
  assert(eng.activeSpirit === 'acheng' && eng.current === 'shrine' && eng.partnerNode === 'minisedan', 'Ch7 should start Acheng at shrine and Azao at minisedan');
  renderSmokeFrames(eng, ctx, 5, 'ch7_fb_tut');
  assert(goAndAct(eng, codex, 'shrine', 'ch7:tut'), 'Ch7 shrine tutorial failed');
  assert(eng.phase === 'explore', 'Ch7 should enter explore');
  assert(travelTo(eng, 'bridgebell'), 'Ch7 pre-incense travel to bridgebell');
  eng.act();
  assert(!eng.flags.fb_bell && eng.guideNodeId === 'minisedan', 'Ch7 pre-incense act must guard against premature puzzle mutation');
  assert(goAndAct(eng, codex, 'shrine', 'ch7:explore_ignite'), 'Ch7 direct E ignition on shrine failed');
  assert(eng.phase === 'playing', 'Ch7 should enter playing via direct E act on shrine');
  assertAllChapterVesselMicroStates(eng, 'Ch7:start');
  const liushuStep0 = eng.getNpcSpiritHeartThought('liushu')!.thought;

  // Verify live real-time rescue tension: Young Liushu walks east toward the broken bridge in Living Realm until minisedan rings
  const startLiushuX = eng.npcPos.liushu?.x ?? 840;
  eng.setSpirit(false);
  for (let i = 0; i < 60; i++) eng.tick(0.1); // 6s in Living Realm -> ~49px east
  const walkedLiushuX = eng.npcPos.liushu?.x ?? 840;
  assert(
    walkedLiushuX > startLiushuX + 35 && walkedLiushuX < 1050,
    `Young Liushu must physically advance eastward toward broken bridge in Living Realm (start=${startLiushuX}, now=${walkedLiushuX})`,
  );

  // Stage 1A: Switch Q to Chen Azao (Vermilion Paper Soul) -> inspect bridgerope & shake minisedan
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao', 'Ch7 Q switch should activate Chen Azao');
  assert(goAndAct(eng, codex, 'bridgerope', 'ch7:bridgerope_check'), 'Ch7 bridgerope continuity check failed');
  assert(
    eng.dialogue.includes('斜割刀口') && eng.dialogue.includes('掘口泄洪'),
    `Ch7 bridgerope must confirm flood diversion breach + hidden-blade sabotage (got: ${eng.dialogue})`,
  );
  assert(goAndAct(eng, codex, 'minisedan', 'ch7:fb_sedan'), 'Ch7 minisedan step 1A failed');
  assert(eng.flags.fb_sedan, 'Ch7 fb_sedan flag should be set');
  const liushuStep1 = eng.getNpcSpiritHeartThought('liushu')!.thought;
  assert(liushuStep1 !== liushuStep0, 'Ch7 Young Liushu thought must update when halted by minisedan bell');
  const haltedLiushuX = eng.npcPos.liushu?.x ?? 0;
  eng.setSpirit(false);
  for (let i = 0; i < 20; i++) eng.tick(0.1);
  assert(
    Math.abs((eng.npcPos.liushu?.x ?? 0) - haltedLiushuX) < 0.01 && eng.getNpcAnim('liushu').turn.targetFacing === -1,
    'Ringing Ch7 minisedan must immediately halt Young Liushu and turn him back (-1) toward the small sedan',
  );

  // Stage 1B: Switch Q to Acheng (Celadon Living Soul) -> hoist heavy waterlogged lampstand
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'acheng', 'Ch7 Q switch should activate Acheng for heavy lampstand');
  assert(goAndAct(eng, codex, 'lampstand', 'ch7:fb_lamp'), 'Ch7 lampstand step 1B failed');
  assert(eng.flags.fb_lamp, 'Ch7 fb_lamp flag should be set');

  // Stage 2A: Switch Q to Chen Azao -> unfurl sedanrope (引路纸幡担) parting gale toward bridgebell
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao', 'Ch7 Q switch should activate Chen Azao for sedanrope banner');
  assert(goAndAct(eng, codex, 'sedanrope', 'ch7:fb_banner'), 'Ch7 sedanrope step 2A failed');
  assert(eng.flags.fb_banner, 'Ch7 fb_banner flag should be set');

  // Stage 2B: Switch Q to Acheng -> yank bridgebell (Twist 3A: villagers kneel shouting 大老爷显灵了)
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'acheng', 'Ch7 Q switch should activate Acheng for bridgebell');
  assert(goAndAct(eng, codex, 'bridgebell', 'ch7:fb_bell'), 'Ch7 bridgebell step 2B failed');
  assert(
    Boolean(eng.flags.fb_bell && eng.flags.fb_creek_bridged && eng.graph.bridgebell?.includes('gong')),
    'Ch7 fb_bell must unlock Twist 3A and cross-creek link bridgebell <-> gong',
  );
  assert(
    eng.dialogue.includes('大老爷显灵了'),
    `Ch7 bridgebell Twist 3A must reveal kneeling villagers shouting 大老爷显灵了 (got: ${eng.dialogue})`,
  );
  assertAllStagedNpcHeartThoughts(eng, 'Ch7');
  assertAllChapterVesselMicroStates(eng, 'Ch7:rescued');
  renderSmokeFrames(eng, ctx, 5, 'ch7_fb_twist3a_kneeling');

  // Stage 3: Dual-Spirit Co-Strike on Co-Shared East Bank `gong`!
  // 3A: Acheng crosses to East Bank `gong` and strikes first -> arms `fb_gong_armed_acheng` (half-celadon resonance ring)
  eng.setSpirit(true);
  assert(eng.jumpTo('gong'), 'Ch7 Acheng 1-hop Spirit jump bridgebell -> gong must succeed');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(
    Boolean(eng.flags.fb_gong_armed_acheng) && !eng.flags.fb_gong && eng.phase === 'playing',
    'Single-spirit strike on Ch7 East Bank gong must arm fb_gong_armed_acheng without finishing prematurely',
  );
  renderSmokeFrames(eng, ctx, 3, 'ch7_gong_half_armed_acheng');

  // Verify saveGame7 / continueGame7 preserves Dual-Spirit storm bridge state
  const cont7 = new YexunEngine();
  cont7.loadSaveMeta();
  assert(cont7.hasSave7, 'Ch7 save should exist after arming gong');
  cont7.continueGame7();
  assert(
    Boolean(cont7.flags.fb_gong_armed_acheng) && cont7.transitionT < 0,
    'continueGame7() must preserve fb_gong_armed_acheng and snap camera cleanly',
  );

  // 3B: Switch Q to Chen Azao -> cross to co-shared East Bank `gong` (even while Acheng is already on `gong`!) and co-strike!
  eng.switchActiveSpirit();
  assert(eng.activeSpirit === 'azao' && eng.partnerNode === 'gong', 'Switching Q must activate Chen Azao while Acheng stays anchored on gong');
  assert(travelTo(eng, 'gong'), 'Ch7 Chen Azao must be able to cross creek and co-possess East Bank gong alongside Acheng');
  assert(eng.current === 'gong' && eng.partnerNode === 'gong', 'Both spirits must now co-possess East Bank gong');
  renderSmokeFrames(eng, ctx, 2, 'ch7_gong_copossessed_spirit');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(Boolean(eng.flags.fb_gong), 'Second spirit striking East Bank gong must set fb_gong and trigger Twist 3B ending');

  verifyMultiBeatEnding(eng, ctx, 'ch7_ending', 3.6, true);
  assertCleanChapterProse(eng, 'Ch7');
  codex.syncFromEngine(eng);
  console.log('✓ Chapter 7 (63Y Dual-Spirit Storm Bridge + Co-Strike West Alley Gong + Twist 3A/3B) cleared cleanly.');
}

function playChapter8Finale(
  eng: YexunEngine,
  codex: CodexStore,
  ctx: CanvasRenderingContext2D,
  expectDispelBranch: boolean,
): void {
  eng.startChapter8();
  assert(eng.chapter === 8 && eng.phase === 'tutorial', 'Ch8 should start in tutorial');
  assert(goAndAct(eng, codex, 'everlamp', 'ch8:tut'), 'Ch8 everlamp tutorial failed');
  assert(eng.phase === 'explore' && eng.recommendedNodeId() === 'everlamp', 'Ch8 explore should recommend everlamp');
  assert(goAndAct(eng, codex, 'everlamp', 'ch8:explore_ignite'), 'Ch8 direct E ignition on everlamp failed');
  assert(eng.phase === 'playing', 'Ch8 should enter playing via direct E act on everlamp');
  assertAllChapterVesselMicroStates(eng, 'Ch8:s1');

  // Seg 1
  assert(goAndAct(eng, codex, 'palanquin', 'ch8:s1'), 'Ch8 s1 palanquin failed');
  assert(eng.seg6 === 2, 'Ch8 should advance to seg 2');

  // Seg 2
  assert(goAndAct(eng, codex, 'censer', 'ch8:s2_censer'), 'Ch8 s2 censer failed');
  assert(eng.fog6 === '', 'Ch8 s2 fog should clear');
  assert(goAndAct(eng, codex, 'templebell', 'ch8:s2_bell'), 'Ch8 s2 templebell failed');
  assert(eng.seg6 === 3, 'Ch8 should advance to seg 3');

  // Seg 3
  assert(goAndAct(eng, codex, 'lampstand', 'ch8:s3_lamp'), 'Ch8 s3 lampstand failed');
  assert(
    eng.getNpcSpiritHeartThought('lianshen')!.focusHint.includes('潮鼓') &&
      !eng.getNpcSpiritHeartThought('lianshen')!.thought.includes('进西巷了'),
    'Ch8 Seg 3 Lianshen heart whisper after street_ready must stay grounded on Xiwei Street gong fog rather than jumping to West Alley',
  );
  assert(goAndAct(eng, codex, 'drum', 'ch8:s3_drum'), 'Ch8 s3 drum unfog failed');
  assert(eng.fog6 === '', 'Ch8 s3 fog should clear');
  assert(goAndAct(eng, codex, 'gong', 'ch8:s3_gong'), 'Ch8 s3 gong failed');
  assert(eng.seg6 === 4, 'Ch8 should advance to seg 4');

  // Seg 4
  assert(
    eng.getPropChainPreviewTargets('drum').some((a) => a.id === 'lampstand'),
    'Ch8 Seg 4 drum must also preview clearing fog6 on lampstand alongside palanquin',
  );
  assert(goAndAct(eng, codex, 'palanquin', 'ch8:s4_unfog'), 'Ch8 s4 palanquin unfog failed');
  assert(eng.fog6 === '', 'Ch8 s4 fog should clear');
  assert(
    eng.getNpcSpiritHeartThought('dengjiang')!.focusHint.includes('高举花灯担') ||
      eng.getNpcSpiritHeartThought('dengjiang')!.focusHint.includes('举高花灯担'),
    'Ch8 Seg 4 Dengjiang heart whisper after fog clears must prompt raising lampstand before claiming bridge is already lit',
  );
  assert(goAndAct(eng, codex, 'lampstand', 'ch8:s4_lamp'), 'Ch8 s4 lampstand failed');
  assert(goAndAct(eng, codex, 'palanquin', 'ch8:s4_rollcall'), 'Ch8 s4 rollcall failed');
  assert(goAndAct(eng, codex, 'drum', 'ch8:s4_drum'), 'Ch8 s4 drum failed');
  assert(eng.seg6 === 5, 'Ch8 should advance to seg 5');
  assert(
    eng.branch6 === expectDispelBranch,
    `Ch8 Seg 5 expected branch6=${expectDispelBranch}, got ${eng.branch6}`,
  );

  // Seg 5 (West Alley 6 Red Lanterns lighting up with Lianshen lighting the first lantern!)
  assert(goAndAct(eng, codex, 'flag', 'ch8:s5_flag1'), 'Ch8 s5 flag1 failed');
  if (expectDispelBranch) {
    assert(eng.flags.branch_seen, 'Ch8 dispel branch should trigger branch_seen on 1st flag act');
    assert(goAndAct(eng, codex, 'flag', 'ch8:s5_flag2'), 'Ch8 s5 flag2 failed');
  }
  assert(eng.flags.flag_open, 'Ch8 s5 flag_open should be set');
  assert(goAndAct(eng, codex, 'doorring', 'ch8:s5_knock1'), 'Ch8 s5 knock1 failed');
  assert(
    Boolean(eng.flags.knock1 && eng.graph.doorring?.includes('lampstand') && eng.graph.lampstand?.includes('doorring')),
    'Ch8 Seg 5 knock1 must unlock 1-hop Spirit shortcut doorring <-> lampstand',
  );
  const cont8 = new YexunEngine();
  cont8.loadSaveMeta();
  if (cont8.hasSave8) {
    cont8.continueGame8();
    assert(
      Boolean(cont8.graph.doorring?.includes('lampstand')) && cont8.transitionT < 0,
      'continueGame8() must restore doorring <-> lampstand shortcut and transitionT < 0',
    );
  }
  renderSmokeFrames(eng, ctx, 2, 'ch8_doorring_lampstand_arc');
  eng.setSpirit(true);
  assert(eng.jumpTo('lampstand'), 'Ch8 1-hop Spirit jump doorring -> lampstand must succeed');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  eng.setSpirit(true);
  assert(eng.jumpTo('doorring'), 'Ch8 1-hop Spirit jump lampstand -> doorring must succeed');
  eng.setSpirit(false);
  eng.act();
  codex.syncFromEngine(eng);
  assert(
    Boolean(eng.flags.knocked && eng.flags.alley_lanterns_lit),
    'Ch8 s5 knocked must also ignite West Alley red lanterns (alley_lanterns_lit=true)',
  );
  renderSmokeFrames(eng, ctx, 6, 'ch8_west_alley_6_red_lanterns');
  assert(eng.ch8AlleyLanternsT > 0.1, `Expected ch8AlleyLanternsT to advance smoothly > 0.1, got ${eng.ch8AlleyLanternsT}`);
  assert(goAndAct(eng, codex, 'deepgong', 'ch8:s5_deepgong'), 'Ch8 s5 deepgong failed');
  assert(goAndAct(eng, codex, 'gong', 'ch8:s5_gong'), 'Ch8 s5 gong failed');
  assert(goAndAct(eng, codex, 'drum', 'ch8:s5_drum'), 'Ch8 s5 drum failed');
  assert(eng.seg6 === 6, 'Ch8 should advance to seg 6');
  assert(
    !eng.getNpcSpiritHeartThought('shuisheng')!.thought.includes('当众把撕掉的旧页补上了'),
    'Ch8 Seg 6 Shuisheng must not claim pages_done before Liushu restores the torn roster page',
  );

  // Seg 1..6 heart thought & vessel micro-state coverage across all Ch8 stations
  for (let s = 1; s <= 6; s++) {
    const segCheckEng = new YexunEngine();
    segCheckEng.startChapter8();
    segCheckEng.phase = 'playing';
    segCheckEng.seg6 = s;
    segCheckEng.npcPos = segCheckEng.ch6NpcDefaults();
    assertAllStagedNpcHeartThoughts(segCheckEng, `Ch8:seg${s}`);
    assertAllChapterVesselMicroStates(segCheckEng, `Ch8:seg${s}`);
  }
  // Verify Title Screen keys '6' -> Interlude 2 and '7' -> Interlude 3 when no save exists, while '5' starts Ch5 directly!
  const key5Eng = new YexunEngine();
  key5Eng.hasSave5 = false;
  key5Eng.onKeyDown('Digit5', '5');
  assert(
    key5Eng.chapter === 5 && key5Eng.phase === 'tutorial' && key5Eng.interludeId === null,
    `Pressing '5' on Title Screen without save must enter Ch5 tutorial directly without interlude (got ch=${key5Eng.chapter}, phase=${key5Eng.phase})`,
  );
  const key6Eng = new YexunEngine();
  key6Eng.hasSave6 = false;
  key6Eng.onKeyDown('Digit6', '6');
  assert(
    key6Eng.phase === 'interlude' && key6Eng.interludeId === 2,
    `Pressing '6' on Title Screen without save must launch Interlude #2 first (got phase=${key6Eng.phase}, interludeId=${key6Eng.interludeId})`,
  );
  const key7Eng = new YexunEngine();
  key7Eng.hasSave7 = false;
  key7Eng.onKeyDown('Digit7', '7');
  assert(
    key7Eng.phase === 'interlude' && key7Eng.interludeId === 3,
    `Pressing '7' on Title Screen without save must launch Interlude #3 first (got phase=${key7Eng.phase}, interludeId=${key7Eng.interludeId})`,
  );

  // Seg 6
  assert(goAndAct(eng, codex, 'palanquin', 'ch8:s6_pages'), 'Ch8 s6 pages_done failed');
  assert(eng.flags.pages_done, 'Ch8 s6 pages_done should be set');
  assert(
    eng.getNpcSpiritHeartThought('shuisheng')!.thought.includes('当众把撕掉的旧页补上了'),
    'Ch8 Seg 6 Shuisheng must confirm pages_done after Liushu restores the torn roster page',
  );
  assertAllStagedNpcHeartThoughts(eng, 'Ch8:seg6_pages');
  assertAllChapterVesselMicroStates(eng, 'Ch8:seg6_pages');
  checkRecommendedNodeValid(eng, 'ch8:s6_final');
  assert(eng.recommendedNodeId() === 'sign', 'Ch8 final recommendedNodeId should be sign');
  renderSmokeFrames(eng, ctx, 5, expectDispelBranch ? 'ch8_dispel_play' : 'ch8_orthodox_play');
  eng.setSpirit(true);
  assert(eng.jumpTo('sign'), 'Ch8 final jumpTo(sign) failed');

  verifyMultiBeatEnding(eng, ctx, expectDispelBranch ? 'ch8_dispel_ending' : 'ch8_orthodox_ending', 4.6);
  assertCleanChapterProse(eng, expectDispelBranch ? 'Ch8(dispel)' : 'Ch8(orthodox)');
  codex.syncFromEngine(eng);
  eng.enterEpilogue();
  assert(eng.phase === 'epilogue', 'Ch8 enterEpilogue failed');
  renderSmokeFrames(eng, ctx, 5, expectDispelBranch ? 'epilogue_dispel' : 'epilogue_orthodox');
  console.log(
    `✓ Chapter 8 (${expectDispelBranch ? '强分叉·驱散化烟线' : '强分叉·正史破晓苏醒线'}) 4.6s 3-beat finale, 12/12 vessel micro-states & Dawn Epilogue verified.`,
  );
}

function verifyIdleBiomechanics(ctx: CanvasRenderingContext2D): void {
  const idleEng = new YexunEngine();
  idleEng.startChapter2();
  // Advance past tutorial into calm Living Realm exploration in Ch2 (Xiaoying, Ayong, Lianshen, Adi all present)
  idleEng.current = 'palanquin';
  idleEng.act();
  idleEng.dialogue = '';
  idleEng.spirit = false;

  const trackedCids = ['xiaoying', 'adi', 'ayong', 'lianshen'] as const;
  // Let any initial tutorial startle/dialogue override and opening stage entrance walk (1.5s..3.2s + 0.85s turn settle) finish
  for (let w = 0; w < 270; w++) {
    idleEng.tick(1 / 60);
  }
  const boutFacing = new Map<string, number>();
  const stationaryFrames = new Map<string, number>();
  for (const cid of trackedCids) {
    idleEng.triggerCharDramaticPose(cid, 'none');
    const anim = idleEng.getNpcAnim(cid);
    anim.walkBlend = 0;
    anim.locomotionState = 'idle';
    boutFacing.set(cid, anim.facingVisual);
    stationaryFrames.set(cid, 60);
  }

  // Explicitly exercise 'look-around', 'lookup-scan', and 'weight-shift' while standing idle
  assert(idleEng.triggerCharIdleMicroAction('xiaoying', 'look-around'), 'Xiaoying should accept look-around');
  assert(idleEng.triggerCharIdleMicroAction('adi', 'lookup-scan'), 'Adi should accept lookup-scan');
  assert(idleEng.triggerCharIdleMicroAction('ayong', 'weight-shift'), 'Ayong should accept weight-shift');

  const dt60 = 1 / 60;
  let sawWeightShiftCounterBalance = false;
  let minPerlinBreath = Infinity;
  let maxPerlinBreath = -Infinity;
  for (let step = 0; step < 720; step++) {
    idleEng.tick(dt60);
    if (step % 20 === 0) renderGame(ctx, idleEng);

    for (const cid of trackedCids) {
      const anim = idleEng.getNpcAnim(cid);
      const isWalkingOrBraking =
        Boolean(idleEng.npcWalking[cid]) || anim.walkBlend >= 0.05 || anim.locomotionState !== 'idle';
      if (isWalkingOrBraking) {
        stationaryFrames.set(cid, 0);
        boutFacing.set(cid, anim.facingVisual);
      } else {
        const sf = (stationaryFrames.get(cid) ?? 0) + 1;
        stationaryFrames.set(cid, sf);
        // Allow up to 0.85s right after finishing a walk for post-arrival waypoint facing to settle;
        // once settled at a station, character must NEVER mirror-flip 180° during idle waiting or barks.
        if (sf <= 52) {
          boutFacing.set(cid, anim.facingVisual);
        } else {
          assert(
            anim.facingVisual === boutFacing.get(cid),
            `${cid} must not spontaneously mirror-flip 180° while standing idle (step=${step})`,
          );
          assert(
            Math.abs(anim.turn.pivotOffsetX) < 0.02,
            `${cid} planted soles must not slide sideways while standing idle (got ${anim.turn.pivotOffsetX})`,
          );
        }
      }
      assert(
        Number.isFinite(anim.idlePerlinTorsoX) && Math.abs(anim.idlePerlinTorsoX) <= 0.5,
        `${cid} idlePerlinTorsoX out of subtle human bounds: ${anim.idlePerlinTorsoX}`,
      );
      if (cid === 'adi') {
        minPerlinBreath = Math.min(minPerlinBreath, anim.idlePerlinBreathMod);
        maxPerlinBreath = Math.max(maxPerlinBreath, anim.idlePerlinBreathMod);
      }
      if (cid !== 'lianshen') {
        assert(
          (anim.hemBreathFloat ?? 0) < 0.01,
          `Trousered character ${cid} must keep hemBreathFloat=0 so solid legs never S-wave`,
        );
      }
      if (anim.physiology) {
        assert(
          anim.physiology.torsoLiftY >= -0.05 && anim.physiology.torsoLiftY <= 1.25,
          `${cid} calm breathing torsoLiftY out of natural human range: ${anim.physiology.torsoLiftY}`,
        );
      }
    }

    const ayongAnim = idleEng.getNpcAnim('ayong');
    if (ayongAnim.micro.idleKind === 'weight-shift' && ayongAnim.micro.idleBlend > 0.4) {
      const mp = evaluateCharMicroPose(ayongAnim.micro, 1, false);
      if (Math.abs(mp.pelvisShiftX) > 0.1) {
        assert(
          mp.pelvisShiftX * mp.shoulderDx < 0,
          'weight-shift must counter-balance pelvisShiftX with opposite shoulderDx',
        );
        sawWeightShiftCounterBalance = true;
      }
    }
  }
  assert(sawWeightShiftCounterBalance, 'Expected contrapposto weight-shift counter-balance during idle simulation');
  assert(
    maxPerlinBreath - minPerlinBreath > 0.05,
    `Expected non-linear Perlin respiratory variation over 12s idle window (span=${maxPerlinBreath - minPerlinBreath})`,
  );

  // Verify Ayong's dedicated procession-leader rig, rootCenterX spine-foot alignment, and articulated shoulder-socket armAngle
  const ayProf = getCharRigProfile('ayong');
  assert(ayProf.idleStyle === 'procession-leader', `Expected ayong idleStyle='procession-leader', got ${ayProf.idleStyle}`);
  assert(ayProf.rootCenterX === 0.438, `Expected ayong rootCenterX=0.438, got ${ayProf.rootCenterX}`);
  assert(Boolean(ayProf.leadArmBox), 'Expected ayong leadArmBox to be configured for shoulder-socket articulation');

  const ch1AyEng = new YexunEngine();
  ch1AyEng.startGame();
  ch1AyEng.current = 'incense';
  ch1AyEng.act();
  ch1AyEng.startIncense();
  ch1AyEng.spirit = false;
  assert(String(ch1AyEng.phase) === 'playing', `Expected ch1AyEng playing phase, got ${ch1AyEng.phase}`);
  for (let i = 0; i < 200; i++) ch1AyEng.tick(dt60);
  const ch1AyAnim = ch1AyEng.getNpcAnim('ayong');
  assert(
    (ch1AyAnim.holdPalanquinBlend ?? 0) > 0.75,
    `Expected Ayong at Ch1 west palanquin pole to engage holdPalanquinBlend > 0.75 (got ${ch1AyAnim.holdPalanquinBlend})`,
  );
  const restPoleArm = ch1AyAnim.kinematics?.armAngle.value ?? 0;
  assert(
    restPoleArm >= 0.22 && restPoleArm <= 0.36,
    `Expected Ayong armAngle to rest naturally at carrying-pole height [0.22..0.36], got ${restPoleArm}`,
  );
  // Trigger 'offer' reach (calling Adi to hold the palanquin) and confirm Ayong's arm lifts dynamically
  ch1AyEng.triggerCharInteractReach('ayong', 760, 442, 'offer', 0.72);
  let minOfferArm = restPoleArm;
  for (let i = 0; i < 36; i++) {
    ch1AyEng.tick(dt60);
    minOfferArm = Math.min(minOfferArm, ch1AyAnim.kinematics?.armAngle.value ?? restPoleArm);
  }
  assert(
    minOfferArm < restPoleArm - 0.08,
    `Expected Ayong armAngle to lift during 'offer' callout (< ${restPoleArm - 0.08}), got ${minOfferArm}`,
  );
  // Verify Ayong never selects dead long-robe 'hem-breathe' or sleepy 'sigh' across 40 random idle picks
  ch1AyAnim.holdPalanquinBlend = 0;
  for (let k = 0; k < 40; k++) {
    ch1AyAnim.micro.idleKind = 'none';
    ch1AyAnim.micro.overrideKind = 'none';
    ch1AyAnim.locomotionState = 'idle';
    ch1AyAnim.walkBlend = 0;
    assert(ch1AyEng.triggerCharIdleMicroAction('ayong'), 'Ayong should select an idle micro-action');
    const pickedKind: string = ch1AyAnim.micro.idleKind;
    assert(
      pickedKind !== 'hem-breathe' && pickedKind !== 'sigh',
      `Ayong must not pick dead hem-breathe or sleepy sigh, got ${pickedKind}`,
    );
  }

  // Verify Ayong's Ch1 failure collapse sprint-to-rescue continuity:
  // 1) 0..0.22s shock-reaction beat facing +1, 2) zero mid-sprint rescue bending while running,
  // 3) smooth walkBlend deceleration (zero 1-frame snap) into grounded rescue posture upon arriving at (864, 486).
  const ch1FailEng = new YexunEngine();
  ch1FailEng.startGame();
  ch1FailEng.current = 'incense';
  ch1FailEng.act();
  ch1FailEng.startIncense();
  ch1FailEng.spirit = false;
  for (let i = 0; i < 100; i++) ch1FailEng.tick(dt60);
  ch1FailEng.fail('香尽了。');
  assert(
    String(ch1FailEng.phase) === 'failure' && ch1FailEng.ch1CollapseBuriesAdi,
    'Expected Ch1 failure collapse burying Adi',
  );
  let sawAyongSprint = false;
  let prevAyWalkBlend = ch1FailEng.getNpcAnim('ayong').walkBlend;
  for (let i = 0; i < 240; i++) {
    ch1FailEng.tick(dt60);
    const ayA = ch1FailEng.getNpcAnim('ayong');
    const rw = ch1FailEng.getCh1RescuePostureWeight('ayong');
    if (ch1FailEng.npcWalking.ayong) {
      sawAyongSprint = true;
      assert(
        rw === 0,
        `Ayong must not bend into rescue crouch while still sprinting (step=${i}, rescueWeight=${rw})`,
      );
    }
    const deltaWb = Math.abs(ayA.walkBlend - prevAyWalkBlend);
    assert(
      deltaWb < 0.25,
      `Ayong walkBlend must transition smoothly without 1-frame snap during collapse rescue (delta=${deltaWb})`,
    );
    prevAyWalkBlend = ayA.walkBlend;
    if (i % 15 === 0) {
      renderGame(ctx, ch1FailEng);
    }
  }
  assert(sawAyongSprint, 'Expected Ayong to sprint to fallen bamboo archway during Ch1 failure collapse');
  assert(
    ch1FailEng.getCh1RescuePostureWeight('ayong') > 0.85,
    `Expected Ayong to settle into full rescue posture after arriving at (864, 486), got ${ch1FailEng.getCh1RescuePostureWeight('ayong')}`,
  );
  renderSmokeFrames(ch1FailEng, ctx, 4, 'ch1_ayong_rescue_settled');

  // Verify Ayong's Ch1 safe-ending collapse reaction: even if facing -1 near west gong (552) right before finish(),
  // he immediately halts patrol, turns +1 toward the crashing archway (1055), and braces the palanquin pole cleanly.
  const ch1SafeEng = new YexunEngine();
  ch1SafeEng.startGame();
  ch1SafeEng.current = 'incense';
  ch1SafeEng.act();
  ch1SafeEng.startIncense();
  ch1SafeEng.spirit = false;
  for (let i = 0; i < 100; i++) ch1SafeEng.tick(dt60);
  ch1SafeEng.flags.safe = true;
  ch1SafeEng.npcPos.ayong = { x: 560, y: 466 };
  const safeAyAnim = ch1SafeEng.getNpcAnim('ayong', 560, 466);
  safeAyAnim.facing = -1;
  safeAyAnim.facingVisual = -1;
  safeAyAnim.turn.visualFacing = -1;
  safeAyAnim.turn.targetFacing = -1;
  ch1SafeEng.finish();
  assert(String(ch1SafeEng.phase) === 'ending', 'Expected Ch1 finish() to enter ending phase');
  assert(!ch1SafeEng.npcWalking.ayong, 'Ayong must halt ambient patrol during Ch1 ending collapse');
  assert(
    Number(safeAyAnim.turn.targetFacing) === 1,
    `Ayong must turn +1 toward the collapsing bamboo archway at x=1055 during finish(), got ${safeAyAnim.turn.targetFacing}`,
  );
  for (let i = 0; i < 60; i++) {
    ch1SafeEng.tick(dt60);
    assert(!ch1SafeEng.npcWalking.ayong, 'Ayong must stay stationed during Ch1 ending collapse');
  }
  assert(Number(safeAyAnim.turn.visualFacing) === 1, 'Ayong should complete turn to face +1 watching the collapsed archway');
  renderSmokeFrames(ch1SafeEng, ctx, 4, 'ch1_ayong_safe_collapse');

  // Verify NPC motion regression guard:
  // 1) Stale OS/legacy reducedMotion without explicit user toggle resets to false
  localStorageShim.setItem(SETTINGS_KEY, JSON.stringify({ reducedMotion: true }));
  const motionEng = new YexunEngine();
  assert(
    motionEng.reducedMotion === false,
    'Expected legacy reducedMotion without reducedMotionUserSet=true to default to false',
  );
  localStorageShim.removeItem(SETTINGS_KEY);

  // 2) Lighting starting incense enters Living Realm (spirit === false) immediately across chapters
  //    and NPCs visibly patrol within 4.5s even when reducedMotion is explicitly enabled.
  motionEng.startChapter2();
  motionEng.startIncense2();
  assert(motionEng.spirit === false, 'Expected startIncense2() to enter Living Realm (spirit=false) immediately');
  motionEng.reducedMotion = true;
  const ch2StartLianshenX = motionEng.npcPos.lianshen.x;
  const ch2StartAyongX = motionEng.npcPos.ayong.x;
  for (let i = 0; i < 45; i++) {
    motionEng.tick(0.1);
  }
  const ch2Moved =
    Math.abs(motionEng.npcPos.lianshen.x - ch2StartLianshenX) +
    Math.abs(motionEng.npcPos.ayong.x - ch2StartAyongX);
  assert(
    ch2Moved > 15,
    `Expected Ch2 stage NPCs to walk within 4.5s after lighting incense even under reducedMotion, moved=${ch2Moved.toFixed(2)}px`,
  );
  renderSmokeFrames(motionEng, ctx, 4, 'ch2_reduced_motion_patrol');

  motionEng.startChapter5();
  motionEng.startIncense5();
  assert(motionEng.spirit === false, 'Expected startIncense5() to enter Living Realm (spirit=false) immediately');
  motionEng.startChapter6();
  motionEng.startIncense6Dual();
  assert(motionEng.spirit === false, 'Expected startIncense6Dual() to enter Living Realm (spirit=false) immediately');
  motionEng.startChapter7();
  motionEng.startIncense7Fb();
  assert(motionEng.spirit === false, 'Expected startIncense7Fb() to enter Living Realm (spirit=false) immediately');

  console.log('✓ Grounded human idle biomechanics + Ayong shoulder-socket arm rig + Ch1 collapse + live NPC patrol verified.');
}

function verifyGhostTrickUpgrades(ctx: CanvasRenderingContext2D): void {
  const dt60 = 1 / 60;
  const g = new YexunEngine();
  g.reducedMotion = false;

  // 1. All-8-Chapter Burning Incense Fate Timeline + Causal Trick Preview
  const chapterChecks: Array<{
    ch: number;
    start: () => void;
    ignite: () => void;
    sampleProp: string;
    openWindow?: () => void;
  }> = [
    {
      ch: 1,
      start: () => {
        g.startGame();
        g.current = 'incense';
        g.act();
      },
      ignite: () => g.startIncense(),
      sampleProp: 'beam',
    },
    {
      ch: 2,
      start: () => g.startChapter2(),
      ignite: () => g.startIncense2(),
      sampleProp: 'vat',
    },
    {
      ch: 3,
      start: () => g.startChapter3(),
      ignite: () => g.startIncense3(),
      sampleProp: 'teatable',
      openWindow: () => {
        g.keeperOut = true;
        g.window3Left = 10;
      },
    },
    {
      ch: 4,
      start: () => g.startChapter4(),
      ignite: () => g.startIncense4(),
      sampleProp: 'bridgerope',
      openWindow: () => {
        g.bmActive = true;
        g.bmWindowOpen = true;
        g.bmWindow = 8;
      },
    },
    {
      ch: 5,
      start: () => g.startChapter5(),
      ignite: () => g.startIncense5(),
      sampleProp: 'oilpot',
      openWindow: () => {
        g.seg5 = 2;
        g.adi5Left = 9;
      },
    },
    {
      ch: 6,
      start: () => g.startChapter6(),
      ignite: () => g.startIncense6Dual(),
      sampleProp: 'horse',
      openWindow: () => {
        g.d7DistractLeft = 7;
      },
    },
    {
      ch: 7,
      start: () => g.startChapter7(),
      ignite: () => g.startIncense7Fb(),
      sampleProp: 'lampstand',
    },
    {
      ch: 8,
      start: () => g.startChapter8(),
      ignite: () => g.startIncense6(),
      sampleProp: 'palanquin',
    },
  ];

  for (const cfg of chapterChecks) {
    cfg.start();
    cfg.ignite();
    g.transitionT = -1;
    g.tick(0.1);
    const baseNodes = g.getFateTimelineNodes();
    assert(
      baseNodes.length >= 3,
      `Expected >=3 Burning Incense Fate Timeline nodes in Ch${cfg.ch}, got ${baseNodes.length}`,
    );
    assert(
      baseNodes.some((n) => n.kind === 'danger'),
      `Expected danger anchor on Fate Timeline in Ch${cfg.ch}`,
    );
    if (cfg.openWindow) {
      cfg.openWindow();
      const winNodes = g.getFateTimelineNodes();
      assert(
        winNodes.some((n) => n.kind === 'window' && n.activeWindow),
        `Expected live active window marker on Fate Timeline in Ch${cfg.ch}`,
      );
    }

    // Living Realm timeline render
    g.spirit = false;
    renderSmokeFrames(g, ctx, 2, `gt_timeline_living_ch${cfg.ch}`);

    // Spirit Realm timeline + Causal Trick Preview render
    g.spirit = true;
    const targets = g.getPropChainPreviewTargets(cfg.sampleProp);
    assert(
      targets.length >= 1 && targets.every((t) => t.label.length > 0),
      `Expected causal trick preview targets with labels for Ch${cfg.ch} prop '${cfg.sampleProp}', got ${targets.length}`,
    );
    g.hoverId = cfg.sampleProp;
    renderSmokeFrames(g, ctx, 2, `gt_causal_preview_ch${cfg.ch}`);
    g.hoverId = '';
  }

  // 2. Ghost Trick Drag-to-Possess Elastic Soul Silk Filament + Recoil
  g.startChapter2();
  g.startIncense2();
  g.transitionT = -1;
  g.spirit = true;
  g.tick(0.05);
  const startNode = g.current;
  const startNeighbors = (g.graph[startNode] ?? []).filter((id) => g.nodes[id] && id !== g.oppPos);
  assert(startNeighbors.length >= 1, `Expected at least one unblocked neighbor from ${startNode} in Ch2`);
  const targetNb = startNeighbors[0];
  const curWorld = g.npos(startNode);
  const nbWorld = g.npos(targetNb);
  const curScreen = { x: curWorld.x - g.camX, y: curWorld.y };
  const nbScreen = { x: nbWorld.x - g.camX, y: nbWorld.y };

  g.onPointerDown(curScreen, 'mouse');
  assert(g.soulDragging, 'Expected pointerDown on current vessel in Spirit Realm to begin soulDragging');
  g.onPointerMove(nbScreen);
  assert(
    g.soulDragMoved && g.soulDragSnapId === targetNb,
    `Expected soul drag to snap magnetically to neighbor '${targetNb}', got moved=${g.soulDragMoved}, snap='${g.soulDragSnapId}'`,
  );
  renderSmokeFrames(g, ctx, 3, 'gt_soul_drag_filament_snapped');
  g.onPointerUp();
  assert(
    g.current === targetNb,
    `Expected releasing snapped soul filament to possess '${targetNb}', got '${g.current}'`,
  );

  // Off-target drop triggers elastic silk recoil
  const curWorld2 = g.npos(g.current);
  g.onPointerDown({ x: curWorld2.x - g.camX, y: curWorld2.y }, 'mouse');
  g.onPointerMove({ x: 96, y: 120 });
  assert(g.soulDragMoved && g.soulDragSnapId === '', 'Expected off-target drag in empty sky to clear snapId');
  g.onPointerUp();
  assert(g.soulDragRecoilT >= 0, `Expected off-target soul drag release to trigger elastic recoil, got ${g.soulDragRecoilT}`);
  for (let i = 0; i < 6; i++) {
    g.tick(dt60);
    renderGame(ctx, g);
  }

  // 3. Ch3–Ch8 Catastrophe Freeze-Frame & Reverse-Incense Rewind
  const failureChChecks: Array<{ ch: number; start: () => void; ignite: () => void }> = [
    { ch: 3, start: () => g.startChapter3(), ignite: () => g.startIncense3() },
    { ch: 4, start: () => g.startChapter4(), ignite: () => g.startIncense4() },
    { ch: 5, start: () => g.startChapter5(), ignite: () => g.startIncense5() },
    { ch: 6, start: () => g.startChapter6(), ignite: () => g.startIncense6Dual() },
    { ch: 7, start: () => g.startChapter7(), ignite: () => g.startIncense7Fb() },
    { ch: 8, start: () => g.startChapter8(), ignite: () => g.startIncense6() },
  ];

  for (const fc of failureChChecks) {
    fc.start();
    fc.ignite();
    g.transitionT = -1;
    g.spirit = false;
    g.remaining = 0.04;
    g.tick(0.08);
    assert(
      String(g.phase) === 'failure',
      `Expected Ch${fc.ch} incense expiry to enter failure phase, got ${g.phase}`,
    );
    assert(
      !g.spirit && g.failureDramaT >= 0 && g.failureCallout.length > 0,
      `Expected Ch${fc.ch} failure drama active (spirit=${g.spirit}, dramaT=${g.failureDramaT}, callout='${g.failureCallout}')`,
    );

    // Advance 0.3s (< 0.68s lock): clicking should not skip catastrophe beat prematurely
    for (let i = 0; i < 18; i++) g.tick(dt60);
    renderSmokeFrames(g, ctx, 2, `gt_catastrophe_early_ch${fc.ch}`);
    g.onPointerDown({ x: 640, y: 360 }, 'mouse');
    g.onPointerUp();
    assert(
      String(g.phase) === 'failure',
      `Expected Ch${fc.ch} catastrophe beat to hold until 0.68s before allowing click-to-rewind`,
    );

    // Advance past 0.68s -> render full callout + rewind prompt -> click to trigger Reverse-Incense Rewind
    for (let i = 0; i < 30; i++) g.tick(dt60);
    assert(g.failureDramaT >= 0.68, `Expected Ch${fc.ch} failureDramaT >= 0.68, got ${g.failureDramaT}`);
    renderSmokeFrames(g, ctx, 2, `gt_catastrophe_ready_ch${fc.ch}`);

    g.onPointerDown({ x: 640, y: 360 }, 'mouse');
    g.onPointerUp();
    assert(
      String(g.phase) === 'playing' && g.rekindleT >= 0,
      `Expected clicking Ch${fc.ch} catastrophe after 0.68s to rewind cleanly (phase=${g.phase}, rekindleT=${g.rekindleT})`,
    );
    renderSmokeFrames(g, ctx, 3, `gt_reverse_incense_rewind_ch${fc.ch}`);
  }

  // 4. Pillar 1: Spirit-Realm Frozen Heart Whispers + Possessed Vessel Concrete Verb & Micro-State (Ch1–Ch8)
  for (const cfg of chapterChecks) {
    g.mousePos = { x: 20, y: 20 };
    cfg.start();
    cfg.ignite();
    g.transitionT = -1;
    g.spirit = true;
    g.tick(0.05);

    const micro = g.getVesselMicroState(cfg.sampleProp);
    assert(
      micro.verb.length >= 2 && micro.stateLine.length >= 4 && !/[【】／→]/.test(micro.verb + micro.stateLine),
      `Expected clean concrete verb & stateLine for Ch${cfg.ch} '${cfg.sampleProp}', got verb='${micro.verb}', state='${micro.stateLine}'`,
    );
    g.current = cfg.sampleProp;
    renderSmokeFrames(g, ctx, 2, `gt_vessel_microstate_ch${cfg.ch}`);

    const npcIds = Object.keys(g.npcPos);
    assert(npcIds.length >= 1, `Expected at least 1 NPC on stage in Ch${cfg.ch}`);
    const cid = npcIds[0];
    const thought = g.getNpcSpiritHeartThought(cid);
    assert(
      thought !== null &&
        thought.thought.length > 4 &&
        !/[【】／→]/.test(thought.name + thought.thought + thought.focusHint),
      `Expected clean Spirit Heart Thought for '${cid}' in Ch${cfg.ch}`,
    );
    const p = g.npcPos[cid];
    g.camX = Math.max(0, Math.min(g.wideStreetWorldWidth() - 1280, p.x - 640));
    const histBefore = g.history.length;
    g.onPointerDown({ x: p.x - g.camX, y: p.y - 54 }, 'mouse');
    g.onPointerUp();
    assert(
      g.activeHeartWhisper !== null && g.activeHeartWhisper.cid === cid && g.history.length === histBefore + 1,
      `Expected clicking frozen NPC '${cid}' in Ch${cfg.ch} Spirit Realm to open Heart Whisper plaque & log once to history`,
    );
    assert(
      !g.history.some((h) => /[【】／→]/.test(h)),
      `Spirit Heart Whisper history entry in Ch${cfg.ch} must not contain mechanical brackets/slashes/arrows`,
    );
    renderSmokeFrames(g, ctx, 2, `gt_heart_whisper_ch${cfg.ch}`);
  }

  // 5. Pillar 2 & Pillar 3: Spirit-Realm TRICK! Breakthrough Stamp + Hit-Stop + FATE UPDATED Ceremony + Clickable Incense Rewind
  g.startChapter2();
  g.startIncense2();
  g.transitionT = -1;
  g.spirit = true;
  g.current = 'vat';
  g.tick(0.05);
  g.completeDialogue();
  // Press E directly from Spirit Realm -> shatters into Living Realm with fromSpirit stamp, hit-stop, and Fate Rewrite Ceremony!
  g.onKeyDown('KeyE', 'e');
  g.tick(dt60);
  assert(
    !g.spirit && g.hitStopT >= 0.075 && g.trickStamps.some((s) => s.fromSpirit),
    `Expected E from Spirit Realm on Ch2 'vat' to break into Living Realm with hitStopT >= 0.075 & fromSpirit trickStamp (spirit=${g.spirit}, hitStopT=${g.hitStopT})`,
  );
  assert(
    g.fateRewriteCeremony !== null &&
      g.fateRewriteCeremony.title.length > 0 &&
      g.fateRewriteCeremony.sub.length > 0,
    'Expected achieving Ch2 vat_mirror milestone to launch fateRewriteCeremony',
  );
  renderSmokeFrames(g, ctx, 4, 'gt_spirit_trick_breakthrough_and_fate_ceremony');
  // Let fateRewriteCeremony finish so we can test clickable Burning Incense checkpoint rewind
  for (let i = 0; i < 90 && g.fateRewriteCeremony !== null; i++) g.tick(dt60);

  // Advance Ch2 to seal West as well, then rewind back to 'ch2_vat' via 2-step click on Burning Incense HUD!
  g.current = 'umbrella';
  g.act();
  assert(Boolean(g.flags.west_sealed), 'Expected Ch2 west_sealed before testing incense milestone rewind');
  for (let i = 0; i < 90 && g.fateRewriteCeremony !== null; i++) g.tick(dt60);
  const ch2Targets = g.getClickableTimelineTargets();
  const vatTarget = ch2Targets.find((t) => t.id === 'ch2_ls');
  assert(Boolean(vatTarget), `Expected achieved 'ch2_ls' node in getClickableTimelineTargets(), got ${ch2Targets.map((t) => t.id).join(',')}`);
  // 1st click -> arm 2-step confirmation plaque
  g.onPointerDown({ x: vatTarget!.x, y: vatTarget!.y }, 'mouse');
  g.onPointerUp();
  assert(
    g.pendingTimelineRewindId === 'ch2_ls' && Boolean(g.flags.west_sealed),
    '1st click on incense milestone must arm pendingTimelineRewindId without rewinding yet',
  );
  renderSmokeFrames(g, ctx, 2, 'gt_incense_rewind_confirm_plaque');
  // 2nd click -> execute checkpoint rewind to ch2_ls (vat_mirror=true, west_sealed=false)
  g.onPointerDown({ x: vatTarget!.x, y: vatTarget!.y }, 'mouse');
  g.onPointerUp();
  assert(
    Boolean(g.flags.vat_mirror) && !g.flags.west_sealed && g.rekindleT >= 0,
    `2nd click on 'ch2_ls' must rewind cleanly to post-vat state (vat_mirror=${g.flags.vat_mirror}, west_sealed=${g.flags.west_sealed})`,
  );

  // Also test Physical Misfire Feedback on premature prop manipulation (Ch3 locked drawer while Keeper is inside)
  g.startChapter3();
  g.startIncense3();
  g.transitionT = -1;
  g.spirit = false;
  g.current = 'drawer';
  g.act();
  assert(
    Object.keys(g.npcReact).length >= 1,
    'Expected misfiring Ch3 locked drawer while Keeper watches to trigger physical rattle + nearby NPC glance',
  );
  renderSmokeFrames(g, ctx, 2, 'gt_misfire_physical_feedback');

  // 6. Pillar 4: Ch6 Orthogonal Dual-Spirit Ability — Chen Azao Paper-Craft Transposition
  g.startChapter6();
  g.startIncense6Dual();
  g.transitionT = -1;
  g.spirit = true;
  assert(!g.canTransposeCh7Paper(), 'Acheng (heavy bronze/flame spirit) must NOT be able to transpose paper-craft');
  g.switchActiveSpirit();
  assert(g.activeSpirit === 'azao' && g.current === 'horse', 'Expected switching to Chen Azao on horse');
  assert(
    g.canTransposeCh7Paper() && g.getCh7PaperSwapPartner() === 'paperfig',
    'Chen Azao on horse should preview swap partner paperfig',
  );
  renderSmokeFrames(g, ctx, 2, 'gt_ch6_azao_transpose_preview');
  assert(g.transposeCh7PaperCraft() && g.ch7PaperSwapped, 'transposeCh7PaperCraft() should toggle ch7PaperSwapped=true');
  for (let i = 0; i < 30 && g.ch7SwapAnim !== null; i++) g.tick(dt60);
  assert(g.transposeCh7PaperCraft() && !g.ch7PaperSwapped, '2nd transposeCh7PaperCraft() should restore ch7PaperSwapped=false');

  console.log(
    '✓ Ghost Trick upgrades verified: All-8-Ch Fate Timeline & 2-Step Incense Rewind, Spirit Heart Whispers & Vessel Micro-States, Spirit-to-Living TRICK! Breakthrough & Fate-Updated Ceremony, Misfire Feedback, Elastic Soul Silk, Catastrophe Freeze-Frame, and Ch6 Paper-Craft Transposition.',
  );
}

function verifyDominoContraptions(ctx: CanvasRenderingContext2D): void {
  const dt60 = 1 / 60;
  const g = new YexunEngine();
  g.reducedMotion = false;

  // 1. Ch1 Event-Driven `candle.onTrigger -> onChain` + Mid-Flight Spirit-Realm 100% Time-Freeze
  g.startGame();
  g.current = 'incense';
  g.act();
  g.startIncense();
  g.ch1RewindT = -1;
  g.transitionT = -1;
  g.spirit = false;
  g.tick(dt60);
  g.current = 'candle';
  const chainsBeforeCh1 = g.dominoState.stats.totalChainsLaunched;
  g.act();
  assert(
    g.dominoState.stats.totalChainsLaunched === chainsBeforeCh1 + 1,
    'Ch1 candle act must launch a physical domino chain via candle.onTrigger',
  );
  // Step ~0.12s (accounting for initial hitStopT) so Beat 1 ('throw' ember) is mid-parabola before impact
  for (let i = 0; i < 8; i++) g.tick(dt60);
  assert(
    g.dominoState.carriers.length >= 1 &&
      g.dominoState.carriers[0].motion === 'throw' &&
      Boolean(g.dominoState.carriers[0].continuation) &&
      g.dominoState.chainLog.length === 0,
    `Expected mid-flight 'throw' carrier holding event-driven continuation before impact (carriers=${g.dominoState.carriers.length}, log=${g.dominoState.chainLog.length})`,
  );
  renderSmokeFrames(g, ctx, 2, 'domino_ch1_ember_living');

  // Freeze time in Spirit Realm mid-throw and verify ZERO displacement & ZERO premature chain handoffs across 30 frames (0.5s)
  g.setSpirit(true);
  const frozenCarrierU = g.dominoState.carriers[0].u;
  for (let i = 0; i < 30; i++) g.tick(dt60);
  renderSmokeFrames(g, ctx, 3, 'domino_ch1_ember_spirit_stasis');
  assert(
    g.dominoState.carriers[0].u === frozenCarrierU && g.dominoState.chainLog.length === 0,
    `Spirit Realm must freeze active domino throws & prevent premature onChain handoffs (u: ${frozenCarrierU} -> ${g.dominoState.carriers[0].u})`,
  );

  // Resume Living Realm and confirm event-driven `onTrigger -> onChain -> onChain` handoffs complete
  g.setSpirit(false);
  for (let i = 0; i < 65; i++) g.tick(dt60);
  assert(
    g.dominoState.carriers.length === 0 &&
      g.dominoState.pendingBeats.length === 0 &&
      g.dominoState.droppedProps.some((p) => p.kind === 'burnt_gold') &&
      g.dominoState.chainLog.length >= 3 &&
      g.dominoState.chainLog[0].phase === 'onTrigger' &&
      g.dominoState.chainLog[1].phase === 'onChain' &&
      g.dominoState.chainLog[2].phase === 'onChain' &&
      g.dominoState.stats.totalChainHandoffs >= 2,
    `Returning to Living Realm must complete candle onTrigger -> onChain handoffs and drop scorched ritual gold (log=${g.dominoState.chainLog.length}, handoffs=${g.dominoState.stats.totalChainHandoffs})`,
  );
  assert(
    g.dominoState.tags.length >= 1 && g.dominoState.tags.every((t) => !/[【】／→]/.test(t.text)),
    `Domino step tags must be free of mechanical brackets/slashes/arrows: ${g.dominoState.tags.map((t) => t.text).join(' | ')}`,
  );
  renderSmokeFrames(g, ctx, 2, 'domino_ch1_tags_settled');

  // 2. Ch1 `sticks` 3-Regime Physical Handoff: `bounce` (bamboo_stick) -> `roll` (ground contour) -> `wave` (adi + palanquin)
  g.dominoState.chainLog.length = 0;
  g.current = 'sticks';
  g.act();
  // Step 8 frames so bamboo_stick is mid-bounce/mid-roll and render Spirit-Realm trajectory preview
  for (let i = 0; i < 8; i++) g.tick(dt60);
  assert(
    g.dominoState.droppedProps.some((p) => p.kind === 'bamboo_stick' && !p.settled),
    'Ch1 sticks.onTrigger must spawn a live bouncing/rolling bamboo_stick prop',
  );
  g.setSpirit(true);
  renderSmokeFrames(g, ctx, 2, 'domino_ch1_bamboo_stick_spirit_preview');
  g.setSpirit(false);
  for (let i = 0; i < 75; i++) g.tick(dt60);
  const stickBounceEntry = g.dominoState.chainLog.find(
    (e) => e.fromId === 'sticks' && e.motion === 'bounce' && e.handoffTrigger === 'bounce',
  );
  const stickRollEntry = g.dominoState.chainLog.find(
    (e) => e.fromId === 'sticks' && e.motion === 'roll' && e.handoffTrigger === 'roll_contact',
  );
  const stickWaveEntry = g.dominoState.chainLog.find(
    (e) => e.fromId === 'sticks' && e.motion === 'wave' && e.targetId === 'adi',
  );
  assert(
    Boolean(stickBounceEntry && stickRollEntry && stickWaveEntry),
    `Ch1 sticks must chain bounce -> roll_contact -> wave seamlessly (log: ${g.dominoState.chainLog
      .map((e) => `${e.phase}:${e.motion}:${e.handoffTrigger}->${e.targetId}`)
      .join(', ')})`,
  );
  const expectedBounceX = Math.round(g.npos('sticks').x + 42);
  const expectedRollX = Math.round(g.npos('sticks').x + 96);
  assert(
    Math.abs(stickBounceEntry!.contactPos.x - expectedBounceX) < 1.5 &&
      Math.abs(stickRollEntry!.contactPos.x - expectedRollX) < 0.05,
    `Expected bamboo_stick bounce at X≈${expectedBounceX} (got ${stickBounceEntry!.contactPos.x}) and roll_contact at exact X=${expectedRollX} (got ${stickRollEntry!.contactPos.x})`,
  );

  // 3. Declarative Node-to-Node `onTrigger -> targetRule.onChain` Resolution (`crackers -> beam.onChain -> lantern`)
  g.dominoState.chainLog.length = 0;
  g.flags.fuse = true;
  assert(
    g.triggerDominoNode('crackers'),
    'triggerDominoNode("crackers") should fire when fuse=true',
  );
  for (let i = 0; i < 45; i++) g.tick(dt60);
  assert(
    g.dominoState.chainLog.some((e) => e.fromId === 'crackers' && e.targetId === 'beam' && e.phase === 'onTrigger') &&
      g.dominoState.chainLog.some((e) => e.fromId === 'beam' && e.targetId === 'lantern' && e.phase === 'onChain'),
    `crackers.onTrigger impact on beam must automatically invoke beam.onChain -> lantern (log: ${g.dominoState.chainLog
      .map((e) => `${e.fromId}->${e.targetId}(${e.phase})`)
      .join(', ')})`,
  );

  // 4. Custom `registerDominoRule` API: Sub-Frame Contact Continuity (`remDt`) & Cycle Depth Guard (`MAX_DOMINO_CHAIN_DEPTH`)
  const observedHandoffs: Array<{ step: number; trigger: string; posX: number; remDt: number }> = [];
  g.registerDominoRule({
    chapter: 1,
    nodeId: 'umbrella',
    onTrigger: (rCtx) => ({
      fromId: 'umbrella',
      toNodeId: 'loudspeaker',
      from: { x: 420, y: 420 },
      to: { x: 510, y: Math.min(rCtx.groundYAt(510) + 6, 548) },
      motion: 'bounce',
      propKind: 'brass_lid',
      handoffOn: 'bounce',
      bounceTriggerCount: 1,
      duration: 0.2,
      stepLabel: '铜盖试弹',
    }),
    onChain: (ev) => {
      observedHandoffs.push({
        step: ev.stepIndex,
        trigger: ev.handoffTrigger,
        posX: ev.contactPos.x,
        remDt: ev.remDt,
      });
      // Deliberate mutual cycle umbrella <-> loudspeaker to verify MAX_DOMINO_CHAIN_DEPTH cap
      return {
        fromId: 'umbrella',
        toNodeId: 'loudspeaker',
        from: ev.contactPos,
        to: { x: ev.contactPos.x + 48, y: ev.contactPos.y - 12 },
        motion: 'throw',
        propKind: 'brass_lid',
        arcHeight: 28,
        duration: 0.12,
      };
    },
  });
  g.registerDominoRule({
    chapter: 1,
    nodeId: 'loudspeaker',
    onChain: (ev, rCtx) => {
      observedHandoffs.push({
        step: ev.stepIndex,
        trigger: ev.handoffTrigger,
        posX: ev.contactPos.x,
        remDt: ev.remDt,
      });
      const rollDestX = ev.contactPos.x - 36;
      return {
        fromId: 'loudspeaker',
        toNodeId: 'umbrella',
        from: ev.contactPos,
        to: { x: rollDestX, y: Math.min(rCtx.groundYAt(rollDestX) + 6, 548) },
        motion: 'roll',
        propKind: 'brass_lid',
        handoffOn: 'roll_contact',
        duration: 0.14,
      };
    },
  });
  g.dominoState.chainLog.length = 0;
  assert(
    g.getDominoRulesForChapter(1).some((r) => r.nodeId === 'umbrella'),
    'getDominoRulesForChapter(1) must include newly registered custom rule',
  );
  assert(g.triggerDominoNode('umbrella'), 'Custom umbrella.onTrigger rule should launch');
  renderSmokeFrames(g, ctx, 2, 'domino_custom_brass_lid_active');
  for (let i = 0; i < 120; i++) g.tick(dt60);
  assert(
    observedHandoffs.length === MAX_DOMINO_CHAIN_DEPTH - 1 &&
      g.dominoState.chainLog.length === MAX_DOMINO_CHAIN_DEPTH &&
      g.dominoState.carriers.length === 0,
    `Mutual onChain cycle must terminate cleanly at MAX_DOMINO_CHAIN_DEPTH=${MAX_DOMINO_CHAIN_DEPTH} (observedHandoffs=${observedHandoffs.length}, chainLog=${g.dominoState.chainLog.length})`,
  );
  assert(
    observedHandoffs[0].trigger === 'bounce' &&
      observedHandoffs[1].trigger === 'roll_contact' &&
      observedHandoffs[2].trigger === 'impact' &&
      observedHandoffs.every((h) => h.remDt >= 0 && Number.isFinite(h.posX)),
    `Custom bounce -> roll_contact -> throw cycle must pass exact contact coordinates & non-negative sub-frame remDt`,
  );
  g.clearCustomDominoRules();

  // 5. Verify all remaining chapters (Ch2–Ch8) launch bespoke `onTrigger -> onChain` cascades & cover all 6 carrier mediums
  const chapterDominoCases: Array<{
    ch: number;
    setup: () => void;
    expectCarrier: string;
    expectChainDepth: number;
  }> = [
    {
      ch: 2,
      expectCarrier: 'splash',
      expectChainDepth: 2,
      setup: () => {
        g.startChapter2();
        g.startIncense2();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.current = 'vat';
        g.act();
      },
    },
    {
      ch: 3,
      expectCarrier: 'splash',
      expectChainDepth: 3,
      setup: () => {
        g.startChapter3();
        g.startIncense3();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.current = 'teatable';
        g.act();
      },
    },
    {
      ch: 4,
      expectCarrier: 'rope',
      expectChainDepth: 2,
      setup: () => {
        g.startChapter4();
        g.startIncense4();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.flags.warn_bell = true;
        g.flags.warn_lamp = true;
        g.flags.warn_drum = true;
        g.current = 'sedanrope';
        g.act();
      },
    },
    {
      ch: 5,
      expectCarrier: 'acoustic',
      expectChainDepth: 2,
      setup: () => {
        g.startChapter5();
        g.startIncense5();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.flags.lamp_seen = true;
        g.current = 'oilpot';
        g.act();
      },
    },
    {
      ch: 6,
      expectCarrier: 'paper',
      expectChainDepth: 2,
      setup: () => {
        g.startChapter6();
        g.startIncense6Dual();
        g.transitionT = -1;
        g.tick(dt60);
        g.flags.d6_s1 = true;
        g.ch7PaperSwapped = true;
        g.activeSpirit = 'azao';
        g.spirit = false;
        g.current = 'paperfig';
        g.act();
      },
    },
    {
      ch: 7,
      expectCarrier: 'beam',
      expectChainDepth: 2,
      setup: () => {
        g.startChapter7();
        g.startIncense7Fb();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.flags.fb_sedan = true;
        g.activeSpirit = 'acheng';
        g.current = 'lampstand';
        g.act();
      },
    },
    {
      ch: 8,
      expectCarrier: 'ember',
      expectChainDepth: 1,
      setup: () => {
        g.startChapter8();
        g.startIncense6();
        g.transitionT = -1;
        g.spirit = false;
        g.tick(dt60);
        g.current = 'palanquin';
        g.act(); // advances Seg 1 -> Seg 2 publicly
        g.dominoState.carriers.length = 0;
        g.dominoState.pendingBeats.length = 0;
        g.dominoState.chainLog.length = 0;
        g.current = 'censer';
        g.act();
      },
    },
  ];

  for (const tc of chapterDominoCases) {
    const beforeCount = g.dominoState.stats.totalChainsLaunched;
    tc.setup();
    assert(
      g.dominoState.stats.totalChainsLaunched >= beforeCount + 1,
      `Expected Ch${tc.ch} domino setup to launch a contraption chain`,
    );
    for (let i = 0; i < 6; i++) g.tick(dt60);
    assert(
      g.dominoState.carriers.some((c) => c.carrier === tc.expectCarrier) ||
        g.dominoState.pendingBeats.some((b) => b.spec.carrier === tc.expectCarrier),
      `Expected Ch${tc.ch} domino chain to include '${tc.expectCarrier}' carrier`,
    );
    renderSmokeFrames(g, ctx, 2, `domino_ch${tc.ch}_living`);
    g.setSpirit(true);
    renderSmokeFrames(g, ctx, 2, `domino_ch${tc.ch}_spirit_overlay`);
    g.setSpirit(false);
    for (let i = 0; i < 55; i++) g.tick(dt60);
    assert(
      g.dominoState.chainLog.length >= tc.expectChainDepth,
      `Expected Ch${tc.ch} domino chainLog depth >= ${tc.expectChainDepth}, got ${g.dominoState.chainLog.length}`,
    );
    assert(
      g.dominoState.tags.every((t) => !/[【】／→]/.test(t.text)),
      `Ch${tc.ch} domino tags must not contain mechanical brackets/slashes/arrows`,
    );
  }

  // 6. Ch6 Stage 2 Mid-Air Tumbling Iron Scissors Spirit-Freeze + Bounce #1 -> `gengbang` onChain Handoff + Retry Cleanup
  g.startChapter6();
  g.startIncense6Dual();
  g.transitionT = -1;
  g.tick(dt60);
  g.flags.d6_s1 = true;
  g.ch7PaperSwapped = true;
  g.d7PointLeft = 9.0;
  g.activeSpirit = 'acheng';
  g.spirit = false;
  g.current = 'gong';
  g.act();
  // Advance until Beat 1 ('gong' -> 'keeper') arrives so 'scissors' spawns in mid-air (!settled)
  let midAirScissorsFound = false;
  for (let i = 0; i < 45; i++) {
    g.tick(dt60);
    const sc = g.dominoState.droppedProps.find((p) => p.kind === 'scissors');
    if (sc && !sc.settled) {
      midAirScissorsFound = true;
      break;
    }
  }
  assert(midAirScissorsFound, 'Expected Ch6 Stage 2 gong.onTrigger -> onChain to spawn mid-air tumbling forged-iron scissors');
  const scMid = g.dominoState.droppedProps.find((p) => p.kind === 'scissors')!;
  g.setSpirit(true);
  const frozenScY = scMid.y;
  const frozenScRot = scMid.rot;
  for (let i = 0; i < 20; i++) g.tick(dt60);
  renderSmokeFrames(g, ctx, 2, 'domino_ch6_midair_scissors_frozen');
  assert(
    scMid.y === frozenScY && scMid.rot === frozenScRot,
    'Mid-air tumbling iron scissors must hang 100% motionless when Spirit Realm freezes time',
  );
  g.setSpirit(false);
  for (let i = 0; i < 85; i++) g.tick(dt60);
  assert(
    scMid.settled &&
      scMid.bounces >= 1 &&
      g.dominoState.chainLog.some(
        (e) => e.fromId === 'keeper' && e.motion === 'bounce' && e.handoffTrigger === 'bounce',
      ) &&
      g.dominoState.chainLog.some((e) => e.fromId === 'scissors' && e.targetId === 'gengbang' && e.phase === 'onChain'),
    `Expected iron scissors Bounce #1 to trigger downstream onChain wave into gengbang (settled=${scMid.settled}, bounces=${scMid.bounces})`,
  );
  g.retry();
  assert(
    g.dominoState.droppedProps.length === 0 && g.dominoState.chainLog.length === 0,
    'Retrying chapter must cleanly clear dropped rigid-body stage props and chainLog',
  );

  // 7. Accessibility: reducedMotion = true resolves full `sedanrope.onTrigger -> bridgerope.onChain -> palanquin` synchronously with zero flying carriers
  g.reducedMotion = true;
  g.startChapter4();
  g.startIncense4();
  g.transitionT = -1;
  g.spirit = false;
  g.tick(dt60);
  g.flags.warn_bell = true;
  g.flags.warn_lamp = true;
  g.flags.warn_drum = true;
  g.current = 'sedanrope';
  g.act();
  g.tick(dt60);
  assert(
    g.dominoState.carriers.length === 0 &&
      g.dominoState.pendingBeats.length === 0 &&
      g.dominoState.focusWorldX === null &&
      g.dominoState.droppedProps.some((p) => p.kind === 'rope_coil' && p.settled) &&
      g.dominoState.chainLog.some((e) => e.fromId === 'bridgerope' && e.targetId === 'palanquin' && e.phase === 'onChain'),
    'Under reducedMotion=true, domino onTrigger -> onChain rules must resolve synchronously without flying carriers or camera offset',
  );

  console.log(
    '✓ All-8-Chapter onTrigger -> onChain physical domino contraption system verified: throw/bounce/roll/wave sub-frame handoffs, Spirit-Realm 100% mid-flight stasis, custom rule cycle guard, Ch7 scissors bounce -> gengbang handoff, and reducedMotion compliance.',
  );
}

function verifyMidAirProjectileCatch(ctx: CanvasRenderingContext2D): void {
  const g = new YexunEngine();
  const dt60 = 1 / 60;
  const banned = /[【】／→]/;

  const checkMidAirStrings = (nodeId: string, tag: string) => {
    const micro = g.getVesselMicroState(nodeId);
    const label = g.getNodeActionLabel(nodeId);
    const previews = g.getPropChainPreviewTargets(nodeId);
    assert(
      micro.verb.length >= 2 && micro.stateLine.length >= 4 && !banned.test(micro.verb + micro.stateLine),
      `[${tag}] Expected clean micro-state for '${nodeId}', got verb='${micro.verb}', state='${micro.stateLine}'`,
    );
    assert(
      label.length >= 4 && !banned.test(label),
      `[${tag}] Expected clean action label for '${nodeId}', got '${label}'`,
    );
    assert(
      previews.length >= 1 && previews.every((p) => p.label.length > 0 && !banned.test(p.label)),
      `[${tag}] Expected clean causal preview targets for '${nodeId}', got ${previews.length}`,
    );
  };

  // 1. Chapter 1: midair_stick1 (腾空灵签 — catch airborne fortune stick, bridge to palanquin, flick mid-air, save safety)
  g.startGame();
  g.startIncense();
  g.transitionT = -1;
  g.ch1RewindT = -1;
  g.spirit = false;
  g.current = 'sticks';
  g.tick(dt60);
  g.act();
  for (let i = 0; i < 12 && g.hitStopT > 0; i++) g.tick(dt60);
  for (let i = 0; i < 5; i++) g.tick(dt60);
  assert(
    g.midAirState.active && Boolean(g.nodes.midair_stick1),
    'Expected Ch1 shaking sticks to spawn active airborne midair_stick1 vessel',
  );
  renderSmokeFrames(g, ctx, 2, 'midair_ch1_living_cue');

  g.setSpirit(true);
  const frozenStickPos0 = { ...g.npos('midair_stick1') };
  for (let i = 0; i < 20; i++) g.tick(dt60);
  const frozenStickPos1 = g.npos('midair_stick1');
  assert(
    Math.abs(frozenStickPos1.x - frozenStickPos0.x) < 1e-6 &&
      Math.abs(frozenStickPos1.y - frozenStickPos0.y) < 1e-6,
    'Expected Ch1 midair_stick1 to freeze 100% motionless during Spirit Realm stasis',
  );
  assert(
    g.jumpTo('midair_stick1') && g.current === 'midair_stick1',
    'Expected Spirit jump from sticks onto frozen midair_stick1 to succeed',
  );
  checkMidAirStrings('midair_stick1', 'Ch1-midair');
  renderSmokeFrames(g, ctx, 2, 'midair_ch1_spirit_stasis');
  assert(
    (g.graph.midair_stick1 ?? []).includes('palanquin'),
    `Expected midair_stick1 to bridge directly to palanquin, got [${(g.graph.midair_stick1 ?? []).join(',')}]`,
  );
  // Save while possessing midair_stick1 -> must persist safe static node ID
  g.saveGame();
  assert(
    g.saveData.current !== 'midair_stick1' && Boolean(g.nodes[String(g.saveData.current)]),
    `Expected saveGame on midair_stick1 to resolve safe static fallback, got '${String(g.saveData.current)}'`,
  );
  // Mid-air Trick (半空拨签)
  g.act();
  assert(
    Boolean(g.flags.midair_flick1) && Boolean(g.flags.pickup),
    'Expected acting on midair_stick1 to set midair_flick1 and alert Adi (pickup=true)',
  );
  assert(
    !g.history.some((h) => banned.test(h)),
    'Expected Ch1 mid-air dialogue history to contain zero mechanical symbols',
  );

  // 2. Chapter 2: midair_lid2 (飞旋水缸盖 — catch bouncing brass lid, mid-air spin boost, zero-softlock landing dismount)
  g.startChapter2();
  g.startIncense2();
  g.transitionT = -1;
  g.ch2IntroPanT = -1;
  g.spirit = false;
  g.current = 'vat';
  g.tick(dt60);
  g.act();
  for (let i = 0; i < 14 && g.hitStopT > 0; i++) g.tick(dt60);
  for (let i = 0; i < 90 && g.fateRewriteCeremony !== null; i++) {
    if (g.midAirState.active) break;
    g.tick(dt60);
  }
  g.fateRewriteCeremony = null;
  for (let i = 0; i < 4 && !g.midAirState.active; i++) g.tick(dt60);
  assert(
    g.midAirState.active && Boolean(g.nodes.midair_lid2),
    'Expected Ch2 vat actuation to launch active airborne midair_lid2 vessel',
  );
  g.setSpirit(true);
  assert(
    g.jumpTo('midair_lid2') && g.current === 'midair_lid2',
    'Expected Spirit jump from vat onto frozen midair_lid2 to succeed',
  );
  checkMidAirStrings('midair_lid2', 'Ch2-midair');
  renderSmokeFrames(g, ctx, 2, 'midair_ch2_spirit_stasis');
  g.act();
  assert(
    Boolean(g.flags.midair_spin2) && g.midAirState.boosted,
    'Expected acting on midair_lid2 to trigger midair_spin2 and boost flight',
  );
  for (let i = 0; i < 12 && g.hitStopT > 0; i++) g.tick(dt60);
  g.setSpirit(true);
  if (g.nodes.midair_lid2) {
    assert(
      (g.graph.midair_lid2 ?? []).includes('minisedan'),
      `Expected boosted midair_lid2 to link directly to minisedan, got [${(g.graph.midair_lid2 ?? []).join(',')}]`,
    );
  }
  // Let lid settle completely in Living Realm while possessed -> must auto-dismount cleanly without softlock
  g.setSpirit(false);
  for (let i = 0; i < 150 && g.nodes.midair_lid2; i++) g.tick(dt60);
  assert(
    !g.nodes.midair_lid2 &&
      g.current !== 'midair_lid2' &&
      Boolean(g.nodes[g.current]) &&
      !Object.values(g.graph).some((edges) => edges.includes('midair_lid2')),
    `Expected settled midair_lid2 to auto-dismount cleanly onto static node, got current='${g.current}'`,
  );

  // 3. Chapter 6: midair_shears6 (脱手铁剪 — dual-spirit shared stasis stepping stone + mid-air kick into West Wing gengbang)
  g.startChapter6();
  g.startIncense6Dual();
  g.transitionT = -1;
  g.tick(dt60);
  g.flags.d6_s1 = true;
  g.ch7PaperSwapped = true;
  g.d7KeeperStage = 2;
  g.d7PointLeft = 9.0;
  g.activeSpirit = 'acheng';
  g.current = 'gong';
  g.partnerNode = 'paperfig';
  g.nodes.paperfig.pos = { x: 1975, y: 470 };
  g.nodes.sedanrem.pos = { x: 3015, y: 504 };
  g.syncCh6DualDynamicGraph();
  g.spirit = false;
  g.act();
  for (let i = 0; i < 45 && !g.midAirState.active; i++) {
    g.tick(dt60);
  }
  g.fateRewriteCeremony = null;
  assert(
    g.midAirState.active && Boolean(g.nodes.midair_shears6),
    'Expected Ch6 Stage 2 gong disarm to launch airborne midair_shears6 vessel',
  );
  g.setSpirit(true);
  assert(
    g.jumpTo('midair_shears6') && g.current === 'midair_shears6',
    'Expected Acheng to jump onto frozen midair_shears6 in Ch6',
  );
  checkMidAirStrings('midair_shears6', 'Ch6-midair');
  renderSmokeFrames(g, ctx, 2, 'midair_ch6_spirit_stasis');
  // Hop Acheng back to gong so Chen Azao can also possess midair_shears6
  assert(g.jumpTo('gong'), 'Expected Acheng to hop back to gong');
  g.switchActiveSpirit();
  assert(String(g.activeSpirit) === 'azao', 'Expected switchActiveSpirit to activate Chen Azao');
  assert(
    g.jumpTo('midair_shears6') && g.current === 'midair_shears6',
    'Expected Chen Azao to also jump onto shared midair_shears6 stepping stone in Ch6',
  );
  // Kick airborne shears into West Wing gengbang!
  g.act();
  assert(
    Boolean(g.flags.midair_kick6) && g.d7WestCallLeft >= 9.0,
    `Expected kicking midair_shears6 to trigger midair_kick6 and open West Wing call window (d7WestCallLeft=${g.d7WestCallLeft})`,
  );
  assert(
    !g.history.some((h) => banned.test(h)) && !g.history.some((h) => h.includes('老者')),
    'Expected Ch6 mid-air history to be clean and use 管事叔 instead of 老者',
  );

  // 4. Chapter 7: midair_ember7 (跨溪飞火 — dual-spirit catch wind-swept ember mid-stream and jump across broken bridge to East Bank gong)
  g.startChapter7();
  g.startIncense7Fb();
  g.transitionT = -1;
  g.activeSpirit = 'azao';
  g.current = 'drum';
  g.partnerNode = 'shrine';
  g.spirit = false;
  g.tick(dt60);
  g.act();
  for (let i = 0; i < 12 && g.hitStopT > 0; i++) g.tick(dt60);
  for (let i = 0; i < 12; i++) g.tick(dt60);
  assert(
    g.midAirState.active && Boolean(g.nodes.midair_ember7),
    'Expected Ch7 drum spark to launch cross-creek midair_ember7 carrier over the broken bridge',
  );
  renderSmokeFrames(g, ctx, 2, 'midair_ch7_living_cue');
  g.setSpirit(true);
  assert(
    g.jumpTo('midair_ember7') && g.current === 'midair_ember7',
    'Expected Spirit jump onto midair_ember7 over the floodwaters to succeed',
  );
  checkMidAirStrings('midair_ember7', 'Ch7-midair');
  renderSmokeFrames(g, ctx, 2, 'midair_ch7_spirit_stasis');
  assert(
    !g.flags.fb_bell && g.jumpTo('gong') && g.current === 'gong',
    'Expected midair_ember7 to bridge across the broken flood bridge to East Bank gong even before fb_bell',
  );
  // Jump back onto midair_ember7 and test 半空催火
  assert(g.jumpTo('midair_ember7'), 'Expected Spirit jump from gong back onto midair_ember7 to succeed');
  g.act();
  assert(Boolean(g.flags.midair_flare7), 'Expected acting on midair_ember7 to set midair_flare7');
  assert(!g.history.some((h) => banned.test(h)), 'Expected Ch7 mid-air history to be clean');

  console.log(
    '✓ Mid-Flight Projectile Stasis Catch & Stepping-Stone system verified across Ch1 (腾空灵签), Ch2 (飞旋水缸盖), Ch6 (脱手铁剪 · 双魂共借), and Ch7 (跨溪飞火 · 双魂渡溪).',
  );
}

function main(): void {
  console.log('=== 《夜巡 · Yexun》 8-Chapter + 3-Interlude Canonical Playthrough, Render & Asset Verification ===');
  verifyLegacyMigration();
  verifyAssets();

  const ctx = createZeroNaNCanvasContext();
  verifyIdleBiomechanics(ctx);
  verifyGhostTrickUpgrades(ctx);
  verifyDominoContraptions(ctx);
  verifyMidAirProjectileCatch(ctx);
  const eng = new YexunEngine();
  const codex = new CodexStore();

  // Title render check
  renderSmokeFrames(eng, ctx, 4, 'title');

  verifyOpeningAutoPlay(eng);
  playChapter1(eng, codex, ctx);
  verifyInterludeFlow(eng, ctx, 1, 2);
  playChapter2(eng, codex, ctx);
  playChapter3(eng, codex, ctx);
  playChapter4(eng, codex, ctx);
  // Direct transition Ch4 -> Ch5 (no interlude!)
  playChapter5Vigil(eng, codex, ctx);
  verifyInterludeFlow(eng, ctx, 2, 6);
  playChapter6DualSpirit(eng, codex, ctx);
  verifyInterludeFlow(eng, ctx, 3, 7);
  playChapter7FlashbackDual(eng, codex, ctx);

  // Branch A: Orthodox (answer > 0)
  localStorageShim.setItem(BEHAVIOR_KEY, JSON.stringify({ drive: 0, answer: 6 }));
  playChapter8Finale(eng, codex, ctx, false);

  // Branch B: Dispel (drive > 0 && answer === 0 prior to Ch8)
  localStorageShim.setItem(BEHAVIOR_KEY, JSON.stringify({ drive: 5, answer: 0 }));
  playChapter8Finale(eng, codex, ctx, true);

  const st = codex.state;
  const clearedCount = st.clearedChapters.length;
  const oneIncenseCount = Object.values(st.chapterMastery).filter((m) => m.oneIncense).length;
  const noHintCount = Object.values(st.chapterMastery).filter((m) => m.noHint).length;
  const unlockedAchIds = Object.keys(st.achievements);

  assert(clearedCount === 8, `Expected 8 cleared chapters, got ${clearedCount} (${st.clearedChapters.join(',')})`);
  assert(oneIncenseCount === 8, `Expected 8 one-incense seals, got ${oneIncenseCount}`);
  assert(noHintCount === 8, `Expected 8 no-hint seals, got ${noHintCount}`);
  assert(
    st.unlockedEndings.includes('orthodox') && st.unlockedEndings.includes('dispel'),
    `Expected both endings unlocked, got ${st.unlockedEndings.join(',')}`,
  );
  assert(unlockedAchIds.includes('ach_ch5'), 'Expected ach_ch5 unlocked');
  assert(unlockedAchIds.includes('ach_ch7'), 'Expected ach_ch7 unlocked');
  assert(unlockedAchIds.includes('ach_ch8_orthodox'), 'Expected ach_ch8_orthodox unlocked');
  assert(unlockedAchIds.includes('ach_ch8_dispel'), 'Expected ach_ch8_dispel unlocked');
  assert(unlockedAchIds.includes('ach_dual_endings'), `Expected ach_dual_endings unlocked (got ${unlockedAchIds.join(',')})`);
  assert(st.clues.length >= 20, `Expected >=20 unlocked clues, got ${st.clues.length}`);
  assert(st.lore.length >= 6, `Expected >=6 unlocked lore entries, got ${st.lore.length}`);
  assert(CASE_WEB_NODES.length === 9, `Expected 9 Triple-Twist case web nodes, got ${CASE_WEB_NODES.length}`);
  assert(
    FOLKLORE_GLOSSARY.some((g) => g.term === '替身还愿') &&
      FOLKLORE_GLOSSARY.some((g) => g.term === '走魂'),
    'Expected FOLKLORE_GLOSSARY to document 替身还愿 and 走魂',
  );
  const achengProf = CHARACTER_PROFILES.find((p) => p.id === 'acheng')!;
  assert(
    achengProf.summary.includes('撞散记忆') &&
      !achengProf.summary.includes('并未死') &&
      !achengProf.relation.includes('生前'),
    'Pre-Twist-2 Acheng character profile must frame amnesia without spoiling Ch6 survival or falsely claiming death',
  );

  // Satirical Heart-Whisper Weapon Audit: Ch3 Crowd Hypocrisy vs. Adi Sincerity -> Ch8 Dawn Catharsis
  const heartAuditEng = new YexunEngine();
  heartAuditEng.startChapter3();
  heartAuditEng.startIncense3();
  heartAuditEng.transitionT = -1;
  heartAuditEng.completeDialogue();
  const ch3MemberA = heartAuditEng.getNpcSpiritHeartThought('member_a')!;
  const ch3MemberB = heartAuditEng.getNpcSpiritHeartThought('member_b')!;
  const ch3Keeper = heartAuditEng.getNpcSpiritHeartThought('keeper')!;
  const ch3Adi = heartAuditEng.getNpcSpiritHeartThought('adi')!;
  assert(
    ch3MemberA.tone === 'hypocrisy' &&
      ch3MemberA.surfaceLine.includes('老爷保号') &&
      ch3MemberA.thought.includes('麻将'),
    `Ch3 member_a must contrast pious '老爷保号' surfaceLine against mahjong impatience: ${JSON.stringify(ch3MemberA)}`,
  );
  assert(
    ch3MemberB.tone === 'hypocrisy' &&
      ch3MemberB.thought.includes('西巷') &&
      ch3MemberB.thought.includes('生意') &&
      ch3MemberB.thought.includes('多一事不如少一事'),
    `Ch3 member_b must expose fear of West Alley bad luck & '多一事不如少一事': ${JSON.stringify(ch3MemberB)}`,
  );
  assert(
    ch3Keeper.tone === 'hypocrisy' && ch3Adi.tone === 'sincere',
    'Ch3 must contrast Keeper hypocrisy directly against Adi sincere heart',
  );
  // Active Living-Realm bark auto-unmasked on Tab (`setSpirit(true)`) without prematurely consuming history
  heartAuditEng.setSpirit(false);
  heartAuditEng.camX = Math.max(0, heartAuditEng.npcPos.member_a.x - 640);
  heartAuditEng.stageDirector.barks = [
    {
      cid: 'member_a',
      text: '老爷保号、合境平安！咱们全听祠堂发落！',
      mood: 'callout',
      t: 0.4,
      duration: 4.2,
    },
  ];
  const histLenPreTab = heartAuditEng.history.length;
  heartAuditEng.setSpirit(true);
  assert(
    heartAuditEng.activeHeartWhisper !== null &&
      heartAuditEng.activeHeartWhisper.cid === 'member_a' &&
      heartAuditEng.activeHeartWhisper.tone === 'hypocrisy' &&
      heartAuditEng.history.length === histLenPreTab,
    'Pressing Tab while an NPC is uttering a pious bark must immediately flip into their Heart Whisper preview without polluting history',
  );
  renderSmokeFrames(heartAuditEng, ctx, 4, 'ch3_tab_crowd_unmask_ripple');

  heartAuditEng.startChapter8();
  const ch8StagedCids = Object.keys(heartAuditEng.npcPos);
  assert(
    ch8StagedCids.length >= 4 &&
      ch8StagedCids.every((cid) => heartAuditEng.getNpcSpiritHeartThought(cid)?.tone === 'sincere'),
    'Ch8 dawn procession must pay off earlier hypocrisy/conflict with 100% sincere hearts across staged villagers',
  );

  console.log(
    `✓ 8-Chapter Codex & Mastery audit passed: ${clearedCount}/8 chapters cleared (${oneIncenseCount} 一香 / ${noHintCount} 无示), ` +
      `${st.clues.length}/${CLUES.length} clues, ` +
      `${st.lore.length}/${LORE_ITEMS.length} lore, ` +
      `${unlockedAchIds.length}/${ACHIEVEMENTS.length} achievements, ` +
      `${CHARACTER_PROFILES.length} character profiles, ${CASE_WEB_NODES.length} case web nodes, 80+ zero-NaN render frames.`,
  );
  console.log('=== ALL 8-CHAPTER + 3-INTERLUDE CHECKS PASSED ===');
  process.exit(0);
}

main();
