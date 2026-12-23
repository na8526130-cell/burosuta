import React, { useState } from 'react';
import { X, Check, Lock, Volume2, VolumeX, Shield, Users, Sparkles } from 'lucide-react';
import { audio } from '../game/audio';
import {
  ASSET_PATHS,
  BRAWLERS,
  BRAWLER_MAP,
  GAME_MODES,
  PASS_TIERS,
  TROPHY_MILESTONES,
  getBrawlerStats,
  getRankFromTrophies,
  getTotalTrophies,
  getUpgradeCost,
} from '../game/data';
import { BrawlerScreen } from './BrawlerScreen';
import {
  BrawlerId,
  GameModeId,
  GearId,
  ModalType,
  PlayerProfile,
  RewardItem,
} from '../game/types';
import {
  BlingIcon,
  BrawlerPortrait,
  CoinIcon,
  GemIcon,
  PowerPointIcon,
  StarrDropIcon,
  TrophyIcon,
} from './BrawlerPortrait';

interface LobbyModalsProps {
  modal: ModalType;
  profile: PlayerProfile;
  onClose: () => void;
  onSelectBrawler: (id: BrawlerId) => void;
  onUnlockBrawler: (id: BrawlerId, gemCost: number) => void;
  onUpgradeBrawler: (id: BrawlerId) => void;
  onBuyOrEquipGadget: (brawlerId: BrawlerId, gadgetId: string) => void;
  onBuyOrEquipStarPower: (brawlerId: BrawlerId, spId: string) => void;
  onBuyOrEquipGear: (brawlerId: BrawlerId, gearId: GearId, slotIndex: 0 | 1) => void;
  onBuyHypercharge: (brawlerId: BrawlerId) => void;
  onSelectMode: (id: GameModeId) => void;
  onClaimDailyGift: () => void;
  onBuyOffer: (kind: 'coins_pack' | 'pp_pack' | 'starr_drop_offer', gemCost: number) => void;
  onClaimTrophyMilestone: (trophies: number) => void;
  onClaimPassReward: (tier: number, track: 'free' | 'plus') => void;
  onBuyPassPlus: () => void;
  onClaimQuest: (questId: string) => void;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onTriggerStarrDrop: () => void;
}

