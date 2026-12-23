import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Lock, Shield, Sparkles, Star, Zap } from 'lucide-react';
import { audio } from '../game/audio';
import {
  ABILITY_COSTS,
  BRAWLERS,
  BRAWLER_MAP,
  GEAR_CATALOG,
  getBrawlerStats,
  getMasteryTitle,
  getRankFromTrophies,
  getUpgradeCost,
} from '../game/data';
import { LobbyStage3D } from '../game/LobbyStage3D';
import { BrawlerId, GearId, PlayerProfile } from '../game/types';
import {
  BrawlerPortrait,
  CoinIcon,
  GemIcon,
  PowerPointIcon,
  TrophyIcon,
} from './BrawlerPortrait';

interface BrawlerScreenProps {
  profile: PlayerProfile;
  onClose: () => void;
  onSelectBrawler: (id: BrawlerId) => void;
  onUnlockBrawler: (id: BrawlerId, gemCost: number) => void;
  onUpgradeBrawler: (id: BrawlerId) => void;
  onBuyOrEquipGadget: (brawlerId: BrawlerId, gadgetId: string) => void;
  onBuyOrEquipStarPower: (brawlerId: BrawlerId, spId: string) => void;
  onBuyOrEquipGear: (brawlerId: BrawlerId, gearId: GearId, slotIndex: 0 | 1) => void;
  onBuyHypercharge: (brawlerId: BrawlerId) => void;
}

type SortKey = 'rarity' | 'trophies' | 'power';
type SlotFocus = null | 'gadget' | 'gear0' | 'star_power' | 'gear1' | 'hypercharge';

