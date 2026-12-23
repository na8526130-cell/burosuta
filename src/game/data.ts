import {
  BrawlerDefinition,
  BrawlerId,
  GameModeDefinition,
  GearId,
  PassTier,
  PlayerProfile,
  QuestItem,
  TrophyMilestone,
} from './types';

// Exact generated image asset paths from Phase 1 generate_image batch
export const ASSET_PATHS = {
  lobbyBg: '/src/assets/images/lobby_bg_arena_1797988267544.jpg',
  modeGemGrab: '/src/assets/images/mode_gem_grab_1797988268282.jpg',
  modeShowdown: '/src/assets/images/mode_showdown_1797988268223.jpg',
  modeBrawlBall: '/src/assets/images/mode_brawl_ball_1797988268849.jpg',
  modeBounty: '/src/assets/images/mode_bounty_1797988267821.jpg',
  brawlPassBanner: '/src/assets/images/brawl_pass_banner_1797988269383.jpg',
} as const;

export const GEAR_CATALOG: { id: GearId; nameJa: string; descJa: string; color: string; costCoins: number }[] = [
  { id: 'damage', nameJa: 'ダメージ', descJa: 'HP50%以下の時、与えるダメージ+15%', color: '#ef4444', costCoins: 1000 },
  { id: 'shield', nameJa: 'シールド', descJa: '最大HP時に自動で900耐久シールドを付与', color: '#38bdf8', costCoins: 1000 },
  { id: 'speed', nameJa: 'スピード', descJa: 'やぶの中にいる時、移動速度+15%', color: '#4ade80', costCoins: 1000 },
  { id: 'health', nameJa: '回復', descJa: '自然回復の効果量+50%', color: '#f472b6', costCoins: 1000 },
];

export const ABILITY_COSTS = {
  gadget: 1000,
  gear: 1000,
  starPower: 2000,
  hypercharge: 5000,
} as const;

// Official Brawl Stars Power 1 -> 11 exact upgrade cost table
export const OFFICIAL_UPGRADE_TABLE: Record<number, { powerPoints: number; coins: number }> = {
  1: { powerPoints: 20, coins: 20 },
  2: { powerPoints: 30, coins: 35 },
  3: { powerPoints: 50, coins: 75 },
  4: { powerPoints: 80, coins: 140 },
  5: { powerPoints: 130, coins: 290 },
  6: { powerPoints: 210, coins: 480 },
  7: { powerPoints: 340, coins: 800 },
  8: { powerPoints: 550, coins: 1250 },
  9: { powerPoints: 890, coins: 1875 },
  10: { powerPoints: 1440, coins: 2800 },
};

