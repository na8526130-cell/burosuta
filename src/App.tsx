import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Info,
  Menu,
  ScrollText,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Swords,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  BlingIcon,
  BrawlSkullIcon,
  BrawlerPortrait,
  CoinIcon,
  GemIcon,
  StarrDropIcon,
  TrophyIcon,
} from './components/BrawlerPortrait';
import { LobbyModals } from './components/LobbyModals';
import { RoomModal } from './components/RoomModal';
import { BattleEngine3D, MultiplayerMatchContext } from './game/BattleEngine3D';
import { LobbyStage3D } from './game/LobbyStage3D';
import { audio } from './game/audio';
import { RoomState, ServerStats, mpClient } from './game/multiplayerClient';
import {
  ABILITY_COSTS,
  ASSET_PATHS,
  BRAWLERS,
  BRAWLER_MAP,
  GEAR_CATALOG,
  MODE_MAP,
  PASS_TIERS,
  TROPHY_MILESTONES,
  createInitialProfile,
  getRankFromTrophies,
  getTotalTrophies,
  getUpgradeCost,
} from './game/data';
import {
  BrawlerId,
  BrawlerProgress,
  GameModeId,
  GearId,
  MatchResult,
  ModalType,
  PlayerProfile,
  RewardItem,
  StarrDropRarity,
  StarrDropReveal,
} from './game/types';

const STORAGE_KEY = 'brawlarc_profile_v2';

function mergeBrawlerProgress(base: BrawlerProgress, patch?: Partial<BrawlerProgress>): BrawlerProgress {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    masteryPoints: patch.masteryPoints ?? base.masteryPoints,
    ownedGadgets: Array.isArray(patch.ownedGadgets) ? patch.ownedGadgets : base.ownedGadgets,
    ownedStarPowers: Array.isArray(patch.ownedStarPowers) ? patch.ownedStarPowers : base.ownedStarPowers,
    ownedGears: Array.isArray(patch.ownedGears) ? patch.ownedGears : base.ownedGears,
    equippedGears: Array.isArray(patch.equippedGears) ? patch.equippedGears : base.equippedGears,
    hyperchargeOwned: patch.hyperchargeOwned ?? base.hyperchargeOwned,
  };
}

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = createInitialProfile();
    const brawlers = { ...base.brawlers };
    (Object.keys(base.brawlers) as BrawlerId[]).forEach((id) => {
      brawlers[id] = mergeBrawlerProgress(base.brawlers[id], parsed.brawlers?.[id]);
    });
    return {
      ...base,
      ...parsed,
      brawlers,
      quests: Array.isArray(parsed.quests) && parsed.quests.length > 0 ? parsed.quests : base.quests,
    };
  } catch {
    return createInitialProfile();
  }
}