const RewardBadge: React.FC<{ reward: RewardItem; size?: 'sm' | 'md' }> = ({ reward, size = 'md' }) => {
  const iconCls = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';
  return (
    <div className="flex flex-col items-center justify-center gap-1 text-center">
      {reward.type === 'coins' && <CoinIcon className={iconCls} />}
      {reward.type === 'gems' && <GemIcon className={iconCls} />}
      {reward.type === 'bling' && <BlingIcon className={iconCls} />}
      {reward.type === 'power_points' && <PowerPointIcon className={iconCls} />}
      {reward.type === 'starr_drop' && <StarrDropIcon className={size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'} />}
      {reward.type === 'brawler' && reward.brawlerId && (
        <BrawlerPortrait id={reward.brawlerId} className={size === 'sm' ? 'w-8 h-8' : 'w-11 h-11'} />
      )}
      <span className="text-[11px] font-black text-white text-stroke-sm leading-tight whitespace-nowrap">
        {reward.labelJa}
      </span>
    </div>
  );
};

export const LobbyModals: React.FC<LobbyModalsProps> = ({
  modal,
  profile,
  onClose,
  onSelectBrawler,
  onUnlockBrawler,
  onUpgradeBrawler,
  onBuyOrEquipGadget,
  onBuyOrEquipStarPower,
  onBuyOrEquipGear,
  onBuyHypercharge,
  onSelectMode,
  onClaimDailyGift,
  onBuyOffer,
  onClaimTrophyMilestone,
  onClaimPassReward,
  onBuyPassPlus,
  onClaimQuest,
  onUpdateProfile,
  onTriggerStarrDrop,
}) => {
  const [nameInput, setNameInput] = useState(profile.playerName);

  if (!modal) return null;

  if (modal === 'brawlers') {
    return (
      <BrawlerScreen
        profile={profile}
        onClose={onClose}
        onSelectBrawler={onSelectBrawler}
        onUnlockBrawler={onUnlockBrawler}
        onUpgradeBrawler={onUpgradeBrawler}
        onBuyOrEquipGadget={onBuyOrEquipGadget}
        onBuyOrEquipStarPower={onBuyOrEquipStarPower}
        onBuyOrEquipGear={onBuyOrEquipGear}
        onBuyHypercharge={onBuyHypercharge}
      />
    );
  }

  const totalTrophies = getTotalTrophies(profile);
  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyClaimed = profile.dailyGiftClaimedDate === todayStr;

  const titleMap: Record<Exclude<ModalType, null>, string> = {
    brawlers: 'キャラクター',
    shop: 'ショップ',
    events: 'イベント選択',
    pass: 'ブロスタパス',
    trophy_road: 'トロフィーロード',
    quests: 'クエスト',
    profile: 'プレイヤープロフィール',
    club: 'クラブ・ランキング',
    settings: '設定・操作方法',
    inbox: 'ニュース・受信箱',
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06091f]/80 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.click();
          onClose();
        }
      }}
    >
      <div className="animate-pop-in flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[4px] border-[#180c2e] bg-gradient-to-b from-[#1e3a8a] via-[#132259] to-[#0b1335] shadow-[0_10px_0_#070416]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b-[4px] border-[#180c2e] bg-gradient-to-r from-[#0ea5e9] via-[#2563eb] to-[#4f46e5] px-5 py-3">
          <div className="flex items-center gap-3">
            <h2 className="skew-brawl font-brawl-jp text-2xl sm:text-3xl font-black text-white text-stroke-md tracking-wide">
              <span className="unskew-brawl inline-block">{titleMap[modal]}</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-xl bg-[#180c2e]/75 px-3 py-1 border-2 border-[#180c2e]">
              <CoinIcon className="w-5 h-5" />
              <span className="font-brawl text-sm text-yellow-300 tabular-nums">{profile.coins}</span>
            </div>
            <div className="hidden sm:flex items-center gap-2 rounded-xl bg-[#180c2e]/75 px-3 py-1 border-2 border-[#180c2e]">
              <GemIcon className="w-5 h-5" />
              <span className="font-brawl text-sm text-cyan-300 tabular-nums">{profile.gems}</span>
            </div>
            <button
              onClick={() => {
                audio.click();
                onClose();
              }}
              className="brawl-btn brawl-btn-red flex h-10 w-10 items-center justify-center rounded-xl text-white"
              aria-label="閉じる"
            >
              <X className="h-6 w-6 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="brawl-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ==================== EVENTS / MODE SELECT ==================== */}
          {modal === 'events' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GAME_MODES.map((m) => {
                const active = profile.selectedModeId === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      audio.click();
                      onSelectMode(m.id);
                      onClose();
                    }}
                    className={`group relative overflow-hidden rounded-2xl border-[4px] text-left transition-transform cursor-pointer ${
                      active
                        ? 'border-yellow-300 shadow-[0_6px_0_#7a3b00] scale-[1.01]'
                        : 'border-[#180c2e] shadow-[0_6px_0_#070416] hover:scale-[1.015]'
                    }`}
                  >
                    <div className="relative h-44 w-full overflow-hidden">
                      <img
                        src={m.imagePath}
                        alt={m.nameJa}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090d24] via-[#090d24]/35 to-transparent" />
                      <div className="absolute top-3 left-3 flex items-center gap-2 text-xs font-black text-white text-stroke-sm">
                        <span className="skew-brawl rounded-md bg-[#180c2e]/85 border-2 border-white/25 px-2 py-0.5">
                          <span className="unskew-brawl inline-block">{m.formatLabel}</span>
                        </span>
                        <span>{m.mapNameJa}</span>
                      </div>
                      {active && (
                        <div className="absolute top-3 right-3 rounded-lg bg-yellow-400 border-2 border-[#180c2e] px-2.5 py-0.5 text-xs font-black text-[#180c2e]">
                          選択中
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <div className="font-brawl-jp text-2xl font-black text-stroke-md" style={{ color: m.accentColor }}>
                          {m.nameJa}
                        </div>
                        <div className="text-xs font-bold text-white/95 mt-0.5">{m.descriptionJa}</div>
                        <div className="text-[11px] font-black text-yellow-300 mt-1">勝利条件：{m.winConditionJa}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ==================== SHOP ==================== */}
          {modal === 'shop' && (
            <div className="space-y-5">
              {/* Daily free offer */}
              <div className="rounded-2xl border-[3.5px] border-[#180c2e] bg-gradient-to-r from-[#2563eb] via-[#7c3aed] to-[#db2777] p-4 shadow-[0_5px_0_#070416]">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <StarrDropIcon className="w-16 h-16 shrink-0 animate-float-slow" />
                    <div>
                      <div className="text-xs font-black text-yellow-200">デイリー無料ギフト</div>
                      <div className="font-brawl-jp text-2xl font-black text-white text-stroke-md">
                        無料スタードロップ＋200コイン
                      </div>
                      <div className="text-xs font-bold text-white/90">毎日1回無料で受け取れるスペシャルギフト！</div>
                    </div>
                  </div>
                  <button
                    onClick={onClaimDailyGift}
                    disabled={dailyClaimed}
                    className={`brawl-btn rounded-2xl px-7 py-3 font-brawl-jp text-lg font-black text-white text-stroke-md whitespace-nowrap shrink-0 ${
                      dailyClaimed ? 'brawl-btn-slate opacity-70 cursor-default' : 'brawl-btn-yellow'
                    }`}
                  >
                    {dailyClaimed ? '受取済み' : '無料で受け取る'}
                  </button>
                </div>
              </div>

              {/* Offers grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col items-center rounded-2xl border-[3.5px] border-[#180c2e] bg-[#162259] p-4 text-center shadow-[0_5px_0_#070416]">
                  <StarrDropIcon color="#f43f5e" className="w-16 h-16 mb-2" />
                  <div className="font-brawl-jp text-lg font-black text-white text-stroke-sm">スタードロップ x1</div>
                  <div className="text-xs font-bold text-sky-200 mb-3">レア度抽選で豪華報酬！</div>
                  <button
                    onClick={() => onBuyOffer('starr_drop_offer', 20)}
                    disabled={profile.gems < 20}
                    className={`brawl-btn mt-auto w-full rounded-xl py-2 font-black text-white flex items-center justify-center gap-1.5 ${
                      profile.gems >= 20 ? 'brawl-btn-green' : 'brawl-btn-slate opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <GemIcon className="w-4 h-4" />
                    <span className="tabular-nums">20</span>
                  </button>
                </div>

                <div className="flex flex-col items-center rounded-2xl border-[3.5px] border-[#180c2e] bg-[#162259] p-4 text-center shadow-[0_5px_0_#070416]">
                  <CoinIcon className="w-16 h-16 mb-2" />
                  <div className="font-brawl-jp text-lg font-black text-yellow-300 text-stroke-sm">500 コイン</div>
                  <div className="text-xs font-bold text-sky-200 mb-3">キャラ育成に使える大パック</div>
                  <button
                    onClick={() => onBuyOffer('coins_pack', 25)}
                    disabled={profile.gems < 25}
                    className={`brawl-btn mt-auto w-full rounded-xl py-2 font-black text-white flex items-center justify-center gap-1.5 ${
                      profile.gems >= 25 ? 'brawl-btn-green' : 'brawl-btn-slate opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <GemIcon className="w-4 h-4" />
                    <span className="tabular-nums">25</span>
                  </button>
                </div>

                <div className="flex flex-col items-center rounded-2xl border-[3.5px] border-[#180c2e] bg-[#162259] p-4 text-center shadow-[0_5px_0_#070416]">
                  <PowerPointIcon className="w-16 h-16 mb-2" />
                  <div className="font-brawl-jp text-lg font-black text-fuchsia-300 text-stroke-sm">220 パワーP</div>
                  <div className="text-xs font-bold text-sky-200 mb-3">レベルアップに必要なポイント</div>
                  <button
                    onClick={() => onBuyOffer('pp_pack', 20)}
                    disabled={profile.gems < 20}
                    className={`brawl-btn mt-auto w-full rounded-xl py-2 font-black text-white flex items-center justify-center gap-1.5 ${
                      profile.gems >= 20 ? 'brawl-btn-green' : 'brawl-btn-slate opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <GemIcon className="w-4 h-4" />
                    <span className="tabular-nums">20</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border-[3px] border-[#180c2e] bg-[#0e1538] px-4 py-3">
                <div className="text-sm font-black text-sky-200">
                  いつでもスタードロップを試開封（デモ演出テスト）
                </div>
                <button
                  onClick={onTriggerStarrDrop}
                  className="brawl-btn brawl-btn-purple rounded-xl px-4 py-2 text-xs font-black text-white flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  ドロップ演出を見る
                </button>
              </div>
            </div>
          )}

          {/* ==================== BRAWL PASS ==================== */}
          {modal === 'pass' && (
            <div className="space-y-4">
              <div className="relative h-40 overflow-hidden rounded-2xl border-[4px] border-[#180c2e] shadow-[0_5px_0_#070416]">
                <img
                  src={ASSET_PATHS.brawlPassBanner}
                  alt="ブロスタパス"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0c1238]/92 via-[#0c1238]/45 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-center p-5">
                  <div className="text-xs font-black text-yellow-300">シーズン 1・スターアーケード</div>
                  <div className="font-brawl-jp text-3xl font-black text-white text-stroke-md">
                    ブロスタパス
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-sm font-black text-cyan-200 tabular-nums">現在のXP：{profile.passXp}</span>
                    {!profile.passPlusUnlocked && (
                      <button
                        onClick={onBuyPassPlus}
                        disabled={profile.gems < 45}
                        className={`brawl-btn rounded-xl px-4 py-1.5 text-xs font-black text-white flex items-center gap-1 ${
                          profile.gems >= 45 ? 'brawl-btn-yellow' : 'brawl-btn-slate opacity-65'
                        }`}
                      >
                        <span>パス＋解放</span>
                        <GemIcon className="w-4 h-4" />
                        <span>45</span>
                      </button>
                    )}
                    {profile.passPlusUnlocked && (
                      <span className="rounded-lg bg-yellow-400 border-2 border-[#180c2e] px-2.5 py-0.5 text-xs font-black text-[#180c2e]">
                        パス＋有効
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="brawl-scroll flex gap-3 overflow-x-auto pb-3">
                {PASS_TIERS.map((t) => {
                  const unlocked = profile.passXp >= t.xpRequired;
                  const freeClaimed = profile.claimedPassFree.includes(t.tier);
                  const plusClaimed = profile.claimedPassPlus.includes(t.tier);
                  return (
                    <div
                      key={t.tier}
                      className="flex w-32 shrink-0 flex-col gap-2 rounded-2xl border-[3px] border-[#180c2e] bg-[#121c4a] p-2.5"
                    >
                      <div className={`rounded-lg py-1 text-center text-xs font-black tabular-nums ${
                        unlocked ? 'bg-yellow-400 text-[#180c2e]' : 'bg-[#0b102c] text-white/70'
                      }`}>
                        ティア {t.tier} ({t.xpRequired}XP)
                      </div>

                      {/* Plus Track */}
                      <button
                        onClick={() => onClaimPassReward(t.tier, 'plus')}
                        disabled={!unlocked || !profile.passPlusUnlocked || plusClaimed}
                        className={`flex h-24 flex-col items-center justify-center rounded-xl border-2 border-[#180c2e] p-1.5 ${
                          plusClaimed
                            ? 'bg-emerald-900/60'
                            : unlocked && profile.passPlusUnlocked
                              ? 'bg-gradient-to-b from-amber-500 to-orange-600 cursor-pointer hover:brightness-110'
                              : 'bg-[#1a1638] opacity-75'
                        }`}
                      >
                        <div className="text-[9px] font-black text-yellow-200 mb-0.5">パス＋</div>
                        {plusClaimed ? <Check className="w-6 h-6 text-emerald-300" /> : <RewardBadge reward={t.plusReward} size="sm" />}
                      </button>

                      {/* Free Track */}
                      <button
                        onClick={() => onClaimPassReward(t.tier, 'free')}
                        disabled={!unlocked || freeClaimed}
                        className={`flex h-24 flex-col items-center justify-center rounded-xl border-2 border-[#180c2e] p-1.5 ${
                          freeClaimed
                            ? 'bg-emerald-900/60'
                            : unlocked
                              ? 'bg-gradient-to-b from-sky-500 to-blue-700 cursor-pointer hover:brightness-110'
                              : 'bg-[#15204d] opacity-75'
                        }`}
                      >
                        <div className="text-[9px] font-black text-sky-100 mb-0.5">無料</div>
                        {freeClaimed ? <Check className="w-6 h-6 text-emerald-300" /> : <RewardBadge reward={t.freeReward} size="sm" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TROPHY ROAD ==================== */}
          {modal === 'trophy_road' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border-[3px] border-[#180c2e] bg-[#0e1538] px-5 py-3">
                <div className="flex items-center gap-3">
                  <TrophyIcon className="w-9 h-9" />
                  <div>
                    <div className="text-xs font-black text-yellow-200">合計トロフィー</div>
                    <div className="font-brawl text-3xl text-yellow-300 text-stroke-md tabular-nums leading-none">
                      {totalTrophies}
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs font-bold text-sky-200">
                  バトルでトロフィーを集めて<br />ファイターやスタードロップを解放！
                </div>
              </div>

              <div className="brawl-scroll flex gap-3 overflow-x-auto pb-3">
                {TROPHY_MILESTONES.map((ms) => {
                  const reached = totalTrophies >= ms.trophies;
                  const claimed = profile.claimedTrophyMilestones.includes(ms.trophies);
                  return (
                    <button
                      key={ms.trophies}
                      onClick={() => onClaimTrophyMilestone(ms.trophies)}
                      disabled={!reached || claimed}
                      className={`flex w-36 shrink-0 flex-col items-center justify-between gap-3 rounded-2xl border-[3.5px] border-[#180c2e] p-3.5 transition-transform ${
                        claimed
                          ? 'bg-emerald-900/50'
                          : reached
                            ? 'bg-gradient-to-b from-[#facc15] to-[#d97706] cursor-pointer hover:scale-[1.03] shadow-[0_5px_0_#78350f]'
                            : 'bg-[#121c4a] opacity-80'
                      }`}
                    >
                      <div className="flex items-center gap-1 font-brawl text-lg text-white text-stroke-sm tabular-nums">
                        <TrophyIcon className="w-4 h-4" />
                        <span>{ms.trophies}</span>
                      </div>
                      <div className="flex h-16 items-center justify-center">
                        <RewardBadge reward={ms.reward} />
                      </div>
                      <div className="w-full rounded-lg bg-[#180c2e]/85 py-1 text-center text-[11px] font-black text-white">
                        {claimed ? '受取済み' : reached ? 'タップで受取' : '未達成'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== QUESTS ==================== */}
          {modal === 'quests' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profile.quests.map((q) => {
                const done = q.progress >= q.target;
                const pct = Math.min(100, (q.progress / q.target) * 100);
                return (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2.5 rounded-2xl border-[3.5px] border-[#180c2e] bg-[#142054] p-4 shadow-[0_4px_0_#070416]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-brawl-jp text-base font-black text-white">{q.titleJa}</div>
                        <div className="text-xs font-black text-yellow-300 mt-0.5 tabular-nums">
                          報酬：+{q.xpReward} パスXP
                        </div>
                      </div>
                      <button
                        onClick={() => onClaimQuest(q.id)}
                        disabled={!done || q.claimed}
                        className={`brawl-btn rounded-xl px-4 py-1.5 text-xs font-black text-white whitespace-nowrap shrink-0 ${
                          q.claimed ? 'brawl-btn-slate opacity-65' : done ? 'brawl-btn-yellow' : 'brawl-btn-slate opacity-75 cursor-default'
                        }`}
                      >
                        {q.claimed ? '達成済み' : done ? '受け取る' : `${q.progress}/${q.target}`}
                      </button>
                    </div>
                    <div className="h-3.5 rounded-full bg-[#0b102c] border-2 border-[#180c2e] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#22d3ee] to-[#3b82f6]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== PROFILE ==================== */}
          {modal === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4 rounded-2xl border-[3.5px] border-[#180c2e] bg-[#101944] p-4">
                <div className="flex items-center gap-3">
                  <BrawlerPortrait id={profile.avatarId} className="w-20 h-20" />
                  <div className="flex-1">
                    <label className="block text-xs font-black text-sky-200 mb-1">プレイヤー名</label>
                    <div className="flex gap-2">
                      <input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value.slice(0, 12))}
                        className="w-full rounded-xl border-2 border-[#180c2e] bg-[#0a0f2b] px-3 py-1.5 text-sm font-black text-white focus:outline-none focus:border-yellow-400"
                      />
                      <button
                        onClick={() => {
                          audio.click();
                          onUpdateProfile({ playerName: nameInput.trim() || 'ブロウラー01' });
                        }}
                        className="brawl-btn brawl-btn-blue rounded-xl px-4 py-1.5 text-xs font-black text-white whitespace-nowrap shrink-0"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-black text-sky-200 mb-2">プロフィールアイコン</div>
                  <div className="flex flex-wrap gap-2">
                    {BRAWLERS.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => {
                          audio.click();
                          onUpdateProfile({ avatarId: b.id });
                        }}
                        className={`rounded-xl border-[3px] p-0.5 cursor-pointer ${
                          profile.avatarId === b.id ? 'border-yellow-300 scale-105' : 'border-[#180c2e]'
                        }`}
                      >
                        <BrawlerPortrait id={b.id} className="w-11 h-11" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border-[3.5px] border-[#180c2e] bg-[#101944] p-4">
                <div className="font-brawl-jp text-lg font-black text-yellow-300">バトル戦績</div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-3">
                    <div className="text-xs font-black text-sky-200">合計トロフィー</div>
                    <div className="font-brawl text-2xl text-yellow-300 tabular-nums">{totalTrophies}</div>
                  </div>
                  <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-3">
                    <div className="text-xs font-black text-sky-200">勝利数</div>
                    <div className="font-brawl text-2xl text-emerald-300 tabular-nums">{profile.totalWins}</div>
                  </div>
                  <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-3">
                    <div className="text-xs font-black text-sky-200">総撃破数</div>
                    <div className="font-brawl text-2xl text-rose-300 tabular-nums">{profile.totalKills}</div>
                  </div>
                  <div className="rounded-xl bg-[#18255e] border-2 border-[#180c2e] p-3">
                    <div className="text-xs font-black text-sky-200">プレイ試合数</div>
                    <div className="font-brawl text-2xl text-white tabular-nums">{profile.totalMatches}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== CLUB / LEADERBOARD ==================== */}
          {modal === 'club' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border-[3.5px] border-[#180c2e] bg-gradient-to-r from-[#2563eb] to-[#1e3a8a] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-400 border-[3px] border-[#180c2e]">
                    <Shield className="w-7 h-7 text-[#180c2e]" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-sky-200">所属クラブ</div>
                    <div className="font-brawl-jp text-xl font-black text-white text-stroke-sm">{profile.clubName}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-black text-yellow-300">
                  <Users className="w-5 h-5" />
                  <span>メンバー戦績</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-black text-sky-200">ファイター別トロフィー記録</div>
                {BRAWLERS.map((b) => {
                  const prog = profile.brawlers[b.id];
                  const { rank } = getRankFromTrophies(prog.trophies);
                  return (
                    <div key={b.id} className="flex items-center justify-between rounded-xl border-2 border-[#180c2e] bg-[#101944] px-3 py-2">
                      <div className="flex items-center gap-3">
                        <BrawlerPortrait id={b.id} className="w-10 h-10" />
                        <div>
                          <div className="font-black text-sm text-white">{b.nameJa}</div>
                          <div className="text-[11px] font-bold text-sky-200">ランク {rank} · パワー {prog.level}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-brawl text-lg text-yellow-300 tabular-nums">
                        <TrophyIcon className="w-4 h-4" />
                        <span>{prog.trophies}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== SETTINGS ==================== */}
          {modal === 'settings' && (
            <div className="space-y-3 max-w-xl mx-auto">
              <div className="flex items-center justify-between rounded-2xl border-[3px] border-[#180c2e] bg-[#101944] p-4">
                <div className="flex items-center gap-3">
                  {profile.soundEnabled ? <Volume2 className="w-6 h-6 text-emerald-300" /> : <VolumeX className="w-6 h-6 text-rose-300" />}
                  <div>
                    <div className="font-black text-white">効果音（SE）</div>
                    <div className="text-xs font-bold text-sky-200">攻撃・ヒット・ボタン・ファンファーレ</div>
                  </div>
                </div>
                <button
                  onClick={() => onUpdateProfile({ soundEnabled: !profile.soundEnabled })}
                  className={`brawl-btn rounded-xl px-5 py-2 text-xs font-black text-white ${
                    profile.soundEnabled ? 'brawl-btn-green' : 'brawl-btn-slate'
                  }`}
                >
                  {profile.soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl border-[3px] border-[#180c2e] bg-[#101944] p-4">
                <div>
                  <div className="font-black text-white">オートエイム補助</div>
                  <div className="text-xs font-bold text-sky-200">タップ攻撃時に最寄りの敵へ自動で照準</div>
                </div>
                <button
                  onClick={() => onUpdateProfile({ autoAimAssist: !profile.autoAimAssist })}
                  className={`brawl-btn rounded-xl px-5 py-2 text-xs font-black text-white ${
                    profile.autoAimAssist ? 'brawl-btn-green' : 'brawl-btn-slate'
                  }`}
                >
                  {profile.autoAimAssist ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="rounded-2xl border-[3px] border-[#180c2e] bg-[#0b112e] p-4 text-xs font-bold text-sky-100 space-y-1.5">
                <div className="font-black text-yellow-300 text-sm mb-1">PC / タッチ 操作ガイド</div>
                <div>・移動：WASD / 矢印キー（または左スティックをドラッグ）</div>
                <div>・通常攻撃：左クリック / 画面右の赤ボタン（または右スティックドラッグ）</div>
                <div>・必殺技：E / Q キー / 右クリック（または黄色ボタン）</div>
                <div>・ガジェット：F / スペースキー（または緑ボタン）</div>
                <div>・ハイパーチャージ：R キー（または紫ボタン）</div>
              </div>
            </div>
          )}

          {/* ==================== INBOX ==================== */}
          {modal === 'inbox' && (
            <div className="space-y-3 max-w-2xl mx-auto">
              <div className="rounded-2xl border-[3.5px] border-[#180c2e] bg-[#101944] p-4">
                <div className="text-xs font-black text-yellow-300">シーズンニュース</div>
                <div className="font-brawl-jp text-lg font-black text-white mt-0.5">
                  3Dアリーナ「ブロウアーク」公開！
                </div>
                <div className="text-xs font-bold text-sky-100 mt-1">
                  4つの定番ゲームモード（エメラルドハント・バトルロイヤル・ブロストライカー・賞金稼ぎ）がすぐに遊べます。毎日ショップから無料スタードロップを受け取って、全6体のファイターを集めよう！
                </div>
              </div>
              <div className="rounded-2xl border-[3.5px] border-[#180c2e] bg-[#101944] p-4">
                <div className="text-xs font-black text-emerald-300">アップデート情報</div>
                <div className="font-brawl-jp text-lg font-black text-white mt-0.5">
                  ハイパーチャージ＆ガジェット対応
                </div>
                <div className="text-xs font-bold text-sky-100 mt-1">
                  全ファイターに固有の必殺技・ガジェット・ハイパーチャージを実装しました。ロビー中央の3Dファイターはドラッグで360度回転できます！
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