// Exact official Brawl Stars Level 1 base values (+10% per level -> exactly 2.0x at Power 11)
export const BRAWLERS: BrawlerDefinition[] = [
  {
    id: 'rikot',
    nameJa: 'リコット',
    nameEn: 'SHELLY-TYPE',
    roleJa: 'ダメージディーラー',
    rarity: '初期ファイター',
    rarityColor: '#8cb3ff',
    rarityOrder: 1,
    primaryColor: '#a855f7',
    secondaryColor: '#22d3ee',
    accentColor: '#ffe047',
    unlockCostCredits: 0,
    baseHp: 3900, // Lv1: 3900 -> Lv11: 7800
    baseDamage: 340, // Lv1: 340×5=1700 -> Lv11: 680×5=3400
    pellets: 5,
    baseSuperDamage: 360, // Lv1: 360×9=3240 -> Lv11: 720×9=6480
    superPellets: 9,
    superLabelJa: '×9弾',
    spreadRad: 0.44,
    range: 10.6,
    rangeLabelJa: '普通 (7.67マス)',
    moveSpeed: 7.7,
    moveSpeedLabelJa: '速い (770)',
    reloadSec: 1.5,
    reloadLabelJa: '普通 (1.5秒)',
    projectileSpeed: 24,
    projectileType: 'shell',
    attackNameJa: 'バックショット',
    attackDescJa: '広範囲に5発の散弾を発射。至近距離で全弾命中させると大ダメージ。',
    superNameJa: 'スーパーシェル',
    superDescJa: '壁を吹き飛ばす9発の超強力散弾で敵をノックバックする。',
    gadgets: [
      { id: 'fast_forward', nameJa: '早足', descJa: '向いている方向へ素早くダッシュして距離を詰める。' },
      { id: 'clay_pigeons', nameJa: 'クレイ射撃', descJa: '次の通常攻撃が超長距離・細収束ショットになる。' },
    ],
    starPowers: [
      { id: 'shell_shock', nameJa: 'シェルショック', descJa: '必殺技が命中した敵の移動速度を2秒間低下させる。' },
      { id: 'band_aid', nameJa: 'ばんそうこう', descJa: 'HP40%以下で瞬時に最大HPの30%を自動回復。' },
    ],
    hyperchargeNameJa: 'ダブルバレル',
    hyperchargeDescJa: '必殺技の範囲が33%拡大し、速度・攻撃・防御が大幅上昇！',
    hyperSpeedPct: 25,
    hyperDmgPct: 25,
    hyperShieldPct: 25,
  },
  {
    id: 'kolton',
    nameJa: 'コルトン',
    nameEn: 'COLT-TYPE',
    roleJa: 'ダメージディーラー',
    rarity: 'レア',
    rarityColor: '#4ade80',
    rarityOrder: 2,
    primaryColor: '#ef4444',
    secondaryColor: '#3b82f6',
    accentColor: '#facc15',
    unlockCostCredits: 160,
    baseHp: 3100, // Lv1: 3100 -> Lv11: 6200
    baseDamage: 360, // Lv1: 360×6=2160 -> Lv11: 720×6=4320
    pellets: 6,
    baseSuperDamage: 320, // Lv1: 320×12=3840 -> Lv11: 640×12=7680
    superPellets: 12,
    superLabelJa: '×12弾',
    spreadRad: 0.08,
    range: 14.5,
    rangeLabelJa: '長い (9マス)',
    moveSpeed: 7.2,
    moveSpeedLabelJa: '普通 (720)',
    reloadSec: 1.7,
    reloadLabelJa: '遅い (1.7秒)',
    projectileSpeed: 30,
    projectileType: 'bullet',
    attackNameJa: 'ダブルリボルバー',
    attackDescJa: '二丁拳銃で高速の弾丸を6発一直線に連射する。',
    superNameJa: 'ブレットストーム',
    superDescJa: '壁を破壊・貫通する12発の長距離大連射で敵を一掃！',
    gadgets: [
      { id: 'speedloader', nameJa: 'スピードローダー', descJa: '瞬時に弾薬を2発（満タンまで）リロードする。' },
      { id: 'silver_bullet', nameJa: '銀の弾丸', descJa: '障害物を破壊しながら大ダメージを与える貫通弾を発射。' },
    ],
    starPowers: [
      { id: 'slick_boots', nameJa: 'スリックブーツ', descJa: '移動速度が常時+13%上昇する。' },
      { id: 'magnum_special', nameJa: 'マグナムスペシャル', descJa: '射程距離と弾速が+11%上昇する。' },
    ],
    hyperchargeNameJa: '二丁拳銃連射',
    hyperchargeDescJa: '必殺技の幅が120%拡大し圧倒的な制圧力を発揮！',
    hyperSpeedPct: 26,
    hyperDmgPct: 25,
    hyperShieldPct: 5,
  },
  {
    id: 'brudo',
    nameJa: 'ブルード',
    nameEn: 'BULL-TYPE',
    roleJa: 'タンク',
    rarity: 'レア',
    rarityColor: '#4ade80',
    rarityOrder: 2,
    primaryColor: '#2563eb',
    secondaryColor: '#1e293b',
    accentColor: '#f59e0b',
    unlockCostCredits: 160,
    baseHp: 5000, // Lv1: 5000 -> Lv11: 10000
    baseDamage: 440, // Lv1: 440×5=2200 -> Lv11: 880×5=4400
    pellets: 5,
    baseSuperDamage: 1000, // Lv1: 1000 -> Lv11: 2000
    superPellets: 1,
    superLabelJa: '突進',
    spreadRad: 0.52,
    range: 8.2,
    rangeLabelJa: '短い (5.33マス)',
    moveSpeed: 7.7,
    moveSpeedLabelJa: '速い (770)',
    reloadSec: 1.6,
    reloadLabelJa: '普通 (1.6秒)',
    projectileSpeed: 22,
    projectileType: 'shell',
    attackNameJa: '二連散弾銃',
    attackDescJa: '至近距離で驚異的な火力を発揮する5発散弾ショットガン。',
    superNameJa: 'ブルドーザー',
    superDescJa: '敵と壁を吹き飛ばしながら前方へ猛突進する！',
    gadgets: [
      { id: 't_bone', nameJa: 'Tボーンインジェクター', descJa: '即座に最大HPの25%（最大2,000）を回復する。' },
      { id: 'stomper', nameJa: 'ストンパー', descJa: '突進を止めて周囲の敵を減速させる。' },
    ],
    starPowers: [
      { id: 'berserker', nameJa: 'バーサーカー', descJa: 'HPが60%以下の時、リロード速度が2倍になる。' },
      { id: 'tough_guy', nameJa: 'タフガイ', descJa: 'HPが40%以下の時、被ダメージを30%軽減する。' },
    ],
    hyperchargeNameJa: '鋼の顎',
    hyperchargeDescJa: '突進中に受けるダメージを80%カット！',
    hyperSpeedPct: 25,
    hyperDmgPct: 25,
    hyperShieldPct: 25,
  },
  {
    id: 'dinabom',
    nameJa: 'ディナボム',
    nameEn: 'DYNAMIKE-TYPE',
    roleJa: 'スロワー',
    rarity: 'スーパーレア',
    rarityColor: '#38bdf8',
    rarityOrder: 3,
    primaryColor: '#f97316',
    secondaryColor: '#84cc16',
    accentColor: '#fef08a',
    unlockCostCredits: 430,
    baseHp: 3000, // Lv1: 3000 -> Lv11: 6000
    baseDamage: 800, // Lv1: 800×2=1600 -> Lv11: 1600×2=3200
    pellets: 2,
    baseSuperDamage: 2200, // Lv1: 2200 -> Lv11: 4400
    superPellets: 1,
    superLabelJa: '大樽',
    spreadRad: 0.14,
    range: 12.2,
    rangeLabelJa: '長い (7.33マス)',
    moveSpeed: 7.7,
    moveSpeedLabelJa: '速い (770)',
    reloadSec: 1.7,
    reloadLabelJa: '遅い (1.7秒)',
    projectileSpeed: 15,
    projectileType: 'lob',
    attackNameJa: 'ショートフューズ',
    attackDescJa: '壁を飛び越える2本のダイナマイトを投げて爆破する。',
    superNameJa: 'メガバレル',
    superDescJa: '壁と敵を大きく吹き飛ばす超特大爆弾樽を投げ込む！',
    gadgets: [
      { id: 'fidget_spinner', nameJa: 'スピンボンバー', descJa: '高速回転しながら周囲にダイナマイトをばら撒く。' },
      { id: 'satchel_charge', nameJa: '爆薬ポーチ', descJa: '次の通常攻撃が命中した敵を1.5秒間スタンさせる。' },
    ],
    starPowers: [
      { id: 'dyna_jump', nameJa: 'ダイナジャンプ', descJa: '爆風に乗って障害物を飛び越えるジャンプができる。' },
      { id: 'demolition', nameJa: '解体屋', descJa: '必殺技のダメージがさらに+1,600（Lv11時）増加！' },
    ],
    hyperchargeNameJa: 'ブーマー',
    hyperchargeDescJa: 'メガバレル着弾後に小さな爆弾を周囲に拡散！',
    hyperSpeedPct: 26,
    hyperDmgPct: 25,
    hyperShieldPct: 5,
  },
  {
    id: 'piperla',
    nameJa: 'パイパーラ',
    nameEn: 'PIPER-TYPE',
    roleJa: 'マークスマン',
    rarity: 'ハイパーレア',
    rarityColor: '#c084fc',
    rarityOrder: 4,
    primaryColor: '#0ea5e9',
    secondaryColor: '#f43f5e',
    accentColor: '#fef9c3',
    unlockCostCredits: 925,
    baseHp: 2800, // Lv1: 2800 -> Lv11: 5600
    baseDamage: 1800, // Lv1: 360~1800 -> Lv11: 720~3600
    pellets: 1,
    baseSuperDamage: 900, // Lv1: 900×4=3600 -> Lv11: 1800×4=7200
    superPellets: 4,
    superLabelJa: '×4手榴弾',
    spreadRad: 0,
    range: 17.5,
    rangeLabelJa: '超長距離 (10マス)',
    moveSpeed: 7.2,
    moveSpeedLabelJa: '普通 (720)',
    reloadSec: 2.3,
    reloadLabelJa: '非常に遅い (2.3秒)',
    projectileSpeed: 35,
    projectileType: 'sniper',
    attackNameJa: 'ガンブレラ',
    attackDescJa: '距離が離れるほど威力が増加する超長距離スナイパー。',
    superNameJa: 'ポップアップ',
    superDescJa: '4個の手榴弾を置きながら後方へ華麗にジャンプして離脱！',
    gadgets: [
      { id: 'auto_aimer', nameJa: 'オートエイマー', descJa: '近距離の敵を押し戻して減速させる護身ショット。' },
      { id: 'homemade_recipe', nameJa: '特製レシピ', descJa: '次の攻撃が敵をホーミング追尾するようになる。' },
    ],
    starPowers: [
      { id: 'ambush', nameJa: 'アンブッシュ', descJa: 'やぶの中から撃つとダメージが最大+680増加！' },
      { id: 'snappy_sniping', nameJa: 'スナッピースナイピング', descJa: '命中時に弾薬が0.4発即座に回復する。' },
    ],
    hyperchargeNameJa: '空中舞踏',
    hyperchargeDescJa: 'より多くの爆弾を落とし、高速で跳躍＆着地ノックバック！',
    hyperSpeedPct: 26,
    hyperDmgPct: 25,
    hyperShieldPct: 5,
  },
  {
    id: 'speek',
    nameJa: 'スピーク',
    nameEn: 'SPIKE-TYPE',
    roleJa: 'ダメージディーラー',
    rarity: 'レジェンドレア',
    rarityColor: '#facc15',
    rarityOrder: 5,
    primaryColor: '#10b981',
    secondaryColor: '#ec4899',
    accentColor: '#fde047',
    unlockCostCredits: 1900,
    baseHp: 3000, // Lv1: 3000 -> Lv11: 6000
    baseDamage: 540, // Lv1: 540 -> Lv11: 1080 per spike
    pellets: 1,
    baseSuperDamage: 400, // Lv1: 400/秒 -> Lv11: 800/秒
    superPellets: 1,
    superLabelJa: '毎秒',
    spreadRad: 0,
    range: 12.8,
    rangeLabelJa: '長い (7.67マス)',
    moveSpeed: 7.2,
    moveSpeedLabelJa: '普通 (720)',
    reloadSec: 2.0,
    reloadLabelJa: '非常に遅い (2.0秒)',
    projectileSpeed: 21,
    projectileType: 'spike_orb',
    attackNameJa: 'ニードルグレネード',
    attackDescJa: '着弾すると6方向へ針が飛び散る小さなサボテンを投げる。',
    superNameJa: 'ソーンゾーン',
    superDescJa: '範囲内の敵を減速させ継続ダメージを与えるトゲ地帯。',
    gadgets: [
      { id: 'popping_pincushion', nameJa: 'ポンポンニードル', descJa: '全方向へ針の波を放って近距離の敵を蹴散らす。' },
      { id: 'life_plant', nameJa: 'ライフプラント', descJa: '大きなサボテンを設置して弾除け兼回復に使う。' },
    ],
    starPowers: [
      { id: 'fertilize', nameJa: '肥沃な大地', descJa: '自身の必殺技エリア内にいる間、毎秒大きく回復。' },
      { id: 'curveball', nameJa: 'カーブボール', descJa: '分裂する針がカーブを描いて命中しやすくなる。' },
    ],
    hyperchargeNameJa: '開花期',
    hyperchargeDescJa: 'ソーンゾーンの範囲が20%拡大し制圧力MAX！',
    hyperSpeedPct: 26,
    hyperDmgPct: 25,
    hyperShieldPct: 5,
  },
];