function rollStarrDrop(profile: PlayerProfile): StarrDropReveal {
  const r = Math.random();
  let rarity: StarrDropRarity = 'レア';
  let color = '#4ade80';
  let reward: RewardItem = { type: 'coins', amount: 150, labelJa: '150 コイン' };

  if (r > 0.94) {
    rarity = 'レジェンドレア';
    color = '#facc15';
    const locked = BRAWLERS.find((b) => !profile.brawlers[b.id].unlocked);
    if (locked) {
      reward = { type: 'brawler', brawlerId: locked.id, labelJa: `${locked.nameJa} 解放！` };
    } else {
      reward = { type: 'gems', amount: 40, labelJa: '40 エメラルド' };
    }
  } else if (r > 0.8) {
    rarity = 'ウルトラレア';
    color = '#f43f5e';
    reward = { type: 'gems', amount: 20, labelJa: '20 エメラルド' };
  } else if (r > 0.6) {
    rarity = 'ハイパーレア';
    color = '#c084fc';
    reward = { type: 'bling', amount: 300, labelJa: '300 ジュエルチップ' };
  } else if (r > 0.35) {
    rarity = 'スーパーレア';
    color = '#38bdf8';
    reward = { type: 'power_points', amount: 150, labelJa: '150 パワーP' };
  }
  return { rarity, color, reward };
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<'lobby' | 'loading' | 'battle'>('lobby');
  const [loadPct, setLoadPct] = useState(0);
  const [modal, setModal] = useState<ModalType>(null);
  const [celebrateTick, setCelebrateTick] = useState(0);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [dropState, setDropState] = useState<{
    taps: number;
    reveal: StarrDropReveal;
  } | null>(null);

  // Real-time online multiplayer & custom room state
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [mpConnected, setMpConnected] = useState(false);
  const [mpPlayerId, setMpPlayerId] = useState<string | null>(null);
  const [mpStats, setMpStats] = useState<ServerStats>({ online: 1, activeRooms: 0, queued: 0 });
  const [mpRoom, setMpRoom] = useState<RoomState | null>(null);
  const [mpQueue, setMpQueue] = useState<{ modeId: GameModeId; count: number } | null>(null);
  const [activeMpMatch, setActiveMpMatch] = useState<MultiplayerMatchContext | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    audio.enabled = profile.soundEnabled;
  }, [profile.soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }, [profile]);

  // Snappy Brawl-style loading bar transition before battle
  useEffect(() => {
    if (screen !== 'loading') return;
    setLoadPct(12);
    const t1 = window.setTimeout(() => setLoadPct(54), 180);
    const t2 = window.setTimeout(() => setLoadPct(88), 420);
    const t3 = window.setTimeout(() => setLoadPct(100), 660);
    const t4 = window.setTimeout(() => setScreen('battle'), 880);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [screen]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // Connect to WebSocket multiplayer server on mount
  useEffect(() => {
    mpClient.connect();
    const unsubs = [
      mpClient.on('connected', (playerId) => {
        setMpConnected(true);
        setMpPlayerId(playerId);
        const p = profileRef.current;
        const lv = p.brawlers[p.selectedBrawlerId]?.level ?? 1;
        mpClient.hello(p.playerName, p.selectedBrawlerId, lv, getTotalTrophies(p));
      }),
      mpClient.on('disconnected', () => {
        setMpConnected(false);
        setMpQueue(null);
      }),
      mpClient.on('stats', (stats) => {
        setMpStats(stats);
      }),
      mpClient.on('room_update', (room) => {
        setMpRoom(room);
      }),
      mpClient.on('queue_status', (info) => {
        setMpQueue(info);
      }),
      mpClient.on('match_start', (room) => {
        const myId = mpClient.playerId ?? '';
        setMpRoom(room);
        setMpQueue(null);
        setRoomModalOpen(false);
        setMatchResult(null);
        setActiveMpMatch({
          roomCode: room.code,
          playerId: myId,
          members: room.members,
        });
        setProfile((prev) => ({ ...prev, selectedModeId: room.modeId }));
        setScreen('loading');
      }),
      mpClient.on('error', (msg) => {
        showToast(msg);
      }),
    ];
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // Keep selected brawler/level synced when sitting inside a waiting room
  const selectedLvForSync = profile.brawlers[profile.selectedBrawlerId]?.level ?? 1;
  useEffect(() => {
    if (mpRoom && mpConnected) {
      mpClient.updateMemberBrawler(profile.selectedBrawlerId, selectedLvForSync);
    }
  }, [profile.selectedBrawlerId, selectedLvForSync, mpRoom?.code, mpConnected]);

  const applyReward = (prev: PlayerProfile, reward: RewardItem): PlayerProfile => {
    const next = { ...prev, brawlers: { ...prev.brawlers } };
    if (reward.type === 'coins') next.coins += reward.amount ?? 0;
    else if (reward.type === 'gems') next.gems += reward.amount ?? 0;
    else if (reward.type === 'bling') next.bling += reward.amount ?? 0;
    else if (reward.type === 'power_points') next.powerPoints += reward.amount ?? 0;
    else if (reward.type === 'brawler' && reward.brawlerId) {
      next.brawlers[reward.brawlerId] = { ...next.brawlers[reward.brawlerId], unlocked: true };
    }
    return next;
  };

  const startStarrDrop = () => {
    const reveal = rollStarrDrop(profile);
    audio.dropTap(0);
    setDropState({ taps: 0, reveal });
  };

  const handleDropTap = () => {
    if (!dropState) return;
    if (dropState.taps < 2) {
      const nextTap = dropState.taps + 1;
      audio.dropTap(nextTap);
      setDropState({ ...dropState, taps: nextTap });
    } else if (dropState.taps === 2) {
      audio.dropOpen();
      setDropState({ ...dropState, taps: 3 });
      setProfile((prev) => applyReward(prev, dropState.reveal.reward));
    } else {
      audio.click();
      setDropState(null);
    }
  };

  const handleBattleFinish = (res: MatchResult) => {
    setMatchResult(res);
    setActiveMpMatch(null);
    setScreen('lobby');

    setProfile((prev) => {
      const bProg = prev.brawlers[res.brawlerId];
      const nextTrophies = Math.max(0, bProg.trophies + res.trophyDelta);
      const masteryGain = res.victory ? 45 + res.kills * 5 : 15;
      const nextQuests = prev.quests.map((q) => {
        if (q.claimed) return q;
        let add = 0;
        if (q.kind === 'play' && (!q.modeId || q.modeId === res.modeId)) add = 1;
        if (q.kind === 'win' && res.victory && (!q.modeId || q.modeId === res.modeId)) add = 1;
        if (q.kind === 'kills') add = res.kills;
        if (q.kind === 'damage') add = res.damageDealt;
        return { ...q, progress: Math.min(q.target, q.progress + add) };
      });
      return {
        ...prev,
        coins: prev.coins + res.coinsEarned,
        passXp: prev.passXp + res.xpEarned,
        totalWins: prev.totalWins + (res.victory ? 1 : 0),
        totalKills: prev.totalKills + res.kills,
        totalMatches: prev.totalMatches + 1,
        brawlers: {
          ...prev.brawlers,
          [res.brawlerId]: {
            ...bProg,
            trophies: nextTrophies,
            highestTrophies: Math.max(bProg.highestTrophies, nextTrophies),
            masteryPoints: (bProg.masteryPoints ?? 0) + masteryGain,
          },
        },
        quests: nextQuests,
        matchHistory: [
          {
            id: String(Date.now()),
            modeId: res.modeId,
            brawlerId: res.brawlerId,
            victory: res.victory,
            placement: res.placement,
            kills: res.kills,
            damage: res.damageDealt,
            trophyDelta: res.trophyDelta,
            timestamp: Date.now(),
          },
          ...prev.matchHistory.slice(0, 14),
        ],
      };
    });
  };

  const totalTrophies = getTotalTrophies(profile);
  const selectedBrawler = BRAWLER_MAP[profile.selectedBrawlerId];
  const selectedBrawlerProg = profile.brawlers[profile.selectedBrawlerId];
  const { rank: brawlerRank } = getRankFromTrophies(selectedBrawlerProg.trophies);
  const selectedMode = MODE_MAP[profile.selectedModeId];
  const nextLockedBrawler = BRAWLERS.find((b) => !profile.brawlers[b.id].unlocked) ?? BRAWLERS[BRAWLERS.length - 1];

  const todayStr = new Date().toISOString().slice(0, 10);
  const hasDailyGift = profile.dailyGiftClaimedDate !== todayStr;
  const unclaimedQuests = profile.quests.filter((q) => q.progress >= q.target && !q.claimed).length;
  const unclaimedTrophy = TROPHY_MILESTONES.filter(
    (m) => totalTrophies >= m.trophies && !profile.claimedTrophyMilestones.includes(m.trophies),
  ).length;
  const unclaimedPass = PASS_TIERS.filter(
    (t) =>
      profile.passXp >= t.xpRequired &&
      (!profile.claimedPassFree.includes(t.tier) ||
        (profile.passPlusUnlocked && !profile.claimedPassPlus.includes(t.tier))),
  ).length;

  const xpIntoTier = profile.passXp % 120;
  const passPct = Math.min(100, (xpIntoTier / 120) * 100);

  // ================= OFFICIAL-STYLE LOADING SCREEN =================
  if (screen === 'loading') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#140e2d]">
        <img
          src={selectedMode.imagePath}
          alt={selectedMode.nameJa}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{ backgroundImage: 'repeating-conic-gradient(from 0deg, #ffca18 0deg 10deg, transparent 10deg 20deg)' }}
        />
        <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
          <BrawlSkullIcon className="w-28 h-28 sm:w-32 sm:h-32 animate-float-slow" />
          <div className="font-brawl-jp text-3xl sm:text-4xl font-black text-yellow-300 text-stroke-lg">
            {selectedMode.nameJa}
          </div>
          <div className="text-sm font-black text-cyan-200 text-stroke-sm">
            {selectedMode.formatLabel} · {selectedMode.mapNameJa}
          </div>
          <div className="mt-4 w-[min(420px,84vw)]">
            <div className="font-brawl text-2xl text-white text-stroke-md mb-1 tabular-nums">
              {loadPct}%
            </div>
            <div className="h-6 w-full overflow-hidden rounded-lg border-[4px] border-[#0d0d10] bg-[#1d1736] shadow-[0_4px_0_#070416]">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${loadPct}%`,
                  background: 'linear-gradient(180deg,#ffdb4d 0%,#ff8c00 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= LIVE 3D BATTLE SCREEN =================
  if (screen === 'battle') {
    return (
      <BattleEngine3D
        modeId={profile.selectedModeId}
        playerBrawlerId={profile.selectedBrawlerId}
        playerLevel={selectedBrawlerProg.level}
        playerName={profile.playerName}
        playerGadget={selectedBrawlerProg.equippedGadget}
        playerStarPower={selectedBrawlerProg.equippedStarPower}
        playerGears={selectedBrawlerProg.equippedGears}
        playerHyperOwned={selectedBrawlerProg.hyperchargeOwned}
        autoAimAssist={profile.autoAimAssist}
        fixedJoystick={profile.fixedJoystick}
        multiplayer={activeMpMatch ?? undefined}
        onFinish={handleBattleFinish}
        onExit={() => {
          setActiveMpMatch(null);
          setScreen('lobby');
        }}
      />
    );
  }

  // ================= OFFICIAL-REFERENCE MAIN LOBBY =================
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e216b]">
      {/* Sunburst Arcade Lobby Background */}
      <img
        src={ASSET_PATHS.lobbyBg}
        alt="ロビー背景"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1749]/35 via-transparent to-[#080f30]/55" />

      {/* Center Stage: Live Interactive 3D Brawler on Podium */}
      <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto h-[72vh] w-[min(680px,92vw)] mt-6">
          <LobbyStage3D
            brawlerId={profile.selectedBrawlerId}
            celebrateTrigger={celebrateTick}
            onClickStage={() => audio.click()}
          />
        </div>
      </div>

      {/* CENTER-TOP: EXACT Official Brawler Info Cluster (TIER shield | Trophies | Purple Power Circle | Loadout mini-icons) */}
      <button
        onClick={() => {
          audio.click();
          setModal('brawlers');
        }}
        className="absolute left-1/2 top-[13%] z-20 -translate-x-1/2 flex items-center gap-1.5 sm:gap-2 rounded-xl border-[3px] border-[#0e0a20] bg-[#161c3d]/82 px-2.5 py-1 shadow-[0_4px_0_#070416] hover:brightness-110 cursor-pointer"
        aria-label="キャラクター詳細を開く"
      >
        {/* Tier Shield */}
        <div className="flex flex-col items-center justify-center rounded-md border-2 border-[#0e0a20] bg-gradient-to-b from-[#c084fc] to-[#581c87] px-2 py-0.5 leading-none">
          <span className="text-[7px] font-black text-white/90">TIER</span>
          <span className="font-brawl text-sm text-white text-stroke-sm">{brawlerRank}</span>
        </div>

        {/* Trophy Count */}
        <div className="flex items-center gap-1 px-1">
          <TrophyIcon className="w-5 h-5" />
          <span className="font-brawl text-xl text-yellow-300 text-stroke-sm tabular-nums leading-none">
            {selectedBrawlerProg.trophies}
          </span>
        </div>

        {/* Iconic Purple Power Level Circle */}
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#0e0a20] bg-gradient-to-b from-[#d946ef] to-[#7e22ce] shadow">
          <span className="font-brawl text-lg text-white text-stroke-sm leading-none tabular-nums">
            {selectedBrawlerProg.level}
          </span>
        </div>

        {/* Mini Loadout Diamond (Gadget / StarPower / Gears) */}
        <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-white/15">
          <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0e0a20] ${selectedBrawlerProg.equippedGadget ? 'bg-emerald-500' : 'bg-slate-700'}`}>
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0e0a20] ${selectedBrawlerProg.equippedStarPower ? 'bg-amber-400' : 'bg-slate-700'}`}>
            <Star className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={`h-2.5 w-2.5 rounded-sm border border-[#0e0a20] ${selectedBrawlerProg.equippedGears[0] ? 'bg-sky-400' : 'bg-slate-700'}`} />
            <span className={`h-2.5 w-2.5 rounded-sm border border-[#0e0a20] ${selectedBrawlerProg.equippedGears[1] ? 'bg-sky-400' : 'bg-slate-700'}`} />
          </div>
        </div>
      </button>

      {/* ================= TOP HEADER BAR (Matches Reference Screenshot Exactly) ================= */}
      <header className="relative z-30 flex items-start justify-between gap-2 px-3 sm:px-4 pt-2.5">
        {/* Top-Left: Avatar + Trophy Road bar + League Crest */}
        <div className="flex items-stretch gap-1.5 sm:gap-2">
          {/* Profile Card */}
          <button
            onClick={() => { audio.click(); setModal('profile'); }}
            className="flex flex-col overflow-hidden rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] shadow-[0_3px_0_#070416] hover:brightness-110 cursor-pointer shrink-0"
          >
            <BrawlerPortrait id={profile.avatarId} className="w-11 h-11 sm:w-12 sm:h-12" />
            <div className="bg-[#0f142e] px-1 py-0.5 text-center text-[9px] font-black text-cyan-200 max-w-[60px] truncate">
              {profile.playerName}
            </div>
          </button>

          {/* Trophy Road Progress Panel */}
          <button
            onClick={() => { audio.click(); setModal('trophy_road'); }}
            className="relative flex flex-col justify-between rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] px-2.5 py-1.5 shadow-[0_3px_0_#070416] hover:brightness-110 cursor-pointer min-w-[140px] sm:min-w-[170px]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <TrophyIcon className="w-5 h-5" />
                <span className="font-brawl text-lg sm:text-xl text-white text-stroke-sm tabular-nums leading-none">
                  {totalTrophies}
                </span>
              </div>
              <StarrDropIcon className="w-5 h-5" />
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-sm border-2 border-[#0e0a20] bg-[#0b1026]">
              <div
                className="h-full bg-gradient-to-r from-[#ff9d00] to-[#ffe047]"
                style={{ width: `${Math.min(100, (totalTrophies % 100))}%` }}
              />
            </div>
            {unclaimedTrophy > 0 && (
              <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0e0a20] bg-rose-500 text-[10px] font-black text-white">
                {unclaimedTrophy}
              </span>
            )}
          </button>

          {/* Mini Skull Emblem button (opens News/Brand) */}
          <button
            onClick={() => { audio.click(); setModal('inbox'); }}
            className="hidden sm:flex items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] px-2 shadow-[0_3px_0_#070416] hover:brightness-110 cursor-pointer"
            title="ニュース"
          >
            <BrawlSkullIcon className="w-10 h-10" />
          </button>
        </div>

        {/* Top-Right: Currencies + Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:flex items-center gap-1.5 rounded-md border-[2.5px] border-[#0e0a20] bg-[#1e2547]/95 px-2.5 py-1 shadow-[0_3px_0_#070416]">
            <BlingIcon className="w-4 h-4" />
            <span className="font-brawl text-sm text-pink-200 tabular-nums">{profile.bling}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-md border-[2.5px] border-[#0e0a20] bg-[#1e2547]/95 px-2.5 py-1 shadow-[0_3px_0_#070416]">
            <CoinIcon className="w-4 h-4" />
            <span className="font-brawl text-sm text-yellow-200 tabular-nums">{profile.coins}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-md border-[2.5px] border-[#0e0a20] bg-[#1e2547]/95 px-2.5 py-1 shadow-[0_3px_0_#070416]">
            <GemIcon className="w-4 h-4" />
            <span className="font-brawl text-sm text-cyan-200 tabular-nums">{profile.gems}</span>
          </div>

          <div className="relative">
            <button
              onClick={() => { audio.click(); setMenuOpen((v) => !v); }}
              className="flex h-9 w-9 items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_3px_0_#070416] hover:brightness-110 cursor-pointer"
              aria-label="メニュー"
            >
              <Menu className="w-5 h-5 stroke-[3]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-11 z-40 w-44 rounded-lg border-[3px] border-[#0e0a20] bg-[#1a2244] p-1.5 shadow-[0_5px_0_#070416] flex flex-col gap-1">
                <button
                  onClick={() => { audio.click(); setMenuOpen(false); setModal('settings'); }}
                  className="flex items-center gap-2 rounded px-3 py-2 text-xs font-black text-white hover:bg-white/10 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-sky-300" />設定・操作方法
                </button>
                <button
                  onClick={() => { audio.click(); setMenuOpen(false); setModal('inbox'); }}
                  className="flex items-center gap-2 rounded px-3 py-2 text-xs font-black text-white hover:bg-white/10 cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-yellow-300" />ニュース
                </button>
                <button
                  onClick={() => { audio.click(); setMenuOpen(false); setModal('club'); }}
                  className="flex items-center gap-2 rounded px-3 py-2 text-xs font-black text-white hover:bg-white/10 cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-emerald-300" />クラブ・記録
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ================= LEFT VERTICAL STACK (Dark Navy Tile Buttons matching screenshot!) ================= */}
      <aside className="absolute left-3 sm:left-4 top-[42%] z-30 -translate-y-1/2 flex flex-col gap-2.5">
        <button
          onClick={() => { audio.click(); setModal('shop'); }}
          className="relative flex h-16 w-16 sm:h-[68px] sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <ShoppingCart className="w-6 h-6 text-sky-300 stroke-[2.5]" />
          <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">ショップ</span>
          {hasDailyGift && (
            <span className="absolute -top-2 -right-2 rounded border-2 border-[#0e0a20] bg-rose-500 px-1 text-[9px] font-black text-white">
              無料
            </span>
          )}
        </button>

        <button
          onClick={() => { audio.click(); setModal('brawlers'); }}
          className="flex h-16 w-16 sm:h-[68px] sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <Swords className="w-6 h-6 text-yellow-300 stroke-[2.5]" />
          <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">キャラ</span>
        </button>

        {/* Star Road unlock progress preview tile */}
        <button
          onClick={() => { audio.click(); setModal('brawlers'); }}
          className="flex w-16 sm:w-[72px] flex-col items-center overflow-hidden rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] p-1 shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <BrawlerPortrait id={nextLockedBrawler.id} className="w-10 h-10" />
          <div className="mt-1 text-[8px] font-black text-cyan-200 tabular-nums leading-none">
            {totalTrophies}/{nextLockedBrawler.unlockCostCredits}
          </div>
        </button>
      </aside>

      {/* ================= RIGHT VERTICAL STACK (NEWS / FRIENDS / CLUB / DROP) ================= */}
      <aside className="absolute right-3 sm:right-4 top-[42%] z-30 -translate-y-1/2 flex flex-col gap-2.5 items-end">
        <button
          onClick={() => { audio.click(); setModal('inbox'); }}
          className="flex h-14 w-16 sm:h-16 sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <Bell className="w-5 h-5 text-sky-200 stroke-[2.5]" />
          <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">ニュース</span>
        </button>

        <button
          onClick={() => { audio.click(); setRoomModalOpen(true); }}
          className="relative flex h-14 w-16 sm:h-16 sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <Users className="w-5 h-5 text-yellow-300 stroke-[2.5]" />
          <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">ルーム戦</span>
          <span
            className={`absolute -top-1.5 -right-1.5 flex items-center gap-0.5 rounded border-2 border-[#0e0a20] px-1 text-[8px] font-black leading-tight tabular-nums ${
              mpConnected ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-slate-200'
            }`}
          >
            {mpRoom ? `室${mpRoom.members.length}` : `${mpStats.online}`}
          </span>
        </button>

        <button
          onClick={() => { audio.click(); setModal('club'); }}
          className="flex h-14 w-16 sm:h-16 sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <Shield className="w-5 h-5 text-cyan-300 stroke-[2.5]" />
          <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">クラブ</span>
        </button>

        <button
          onClick={startStarrDrop}
          className="flex h-14 w-16 sm:h-16 sm:w-[72px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
        >
          <StarrDropIcon className="w-6 h-6" />
          <span className="text-[9px] font-black mt-0.5 text-yellow-300 whitespace-nowrap">ドロップ</span>
        </button>
      </aside>

      {/* ================= BOTTOM BAR (Exact Reference Layout!) ================= */}
      <footer className="absolute inset-x-0 bottom-3 z-30 flex items-end justify-between gap-2 px-3 sm:px-4">
        {/* Bottom-Left: Slanted Yellow Brawl Pass Ticket + Quests Tile */}
        <div className="flex items-end gap-2">
          <button
            onClick={() => { audio.click(); setModal('pass'); }}
            className="relative flex w-32 sm:w-44 flex-col rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] p-1.5 shadow-[0_4px_0_#070416] hover:brightness-110 cursor-pointer"
          >
            <div className="flex items-center justify-between rounded bg-gradient-to-b from-[#ffeb3b] to-[#f59e0b] border-2 border-[#0e0a20] px-2 py-1">
              <BrawlSkullIcon className="w-6 h-6" />
              <span className="font-brawl-jp text-xs sm:text-sm font-black text-[#180c2e] whitespace-nowrap">
                ブロスタパス
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[9px] font-black text-cyan-200 whitespace-nowrap">XP</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-sm border border-[#0e0a20] bg-[#0b1026]">
                <div className="h-full bg-gradient-to-r from-[#ff9d00] to-[#ffe047]" style={{ width: `${passPct}%` }} />
              </div>
              <span className="text-[9px] font-black text-white tabular-nums">{xpIntoTier}/120</span>
            </div>
            {unclaimedPass > 0 && (
              <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0e0a20] bg-rose-500 text-[10px] font-black text-white">
                {unclaimedPass}
              </span>
            )}
          </button>

          <button
            onClick={() => { audio.click(); setModal('quests'); }}
            className="relative flex h-[60px] w-16 sm:w-[70px] flex-col items-center justify-center rounded-md border-[3px] border-[#0e0a20] bg-[#1e2547] text-white shadow-[0_4px_0_#070416] hover:brightness-115 cursor-pointer"
          >
            <ScrollText className="w-6 h-6 text-sky-300 stroke-[2.5]" />
            <span className="text-[10px] font-black mt-0.5 whitespace-nowrap">クエスト</span>
            {unclaimedQuests > 0 && (
              <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0e0a20] bg-rose-500 text-[10px] font-black text-white">
                {unclaimedQuests}
              </span>
            )}
          </button>
        </div>

        {/* Bottom-Right: Dark Navy Event Banner + Sharp Iconic Yellow PLAY / バトル Button */}
        <div className="flex items-end gap-2 sm:gap-3">
          <button
            onClick={() => { audio.click(); setModal('events'); }}
            className="hidden sm:flex relative h-[76px] w-[260px] lg:w-[300px] flex-col overflow-hidden rounded-md border-[3.5px] border-[#0e0a20] bg-[#1b2242] text-left shadow-[0_5px_0_#070416] hover:brightness-110 cursor-pointer"
          >
            <div className="flex items-center justify-between bg-[#0e142c] px-2.5 py-0.5 text-[9px] font-black text-yellow-300">
              <span>イベント選択中</span>
              <Info className="w-3.5 h-3.5 text-sky-300" />
            </div>
            <div className="relative flex flex-1 items-center gap-2.5 px-3">
              <img
                src={selectedMode.imagePath}
                alt={selectedMode.nameJa}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded border-2 border-[#0e0a20] object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="font-brawl-jp text-lg font-black text-white text-stroke-sm leading-tight truncate">
                  {selectedMode.nameJa}
                </div>
                <div className="text-[11px] font-black text-cyan-300 leading-tight truncate">
                  {selectedMode.mapNameJa} · {selectedMode.formatLabel}
                </div>
              </div>
            </div>
          </button>

          <div className="flex flex-col items-end gap-1.5">
            <button
              onClick={() => {
                audio.click();
                setRoomModalOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-md border-[2.5px] border-[#0e0a20] bg-[#14306b] px-2.5 py-1 text-[10px] font-black text-emerald-300 shadow-[0_3px_0_#070416] hover:brightness-115 cursor-pointer whitespace-nowrap"
            >
              <Wifi className={`w-3.5 h-3.5 ${mpConnected ? 'text-emerald-300' : 'text-rose-300'}`} />
              <span>{mpRoom ? `ルーム ${mpRoom.code} (${mpRoom.members.length}人)` : `オンライン / ルーム戦`}</span>
            </button>

            <button
              onClick={() => {
                audio.click();
                setActiveMpMatch(null);
                setScreen('loading');
              }}
              className="brawl-btn brawl-btn-yellow flex h-[64px] sm:h-[78px] w-32 sm:w-48 items-center justify-center rounded-md shrink-0"
            >
              <span className="font-brawl-jp text-2xl sm:text-4xl font-black text-white text-stroke-xl tracking-wider whitespace-nowrap">
                バトル
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* ================= MODALS (includes Full-Screen BrawlerScreen!) ================= */}
      <LobbyModals
        modal={modal}
        profile={profile}
        onClose={() => setModal(null)}
        onSelectBrawler={(id: BrawlerId) => {
          setProfile((prev) => ({ ...prev, selectedBrawlerId: id }));
          setCelebrateTick((c) => c + 1);
        }}
        onUnlockBrawler={(id: BrawlerId, gemCost: number) => {
          if (profile.gems < gemCost) return;
          audio.upgrade();
          setProfile((prev) => ({
            ...prev,
            gems: prev.gems - gemCost,
            selectedBrawlerId: id,
            brawlers: {
              ...prev.brawlers,
              [id]: { ...prev.brawlers[id], unlocked: true },
            },
          }));
          setCelebrateTick((c) => c + 1);
          showToast(`${BRAWLER_MAP[id].nameJa} を解放しました！`);
        }}
        onUpgradeBrawler={(id: BrawlerId) => {
          const prog = profile.brawlers[id];
          const cost = getUpgradeCost(prog.level);
          if (prog.level >= 11 || profile.coins < cost.coins || profile.powerPoints < cost.powerPoints) return;
          audio.upgrade();
          setProfile((prev) => ({
            ...prev,
            coins: prev.coins - cost.coins,
            powerPoints: prev.powerPoints - cost.powerPoints,
            brawlers: {
              ...prev.brawlers,
              [id]: { ...prev.brawlers[id], level: prev.brawlers[id].level + 1 },
            },
          }));
          setCelebrateTick((c) => c + 1);
          showToast(`${BRAWLER_MAP[id].nameJa} がパワー ${prog.level + 1} に成長！`);
        }}
        onBuyOrEquipGadget={(brawlerId, gadgetId) => {
          setProfile((prev) => {
            const p = prev.brawlers[brawlerId];
            if (p.level < 7) return prev;
            const owned = p.ownedGadgets.includes(gadgetId);
            if (!owned && prev.coins < ABILITY_COSTS.gadget) return prev;
            audio.upgrade();
            return {
              ...prev,
              coins: owned ? prev.coins : prev.coins - ABILITY_COSTS.gadget,
              brawlers: {
                ...prev.brawlers,
                [brawlerId]: {
                  ...p,
                  ownedGadgets: owned ? p.ownedGadgets : [...p.ownedGadgets, gadgetId],
                  equippedGadget: gadgetId,
                },
              },
            };
          });
          showToast('ガジェットを装備しました！');
        }}
        onBuyOrEquipStarPower={(brawlerId, spId) => {
          setProfile((prev) => {
            const p = prev.brawlers[brawlerId];
            if (p.level < 9) return prev;
            const owned = p.ownedStarPowers.includes(spId);
            if (!owned && prev.coins < ABILITY_COSTS.starPower) return prev;
            audio.upgrade();
            return {
              ...prev,
              coins: owned ? prev.coins : prev.coins - ABILITY_COSTS.starPower,
              brawlers: {
                ...prev.brawlers,
                [brawlerId]: {
                  ...p,
                  ownedStarPowers: owned ? p.ownedStarPowers : [...p.ownedStarPowers, spId],
                  equippedStarPower: spId,
                },
              },
            };
          });
          showToast('スターパワーを装備しました！');
        }}
        onBuyOrEquipGear={(brawlerId, gearId: GearId, slotIndex) => {
          const gearDef = GEAR_CATALOG.find((g) => g.id === gearId);
          if (!gearDef) return;
          setProfile((prev) => {
            const p = prev.brawlers[brawlerId];
            const reqLv = slotIndex === 0 ? 8 : 10;
            if (p.level < reqLv) return prev;
            const owned = p.ownedGears.includes(gearId);
            if (!owned && prev.coins < gearDef.costCoins) return prev;
            audio.upgrade();
            const nextEquipped = [...p.equippedGears] as GearId[];
            nextEquipped[slotIndex] = gearId;
            return {
              ...prev,
              coins: owned ? prev.coins : prev.coins - gearDef.costCoins,
              brawlers: {
                ...prev.brawlers,
                [brawlerId]: {
                  ...p,
                  ownedGears: owned ? p.ownedGears : [...p.ownedGears, gearId],
                  equippedGears: nextEquipped,
                },
              },
            };
          });
          showToast(`${gearDef.nameJa}ギアを装着しました！`);
        }}
        onBuyHypercharge={(brawlerId) => {
          setProfile((prev) => {
            const p = prev.brawlers[brawlerId];
            if (p.level < 11 || p.hyperchargeOwned || prev.coins < ABILITY_COSTS.hypercharge) return prev;
            audio.hyperActivate();
            return {
              ...prev,
              coins: prev.coins - ABILITY_COSTS.hypercharge,
              brawlers: {
                ...prev.brawlers,
                [brawlerId]: { ...p, hyperchargeOwned: true },
              },
            };
          });
          showToast('ハイパーチャージ解放！');
        }}
        onSelectMode={(id: GameModeId) => {
          setProfile((prev) => ({ ...prev, selectedModeId: id }));
          showToast(`モードを「${MODE_MAP[id].nameJa}」に変更`);
        }}
        onClaimDailyGift={() => {
          if (profile.dailyGiftClaimedDate === todayStr) return;
          audio.coin();
          setProfile((prev) => ({
            ...prev,
            coins: prev.coins + 200,
            dailyGiftClaimedDate: todayStr,
          }));
          startStarrDrop();
        }}
        onBuyOffer={(kind, gemCost) => {
          if (profile.gems < gemCost) return;
          audio.coin();
          setProfile((prev) => ({
            ...prev,
            gems: prev.gems - gemCost,
            coins: kind === 'coins_pack' ? prev.coins + 500 : prev.coins,
            powerPoints: kind === 'pp_pack' ? prev.powerPoints + 220 : prev.powerPoints,
          }));
          if (kind === 'starr_drop_offer') startStarrDrop();
          else showToast(kind === 'coins_pack' ? '500コインを獲得！' : '220パワーPを獲得！');
        }}
        onClaimTrophyMilestone={(trophies) => {
          const ms = TROPHY_MILESTONES.find((m) => m.trophies === trophies);
          if (!ms || totalTrophies < trophies || profile.claimedTrophyMilestones.includes(trophies)) return;
          audio.upgrade();
          if (ms.reward.type === 'starr_drop') {
            setProfile((prev) => ({ ...prev, claimedTrophyMilestones: [...prev.claimedTrophyMilestones, trophies] }));
            startStarrDrop();
          } else {
            setProfile((prev) => ({
              ...applyReward(prev, ms.reward),
              claimedTrophyMilestones: [...prev.claimedTrophyMilestones, trophies],
            }));
            showToast(`${ms.reward.labelJa} を獲得！`);
          }
        }}
        onClaimPassReward={(tier, track) => {
          const t = PASS_TIERS.find((x) => x.tier === tier);
          if (!t || profile.passXp < t.xpRequired) return;
          const reward = track === 'free' ? t.freeReward : t.plusReward;
          audio.coin();
          if (reward.type === 'starr_drop') {
            setProfile((prev) => ({
              ...prev,
              claimedPassFree: track === 'free' ? [...prev.claimedPassFree, tier] : prev.claimedPassFree,
              claimedPassPlus: track === 'plus' ? [...prev.claimedPassPlus, tier] : prev.claimedPassPlus,
            }));
            startStarrDrop();
          } else {
            setProfile((prev) => ({
              ...applyReward(prev, reward),
              claimedPassFree: track === 'free' ? [...prev.claimedPassFree, tier] : prev.claimedPassFree,
              claimedPassPlus: track === 'plus' ? [...prev.claimedPassPlus, tier] : prev.claimedPassPlus,
            }));
            showToast(`${reward.labelJa} を獲得！`);
          }
        }}
        onBuyPassPlus={() => {
          if (profile.gems < 45) return;
          audio.upgrade();
          setProfile((prev) => ({ ...prev, gems: prev.gems - 45, passPlusUnlocked: true }));
          showToast('ブロスタパス＋を解放しました！');
        }}
        onClaimQuest={(questId) => {
          const q = profile.quests.find((x) => x.id === questId);
          if (!q || q.claimed || q.progress < q.target) return;
          audio.upgrade();
          setProfile((prev) => ({
            ...prev,
            passXp: prev.passXp + q.xpReward,
            quests: prev.quests.map((x) => (x.id === questId ? { ...x, claimed: true } : x)),
          }));
          showToast(`+${q.xpReward} パスXP を獲得！`);
        }}
        onUpdateProfile={(patch) => {
          setProfile((prev) => ({ ...prev, ...patch }));
          showToast('設定を保存しました');
        }}
        onTriggerStarrDrop={startStarrDrop}
      />

      {/* ================= ONLINE MATCHMAKING & CUSTOM ROOM MODAL ================= */}
      <RoomModal
        open={roomModalOpen}
        connected={mpConnected}
        stats={mpStats}
        room={mpRoom}
        playerId={mpPlayerId}
        profile={profile}
        queueInfo={mpQueue}
        onClose={() => setRoomModalOpen(false)}
        onCreateRoom={(modeId) => {
          mpClient.createRoom(profile.playerName, profile.selectedBrawlerId, selectedBrawlerProg.level, modeId);
        }}
        onJoinRoom={(code) => {
          mpClient.joinRoom(code, profile.playerName, profile.selectedBrawlerId, selectedBrawlerProg.level);
        }}
        onLeaveRoom={() => mpClient.leaveRoom()}
        onSwitchTeam={() => mpClient.switchTeam()}
        onSelectRoomMode={(modeId) => mpClient.selectRoomMode(modeId)}
        onSendChat={(text) => mpClient.sendChat(text)}
        onStartMatch={() => mpClient.startRoomMatch()}
        onQueueMatch={(modeId) => {
          mpClient.queueMatch(profile.playerName, profile.selectedBrawlerId, selectedBrawlerProg.level, modeId);
        }}
        onCancelQueue={() => mpClient.cancelQueue()}
      />

      {/* ================= STARR DROP OPENER ================= */}
      {dropState && (
        <div
          onClick={handleDropTap}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060920]/90 cursor-pointer"
        >
          <div className="text-center animate-pop-in">
            {dropState.taps < 3 ? (
              <>
                <div className="font-brawl-jp text-2xl font-black text-yellow-300 text-stroke-md mb-4">
                  タップしてレア度を上げよう！ ({dropState.taps + 1} / 3)
                </div>
                <div
                  className="mx-auto transition-transform duration-150"
                  style={{ transform: `scale(${1 + dropState.taps * 0.18}) rotate(${dropState.taps % 2 === 0 ? -6 : 6}deg)` }}
                >
                  <StarrDropIcon
                    color={dropState.taps === 0 ? '#4ade80' : dropState.taps === 1 ? '#38bdf8' : dropState.reveal.color}
                    className="w-40 h-40 mx-auto"
                  />
                </div>
                <div className="mt-6 text-sm font-black text-white/85">画面をタップ</div>
              </>
            ) : (
              <>
                <div
                  className="font-brawl-jp text-4xl font-black text-stroke-lg mb-2"
                  style={{ color: dropState.reveal.color }}
                >
                  {dropState.reveal.rarity}！
                </div>
                <StarrDropIcon color={dropState.reveal.color} className="w-32 h-32 mx-auto mb-4" />
                <div className="rounded-2xl border-[4px] border-[#180c2e] bg-[#162259] px-8 py-4 shadow-[0_6px_0_#070416]">
                  <div className="font-brawl-jp text-2xl font-black text-yellow-300 text-stroke-sm">
                    {dropState.reveal.reward.labelJa}
                  </div>
                </div>
                <div className="mt-5 text-sm font-black text-sky-200">タップしてロビーへ戻る</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================= MATCH RESULT OVERLAY ================= */}
      {matchResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060920]/88 p-4">
          <div className="animate-pop-in w-full max-w-md rounded-3xl border-[4px] border-[#180c2e] bg-gradient-to-b from-[#1e3a8a] to-[#0b1335] p-6 text-center shadow-[0_10px_0_#070416]">
            <div
              className="font-brawl-jp text-4xl font-black text-stroke-xl"
              style={{ color: matchResult.victory ? '#ffe047' : '#fb7185' }}
            >
              {matchResult.draw ? '引き分け' : matchResult.victory ? '勝利！' : '敗北…'}
            </div>
            {matchResult.placement && (
              <div className="mt-1 text-lg font-black text-emerald-300">
                順位：{matchResult.placement}位 / 8人
              </div>
            )}
            {matchResult.isStarPlayer && (
              <div className="mt-1 inline-block rounded-lg bg-yellow-400 border-2 border-[#180c2e] px-3 py-0.5 text-xs font-black text-[#180c2e]">
                ★ スタープレイヤー
              </div>
            )}

            <div className="my-4 flex items-center justify-center">
              <BrawlerPortrait id={matchResult.brawlerId} className="w-24 h-24" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center mb-4">
              <div className="rounded-xl bg-[#0e1538] border-2 border-[#180c2e] p-2.5">
                <div className="text-[10px] font-black text-sky-200">トロフィー</div>
                <div
                  className="font-brawl text-2xl tabular-nums"
                  style={{ color: matchResult.trophyDelta >= 0 ? '#fde047' : '#fb7185' }}
                >
                  {matchResult.trophyDelta >= 0 ? `+${matchResult.trophyDelta}` : matchResult.trophyDelta}
                </div>
              </div>
              <div className="rounded-xl bg-[#0e1538] border-2 border-[#180c2e] p-2.5">
                <div className="text-[10px] font-black text-sky-200">撃破</div>
                <div className="font-brawl text-2xl text-white tabular-nums">{matchResult.kills}</div>
              </div>
              <div className="rounded-xl bg-[#0e1538] border-2 border-[#180c2e] p-2.5">
                <div className="text-[10px] font-black text-sky-200">ダメージ</div>
                <div className="font-brawl text-xl text-amber-300 tabular-nums">{matchResult.damageDealt}</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-sm font-black mb-5">
              <span className="flex items-center gap-1 text-yellow-300 tabular-nums">
                <CoinIcon className="w-5 h-5" />+{matchResult.coinsEarned}
              </span>
              <span className="text-cyan-300 tabular-nums">+{matchResult.xpEarned} パスXP</span>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  audio.click();
                  setMatchResult(null);
                }}
                className="brawl-btn brawl-btn-blue flex-1 rounded-2xl py-3 font-brawl-jp text-lg font-black text-white text-stroke-md"
              >
                ロビーへ
              </button>
              <button
                onClick={() => {
                  audio.click();
                  setMatchResult(null);
                  if (mpRoom && !mpRoom.isMatchmade) {
                    setRoomModalOpen(true);
                  } else {
                    setActiveMpMatch(null);
                    setScreen('loading');
                  }
                }}
                className="brawl-btn brawl-btn-yellow flex-1 rounded-2xl py-3 font-brawl-jp text-lg font-black text-white text-stroke-md"
              >
                {mpRoom && !mpRoom.isMatchmade ? 'ルームに戻る' : 'もう一度！'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast message */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border-[3px] border-[#0e0a20] bg-[#180c2e]/92 px-5 py-2 font-brawl-jp text-sm font-black text-yellow-300 shadow-[0_4px_0_#090418] animate-pop-in">
          {toast}
        </div>
      )}
    </div>
  );
}
