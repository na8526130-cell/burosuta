export type GameModeId = 'gem_grab' | 'showdown' | 'brawl_ball' | 'bounty';

export type BrawlerId = 'rikot' | 'kolton' | 'brudo' | 'piperla' | 'dinabom' | 'speek';

export type BrawlerRarity = '初期ファイター' | 'レア' | 'スーパーレア' | 'ハイパーレア' | 'レジェンドレア';

export type ModalType =
  | null
  | 'brawlers'
  | 'shop'
  | 'events'
  | 'pass'
  | 'trophy_road'
  | 'quests'
  | 'profile'
  | 'club'
  | 'settings'
  | 'inbox';

export type GearId = 'damage' | 'shield' | 'speed' | 'health';

export interface AbilityOption {
  id: string;
  nameJa: string;
  descJa: string;
}

export interface BrawlerDefinition {
  id: BrawlerId;
  nameJa: string;
  nameEn: string;
  roleJa: string;
  rarity: BrawlerRarity;
  rarityColor: string;
  rarityOrder: number;
  unlockCostCredits: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  baseHp: number;
  baseDamage: number;
  pellets: number;
  baseSuperDamage: number;
  superPellets: number;
  superLabelJa: string;
  spreadRad: number;
  range: number;
  rangeLabelJa: string;
  moveSpeed: number;
  moveSpeedLabelJa: string;
  reloadSec: number;
  reloadLabelJa: string;
  projectileSpeed: number;
  projectileType: 'shell' | 'bullet' | 'sniper' | 'lob' | 'spike_orb';
  attackNameJa: string;
  attackDescJa: string;
  superNameJa: string;
  superDescJa: string;
  gadgets: [AbilityOption, AbilityOption];
  starPowers: [AbilityOption, AbilityOption];
  hyperchargeNameJa: string;
  hyperchargeDescJa: string;
  hyperSpeedPct: number;
  hyperDmgPct: number;
  hyperShieldPct: number;
}

export interface BrawlerProgress {
  unlocked: boolean;
  level: number;
  trophies: number;
  highestTrophies: number;
  powerPoints: number;
  masteryPoints: number;
  ownedGadgets: string[];
  equippedGadget: string | null;
  ownedStarPowers: string[];
  equippedStarPower: string | null;
  ownedGears: GearId[];
  equippedGears: GearId[];
  hyperchargeOwned: boolean;
}

export interface GameModeDefinition {
  id: GameModeId;
  nameJa: string;
  mapNameJa: string;
  formatLabel: string;
  accentColor: string;
  bannerGradient: string;
  imagePath: string;
  descriptionJa: string;
  timerSeconds: number;
  winConditionJa: string;
}

export interface RewardItem {
  type: 'coins' | 'gems' | 'bling' | 'power_points' | 'starr_drop' | 'brawler';
  amount?: number;
  brawlerId?: BrawlerId;
  labelJa: string;
}

export interface TrophyMilestone {
  trophies: number;
  reward: RewardItem;
}

export interface PassTier {
  tier: number;
  xpRequired: number;
  freeReward: RewardItem;
  plusReward: RewardItem;
}

export interface QuestItem {
  id: string;
  titleJa: string;
  modeId?: GameModeId;
  target: number;
  progress: number;
  xpReward: number;
  claimed: boolean;
  kind: 'win' | 'kills' | 'damage' | 'play';
}

export interface MatchRecord {
  id: string;
  modeId: GameModeId;
  brawlerId: BrawlerId;
  victory: boolean;
  placement?: number;
  kills: number;
  damage: number;
  trophyDelta: number;
  timestamp: number;
}

export interface PlayerProfile {
  playerName: string;
  avatarId: BrawlerId;
  coins: number;
  gems: number;
  bling: number;
  powerPoints: number;
  passXp: number;
  passPlusUnlocked: boolean;
  selectedBrawlerId: BrawlerId;
  selectedModeId: GameModeId;
  brawlers: Record<BrawlerId, BrawlerProgress>;
  claimedTrophyMilestones: number[];
  claimedPassFree: number[];
  claimedPassPlus: number[];
  dailyGiftClaimedDate: string;
  soundEnabled: boolean;
  autoAimAssist: boolean;
  fixedJoystick: boolean;
  quests: QuestItem[];
  matchHistory: MatchRecord[];
  totalWins: number;
  totalKills: number;
  totalMatches: number;
  clubName: string;
}

export interface MatchResult {
  modeId: GameModeId;
  brawlerId: BrawlerId;
  victory: boolean;
  draw?: boolean;
  placement?: number;
  playerScore: number;
  enemyScore: number;
  kills: number;
  deaths: number;
  damageDealt: number;
  trophyDelta: number;
  coinsEarned: number;
  xpEarned: number;
  isStarPlayer: boolean;
}

export type StarrDropRarity = 'レア' | 'スーパーレア' | 'ハイパーレア' | 'ウルトラレア' | 'レジェンドレア';

export interface StarrDropReveal {
  rarity: StarrDropRarity;
  color: string;
  reward: RewardItem;
}

export interface FloatingDamageText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
}

export interface BattleHudSnapshot {
  modeId: GameModeId;
  timeRemaining: number;
  blueScore: number;
  redScore: number;
  aliveCount: number;
  countdownSeconds: number;
  countdownTeam: 'blue' | 'red' | null;
  playerHp: number;
  playerMaxHp: number;
  playerAmmo: number;
  maxAmmo: number;
  superCharge: number; // 0..1
  hyperCharge: number; // 0..1
  hyperActiveRemaining: number;
  gadgetCharges: number;
  gadgetCooldown: number;
  playerGems: number;
  playerCubes: number;
  hasBall: boolean;
  respawnTimer: number;
  kills: number;
  bannerText: string | null;
  bannerColor: string;
  inBush: boolean;
  killFeed: { id: number; text: string; color: string }[];
  damageTexts: FloatingDamageText[];
}
