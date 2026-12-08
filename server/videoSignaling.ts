import type { Server as HttpServer } from 'http';
import { WebSocket, WebSocketServer } from 'ws';

export type VideoRole = 'patient' | 'doctor';

interface PeerEntry {
  peerId: string;
  role: VideoRole;
  name: string;
  socket: WebSocket;
  joinedAt: string;
}

interface RoomChatEntry {
  id: string;
  senderName: string;
  senderRole: VideoRole;
  text: string;
  timestamp: string;
}

interface VideoRoomState {
  roomId: string;
  peers: Map<string, PeerEntry>;
  messages: RoomChatEntry[];
  lastActivityAt: number;
}

const ROOM_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const MAX_ROOM_MESSAGES = 40;
const MAX_ROOMS = 500;
const ROOM_IDLE_TTL_MS = 10 * 60_000;
const SOCKET_MSG_WINDOW_MS = 10_000;
const SOCKET_MSG_LIMIT = 40;

function stripControlChars(str: string): string {
  return str.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

function sanitizeSdpPayload(raw: unknown): { type: 'offer' | 'answer'; sdp: string } | null {
  if (!isPlainObject(raw)) return null;
  const type = raw.type;
  const sdp = raw.sdp;
  if ((type !== 'offer' && type !== 'answer') || typeof sdp !== 'string') return null;
  if (sdp.length === 0 || sdp.length > 32_768) return null;
  return { type, sdp };
}

function sanitizeIceCandidate(
  raw: unknown
): { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null } | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.candidate !== 'string' || raw.candidate.length > 2048) return null;
  return {
    candidate: raw.candidate,
    sdpMid: typeof raw.sdpMid === 'string' ? raw.sdpMid.slice(0, 64) : null,
    sdpMLineIndex:
      typeof raw.sdpMLineIndex === 'number' &&
      Number.isInteger(raw.sdpMLineIndex) &&
      raw.sdpMLineIndex >= 0 &&
      raw.sdpMLineIndex <= 32
        ? raw.sdpMLineIndex
        : null,
  };
}

