import { BrawlerId, GameModeId } from './types';

export interface RoomMember {
  id: string;
  name: string;
  brawlerId: BrawlerId;
  level: number;
  trophies: number;
  team: 'blue' | 'red' | 'solo';
  ready: boolean;
  isHost: boolean;
}

export interface RoomChatMessage {
  id: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface RoomState {
  code: string;
  modeId: GameModeId;
  status: 'waiting' | 'in_match';
  isMatchmade: boolean;
  members: RoomMember[];
  chat: RoomChatMessage[];
}

export interface PeerStatePacket {
  peerId: string;
  x: number;
  z: number;
  rotY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  gems: number;
  cubes: number;
  bountyStars: number;
}

export interface PeerShootPacket {
  peerId: string;
  dirX: number;
  dirZ: number;
  isSuper: boolean;
}

export interface ServerStats {
  online: number;
  activeRooms: number;
  queued: number;
}

type ListenerMap = {
  connected: (playerId: string) => void;
  disconnected: () => void;
  stats: (stats: ServerStats) => void;
  room_update: (room: RoomState | null) => void;
  queue_status: (data: { modeId: GameModeId; count: number } | null) => void;
  match_start: (room: RoomState) => void;
  peer_state: (data: PeerStatePacket) => void;
  peer_shoot: (data: PeerShootPacket) => void;
  peer_left: (peerId: string) => void;
  error: (message: string) => void;
};

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners: Partial<Record<keyof ListenerMap, Set<(...args: never[]) => void>>> = {};
  private reconnectTimer: number | null = null;
  private intentionalClose = false;
  public playerId: string | null = null;
  public connected = false;
  public room: RoomState | null = null;

  public connect() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    this.intentionalClose = false;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type ?? '');
        if (type === 'welcome') {
          this.playerId = String(msg.playerId);
          this.emit('connected', this.playerId);
        } else if (type === 'server_stats') {
          this.emit('stats', {
            online: Number(msg.online) || 1,
            activeRooms: Number(msg.activeRooms) || 0,
            queued: Number(msg.queued) || 0,
          });
        } else if (type === 'room_update') {
          this.room = msg.room as RoomState;
          this.emit('room_update', this.room);
        } else if (type === 'room_left') {
          this.room = null;
          this.emit('room_update', null);
        } else if (type === 'queue_status') {
          this.emit('queue_status', {
            modeId: msg.modeId as GameModeId,
            count: Number(msg.count) || 1,
          });
        } else if (type === 'queue_cancelled') {
          this.emit('queue_status', null);
        } else if (type === 'match_start') {
          this.room = msg.room as RoomState;
          this.emit('queue_status', null);
          this.emit('match_start', this.room);
        } else if (type === 'peer_state') {
          this.emit('peer_state', msg as unknown as PeerStatePacket);
        } else if (type === 'peer_shoot') {
          this.emit('peer_shoot', msg as unknown as PeerShootPacket);
        } else if (type === 'peer_left') {
          this.emit('peer_left', String(msg.peerId));
        } else if (type === 'error') {
          this.emit('error', String(msg.message ?? 'エラーが発生しました'));
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.ws = null;
        this.emit('disconnected');
        if (!this.intentionalClose) {
          this.reconnectTimer = window.setTimeout(() => this.connect(), 2500);
        }
      };
    } catch {
      this.connected = false;
    }
  }

  public on<K extends keyof ListenerMap>(event: K, fn: ListenerMap[K]): () => void {
    let set = this.listeners[event];
    if (!set) {
      set = new Set();
      this.listeners[event] = set;
    }
    const handler = fn as unknown as (...args: never[]) => void;
    set.add(handler);
    return () => {
      set?.delete(handler);
    };
  }

  private emit<K extends keyof ListenerMap>(event: K, ...args: Parameters<ListenerMap[K]>) {
    const set = this.listeners[event];
    if (!set) return;
    set.forEach((fn) => {
      (fn as unknown as (...a: Parameters<ListenerMap[K]>) => void)(...args);
    });
  }

  public send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public hello(name: string, brawlerId: BrawlerId, level: number, trophies: number) {
    this.send({ type: 'hello', name, brawlerId, level, trophies });
  }

  public createRoom(name: string, brawlerId: BrawlerId, level: number, modeId: GameModeId) {
    this.send({ type: 'create_room', name, brawlerId, level, modeId });
  }

  public joinRoom(code: string, name: string, brawlerId: BrawlerId, level: number) {
    this.send({ type: 'join_room', code, name, brawlerId, level });
  }

  public leaveRoom() {
    this.send({ type: 'leave_room' });
  }

  public switchTeam() {
    this.send({ type: 'update_member', switchTeam: true });
  }

  public updateMemberBrawler(brawlerId: BrawlerId, level: number) {
    this.send({ type: 'update_member', brawlerId, level });
  }

  public selectRoomMode(modeId: GameModeId) {
    this.send({ type: 'select_mode', modeId });
  }

  public sendChat(text: string) {
    this.send({ type: 'chat', text });
  }

  public startRoomMatch() {
    this.send({ type: 'start_match' });
  }

  public queueMatch(name: string, brawlerId: BrawlerId, level: number, modeId: GameModeId) {
    this.send({ type: 'queue_match', name, brawlerId, level, modeId });
  }

  public cancelQueue() {
    this.send({ type: 'cancel_queue' });
  }

  public sendBattleState(data: Omit<PeerStatePacket, 'peerId'>) {
    this.send({ type: 'battle_state', ...data });
  }

  public sendBattleShoot(dirX: number, dirZ: number, isSuper: boolean) {
    this.send({ type: 'battle_shoot', dirX, dirZ, isSuper });
  }

  public sendMatchEnd() {
    this.send({ type: 'match_end' });
  }

  public dispose() {
    this.intentionalClose = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }
}

export const mpClient = new MultiplayerClient();
