import type { YexunEngine } from './engine';

export interface GamepadPollCallbacks {
  drawerOpen: boolean;
  guideOpen: boolean;
  onToggleDrawer: () => void;
  onCloseDrawer: () => void;
  onUiSync: () => void;
}

const STICK_DEADZONE = 0.38;
const DIR_REPEAT_S = 0.24;

/**
 * Standard W3C Web Gamepad API poller (Xbox / PlayStation / Switch Pro / Steam Deck).
 * Edge-triggered button actions + smooth analog wide-stage panning + Spirit-Realm directional jump.
 */
export class GamepadController {
  private prevButtons: boolean[] = [];
  private stickRepeatCd = 0.0;
  private dpadPanLeft = false;
  private dpadPanRight = false;

  public reset(): void {
    this.prevButtons = [];
    this.stickRepeatCd = 0.0;
    this.dpadPanLeft = false;
    this.dpadPanRight = false;
  }

  public poll(dt: number, engine: YexunEngine, cb: GamepadPollCallbacks): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }
    let pads: (Gamepad | null)[];
    try {
      pads = navigator.getGamepads();
    } catch {
      return;
    }

    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      const candidate = pads[i];
      if (candidate && candidate.connected) {
        pad = candidate;
        break;
      }
    }
    if (!pad) {
      if (this.dpadPanLeft || this.dpadPanRight) {
        this.dpadPanLeft = false;
        this.dpadPanRight = false;
        engine.clearPanKeys();
      }
      return;
    }

    const pressed = (idx: number): boolean => Boolean(pad!.buttons[idx]?.pressed);
    const justPressed = (idx: number): boolean => pressed(idx) && !this.prevButtons[idx];

    const playable = ['tutorial', 'explore', 'playing'].includes(engine.phase);

    // Start (9): toggle pause; Back/Select (8): toggle Codex drawer
    if (!cb.guideOpen) {
      if (justPressed(9)) {
        engine.audio.unlock();
        if (cb.drawerOpen) {
          cb.onCloseDrawer();
        } else if (playable || engine.phase === 'failure') {
          engine.setPaused(!engine.paused);
          cb.onUiSync();
        }
      }
      if (justPressed(8)) {
        engine.audio.unlock();
        if (['title', 'tutorial', 'explore', 'playing', 'failure'].includes(engine.phase)) {
          cb.onToggleDrawer();
        }
      }
    }

    // If modal/drawer/guide is open, only allow B (1) to close drawer or unpause
    if (cb.guideOpen || cb.drawerOpen || engine.paused) {
      if (justPressed(1)) {
        if (cb.drawerOpen) {
          cb.onCloseDrawer();
        } else if (engine.paused) {
          engine.setPaused(false);
          cb.onUiSync();
        }
      }
      this.snapshotButtons(pad);
      return;
    }

    // Dismiss chapter curtain on A (0) or B (1)
    if (engine.transitionT >= 0 && (justPressed(0) || justPressed(1))) {
      engine.dismissTransition();
      this.snapshotButtons(pad);
      return;
    }

    // A / Cross (0): primary confirm / finish typing / act (or exit Spirit Realm to act immediately)
    if (justPressed(0)) {
      engine.audio.unlock();
      if (engine.phase === 'opening') {
        engine.advanceOpening();
      } else if (engine.phase === 'epilogue') {
        if (!engine.epilogueFullReveal) engine.revealAllEpilogue();
        else engine.returnToTitle();
      } else if (engine.phase === 'failure') {
        engine.retry();
      } else if (playable) {
        if (engine.isDialogueTyping()) {
          engine.completeDialogue();
        } else if (engine.spirit) {
          engine.setSpirit(false);
        } else {
          engine.act();
        }
      }
      cb.onUiSync();
    }

    // B / Circle (1): toggle Spirit Realm <-> Living Realm
    if (justPressed(1) && playable) {
      engine.audio.unlock();
      engine.setSpirit(!engine.spirit);
      cb.onUiSync();
    }

    // X / Square (2): Start incense in explore, or toggle 1x/4x speed in playing
    if (justPressed(2) && playable) {
      engine.audio.unlock();
      if (engine.phase === 'explore') {
        engine.startIncense();
      } else if (engine.phase === 'playing') {
        engine.togglePlaySpeed();
      }
      cb.onUiSync();
    }

    // Y / Triangle (3): Progressive hint
    if (justPressed(3) && playable) {
      engine.audio.unlock();
      engine.showHint();
      cb.onUiSync();
    }

    // L3 (10) / R3 (11): Recenter wide-stage camera
    if ((justPressed(10) || justPressed(11)) && engine.chapter >= 2 && playable) {
      engine.recenterCamera();
    }

    // LB (4) / RB (5): Quick directional jump left/right in Spirit Realm
    if (playable && engine.spirit) {
      if (justPressed(4)) {
        engine.audio.unlock();
        engine.jumpDirectionally(-1, 0);
      } else if (justPressed(5)) {
        engine.audio.unlock();
        engine.jumpDirectionally(1, 0);
      }
    }

    // D-Pad (12=Up, 13=Down, 14=Left, 15=Right)
    const dUp = justPressed(12);
    const dDown = justPressed(13);
    const dLeft = justPressed(14);
    const dRight = justPressed(15);

    if (engine.phase === 'opening') {
      if (dLeft) engine.prevOpening();
      else if (dRight) engine.advanceOpening();
    } else if (playable) {
      if (engine.spirit) {
        if (dUp) engine.jumpDirectionally(0, -1);
        else if (dDown) engine.jumpDirectionally(0, 1);
        else if (dLeft) {
          if (!engine.jumpDirectionally(-1, 0) && engine.chapter >= 2) {
            this.nudgePan(engine, -240);
          }
        } else if (dRight) {
          if (!engine.jumpDirectionally(1, 0) && engine.chapter >= 2) {
            this.nudgePan(engine, 240);
          }
        }
      } else if (engine.chapter >= 2) {
        // Hold D-Pad Left/Right in Living Realm to pan wide street smoothly
        const holdL = pressed(14);
        const holdR = pressed(15);
        if (holdL !== this.dpadPanLeft || holdR !== this.dpadPanRight) {
          this.dpadPanLeft = holdL;
          this.dpadPanRight = holdR;
          engine.setPanKeys(holdL, holdR);
        }
      }
    }

    // Left Stick (axes 0, 1): Spirit-Realm directional jump or Living-Realm horizontal pan
    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    const lMag = Math.hypot(lx, ly);
    this.stickRepeatCd = Math.max(0, this.stickRepeatCd - dt);

    if (playable && lMag > STICK_DEADZONE) {
      if (engine.spirit) {
        if (this.stickRepeatCd <= 0) {
          const jumped = engine.jumpDirectionally(lx, ly);
          if (jumped) {
            engine.audio.unlock();
            this.stickRepeatCd = DIR_REPEAT_S;
          } else if (engine.chapter >= 2 && Math.abs(lx) > STICK_DEADZONE) {
            this.nudgePan(engine, lx * 560 * dt);
          }
        }
      } else if (engine.chapter >= 2 && Math.abs(lx) > STICK_DEADZONE) {
        this.nudgePan(engine, lx * 560 * dt);
      }
    } else if (lMag <= STICK_DEADZONE * 0.7) {
      this.stickRepeatCd = 0;
    }

    // Right Stick X (axis 2): Always smooth wide-stage camera pan on Ch2–Ch6
    const rx = pad.axes[2] ?? 0;
    if (playable && engine.chapter >= 2 && Math.abs(rx) > STICK_DEADZONE) {
      const norm = (Math.abs(rx) - STICK_DEADZONE) / (1 - STICK_DEADZONE);
      this.nudgePan(engine, Math.sign(rx) * norm * 680 * dt);
    }

    this.snapshotButtons(pad);
  }

  private nudgePan(engine: YexunEngine, deltaWorldX: number): void {
    engine.nudgeWidePan(deltaWorldX);
  }

  private snapshotButtons(pad: Gamepad): void {
    const len = pad.buttons.length;
    if (this.prevButtons.length !== len) {
      this.prevButtons = new Array<boolean>(len).fill(false);
    }
    for (let i = 0; i < len; i++) {
      this.prevButtons[i] = Boolean(pad.buttons[i]?.pressed);
    }
  }
}

