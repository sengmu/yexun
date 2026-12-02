import openingSbRope from '../assets/images/opening_sb_rope_1795674847420.jpg';
import openingSbBell from '../assets/images/opening_sb_bell_1795674848464.jpg';
import openingSbSpirit from '../assets/images/opening_sb_spirit_1795674851089.jpg';
import openingSbIncense from '../assets/images/opening_sb_incense_1795674851497.jpg';
import interlude1CuffHemp from '../assets/images/interlude1_cuff_hemp_1796094633586.jpg';
import interlude1AlleyKnife from '../assets/images/interlude1_alley_knife_1795682564970.jpg';
import interlude1CamphorLedger from '../assets/images/interlude1_camphor_ledger_1796094636663.jpg';
import interlude1PuddleSedan from '../assets/images/interlude1_puddle_sedan_1796094636923.jpg';
import interlude2SedanResonance from '../assets/images/interlude2_sedan_resonance_1796112215193.jpg';
import interlude2IncenseBackflow from '../assets/images/interlude2_incense_backflow_1795682567344.jpg';
import interlude2AzaoAsh from '../assets/images/interlude2_azao_ash_1796112239471.jpg';
import interlude2StormGong from '../assets/images/interlude2_storm_gong_1796112219810.jpg';
import interlude3BackwingTalisman from '../assets/images/interlude3_backwing_talisman_1796112221016.jpg';
import interlude3KeeperShears from '../assets/images/interlude3_keeper_shears_1796112223069.jpg';
import interlude3DwindlingLamp from '../assets/images/interlude3_dwindling_lamp_1796112222996.jpg';
import interlude3DualSpiritsLamp from '../assets/images/interlude3_dual_spirits_lamp_1795682566285.jpg';
import epilogueDawnOrthodox from '../assets/images/epilogue_dawn_orthodox_1795684499890.jpg';
import epilogueDawnDispel from '../assets/images/epilogue_dawn_dispel_1795684499079.jpg';

const BESPOKE_STORY_ART_BY_PATH: Record<string, string> = {
  '/src/assets/images/opening_sb_rope_1795674847420.jpg': openingSbRope,
  '/src/assets/images/opening_sb_bell_1795674848464.jpg': openingSbBell,
  '/src/assets/images/opening_sb_spirit_1795674851089.jpg': openingSbSpirit,
  '/src/assets/images/opening_sb_incense_1795674851497.jpg': openingSbIncense,
  '/src/assets/images/interlude1_cuff_hemp_1796094633586.jpg': interlude1CuffHemp,
  '/src/assets/images/interlude1_alley_knife_1795682564970.jpg': interlude1AlleyKnife,
  '/src/assets/images/interlude1_camphor_ledger_1796094636663.jpg': interlude1CamphorLedger,
  '/src/assets/images/interlude1_puddle_sedan_1796094636923.jpg': interlude1PuddleSedan,
  '/src/assets/images/interlude2_sedan_resonance_1796112215193.jpg': interlude2SedanResonance,
  '/src/assets/images/interlude2_incense_backflow_1795682567344.jpg': interlude2IncenseBackflow,
  '/src/assets/images/interlude2_azao_ash_1796112239471.jpg': interlude2AzaoAsh,
  '/src/assets/images/interlude2_storm_gong_1796112219810.jpg': interlude2StormGong,
  '/src/assets/images/interlude3_backwing_talisman_1796112221016.jpg': interlude3BackwingTalisman,
  '/src/assets/images/interlude3_keeper_shears_1796112223069.jpg': interlude3KeeperShears,
  '/src/assets/images/interlude3_dwindling_lamp_1796112222996.jpg': interlude3DwindlingLamp,
  '/src/assets/images/interlude3_dual_spirits_lamp_1795682566285.jpg': interlude3DualSpiritsLamp,
  '/src/assets/images/epilogue_dawn_orthodox_1795684499890.jpg': epilogueDawnOrthodox,
  '/src/assets/images/epilogue_dawn_dispel_1795684499079.jpg': epilogueDawnDispel,
};

export const BESPOKE_STORY_ART_ENTRIES: ReadonlyArray<readonly [string, string]> =
  Object.entries(BESPOKE_STORY_ART_BY_PATH);

export function resolveStoryArtUrl(src?: string): string | undefined {
  if (!src) return undefined;
  const bundled = BESPOKE_STORY_ART_BY_PATH[src];
  if (bundled) return bundled;
  if (src.startsWith('/art/')) {
    const rawBase =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
    const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    return `${base}${src.slice(1)}`;
  }
  return src;
}