function isAllowedWebSocketOrigin(req: import('http').IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients (CLI / server tests) have no Origin header
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
    const hostHeader = (Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim().toLowerCase();
    if (!hostHeader) return false;
    if (originHost === hostHeader) return true;
    // Allow localhost <-> 127.0.0.1 loopback in local dev
    const originName = originHost.split(':')[0];
    const reqName = hostHeader.split(':')[0];
    return (
      (originName === 'localhost' || originName === '127.0.0.1') &&
      (reqName === 'localhost' || reqName === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

export function attachVideoSignalingServer(httpServer: HttpServer): void {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/video',
    maxPayload: 48 * 1024,
    verifyClient: (info, done) => {
      if (!isAllowedWebSocketOrigin(info.req)) {
        done(false, 403, 'Forbidden WebSocket origin');
        return;
      }
      done(true);
    },
  });

  const rooms = new Map<string, VideoRoomState>();

  const sendJson = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToRoom = (room: VideoRoomState, payload: unknown, excludePeerId?: string) => {
    for (const peer of room.peers.values()) {
      if (excludePeerId && peer.peerId === excludePeerId) continue;
      sendJson(peer.socket, payload);
    }
  };

  const serializePeers = (room: VideoRoomState) =>
    Array.from(room.peers.values()).map((p) => ({
      peerId: p.peerId,
      role: p.role,
      name: p.name,
      joinedAt: p.joinedAt,
    }));

  // Periodically prune idle empty rooms
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [roomId, room] of rooms.entries()) {
      if (room.peers.size === 0 && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        rooms.delete(roomId);
      }
    }
  }, 60_000);
  cleanupTimer.unref?.();

  wss.on('connection', (ws) => {
    let activeRoomId: string | null = null;
    let activePeerId: string | null = null;
    let recentTimestamps: number[] = [];

    const checkSocketRateLimit = (): boolean => {
      const now = Date.now();
      const cutoff = now - SOCKET_MSG_WINDOW_MS;
      recentTimestamps = recentTimestamps.filter((ts) => ts > cutoff);
      if (recentTimestamps.length >= SOCKET_MSG_LIMIT) {
        return false;
      }
      recentTimestamps.push(now);
      return true;
    };

    const leaveCurrentRoom = () => {
      if (!activeRoomId || !activePeerId) return;
      const room = rooms.get(activeRoomId);
      if (room) {
        const removed = room.peers.get(activePeerId);
        room.peers.delete(activePeerId);
        room.lastActivityAt = Date.now();
        if (removed) {
          broadcastToRoom(room, {
            type: 'peer:left',
            peerId: removed.peerId,
            role: removed.role,
            name: removed.name,
            peers: serializePeers(room),
          });
        }
        if (room.peers.size === 0 && room.messages.length === 0) {
          rooms.delete(activeRoomId);
        }
      }
      activeRoomId = null;
      activePeerId = null;
    };

    ws.on('message', (raw) => {
      if (!checkSocketRateLimit()) {
        sendJson(ws, { type: 'room:error', error: 'Message rate limit exceeded. Please slow down.' });
        return;
      }

      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString()) as unknown;
        if (!isPlainObject(parsed)) return;
        msg = parsed;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'room:join') {
        const rawRoomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
        if (!ROOM_ID_RE.test(rawRoomId)) {
          sendJson(ws, { type: 'room:error', error: 'Invalid room ID.' });
          return;
        }

        leaveCurrentRoom();

        const role: VideoRole = msg.role === 'doctor' ? 'doctor' : 'patient';
        const cleanName = typeof msg.name === 'string' ? stripControlChars(msg.name) : '';
        const name = cleanName
          ? cleanName.slice(0, 80)
          : role === 'doctor'
          ? 'Clinician'
          : 'Patient';
        const peerId = `peer_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

        let room = rooms.get(rawRoomId);
        if (!room) {
          if (rooms.size >= MAX_ROOMS) {
            // Reclaim oldest empty room first
            for (const [id, candidate] of rooms.entries()) {
              if (candidate.peers.size === 0) {
                rooms.delete(id);
                if (rooms.size < MAX_ROOMS) break;
              }
            }
          }
          if (rooms.size >= MAX_ROOMS) {
            sendJson(ws, {
              type: 'room:error',
              error: 'Server consultation rooms are at capacity. Please try again shortly.',
            });
            return;
          }
          room = {
            roomId: rawRoomId,
            peers: new Map(),
            messages: [],
            lastActivityAt: Date.now(),
          };
          rooms.set(rawRoomId, room);
        }

        // Prevent stale socket duplication if > 6 peers
        if (room.peers.size >= 6) {
          sendJson(ws, { type: 'room:error', error: 'Consultation room is currently full.' });
          return;
        }

        const peer: PeerEntry = {
          peerId,
          role,
          name,
          socket: ws,
          joinedAt: new Date().toISOString(),
        };
        room.peers.set(peerId, peer);
        room.lastActivityAt = Date.now();
        activeRoomId = rawRoomId;
        activePeerId = peerId;

        sendJson(ws, {
          type: 'room:state',
          roomId: rawRoomId,
          selfPeerId: peerId,
          peers: serializePeers(room),
          messages: room.messages,
        });

        broadcastToRoom(
          room,
          {
            type: 'peer:joined',
            peerId: peer.peerId,
            role: peer.role,
            name: peer.name,
            peers: serializePeers(room),
          },
          peerId
        );
        return;
      }

      if (!activeRoomId || !activePeerId) return;
      const room = rooms.get(activeRoomId);
      const selfPeer = room?.peers.get(activePeerId);
      if (!room || !selfPeer) return;
      room.lastActivityAt = Date.now();

      if (type === 'webrtc:offer' || type === 'webrtc:answer') {
        const sdp = sanitizeSdpPayload(msg.sdp);
        if (!sdp) return;
        const targetPeerId = typeof msg.targetPeerId === 'string' ? msg.targetPeerId : '';
        const payload = {
          type,
          fromPeerId: selfPeer.peerId,
          fromRole: selfPeer.role,
          fromName: selfPeer.name,
          sdp,
        };
        if (targetPeerId) {
          const target = room.peers.get(targetPeerId);
          if (target) sendJson(target.socket, payload);
        } else {
          broadcastToRoom(room, payload, selfPeer.peerId);
        }
        return;
      }

      if (type === 'webrtc:ice') {
        const candidate = sanitizeIceCandidate(msg.candidate);
        if (!candidate) return;
        const targetPeerId = typeof msg.targetPeerId === 'string' ? msg.targetPeerId : '';
        const payload = {
          type,
          fromPeerId: selfPeer.peerId,
          fromRole: selfPeer.role,
          fromName: selfPeer.name,
          candidate,
        };
        if (targetPeerId) {
          const target = room.peers.get(targetPeerId);
          if (target) sendJson(target.socket, payload);
        } else {
          broadcastToRoom(room, payload, selfPeer.peerId);
        }
        return;
      }

      if (type === 'chat:send') {
        const text = typeof msg.text === 'string' ? stripControlChars(msg.text).slice(0, 800) : '';
        if (!text) return;
        const entry: RoomChatEntry = {
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: selfPeer.name,
          senderRole: selfPeer.role,
          text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        room.messages = [...room.messages, entry].slice(-MAX_ROOM_MESSAGES);
        broadcastToRoom(room, {
          type: 'chat:message',
          message: entry,
        });
      }
    });

    ws.on('close', leaveCurrentRoom);
    ws.on('error', leaveCurrentRoom);
  });
}