export const BRAWLER_MAP: Record<BrawlerId, BrawlerDefinition> = BRAWLERS.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<BrawlerId, BrawlerDefinition>,
);

export const GAME_MODES: GameModeDefinition[] = [
  {
    id: 'gem_grab',
    nameJa: 'エメラルドハント',
    mapNameJa: 'ごつごつ坑道',
    formatLabel: '3対3',
    accentColor: '#d946ef',
    bannerGradient: 'linear-gradient(135deg, #a21caf 0%, #4c1d95 100%)',
    imagePath: ASSET_PATHS.modeGemGrab,
    descriptionJa: '中央の坑道から湧き出るエメラルドを10個集めて15秒間守り抜け！',
    timerSeconds: 180,
    winConditionJa: 'エメラルド10個で15秒キープ',
  },
  {
    id: 'showdown',
    nameJa: 'バトルロイヤル',
    mapNameJa: '渇きの渓谷',
    formatLabel: 'ソロ 8人',
    accentColor: '#4ade80',
    bannerGradient: 'linear-gradient(135deg, #16a34a 0%, #14532d 100%)',
    imagePath: ASSET_PATHS.modeShowdown,
    descriptionJa: '毒ガスが迫る渓谷でパワーキューブを集め、最後の1人まで生き残れ！',
    timerSeconds: 150,
    winConditionJa: '最後の1人まで生存',
  },
  {
    id: 'brawl_ball',
    nameJa: 'ブロストライカー',
    mapNameJa: 'トリプルドリブル',
    formatLabel: '3対3',
    accentColor: '#38bdf8',
    bannerGradient: 'linear-gradient(135deg, #0284c7 0%, #1e3a8a 100%)',
    imagePath: ASSET_PATHS.modeBrawlBall,
    descriptionJa: 'ボールを運んで相手ゴールに叩き込め！先に2ゴール奪ったチームが勝利！',
    timerSeconds: 150,
    winConditionJa: '先に2ゴール先取',
  },
  {
    id: 'bounty',
    nameJa: '賞金稼ぎ',
    mapNameJa: '流れ星',
    formatLabel: '3対3',
    accentColor: '#facc15',
    bannerGradient: 'linear-gradient(135deg, #d97706 0%, #78350f 100%)',
    imagePath: ASSET_PATHS.modeBounty,
    descriptionJa: '敵を倒して星（賞金）を奪え！先に20個集めたチームが完全勝利！',
    timerSeconds: 120,
    winConditionJa: '先に星20個獲得',
  },
];

