import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

type GameModeId = 'gem_grab' | 'showdown' | 'brawl_ball' | 'bounty';
type BrawlerId = 'rikot' | 'kolton' | 'brudo' | 'piperla' | 'dinabom' | 'speek';
type TeamId = 'blue' | 'red' | 'solo';

interface RoomMember {
  id: string;
  name: string;
  brawlerId: BrawlerId;
  level: number;
  trophies: number;
  team: TeamId;
  ready: boolean;
  isHost: boolean;
}

interface ChatMessage {
  id: string;
  senderName: string;
  text: string;
  timestamp: number;
}

interface RoomState {
  code: string;
  modeId: GameModeId;
  status: 'waiting' | 'in_match';
  isMatchmade: boolean;
  members: RoomMember[];
  chat: ChatMessage[];
}

interface ClientConn {
  id: string;
  ws: WebSocket;
  name: string;
  brawlerId: BrawlerId;
  level: number;
  trophies: number;
  roomCode: string | null;
  queueMode: GameModeId | null;
}

const VALID_MODES: Set<string> = new Set(['gem_grab', 'showdown', 'brawl_ball', 'bounty']);
const VALID_BRAWLERS: Set<string> = new Set(['rikot', 'kolton', 'brudo', 'piperla', 'dinabom', 'speek']);
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const clients = new Map<string, ClientConn>();
const rooms = new Map<string, { state: RoomState; sockets: Map<string, ClientConn>; queueTimer?: NodeJS.Timeout }>();
const queues = new Map<GameModeId, string[]>();

function randId(len = 8): string {
  let out = '';
  for (let i = 0; i < len; i++) out += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  return out;
}

function makeRoomCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = randId(6);
    if (!rooms.has(code)) return code;
  }
  return randId(6);
}

function cleanText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.trim().slice(0, maxLen) || fallback;
}