export const BrawlerScreen: React.FC<BrawlerScreenProps> = ({
  profile,
  onClose,
  onSelectBrawler,
  onUnlockBrawler,
  onUpgradeBrawler,
  onBuyOrEquipGadget,
  onBuyOrEquipStarPower,
  onBuyOrEquipGear,
  onBuyHypercharge,
}) => {
  const [view, setView] = useState<'roster' | 'detail'>('roster');
  const [sortBy, setSortBy] = useState<SortKey>('rarity');
  const [inspectId, setInspectId] = useState<BrawlerId>(profile.selectedBrawlerId);
  const [previewLevel, setPreviewLevel] = useState<number | null>(null);
  const [slotFocus, setSlotFocus] = useState<SlotFocus>(null);
  const [celebrateTick, setCelebrateTick] = useState(0);

  const sortedBrawlers = useMemo(() => {
    const arr = [...BRAWLERS];
    if (sortBy === 'rarity') {
      arr.sort((a, b) => a.rarityOrder - b.rarityOrder);
    } else if (sortBy === 'trophies') {
      arr.sort((a, b) => profile.brawlers[b.id].trophies - profile.brawlers[a.id].trophies);
    } else {
      arr.sort((a, b) => profile.brawlers[b.id].level - profile.brawlers[a.id].level);
    }
    return arr;
  }, [sortBy, profile.brawlers]);

  const ownedCount = BRAWLERS.filter((b) => profile.brawlers[b.id].unlocked).length;

  const inspectDef = BRAWLER_MAP[inspectId];
  const inspectProg = profile.brawlers[inspectId];
  const displayLevel = previewLevel ?? inspectProg.level;
  const stats = getBrawlerStats(inspectId, displayLevel);
  const { rank, prevThreshold, nextThreshold } = getRankFromTrophies(inspectProg.trophies);
  const trophyPct = Math.max(0, Math.min(100, ((inspectProg.trophies - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100));
  const mastery = getMasteryTitle(inspectProg.masteryPoints ?? 0);
  const upgradeCost = getUpgradeCost(inspectProg.level);
  const canUpgrade =
    inspectProg.unlocked &&
    inspectProg.level < 11 &&
    profile.coins >= upgradeCost.coins &&
    profile.powerPoints >= upgradeCost.powerPoints;
  const unlockGemCost = Math.max(25, Math.round(inspectDef.unlockCostCredits / 20));

  const openDetail = (id: BrawlerId) => {
    audio.click();
    setInspectId(id);
    setPreviewLevel(null);
    setSlotFocus(null);
    setView('detail');
  };

  // ================= ROSTER VIEW =================
  if (view === 'roster') {
    return (
      <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-gradient-to-b from-[#1746b8] via-[#102c78] to-[#0a1640]">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 border-b-[4px] border-[#180c2e] bg-gradient-to-r from-[#0ea5e9] via-[#2563eb] to-[#4338ca] px-4 py-3 shadow-[0_4px_0_#070416]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                audio.click();
                onClose();
              }}
              className="brawl-btn brawl-btn-slate flex h-11 w-11 items-center justify-center rounded-xl text-white"
              aria-label="戻る"
            >
              <ArrowLeft className="w-6 h-6 stroke-[3]" />
            </button>
            <div>
              <div className="font-brawl-jp text-2xl font-black text-white text-stroke-md leading-none">
                キャラクター
              </div>
              <div className="text-xs font-black text-yellow-300 mt-0.5 tabular-nums">
                所持数 {ownedCount} / {BRAWLERS.length}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sort buttons */}
            <div className="hidden sm:flex items-center gap-1 rounded-xl bg-[#180c2e]/75 p-1 border-2 border-[#180c2e]">
              {([
                ['rarity', 'レア度順'],
                ['trophies', 'トロフィー順'],
                ['power', 'パワー順'],
              ] as [SortKey, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    audio.click();
                    setSortBy(key);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-black whitespace-nowrap cursor-pointer transition-colors ${
                    sortBy === key ? 'bg-yellow-400 text-[#180c2e]' : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#0d1436]/90 border-[2.5px] border-[#180c2e] px-2.5 py-1">
              <PowerPointIcon className="w-5 h-5" />
              <span className="font-brawl text-sm text-fuchsia-200 tabular-nums">{profile.powerPoints}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-[#0d1436]/90 border-[2.5px] border-[#180c2e] px-2.5 py-1">
              <CoinIcon className="w-5 h-5" />
              <span className="font-brawl text-sm text-yellow-200 tabular-nums">{profile.coins}</span>
            </div>
          </div>
        </header>

        {/* Cards grid */}
        <div className="brawl-scroll flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {sortedBrawlers.map((b) => {
              const prog = profile.brawlers[b.id];
              const isSelected = profile.selectedBrawlerId === b.id;
              const { rank: r, prevThreshold: pT, nextThreshold: nT } = getRankFromTrophies(prog.trophies);
              const pct = Math.max(0, Math.min(100, ((prog.trophies - pT) / Math.max(1, nT - pT)) * 100));
              const nextCost = getUpgradeCost(prog.level);
              const upgradeReady =
                prog.unlocked &&
                prog.level < 11 &&
                profile.coins >= nextCost.coins &&
                profile.powerPoints >= nextCost.powerPoints;

              return (
                <button
                  key={b.id}
                  onClick={() => openDetail(b.id)}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border-[4px] text-left transition-transform cursor-pointer ${
                    isSelected
                      ? 'border-yellow-300 shadow-[0_6px_0_#7a3b00] scale-[1.02]'
                      : 'border-[#180c2e] shadow-[0_6px_0_#070416] hover:scale-[1.03]'
                  }`}
                  style={{
                    background: prog.unlocked
                      ? `linear-gradient(180deg, ${b.rarityColor} 0%, ${b.primaryColor} 78%, #180c2e 100%)`
                      : '#141a33',
                  }}
                >
                  {/* Top Rank + Trophy Strip */}
                  <div className="flex items-center justify-between bg-[#180c2e]/85 px-2 py-1">
                    <div className="flex items-center gap-1">
                      <span className="rounded bg-amber-500 px-1 text-[10px] font-black text-[#180c2e]">
                        R{r}
                      </span>
                      <span className="flex items-center gap-0.5 font-brawl text-xs text-yellow-300 tabular-nums">
                        <TrophyIcon className="w-3 h-3" />
                        {prog.trophies}
                      </span>
                    </div>
                    <span className="rounded bg-[#2a1f4c] px-1.5 py-0.5 text-[10px] font-black text-fuchsia-200 tabular-nums">
                      Lv.{prog.level}
                    </span>
                  </div>

                  {/* Trophy fill hairline */}
                  <div className="h-1.5 w-full bg-[#090d24]">
                    <div className="h-full bg-gradient-to-r from-[#ff9d00] to-[#ffe047]" style={{ width: `${pct}%` }} />
                  </div>

                  {/* Portrait */}
                  <div className="relative flex flex-1 flex-col items-center justify-center p-3">
                    <BrawlerPortrait
                      id={b.id}
                      className={`w-24 h-24 sm:w-28 sm:h-28 transition-transform group-hover:scale-105 ${!prog.unlocked ? 'grayscale opacity-55' : ''}`}
                    />
                    {!prog.unlocked && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="rounded-full bg-[#180c2e]/90 p-2.5 border-2 border-yellow-300">
                          <Lock className="w-6 h-6 text-yellow-300" />
                        </div>
                      </div>
                    )}
                    {isSelected && (
                      <span className="absolute top-2 right-2 rounded-md bg-yellow-400 border-2 border-[#180c2e] px-1.5 py-0.5 text-[9px] font-black text-[#180c2e]">
                        選択中
                      </span>
                    )}
                    {upgradeReady && (
                      <span className="absolute top-2 left-2 rounded-md bg-emerald-400 border-2 border-[#180c2e] px-1.5 py-0.5 text-[9px] font-black text-[#180c2e]">
                        強化可
                      </span>
                    )}
                  </div>

                  {/* Name & 5 equipment mini-dots */}
                  <div className="bg-[#180c2e]/92 px-2.5 py-2 text-center">
                    <div className="font-brawl-jp text-base font-black text-white text-stroke-sm leading-tight truncate">
                      {b.nameJa}
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <span className={`h-2.5 w-2.5 rounded-full border border-black ${prog.equippedGadget ? 'bg-emerald-400' : 'bg-slate-600'}`} title="ガジェット" />
                      <span className={`h-2.5 w-2.5 rounded-full border border-black ${prog.equippedGears[0] ? 'bg-sky-400' : 'bg-slate-600'}`} title="ギア1" />
                      <span className={`h-2.5 w-2.5 rounded-full border border-black ${prog.equippedStarPower ? 'bg-yellow-400' : 'bg-slate-600'}`} title="スターパワー" />
                      <span className={`h-2.5 w-2.5 rounded-full border border-black ${prog.equippedGears[1] ? 'bg-sky-400' : 'bg-slate-600'}`} title="ギア2" />
                      <span className={`h-2.5 w-2.5 rounded-full border border-black ${prog.hyperchargeOwned ? 'bg-fuchsia-400' : 'bg-slate-600'}`} title="ハイパーチャージ" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ================= DETAIL VIEW (Authentic Full-Screen 3D Brawler Showcase) =================
  const gear0 = inspectProg.equippedGears[0];
  const gear1 = inspectProg.equippedGears[1];

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 48%, ${inspectDef.rarityColor} 0%, ${inspectDef.primaryColor} 42%, #131c4c 88%, #090d24 100%)`,
      }}
    >
      {/* Sunburst stripes overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage: 'repeating-conic-gradient(from 0deg, #fff 0deg 12deg, transparent 12deg 24deg)',
        }}
      />

      {/* Top Header */}
      <header className="relative z-30 flex items-center justify-between gap-2 px-4 pt-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              audio.click();
              setSlotFocus(null);
              setView('roster');
            }}
            className="brawl-btn brawl-btn-slate flex h-11 w-11 items-center justify-center rounded-xl text-white"
            aria-label="一覧へ戻る"
          >
            <ArrowLeft className="w-6 h-6 stroke-[3]" />
          </button>

          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-2">
              <span
                className="skew-brawl rounded-md border-2 border-[#180c2e] px-2 py-0.5 text-[11px] font-black text-[#180c2e]"
                style={{ background: inspectDef.rarityColor }}
              >
                <span className="unskew-brawl inline-block">{inspectDef.rarity}</span>
              </span>
              <span className="text-xs font-black text-white text-stroke-sm">{inspectDef.roleJa}</span>
            </div>
            <h2 className="font-brawl-jp text-2xl sm:text-3xl font-black text-white text-stroke-lg leading-tight">
              {inspectDef.nameJa}
            </h2>
          </div>
        </div>

        {/* Currencies */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-[#0d1436]/90 border-[2.5px] border-[#180c2e] px-2.5 py-1">
            <PowerPointIcon className="w-5 h-5" />
            <span className="font-brawl text-sm text-fuchsia-200 tabular-nums">{profile.powerPoints}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-[#0d1436]/90 border-[2.5px] border-[#180c2e] px-2.5 py-1">
            <CoinIcon className="w-5 h-5" />
            <span className="font-brawl text-sm text-yellow-200 tabular-nums">{profile.coins}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-[#0d1436]/90 border-[2.5px] border-[#180c2e] px-2.5 py-1">
            <GemIcon className="w-5 h-5" />
            <span className="font-brawl text-sm text-cyan-200 tabular-nums">{profile.gems}</span>
          </div>
        </div>
      </header>

      {/* Main 3-Zone Official Layout */}
      <div className="relative z-20 flex flex-1 flex-col lg:flex-row items-stretch justify-between gap-3 px-4 py-2 overflow-hidden">
        {/* LEFT COLUMN: Trophy Rank, Mastery, Official Exact Stats Table */}
        <div className="flex w-full lg:w-80 flex-col gap-2.5 justify-center z-20">
          {/* Rank & Mastery strip */}
          <div className="flex items-center gap-2 rounded-2xl border-[3.5px] border-[#180c2e] bg-[#0e163d]/90 p-2.5 shadow-[0_4px_0_#070416]">
            <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-[#180c2e] bg-gradient-to-b from-amber-400 to-orange-600">
              <span className="text-[8px] font-black text-[#180c2e] leading-none">RANK</span>
              <span className="font-brawl text-xl text-white text-stroke-sm leading-none">{rank}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="flex items-center gap-1 text-yellow-300 tabular-nums">
                  <TrophyIcon className="w-4 h-4" />
                  {inspectProg.trophies} / {nextThreshold}
                </span>
                <span className="text-[11px]" style={{ color: mastery.color }}>
                  熟練度 {mastery.tierJa}
                </span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-[#090d24] border border-[#180c2e] overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#ff9d00] to-[#ffe047]" style={{ width: `${trophyPct}%` }} />
              </div>
            </div>
          </div>

          {/* Exact Official Stats Panel with Level 1-11 Inspector */}
          <div className="rounded-2xl border-[3.5px] border-[#180c2e] bg-[#0e163d]/92 p-3 shadow-[0_5px_0_#070416] space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
              <span className="font-brawl-jp text-sm font-black text-yellow-300">
                公式ステータス（パワー {displayLevel}）
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    audio.click();
                    setPreviewLevel(Math.max(1, displayLevel - 1));
                  }}
                  className="rounded bg-[#1e2d6b] p-0.5 text-white hover:bg-[#2b4094] cursor-pointer"
                  aria-label="レベルダウン確認"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-brawl text-sm text-white w-6 text-center tabular-nums">{displayLevel}</span>
                <button
                  onClick={() => {
                    audio.click();
                    setPreviewLevel(Math.min(11, displayLevel + 1));
                  }}
                  className="rounded bg-[#1e2d6b] p-0.5 text-white hover:bg-[#2b4094] cursor-pointer"
                  aria-label="レベルアップ確認"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-2">
                <div className="text-[10px] font-black text-emerald-300">HP</div>
                <div className="font-brawl text-lg text-white tabular-nums leading-tight">{stats.hp}</div>
              </div>
              <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-2">
                <div className="text-[10px] font-black text-rose-300">通常攻撃</div>
                <div className="font-brawl text-base text-white tabular-nums leading-tight">
                  {inspectDef.id === 'piperla'
                    ? `${stats.damage}`
                    : inspectDef.pellets > 1
                      ? `${stats.damage}×${inspectDef.pellets}`
                      : `${stats.damage}`}
                </div>
                <div className="text-[9px] font-bold text-rose-200 tabular-nums">
                  {inspectDef.id === 'piperla' ? `近:${stats.minSniperDamage}` : `計${stats.totalBurstDamage}`}
                </div>
              </div>
              <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-2">
                <div className="text-[10px] font-black text-yellow-300">必殺技</div>
                <div className="font-brawl text-base text-white tabular-nums leading-tight">
                  {inspectDef.superPellets > 1 ? `${stats.superDamage}×${inspectDef.superPellets}` : `${stats.superDamage}`}
                </div>
                <div className="text-[9px] font-bold text-yellow-200 tabular-nums">
                  {inspectDef.superPellets > 1 ? `計${stats.totalSuperDamage}` : inspectDef.superLabelJa}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px] font-bold text-sky-100">
              <div className="flex justify-between">
                <span className="text-sky-300">移動速度</span>
                <span className="tabular-nums">{inspectDef.moveSpeedLabelJa}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-300">リロード速度</span>
                <span className="tabular-nums">{inspectDef.reloadLabelJa}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-300">射程</span>
                <span>{inspectDef.rangeLabelJa}</span>
              </div>
            </div>

            <div className="space-y-1 border-t border-white/15 pt-2 text-[11px]">
              <div>
                <span className="font-black text-rose-300">通常：{inspectDef.attackNameJa} — </span>
                <span className="text-white/90 font-bold">{inspectDef.attackDescJa}</span>
              </div>
              <div>
                <span className="font-black text-yellow-300">必殺：{inspectDef.superNameJa} — </span>
                <span className="text-white/90 font-bold">{inspectDef.superDescJa}</span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER STAGE: Live 3D Brawler Showcase */}
        <div className="relative flex-1 min-h-[220px] flex items-center justify-center">
          <LobbyStage3D brawlerId={inspectId} celebrateTrigger={celebrateTick} onClickStage={() => audio.click()} />
          <div className="pointer-events-none absolute bottom-1 rounded-lg bg-[#180c2e]/70 px-3 py-0.5 text-[10px] font-black text-white/90">
            ドラッグで360度回転・タップでジャンプ
          </div>
        </div>

        {/* RIGHT COLUMN: Official Iconic 5 Circular Loadout Slots (Gadget / Gear1 / StarPower / Gear2 / Hypercharge) */}
        <div className="flex w-full lg:w-80 flex-col items-end justify-center gap-2.5 z-20">
          <div className="flex flex-wrap lg:flex-col items-end gap-2.5">
            {([
              {
                key: 'gadget' as SlotFocus,
                label: 'ガジェット',
                unlockLv: 7,
                active: inspectProg.ownedGadgets.length > 0,
                color: 'from-[#74ff52] to-[#16a34a]',
                sub: inspectProg.equippedGadget
                  ? inspectDef.gadgets.find((g) => g.id === inspectProg.equippedGadget)?.nameJa ?? '装備中'
                  : inspectProg.level >= 7 ? '未購入' : 'Lv.7解放',
                icon: <Zap className="w-6 h-6 text-white" />,
              },
              {
                key: 'gear0' as SlotFocus,
                label: 'ギア 1',
                unlockLv: 8,
                active: Boolean(gear0),
                color: 'from-[#38bdf8] to-[#1d4ed8]',
                sub: gear0 ? GEAR_CATALOG.find((g) => g.id === gear0)?.nameJa : inspectProg.level >= 8 ? '空きスロット' : 'Lv.8解放',
                icon: <Shield className="w-6 h-6 text-white" />,
              },
              {
                key: 'star_power' as SlotFocus,
                label: 'スターパワー',
                unlockLv: 9,
                active: inspectProg.ownedStarPowers.length > 0,
                color: 'from-[#fde047] to-[#d97706]',
                sub: inspectProg.equippedStarPower
                  ? inspectDef.starPowers.find((s) => s.id === inspectProg.equippedStarPower)?.nameJa ?? '装備中'
                  : inspectProg.level >= 9 ? '未購入' : 'Lv.9解放',
                icon: <Star className="w-6 h-6 text-white fill-white" />,
              },
              {
                key: 'gear1' as SlotFocus,
                label: 'ギア 2',
                unlockLv: 10,
                active: Boolean(gear1),
                color: 'from-[#38bdf8] to-[#1d4ed8]',
                sub: gear1 ? GEAR_CATALOG.find((g) => g.id === gear1)?.nameJa : inspectProg.level >= 10 ? '空きスロット' : 'Lv.10解放',
                icon: <Shield className="w-6 h-6 text-white" />,
              },
              {
                key: 'hypercharge' as SlotFocus,
                label: 'ハイパーチャージ',
                unlockLv: 11,
                active: inspectProg.hyperchargeOwned,
                color: 'from-[#f0abfc] via-[#a855f7] to-[#6b21a8]',
                sub: inspectProg.hyperchargeOwned ? inspectDef.hyperchargeNameJa : inspectProg.level >= 11 ? '5,000コイン' : 'Lv.11解放',
                icon: <Sparkles className="w-6 h-6 text-yellow-200" />,
              },
            ]).map((slot) => {
              const unlocked = inspectProg.level >= slot.unlockLv;
              const selected = slotFocus === slot.key;
              return (
                <button
                  key={slot.key}
                  onClick={() => {
                    audio.click();
                    setSlotFocus(selected ? null : slot.key);
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border-[3.5px] px-3 py-1.5 transition-transform cursor-pointer ${
                    selected
                      ? 'border-yellow-300 bg-[#180c2e]/95 scale-[1.03]'
                      : 'border-[#180c2e] bg-[#0e163d]/88 hover:scale-[1.02]'
                  } shadow-[0_4px_0_#070416]`}
                >
                  <div className="text-right leading-tight">
                    <div className="text-[11px] font-black text-white">{slot.label}</div>
                    <div className={`text-[10px] font-black ${unlocked ? 'text-yellow-300' : 'text-slate-400'}`}>
                      {slot.sub}
                    </div>
                  </div>
                  <div
                    className={`relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#180c2e] ${
                      unlocked ? `bg-gradient-to-b ${slot.color}` : 'bg-slate-700'
                    }`}
                  >
                    {unlocked ? slot.icon : <Lock className="w-5 h-5 text-slate-300" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Slot Buy / Equip Popover */}
          {slotFocus && (
            <div className="w-full rounded-2xl border-[3.5px] border-yellow-300 bg-[#0b1335]/95 p-3 shadow-[0_6px_0_#070416] animate-pop-in">
              {slotFocus === 'gadget' && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-emerald-300">ガジェット（Lv.7解放 · 1,000コイン）</div>
                  {inspectDef.gadgets.map((g) => {
                    const owned = inspectProg.ownedGadgets.includes(g.id);
                    const equipped = inspectProg.equippedGadget === g.id;
                    return (
                      <button
                        key={g.id}
                        disabled={inspectProg.level < 7 || (!owned && profile.coins < ABILITY_COSTS.gadget)}
                        onClick={() => onBuyOrEquipGadget(inspectId, g.id)}
                        className={`w-full rounded-xl border-2 border-[#180c2e] p-2 text-left cursor-pointer ${
                          equipped ? 'bg-emerald-700' : 'bg-[#172357] hover:bg-[#1f3075]'
                        } disabled:opacity-55`}
                      >
                        <div className="flex justify-between text-xs font-black text-white">
                          <span>{g.nameJa}</span>
                          <span className="text-yellow-300 flex items-center gap-0.5">
                            {equipped ? <><Check className="w-3.5 h-3.5" />装備中</> : owned ? '装備する' : <><CoinIcon className="w-3.5 h-3.5" />1,000</>}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-sky-100 mt-0.5">{g.descJa}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {slotFocus === 'star_power' && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-yellow-300">スターパワー（Lv.9解放 · 2,000コイン）</div>
                  {inspectDef.starPowers.map((s) => {
                    const owned = inspectProg.ownedStarPowers.includes(s.id);
                    const equipped = inspectProg.equippedStarPower === s.id;
                    return (
                      <button
                        key={s.id}
                        disabled={inspectProg.level < 9 || (!owned && profile.coins < ABILITY_COSTS.starPower)}
                        onClick={() => onBuyOrEquipStarPower(inspectId, s.id)}
                        className={`w-full rounded-xl border-2 border-[#180c2e] p-2 text-left cursor-pointer ${
                          equipped ? 'bg-amber-600' : 'bg-[#172357] hover:bg-[#1f3075]'
                        } disabled:opacity-55`}
                      >
                        <div className="flex justify-between text-xs font-black text-white">
                          <span>{s.nameJa}</span>
                          <span className="text-yellow-200 flex items-center gap-0.5">
                            {equipped ? <><Check className="w-3.5 h-3.5" />装備中</> : owned ? '装備する' : <><CoinIcon className="w-3.5 h-3.5" />2,000</>}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-sky-100 mt-0.5">{s.descJa}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {(slotFocus === 'gear0' || slotFocus === 'gear1') && (
                <div className="space-y-1.5">
                  <div className="text-xs font-black text-sky-300">
                    ギア {slotFocus === 'gear0' ? '1（Lv.8解放）' : '2（Lv.10解放）'} · 1,000コイン
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GEAR_CATALOG.map((g) => {
                      const idx: 0 | 1 = slotFocus === 'gear0' ? 0 : 1;
                      const reqLv = idx === 0 ? 8 : 10;
                      const owned = inspectProg.ownedGears.includes(g.id);
                      const equippedHere = inspectProg.equippedGears[idx] === g.id;
                      return (
                        <button
                          key={g.id}
                          disabled={inspectProg.level < reqLv || (!owned && profile.coins < g.costCoins)}
                          onClick={() => onBuyOrEquipGear(inspectId, g.id, idx)}
                          className={`rounded-xl border-2 border-[#180c2e] p-2 text-left cursor-pointer ${
                            equippedHere ? 'bg-sky-700' : 'bg-[#172357] hover:bg-[#1f3075]'
                          } disabled:opacity-55`}
                        >
                          <div className="text-xs font-black" style={{ color: g.color }}>{g.nameJa}</div>
                          <div className="text-[9px] font-bold text-white/90 leading-tight mt-0.5">{g.descJa}</div>
                          <div className="text-[9px] font-black text-yellow-300 mt-1">
                            {equippedHere ? '装備中' : owned ? '装着' : '1,000コイン'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {slotFocus === 'hypercharge' && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-fuchsia-300">
                    ハイパーチャージ：{inspectDef.hyperchargeNameJa}（Lv.11解放）
                  </div>
                  <div className="text-[11px] font-bold text-white/90">{inspectDef.hyperchargeDescJa}</div>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-black">
                    <div className="rounded bg-[#18255e] py-1 text-emerald-300">速度 +{inspectDef.hyperSpeedPct}%</div>
                    <div className="rounded bg-[#18255e] py-1 text-rose-300">攻撃 +{inspectDef.hyperDmgPct}%</div>
                    <div className="rounded bg-[#18255e] py-1 text-sky-300">防御 +{inspectDef.hyperShieldPct}%</div>
                  </div>
                  <button
                    disabled={inspectProg.level < 11 || inspectProg.hyperchargeOwned || profile.coins < ABILITY_COSTS.hypercharge}
                    onClick={() => {
                      onBuyHypercharge(inspectId);
                      setCelebrateTick((c) => c + 1);
                    }}
                    className={`brawl-btn w-full rounded-xl py-2 text-xs font-black text-white flex items-center justify-center gap-1 ${
                      inspectProg.hyperchargeOwned
                        ? 'brawl-btn-green'
                        : inspectProg.level >= 11 && profile.coins >= ABILITY_COSTS.hypercharge
                          ? 'brawl-btn-purple'
                          : 'brawl-btn-slate opacity-60 cursor-not-allowed'
                    }`}
                  >
                    {inspectProg.hyperchargeOwned ? (
                      <>獲得済み</>
                    ) : (
                      <>
                        <span>解放する</span>
                        <CoinIcon className="w-4 h-4" />
                        <span>5,000</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Bar (Power 1-11 Bar + Upgrade Button + Select Button) */}
      <footer className="relative z-30 flex flex-col sm:flex-row items-center justify-between gap-3 border-t-[4px] border-[#180c2e] bg-[#0b1335]/92 px-4 py-3">
        <div className="flex w-full sm:w-auto items-center gap-3">
          <div className="rounded-xl bg-[#180c2e] border-2 border-fuchsia-400 px-3 py-1.5 text-center shrink-0">
            <div className="text-[9px] font-black text-fuchsia-300 leading-none">POWER</div>
            <div className="font-brawl text-2xl text-white leading-none tabular-nums">{inspectProg.level}</div>
          </div>

          <div className="flex flex-1 sm:flex-none items-center gap-1">
            {Array.from({ length: 11 }, (_, i) => i + 1).map((lv) => (
              <div
                key={lv}
                className={`h-4 w-3.5 sm:w-5 rounded-sm border border-[#180c2e] ${
                  lv <= inspectProg.level
                    ? lv === 11
                      ? 'bg-gradient-to-b from-fuchsia-400 to-purple-600'
                      : 'bg-gradient-to-b from-emerald-400 to-green-600'
                    : 'bg-[#1b254f]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-3">
          {inspectProg.unlocked ? (
            <>
              <button
                onClick={() => {
                  onUpgradeBrawler(inspectId);
                  setPreviewLevel(null);
                  setCelebrateTick((c) => c + 1);
                }}
                disabled={!canUpgrade}
                className={`brawl-btn flex-1 sm:flex-none rounded-2xl px-5 py-2.5 font-brawl-jp text-sm font-black text-white text-stroke-sm flex items-center justify-center gap-2 whitespace-nowrap ${
                  canUpgrade ? 'brawl-btn-green' : 'brawl-btn-slate opacity-65 cursor-not-allowed'
                }`}
              >
                {inspectProg.level >= 11 ? (
                  <span>レベルMAX</span>
                ) : (
                  <>
                    <span>アップグレード</span>
                    <span className="flex items-center gap-0.5 text-fuchsia-200 tabular-nums">
                      <PowerPointIcon className="w-4 h-4" />{upgradeCost.powerPoints}
                    </span>
                    <span className="flex items-center gap-0.5 text-yellow-200 tabular-nums">
                      <CoinIcon className="w-4 h-4" />{upgradeCost.coins}
                    </span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  audio.click();
                  onSelectBrawler(inspectId);
                  onClose();
                }}
                className="brawl-btn brawl-btn-yellow flex-1 sm:flex-none rounded-2xl px-7 py-2.5 font-brawl-jp text-lg font-black text-white text-stroke-md whitespace-nowrap"
              >
                {profile.selectedBrawlerId === inspectId ? '選択中' : '選択'}
              </button>
            </>
          ) : (
            <button
              onClick={() => onUnlockBrawler(inspectId, unlockGemCost)}
              disabled={profile.gems < unlockGemCost}
              className={`brawl-btn w-full sm:w-auto rounded-2xl px-7 py-2.5 font-brawl-jp text-base font-black text-white text-stroke-sm flex items-center justify-center gap-2 ${
                profile.gems >= unlockGemCost ? 'brawl-btn-purple' : 'brawl-btn-slate opacity-60 cursor-not-allowed'
              }`}
            >
              <span>エメラルドで解放</span>
              <GemIcon className="w-5 h-5" />
              <span className="tabular-nums">{unlockGemCost}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