export const MODE_MAP: Record<string, GameModeDefinition> = GAME_MODES.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<string, GameModeDefinition>,
);

export const TROPHY_MILESTONES: TrophyMilestone[] = [
  { trophies: 10, reward: { type: 'coins', amount: 150, labelJa: '150 コイン' } },
  { trophies: 25, reward: { type: 'starr_drop', amount: 1, labelJa: 'スタードロップ' } },
  { trophies: 50, reward: { type: 'brawler', brawlerId: 'brudo', labelJa: 'ブルード解放' } },
  { trophies: 80, reward: { type: 'gems', amount: 25, labelJa: '25 エメラルド' } },
  { trophies: 120, reward: { type: 'coins', amount: 300, labelJa: '300 コイン' } },
  { trophies: 160, reward: { type: 'brawler', brawlerId: 'dinabom', labelJa: 'ディナボム解放' } },
  { trophies: 220, reward: { type: 'starr_drop', amount: 1, labelJa: 'スタードロップ' } },
  { trophies: 300, reward: { type: 'bling', amount: 500, labelJa: '500 ジュエルチップ' } },
  { trophies: 400, reward: { type: 'brawler', brawlerId: 'piperla', labelJa: 'パイパーラ解放' } },
  { trophies: 550, reward: { type: 'gems', amount: 60, labelJa: '60 エメラルド' } },
  { trophies: 700, reward: { type: 'brawler', brawlerId: 'speek', labelJa: 'スピーク解放' } },
];