interface DualRumbleActuator {
  playEffect?: (
    type: string,
    params: {
      startDelay?: number;
      duration: number;
      weakMagnitude: number;
      strongMagnitude: number;
    },
  ) => Promise<string> | void;
}

/**
 * Translates a vibration pattern (single duration ms or [on, off, on, ...] sequence) into a
 * restrained dual-rumble tactile impulse on any connected standard W3C Gamepad.
 */
export function rumbleActiveGamepads(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
  let pads: (Gamepad | null)[];
  try {
    pads = navigator.getGamepads();
  } catch {
    return;
  }

  const pulses = Array.isArray(pattern) ? pattern : [pattern];
  let totalOnMs = 0;
  let peakMs = 0;
  for (let i = 0; i < pulses.length; i += 2) {
    const ms = Math.max(0, pulses[i] ?? 0);
    totalOnMs += ms;
    if (ms > peakMs) peakMs = ms;
  }
  if (totalOnMs <= 0) return;

  const duration = Math.min(260, Math.max(38, totalOnMs * 2.4));
  const heavy = peakMs >= 20 || pulses.length >= 3;
  const strongMagnitude = heavy ? Math.min(0.65, 0.24 + peakMs * 0.012) : Math.min(0.24, 0.08 + peakMs * 0.008);
  const weakMagnitude = heavy ? Math.min(0.82, 0.36 + peakMs * 0.015) : Math.min(0.45, 0.16 + peakMs * 0.014);

  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i] as (Gamepad & { vibrationActuator?: DualRumbleActuator }) | null;
    if (!pad || !pad.connected) continue;
    const act = pad.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      try {
        void act.playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          weakMagnitude,
          strongMagnitude,
        });
      } catch {
        // Ignore unsupported gamepad rumble implementations
      }
    }
  }
}