function send(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(code: string, payload: Record<string, unknown>, excludeId?: string) {
  const room = rooms.get(code);
  if (!room) return;
  for (const [id, c] of room.sockets) {
    if (excludeId && id === excludeId) continue;
    send(c.ws, payload);
  }
}

function broadcastStats() {
  const online = clients.size;
  const activeRooms = rooms.size;
  let queued = 0;
  for (const arr of queues.values()) queued += arr.length;
  for (const c of clients.values()) {
    send(c.ws, { type: 'server_stats', online, activeRooms, queued });
  }
}

function leaveQueue(client: ClientConn) {
  if (!client.queueMode) return;
  const arr = queues.get(client.queueMode);
  if (arr) {
    const idx = arr.indexOf(client.id);
    if (idx !== -1) arr.splice(idx, 1);
  }
  client.queueMode = null;
}

function leaveRoom(client: ClientConn) {
  const code = client.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  client.roomCode = null;
  if (!room) return;

  room.sockets.delete(client.id);
  room.state.members = room.state.members.filter((m) => m.id !== client.id);

  if (room.state.members.length === 0) {
    if (room.queueTimer) clearTimeout(room.queueTimer);
    rooms.delete(code);
  } else {
    if (!room.state.members.some((m) => m.isHost)) {
      room.state.members[0].isHost = true;
    }
    broadcastRoom(code, { type: 'room_update', room: room.state });
    broadcastRoom(code, { type: 'peer_left', peerId: client.id });
  }
  broadcastStats();
}

function assignTeam(room: RoomState): TeamId {
  if (room.modeId === 'showdown') return 'solo';
  const blue = room.members.filter((m) => m.team === 'blue').length;
  const red = room.members.filter((m) => m.team === 'red').length;
  return blue <= red ? 'blue' : 'red';
}

function createAndJoinRoom(client: ClientConn, modeId: GameModeId, isMatchmade = false): RoomState {
  leaveQueue(client);
  leaveRoom(client);
  const code = makeRoomCode();
  const team: TeamId = modeId === 'showdown' ? 'solo' : 'blue';
  const member: RoomMember = {
    id: client.id,
    name: client.name,
    brawlerId: client.brawlerId,
    level: client.level,
    trophies: client.trophies,
    team,
    ready: true,
    isHost: true,
  };
  const state: RoomState = {
    code,
    modeId,
    status: 'waiting',
    isMatchmade,
    members: [member],
    chat: [
      {
        id: randId(6),
        senderName: 'システム',
        text: isMatchmade
          ? 'オンラインマッチ成立！まもなく開始します'
          : `ルーム「${code}」を作成しました！コードを友達に共有しよう`,
        timestamp: Date.now(),
      },
    ],
  };
  const sockets = new Map<string, ClientConn>();
  sockets.set(client.id, client);
  rooms.set(code, { state, sockets });
  client.roomCode = code;
  send(client.ws, { type: 'room_update', room: state });
  broadcastStats();
  return state;
}

function tryStartMatchmade(modeId: GameModeId) {
  const arr = queues.get(modeId) ?? [];
  const valid = arr.map((id) => clients.get(id)).filter((c): c is ClientConn => Boolean(c && c.queueMode === modeId));
  if (valid.length === 0) return;

  const maxPlayers = modeId === 'showdown' ? 8 : 6;
  const batch = valid.slice(0, maxPlayers);
  queues.set(modeId, valid.slice(maxPlayers).map((c) => c.id));

  const host = batch[0];
  const state = createAndJoinRoom(host, modeId, true);
  const room = rooms.get(state.code);
  if (!room) return;

  for (let i = 1; i < batch.length; i++) {
    const c = batch[i];
    leaveQueue(c);
    leaveRoom(c);
    const m: RoomMember = {
      id: c.id,
      name: c.name,
      brawlerId: c.brawlerId,
      level: c.level,
      trophies: c.trophies,
      team: assignTeam(room.state),
      ready: true,
      isHost: false,
    };
    room.state.members.push(m);
    room.sockets.set(c.id, c);
    c.roomCode = state.code;
  }

  room.state.status = 'in_match';
  broadcastRoom(state.code, { type: 'room_update', room: room.state });
  broadcastRoom(state.code, { type: 'match_start', room: room.state });
  broadcastStats();
}

async function boot() {
  const app = express();
  const server = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/rooms/stats', (_req, res) => {
    let queued = 0;
    for (const arr of queues.values()) queued += arr.length;
    res.json({
      online: clients.size,
      activeRooms: rooms.size,
      queued,
    });
  });

  // WebSocket server attached on /ws
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const id = `p_${randId(8)}`;
    const client: ClientConn = {
      id,
      ws,
      name: 'ブロウラー',
      brawlerId: 'rikot',
      level: 7,
      trophies: 0,
      roomCode: null,
      queueMode: null,
    };
    clients.set(id, client);

    send(ws, { type: 'welcome', playerId: id });
    broadcastStats();

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'hello') {
        client.name = cleanText(msg.name, 14, 'ブロウラー');
        if (typeof msg.brawlerId === 'string' && VALID_BRAWLERS.has(msg.brawlerId)) {
          client.brawlerId = msg.brawlerId as BrawlerId;
        }
        client.level = Math.max(1, Math.min(11, Number(msg.level) || 1));
        client.trophies = Math.max(0, Math.min(100000, Number(msg.trophies) || 0));
        return;
      }

      if (type === 'create_room') {
        const modeId: GameModeId = typeof msg.modeId === 'string' && VALID_MODES.has(msg.modeId)
          ? (msg.modeId as GameModeId)
          : 'gem_grab';
        client.name = cleanText(msg.name, 14, client.name);
        if (typeof msg.brawlerId === 'string' && VALID_BRAWLERS.has(msg.brawlerId)) client.brawlerId = msg.brawlerId as BrawlerId;
        client.level = Math.max(1, Math.min(11, Number(msg.level) || client.level));
        createAndJoinRoom(client, modeId, false);
        return;
      }

      if (type === 'join_room') {
        const code = cleanText(msg.code, 8).toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'error', message: `ルーム「${code}」が見つかりません` });
          return;
        }
        const cap = room.state.modeId === 'showdown' ? 8 : 6;
        if (room.state.members.length >= cap) {
          send(ws, { type: 'error', message: 'ルームが満員です' });
          return;
        }
        if (room.state.status === 'in_match') {
          send(ws, { type: 'error', message: 'このルームは現在試合中です' });
          return;
        }
        leaveQueue(client);
        leaveRoom(client);
        client.name = cleanText(msg.name, 14, client.name);
        if (typeof msg.brawlerId === 'string' && VALID_BRAWLERS.has(msg.brawlerId)) client.brawlerId = msg.brawlerId as BrawlerId;
        client.level = Math.max(1, Math.min(11, Number(msg.level) || client.level));

        const member: RoomMember = {
          id: client.id,
          name: client.name,
          brawlerId: client.brawlerId,
          level: client.level,
          trophies: client.trophies,
          team: assignTeam(room.state),
          ready: true,
          isHost: false,
        };
        room.state.members.push(member);
        room.sockets.set(client.id, client);
        client.roomCode = code;
        room.state.chat.push({
          id: randId(6),
          senderName: 'システム',
          text: `${client.name} が入室しました`,
          timestamp: Date.now(),
        });
        if (room.state.chat.length > 30) room.state.chat.shift();
        broadcastRoom(code, { type: 'room_update', room: room.state });
        broadcastStats();
        return;
      }

      if (type === 'leave_room') {
        leaveRoom(client);
        send(ws, { type: 'room_left' });
        return;
      }

      if (type === 'update_member') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const m = room.state.members.find((x) => x.id === client.id);
        if (!m) return;
        if (typeof msg.brawlerId === 'string' && VALID_BRAWLERS.has(msg.brawlerId)) {
          m.brawlerId = msg.brawlerId as BrawlerId;
          client.brawlerId = m.brawlerId;
        }
        if (typeof msg.level === 'number') m.level = Math.max(1, Math.min(11, msg.level));
        if (typeof msg.ready === 'boolean') m.ready = msg.ready;
        if (msg.switchTeam && room.state.modeId !== 'showdown') {
          m.team = m.team === 'blue' ? 'red' : 'blue';
        }
        broadcastRoom(room.state.code, { type: 'room_update', room: room.state });
        return;
      }

      if (type === 'select_mode') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const me = room.state.members.find((x) => x.id === client.id);
        if (!me?.isHost) return;
        if (typeof msg.modeId === 'string' && VALID_MODES.has(msg.modeId)) {
          room.state.modeId = msg.modeId as GameModeId;
          room.state.members.forEach((m, idx) => {
            m.team = room.state.modeId === 'showdown' ? 'solo' : idx % 2 === 0 ? 'blue' : 'red';
          });
          broadcastRoom(room.state.code, { type: 'room_update', room: room.state });
        }
        return;
      }

      if (type === 'chat') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const text = cleanText(msg.text, 80);
        if (!text) return;
        room.state.chat.push({
          id: randId(6),
          senderName: client.name,
          text,
          timestamp: Date.now(),
        });
        if (room.state.chat.length > 30) room.state.chat.shift();
        broadcastRoom(room.state.code, { type: 'room_update', room: room.state });
        return;
      }

      if (type === 'start_match') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const me = room.state.members.find((x) => x.id === client.id);
        if (!me?.isHost) return;
        room.state.status = 'in_match';
        broadcastRoom(room.state.code, { type: 'room_update', room: room.state });
        broadcastRoom(room.state.code, { type: 'match_start', room: room.state });
        return;
      }

      if (type === 'queue_match') {
        const modeId: GameModeId = typeof msg.modeId === 'string' && VALID_MODES.has(msg.modeId)
          ? (msg.modeId as GameModeId)
          : 'gem_grab';
        client.name = cleanText(msg.name, 14, client.name);
        if (typeof msg.brawlerId === 'string' && VALID_BRAWLERS.has(msg.brawlerId)) client.brawlerId = msg.brawlerId as BrawlerId;
        client.level = Math.max(1, Math.min(11, Number(msg.level) || client.level));
        leaveQueue(client);
        leaveRoom(client);
        const arr = queues.get(modeId) ?? [];
        arr.push(client.id);
        queues.set(modeId, arr);
        client.queueMode = modeId;
        send(ws, { type: 'queue_status', modeId, count: arr.length });
        broadcastStats();

        // Start immediately when 2+ real players queue, or fill remaining slots with AI after 3s
        if (arr.length >= 2) {
          tryStartMatchmade(modeId);
        } else {
          setTimeout(() => {
            if (client.queueMode === modeId && clients.has(client.id)) {
              tryStartMatchmade(modeId);
            }
          }, 3000);
        }
        return;
      }

      if (type === 'cancel_queue') {
        leaveQueue(client);
        send(ws, { type: 'queue_cancelled' });
        broadcastStats();
        return;
      }

      // Live in-match relay
      if (type === 'battle_state' && client.roomCode) {
        broadcastRoom(
          client.roomCode,
          {
            type: 'peer_state',
            peerId: client.id,
            x: Number(msg.x) || 0,
            z: Number(msg.z) || 0,
            rotY: Number(msg.rotY) || 0,
            hp: Number(msg.hp) || 0,
            maxHp: Number(msg.maxHp) || 1,
            alive: Boolean(msg.alive),
            gems: Number(msg.gems) || 0,
            cubes: Number(msg.cubes) || 0,
            bountyStars: Number(msg.bountyStars) || 0,
          },
          client.id,
        );
        return;
      }

      if (type === 'battle_shoot' && client.roomCode) {
        broadcastRoom(
          client.roomCode,
          {
            type: 'peer_shoot',
            peerId: client.id,
            dirX: Number(msg.dirX) || 0,
            dirZ: Number(msg.dirZ) || 1,
            isSuper: Boolean(msg.isSuper),
          },
          client.id,
        );
        return;
      }

      if (type === 'match_end' && client.roomCode) {
        const room = rooms.get(client.roomCode);
        if (room) {
          room.state.status = 'waiting';
          broadcastRoom(room.state.code, { type: 'room_update', room: room.state });
        }
      }
    });

    ws.on('close', () => {
      leaveQueue(client);
      leaveRoom(client);
      clients.delete(id);
      broadcastStats();
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const idx = path.join(distDir, 'index.html');
      if (fs.existsSync(idx)) res.sendFile(idx);
      else res.status(404).send('Not built');
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`BrawlArc server listening on http://0.0.0.0:${port}`);
  });
}

boot().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