export const PASS_TIERS: PassTier[] = Array.from({ length: 12 }, (_, idx) => {
  const tier = idx + 1;
  return {
    tier,
    xpRequired: tier * 120,
    freeReward:
      tier % 3 === 0
        ? { type: 'starr_drop', amount: 1, labelJa: 'スタードロップ' }
        : tier % 2 === 0
          ? { type: 'coins', amount: 200 + tier * 35, labelJa: `${200 + tier * 35} コイン` }
          : { type: 'power_points', amount: 100 + tier * 20, labelJa: `${100 + tier * 20} パワーP` },
    plusReward:
      tier % 4 === 0
        ? { type: 'gems', amount: 20, labelJa: '20 エメラルド' }
        : tier % 2 === 0
          ? { type: 'bling', amount: 250, labelJa: '250 チップ' }
          : { type: 'coins', amount: 450, labelJa: '450 コイン' },
  };
});

export function getBrawlerStats(id: BrawlerId, level: number) {
  const def = BRAWLER_MAP[id];
  const scale = 1 + (level - 1) * 0.1; // Official +10% per level (Lv11 = 2.0x)
  const damage = Math.round(def.baseDamage * scale);
  const superDamage = Math.round(def.baseSuperDamage * scale);
  return {
    hp: Math.round(def.baseHp * scale),
    damage,
    totalBurstDamage: damage * def.pellets,
    superDamage,
    totalSuperDamage: superDamage * def.superPellets,
    minSniperDamage: def.id === 'piperla' ? Math.round(360 * scale) : damage,
  };
}

