import React, { useState } from 'react';
import { ArrowLeftRight, Copy, Check, LogOut, Send, Users, Wifi, WifiOff, X } from 'lucide-react';
import { audio } from '../game/audio';
import { GAME_MODES, MODE_MAP } from '../game/data';
import { RoomState, ServerStats } from '../game/multiplayerClient';
import { GameModeId, PlayerProfile } from '../game/types';
import { BrawlerPortrait } from './BrawlerPortrait';

interface RoomModalProps {
  open: boolean;
  connected: boolean;
  stats: ServerStats;
  room: RoomState | null;
  playerId: string | null;
  profile: PlayerProfile;
  queueInfo: { modeId: GameModeId; count: number } | null;
  onClose: () => void;
  onCreateRoom: (modeId: GameModeId) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onSwitchTeam: () => void;
  onSelectRoomMode: (modeId: GameModeId) => void;
  onSendChat: (text: string) => void;
  onStartMatch: () => void;
  onQueueMatch: (modeId: GameModeId) => void;
  onCancelQueue: () => void;
}

export const RoomModal: React.FC<RoomModalProps> = ({
  open,
  connected,
  stats,
  room,
  playerId,
  profile,
  queueInfo,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSwitchTeam,
  onSelectRoomMode,
  onSendChat,
  onStartMatch,
  onQueueMatch,
  onCancelQueue,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const isHost = room?.members.some((m) => m.id === playerId && m.isHost) ?? false;
  const blueTeam = room?.members.filter((m) => m.team === 'blue' || m.team === 'solo') ?? [];
  const redTeam = room?.members.filter((m) => m.team === 'red') ?? [];
  const activeMode = room ? MODE_MAP[room.modeId] : MODE_MAP[profile.selectedModeId];

  const handleCopy = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    audio.click();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatText('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06091f]/82 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !queueInfo) {
          audio.click();
          onClose();
        }
      }}
    >
      <div className="animate-pop-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-[4px] border-[#0e0a20] bg-gradient-to-b from-[#1e3a8a] via-[#132259] to-[#0b1335] shadow-[0_10px_0_#070416]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[4px] border-[#0e0a20] bg-gradient-to-r from-[#0ea5e9] via-[#2563eb] to-[#4f46e5] px-5 py-3">
          <div className="flex items-center gap-3">
            <Users className="w-7 h-7 text-yellow-300 stroke-[2.5]" />
            <div>
              <h2 className="font-brawl-jp text-xl sm:text-2xl font-black text-white text-stroke-md leading-none">
                {room ? `フレンドルーム：${room.code}` : 'オンライン対戦・ルーム戦'}
              </h2>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-black text-sky-100">
                {connected ? (
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Wifi className="w-3.5 h-3.5" />オンライン接続中
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rose-300">
                    <WifiOff className="w-3.5 h-3.5" />再接続中…
                  </span>
                )}
                <span>·</span>
                <span className="tabular-nums">接続 {stats.online}人</span>
                <span>·</span>
                <span className="tabular-nums">部屋 {stats.activeRooms}室</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              audio.click();
              onClose();
            }}
            className="brawl-btn brawl-btn-red flex h-10 w-10 items-center justify-center rounded-xl text-white"
            aria-label="閉じる"
          >
            <X className="w-6 h-6 stroke-[3]" />
          </button>
        </div>

        <div className="brawl-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ============ QUEUEING OVERLAY ============ */}
          {queueInfo && (
            <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
              <div className="font-brawl-jp text-3xl font-black text-yellow-300 text-stroke-lg">
                オンライン対戦を検索中…
              </div>
              <div className="text-sm font-black text-cyan-200">
                モード：{MODE_MAP[queueInfo.modeId].nameJa} · 待機中 {queueInfo.count} 人
              </div>
              <div className="text-xs font-bold text-white/80">
                他のプレイヤーが参加すると即マッチング（いない場合は3秒後にAIと混合開始）
              </div>
              <button
                onClick={() => {
                  audio.click();
                  onCancelQueue();
                }}
                className="brawl-btn brawl-btn-red mt-2 rounded-2xl px-8 py-2.5 font-brawl-jp text-base font-black text-white text-stroke-sm"
              >
                キャンセル
              </button>
            </div>
          )}

          {/* ============ NO ROOM YET: CREATE / JOIN / MATCHMAKE ============ */}
          {!room && !queueInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quick Online Match */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border-[3.5px] border-[#0e0a20] bg-[#101944] p-5 shadow-[0_5px_0_#070416]">
                <div>
                  <div className="text-xs font-black text-emerald-300">リアルタイム対戦</div>
                  <div className="font-brawl-jp text-2xl font-black text-white text-stroke-sm mt-0.5">
                    オンラインランダムマッチ
                  </div>
                  <div className="text-xs font-bold text-sky-100 mt-1.5">
                    現在選択中の「{MODE_MAP[profile.selectedModeId].nameJa}」で同じWebSocketサーバー上のプレイヤーと対戦します。
                  </div>
                </div>
                <button
                  disabled={!connected}
                  onClick={() => {
                    audio.click();
                    onQueueMatch(profile.selectedModeId);
                  }}
                  className="brawl-btn brawl-btn-yellow w-full rounded-2xl py-3 font-brawl-jp text-xl font-black text-white text-stroke-md disabled:opacity-55"
                >
                  オンライン検索
                </button>
              </div>

              {/* Create / Join Custom Room */}
              <div className="flex flex-col gap-4 rounded-2xl border-[3.5px] border-[#0e0a20] bg-[#101944] p-5 shadow-[0_5px_0_#070416]">
                <div>
                  <div className="text-xs font-black text-yellow-300">カスタム対戦</div>
                  <div className="font-brawl-jp text-2xl font-black text-white text-stroke-sm mt-0.5">
                    フレンドルーム（ルーム戦）
                  </div>
                  <div className="text-xs font-bold text-sky-100 mt-1">
                    6桁のルームコードを友達に共有して、青/赤チーム選択・チャット付きのカスタム戦！
                  </div>
                </div>

                <button
                  disabled={!connected}
                  onClick={() => {
                    audio.click();
                    onCreateRoom(profile.selectedModeId);
                  }}
                  className="brawl-btn brawl-btn-green w-full rounded-2xl py-2.5 font-brawl-jp text-lg font-black text-white text-stroke-sm disabled:opacity-55"
                >
                  新しいルームを作成
                </button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (joinCode.trim().length >= 4) {
                      audio.click();
                      onJoinRoom(joinCode.trim().toUpperCase());
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                    placeholder="ルームコード（例: AB12CD）"
                    className="flex-1 rounded-xl border-[2.5px] border-[#0e0a20] bg-[#0a0f2b] px-3 py-2 font-brawl text-sm uppercase tracking-widest text-yellow-300 placeholder:text-slate-400 focus:outline-none focus:border-yellow-400"
                  />
                  <button
                    type="submit"
                    disabled={!connected || joinCode.trim().length < 4}
                    className="brawl-btn brawl-btn-blue rounded-xl px-5 py-2 text-sm font-black text-white disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    参加
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ============ INSIDE WAITING ROOM ============ */}
          {room && !queueInfo && (
            <div className="space-y-4">
              {/* Top room controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#0e0a20] bg-[#0d1438] p-3">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="text-[10px] font-black text-sky-300">ルームコード</div>
                    <div className="font-brawl text-2xl text-yellow-300 tracking-widest leading-none">
                      {room.code}
                    </div>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="brawl-btn brawl-btn-blue flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'コピー済' : 'コピー'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {room.modeId !== 'showdown' && (
                    <button
                      onClick={() => {
                        audio.click();
                        onSwitchTeam();
                      }}
                      className="brawl-btn brawl-btn-slate flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      チーム切替
                    </button>
                  )}
                  <button
                    onClick={() => {
                      audio.click();
                      onLeaveRoom();
                    }}
                    className="brawl-btn brawl-btn-red flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white"
                  >
                    <LogOut className="w-4 h-4" />
                    退出
                  </button>
                </div>
              </div>

              {/* Host mode picker */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black text-sky-200">モード：</span>
                {GAME_MODES.map((m) => (
                  <button
                    key={m.id}
                    disabled={!isHost}
                    onClick={() => {
                      audio.click();
                      onSelectRoomMode(m.id);
                    }}
                    className={`rounded-lg border-2 px-3 py-1 text-xs font-black transition-colors ${
                      room.modeId === m.id
                        ? 'border-yellow-300 bg-yellow-400 text-[#180c2e]'
                        : 'border-[#0e0a20] bg-[#142054] text-white'
                    } ${isHost ? 'cursor-pointer hover:brightness-110' : 'opacity-80 cursor-default'}`}
                  >
                    {m.nameJa}
                  </button>
                ))}
              </div>

              {/* Team slots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-2xl border-[3px] border-[#38bdf8] bg-[#0e214d]/90 p-3">
                  <div className="font-brawl-jp text-sm font-black text-sky-300 mb-2">
                    {room.modeId === 'showdown' ? `参加プレイヤー (${room.members.length}/8)` : `青チーム (${blueTeam.length}/3)`}
                  </div>
                  <div className="space-y-2">
                    {blueTeam.map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-xl border-2 border-[#0e0a20] bg-[#132c68] px-2.5 py-1.5">
                        <div className="flex items-center gap-2">
                          <BrawlerPortrait id={m.brawlerId} className="w-10 h-10" />
                          <div>
                            <div className="text-xs font-black text-white">
                              {m.name} {m.id === playerId && <span className="text-yellow-300">(あなた)</span>}
                            </div>
                            <div className="text-[10px] font-bold text-sky-200">
                              Lv.{m.level} {m.isHost && '· ホスト'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {room.modeId !== 'showdown' && (
                  <div className="rounded-2xl border-[3px] border-[#fb7185] bg-[#451326]/90 p-3">
                    <div className="font-brawl-jp text-sm font-black text-rose-300 mb-2">
                      赤チーム ({redTeam.length}/3)
                    </div>
                    <div className="space-y-2">
                      {redTeam.length === 0 ? (
                        <div className="py-4 text-center text-xs font-bold text-rose-200/75">
                          空枠は試合開始時にAIファイターが自動補充
                        </div>
                      ) : (
                        redTeam.map((m) => (
                          <div key={m.id} className="flex items-center justify-between rounded-xl border-2 border-[#0e0a20] bg-[#5c1932] px-2.5 py-1.5">
                            <div className="flex items-center gap-2">
                              <BrawlerPortrait id={m.brawlerId} className="w-10 h-10" />
                              <div>
                                <div className="text-xs font-black text-white">
                                  {m.name} {m.id === playerId && <span className="text-yellow-300">(あなた)</span>}
                                </div>
                                <div className="text-[10px] font-bold text-rose-200">
                                  Lv.{m.level} {m.isHost && '· ホスト'}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Room Chat */}
              <div className="rounded-2xl border-[3px] border-[#0e0a20] bg-[#0b102c] p-3">
                <div className="brawl-scroll max-h-28 overflow-y-auto space-y-1 mb-2 pr-1">
                  {room.chat.map((c) => (
                    <div key={c.id} className="text-xs">
                      <span className="font-black text-yellow-300">{c.senderName}: </span>
                      <span className="font-bold text-white/95">{c.text}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleChatSubmit} className="flex gap-2">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value.slice(0, 80))}
                    placeholder="ルームチャットを入力…"
                    className="flex-1 rounded-xl border-2 border-[#0e0a20] bg-[#16204e] px-3 py-1.5 text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="brawl-btn brawl-btn-blue flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-black text-white"
                  >
                    <Send className="w-3.5 h-3.5" />
                    送信
                  </button>
                </form>
              </div>

              {/* Start match action */}
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-bold text-sky-200">
                  {activeMode.nameJa}（{activeMode.formatLabel}）· 不足枠はAIで自動補充されます
                </div>
                {isHost ? (
                  <button
                    onClick={() => {
                      audio.click();
                      onStartMatch();
                    }}
                    className="brawl-btn brawl-btn-yellow rounded-2xl px-8 py-3 font-brawl-jp text-xl font-black text-white text-stroke-md whitespace-nowrap"
                  >
                    試合開始！
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#142054] border-2 border-[#0e0a20] px-5 py-2.5 text-sm font-black text-yellow-300">
                    ホストの開始待ち…
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