export function getUpgradeCost(level: number): { coins: number; powerPoints: number } {
  return OFFICIAL_UPGRADE_TABLE[level] ?? { coins: 0, powerPoints: 0 };
}

export function getMasteryTitle(points: number): { tierJa: string; color: string; nextPoints: number } {
  if (points >= 2480) return { tierJa: 'ゴールド III', color: '#facc15', nextPoints: 2480 };
  if (points >= 1680) return { tierJa: 'ゴールド II', color: '#facc15', nextPoints: 2480 };
  if (points >= 1030) return { tierJa: 'ゴールド I', color: '#f59e0b', nextPoints: 1680 };
  if (points >= 580) return { tierJa: 'シルバー III', color: '#e2e8f0', nextPoints: 1030 };
  if (points >= 330) return { tierJa: 'シルバー II', color: '#cbd5e1', nextPoints: 580 };
  if (points >= 150) return { tierJa: 'シルバー I', color: '#94a3b8', nextPoints: 330 };
  if (points >= 70) return { tierJa: 'ブロンズ III', color: '#fb923c', nextPoints: 150 };
  if (points >= 30) return { tierJa: 'ブロンズ II', color: '#ea580c', nextPoints: 70 };
  return { tierJa: 'ブロンズ I', color: '#c2410c', nextPoints: 30 };
}

export function getRankFromTrophies(trophies: number): { rank: number; nextThreshold: number; prevThreshold: number } {
  const thresholds = [0, 10, 25, 45, 70, 100, 140, 185, 240, 300, 380, 480, 600, 750, 900, 1000];
  let rank = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (trophies >= thresholds[i]) rank = i + 1;
    else {
      return { rank, prevThreshold: thresholds[i - 1], nextThreshold: thresholds[i] };
    }
  }
  return { rank: thresholds.length, prevThreshold: 1000, nextThreshold: 1200 };
}

export function getTotalTrophies(profile: PlayerProfile): number {
  return Object.values(profile.brawlers).reduce((sum, b) => sum + b.trophies, 0);
}

export const INITIAL_QUESTS: QuestItem[] = [
  {
    id: 'q_win_gem',
    titleJa: 'エメラルドハントで2回勝利',
    modeId: 'gem_grab',
    target: 2,
    progress: 0,
    xpReward: 250,
    claimed: false,
    kind: 'win',
  },
  {
    id: 'q_kills_any',
    titleJa: '敵ファイターを8回倒す',
    target: 8,
    progress: 0,
    xpReward: 200,
    claimed: false,
    kind: 'kills',
  },
  {
    id: 'q_play_showdown',
    titleJa: 'バトルロイヤルを2回プレイ',
    modeId: 'showdown',
    target: 2,
    progress: 0,
    xpReward: 180,
    claimed: false,
    kind: 'play',
  },
  {
    id: 'q_damage_all',
    titleJa: '合計30,000ダメージを与える',
    target: 30000,
    progress: 0,
    xpReward: 300,
    claimed: false,
    kind: 'damage',
  },
  {
    id: 'q_win_ball',
    titleJa: 'ブロストライカーで1回勝利',
    modeId: 'brawl_ball',
    target: 1,
    progress: 0,
    xpReward: 220,
    claimed: false,
    kind: 'win',
  },
];

export function createInitialProfile(): PlayerProfile {
  return {
    playerName: 'ブロウラー01',
    avatarId: 'rikot',
    coins: 2400,
    gems: 120,
    bling: 1500,
    powerPoints: 1250,
    passXp: 140,
    passPlusUnlocked: false,
    selectedBrawlerId: 'rikot',
    selectedModeId: 'gem_grab',
    brawlers: {
      rikot: {
        unlocked: true,
        level: 7,
        trophies: 120,
        highestTrophies: 120,
        powerPoints: 0,
        masteryPoints: 190,
        ownedGadgets: ['fast_forward'],
        equippedGadget: 'fast_forward',
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
      kolton: {
        unlocked: true,
        level: 4,
        trophies: 45,
        highestTrophies: 45,
        powerPoints: 0,
        masteryPoints: 65,
        ownedGadgets: [],
        equippedGadget: null,
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
      brudo: {
        unlocked: false,
        level: 1,
        trophies: 0,
        highestTrophies: 0,
        powerPoints: 0,
        masteryPoints: 0,
        ownedGadgets: [],
        equippedGadget: null,
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
      dinabom: {
        unlocked: false,
        level: 1,
        trophies: 0,
        highestTrophies: 0,
        powerPoints: 0,
        masteryPoints: 0,
        ownedGadgets: [],
        equippedGadget: null,
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
      piperla: {
        unlocked: false,
        level: 1,
        trophies: 0,
        highestTrophies: 0,
        powerPoints: 0,
        masteryPoints: 0,
        ownedGadgets: [],
        equippedGadget: null,
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
      speek: {
        unlocked: false,
        level: 1,
        trophies: 0,
        highestTrophies: 0,
        powerPoints: 0,
        masteryPoints: 0,
        ownedGadgets: [],
        equippedGadget: null,
        ownedStarPowers: [],
        equippedStarPower: null,
        ownedGears: [],
        equippedGears: [],
        hyperchargeOwned: false,
      },
    },
    claimedTrophyMilestones: [10],
    claimedPassFree: [],
    claimedPassPlus: [],
    dailyGiftClaimedDate: '',
    soundEnabled: true,
    autoAimAssist: true,
    fixedJoystick: false,
    quests: INITIAL_QUESTS.map((q) => ({ ...q })),
    matchHistory: [],
    totalWins: 8,
    totalKills: 24,
    totalMatches: 11,
    clubName: 'スター・アリーナJP',
  };
}
