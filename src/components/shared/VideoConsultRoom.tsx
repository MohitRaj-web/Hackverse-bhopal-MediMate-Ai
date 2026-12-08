import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  UserRound,
  Video,
  VideoOff,
} from 'lucide-react';
import type { AppLanguage } from '../../types';
import { UI_COPY } from '../../i18n';
import { sanitizeExternalHttpUrl } from '../../utils/validation';

interface RoomPeer {
  peerId: string;
  role: 'patient' | 'doctor';
  name: string;
  joinedAt: string;
}

interface RoomChatMessage {
  id: string;
  senderName: string;
  senderRole: 'patient' | 'doctor';
  text: string;
  timestamp: string;
}

interface VideoConsultRoomProps {
  roomId: string;
  userRole: 'patient' | 'doctor';
  userName: string;
  peerLabel: string;
  language: AppLanguage;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export const VideoConsultRoom: React.FC<VideoConsultRoomProps> = ({
  roomId,
  userRole,
  userName,
  peerLabel,
  language,
}) => {
  const copy = UI_COPY[language].video;
  const safeRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'medimate_room';

  const [wsSupported, setWsSupported] = useState(true);
  const [backupUrl, setBackupUrl] = useState<string>(
    `https://meet.jit.si/MediMate-${safeRoomId}`
  );
  const [inCall, setInCall] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [peers, setPeers] = useState<RoomPeer[]>([]);
  const [selfPeerId, setSelfPeerId] = useState<string | null>(null);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [hasLocalAudio, setHasLocalAudio] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [callSeconds, setCallSeconds] = useState(0);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [copiedRoom, setCopiedRoom] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const remotePeerIdRef = useRef<string | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const intentionalCloseRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/video/room?roomId=${encodeURIComponent(safeRoomId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { wsSupported?: boolean; backupUrl?: string } | null) => {
        if (!active || !data) return;
        setWsSupported(data.wsSupported !== false);
        const safeBackup = sanitizeExternalHttpUrl(data.backupUrl);
        if (safeBackup) setBackupUrl(safeBackup);
      })
      .catch(() => {
        // Keep default fallback
      });
    return () => {
      active = false;
    };
  }, [safeRoomId]);

  const cleanupCallResources = useCallback(() => {
    intentionalCloseRef.current = true;
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    remotePeerIdRef.current = null;
    pendingIceRef.current = [];
    setHasRemoteVideo(false);
    setHasLocalAudio(false);
    setHasLocalVideo(false);
    setPeers([]);
    setSelfPeerId(null);
    setInCall(false);
    setIsConnecting(false);
    setCallSeconds(0);
  }, []);

  // End call cleanly on unmount or room switch
  useEffect(() => {
    return () => {
      cleanupCallResources();
    };
  }, [cleanupCallResources, safeRoomId]);

  const remotePeerPresent = peers.some((p) => p.peerId !== selfPeerId);

  // Real call duration counter only when another peer is actually connected
  useEffect(() => {
    if (!inCall || !remotePeerPresent) {
      setCallSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [inCall, remotePeerPresent]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const createPeerConnection = useCallback((targetPeerId: string) => {
    if (pcRef.current) {
      pcRef.current.close();
    }
    pendingIceRef.current = [];
    remotePeerIdRef.current = targetPeerId;
    const pc = new RTCPeerConnection(RTC_CONFIG);

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'webrtc:ice',
            targetPeerId,
            candidate: event.candidate.toJSON(),
          })
        );
      }
    };

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteVideoRef.current && remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
        setHasRemoteVideo(true);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed') {
        setHasRemoteVideo(false);
      }
    };

    pcRef.current = pc;
    return pc;
  }, []);

  const handleJoinCall = async () => {
    if (inCall || isConnecting) return;
    intentionalCloseRef.current = false;
    setRoomError(null);
    setMediaNotice(null);
    setIsConnecting(true);

    // 1. Try camera+mic, fall back to audio-only, or chat-only if hardware is unavailable
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        setHasLocalAudio(stream.getAudioTracks().length > 0);
        setHasLocalVideo(stream.getVideoTracks().length > 0);
        setMicEnabled(true);
        setCamEnabled(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          localStreamRef.current = audioOnly;
          setHasLocalAudio(audioOnly.getAudioTracks().length > 0);
          setHasLocalVideo(false);
          setMicEnabled(true);
          setCamEnabled(false);
          setMediaNotice(copy.noCameraFallback);
        } catch {
          setHasLocalAudio(false);
          setHasLocalVideo(false);
          setMicEnabled(false);
          setCamEnabled(false);
          setMediaNotice(copy.noCameraFallback);
        }
      }
    } else {
      setHasLocalAudio(false);
      setHasLocalVideo(false);
      setMicEnabled(false);
      setCamEnabled(false);
      setMediaNotice(copy.noCameraFallback);
    }

    // 2. Connect real WebSocket signaling server
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/video`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setInCall(true);
        setIsConnecting(false);
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: safeRoomId,
            role: userRole,
            name: userName,
          })
        );
      };

      ws.onmessage = async (event) => {
        let msg: {
          type?: string;
          roomId?: string;
          selfPeerId?: string;
          peers?: RoomPeer[];
          messages?: RoomChatMessage[];
          message?: RoomChatMessage;
          peerId?: string;
          fromPeerId?: string;
          sdp?: RTCSessionDescriptionInit;
          candidate?: RTCIceCandidateInit;
          error?: string;
        };
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        try {
          if (msg.type === 'room:error') {
            setRoomError(msg.error || 'Unable to join room.');
            cleanupCallResources();
            return;
          }

          if (msg.type === 'room:state') {
            const myId = msg.selfPeerId ?? null;
            setSelfPeerId(myId);
            setPeers(Array.isArray(msg.peers) ? msg.peers : []);
            if (Array.isArray(msg.messages)) {
              setMessages(msg.messages);
            }
            // If another peer is already in the room, initiate offer
            const otherPeer = (msg.peers || []).find((p) => p.peerId !== myId);
            if (otherPeer) {
              const pc = createPeerConnection(otherPeer.peerId);
              const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true,
              });
              await pc.setLocalDescription(offer);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: 'webrtc:offer',
                    targetPeerId: otherPeer.peerId,
                    sdp: pc.localDescription,
                  })
                );
              }
            }
            return;
          }

          if (msg.type === 'peer:joined') {
            if (Array.isArray(msg.peers)) setPeers(msg.peers);
            return;
          }

          if (msg.type === 'peer:left') {
            if (Array.isArray(msg.peers)) setPeers(msg.peers);
            if (msg.peerId && msg.peerId === remotePeerIdRef.current) {
              if (pcRef.current) {
                pcRef.current.close();
                pcRef.current = null;
              }
              if (remoteVideoRef.current) {
                remoteVideoRef.current.srcObject = null;
              }
              remotePeerIdRef.current = null;
              setHasRemoteVideo(false);
            }
            return;
          }

          if (msg.type === 'webrtc:offer' && msg.fromPeerId && msg.sdp) {
            const pc = createPeerConnection(msg.fromPeerId);
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            for (const ice of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
            }
            pendingIceRef.current = [];
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: 'webrtc:answer',
                  targetPeerId: msg.fromPeerId,
                  sdp: pc.localDescription,
                })
              );
            }
            return;
          }

          if (msg.type === 'webrtc:answer' && msg.sdp && pcRef.current) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            for (const ice of pendingIceRef.current) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
            }
            pendingIceRef.current = [];
            return;
          }

          if (msg.type === 'webrtc:ice' && msg.candidate) {
            if (pcRef.current?.remoteDescription) {
              await pcRef.current
                .addIceCandidate(new RTCIceCandidate(msg.candidate))
                .catch(() => {});
            } else {
              pendingIceRef.current.push(msg.candidate);
            }
            return;
          }

          if (msg.type === 'chat:message' && msg.message) {
            const incoming = msg.message;
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          }
        } catch {
          setRoomError(copy.wsDisconnectedNotice);
          cleanupCallResources();
        }
      };

      ws.onerror = () => {
        setWsSupported(false);
        setRoomError(copy.wsUnavailableNote);
        cleanupCallResources();
      };

      ws.onclose = () => {
        if (!intentionalCloseRef.current) {
          setRoomError(copy.wsDisconnectedNotice);
          cleanupCallResources();
        } else {
          setIsConnecting(false);
        }
      };
    } catch {
      setWsSupported(false);
      setRoomError(copy.wsUnavailableNote);
      cleanupCallResources();
    }
  };

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'chat:send',
        text: trimmed,
      })
    );
    setChatInput('');
  };

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(safeRoomId);
      setCopiedRoom(true);
      window.setTimeout(() => setCopiedRoom(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const remotePeer = peers.find((p) => p.peerId !== selfPeerId) ?? null;

  return (
    <div className="space-y-5">
      {/* Room Control Bar */}
      <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
            <span>{copy.roomCodeLabel}:</span>
            <code className="font-mono text-[#0369A1] dark:text-[#7DD3FC] bg-[#F2F8FA] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#16263A] px-2 py-0.5 rounded break-all">
              {safeRoomId}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRoomId()}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:text-[#0F2438] dark:hover:text-white inline-flex items-center gap-1"
            >
              {copiedRoom ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedRoom ? copy.copied : copy.copyRoomCode}</span>
            </button>
          </div>
          <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
            {inCall
              ? remotePeer
                ? `${copy.connectedStatus}: ${remotePeer.name} (${formatTimer(callSeconds)})`
                : copy.waitingPeer
              : copy.doctorJoinHint}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!inCall ? (
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => void handleJoinCall()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{copy.connectingStatus}</span>
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  <span>{copy.joinRoomBtn}</span>
                </>
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMic}
                disabled={!hasLocalAudio}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                  micEnabled
                    ? 'bg-[#E8F8F4] dark:bg-[#0B2528] border-[#A7E2D6] dark:border-[#184F52] text-[#0F766E] dark:text-[#2DD4BF]'
                    : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/70 text-rose-800 dark:text-rose-200'
                }`}
              >
                {micEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                <span>{micEnabled ? copy.muteAudio : copy.unmuteAudio}</span>
              </button>

              <button
                type="button"
                onClick={toggleCamera}
                disabled={!hasLocalVideo}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                  camEnabled
                    ? 'bg-[#E8F8F4] dark:bg-[#0B2528] border-[#A7E2D6] dark:border-[#184F52] text-[#0F766E] dark:text-[#2DD4BF]'
                    : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/70 text-rose-800 dark:text-rose-200'
                }`}
              >
                {camEnabled ? (
                  <Video className="w-3.5 h-3.5" />
                ) : (
                  <VideoOff className="w-3.5 h-3.5" />
                )}
                <span>{camEnabled ? copy.cameraOff : copy.cameraOn}</span>
              </button>

              <button
                type="button"
                onClick={cleanupCallResources}
                className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>{copy.leaveCallBtn}</span>
              </button>
            </>
          )}

          <a
            href={backupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#F2F8FA] dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0369A1] dark:text-[#38BDF8] border border-[#D5E6EC] dark:border-[#1C2F47] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <span>{copy.openExternalBackup}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {!wsSupported && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-300 mt-0.5 shrink-0" />
          <span>{copy.wsUnavailableNote}</span>
        </div>
      )}

      {roomError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
          <span>{roomError}</span>
        </div>
      )}

      {mediaNotice && (
        <div className="rounded-xl border border-[#B8DCF7] dark:border-[#1C4B76] bg-[#EAF4FD] dark:bg-[#0B2038] px-4 py-3 flex items-start gap-2.5 text-xs text-[#0369A1] dark:text-[#7DD3FC]">
          <AlertCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
          <span>{mediaNotice}</span>
        </div>
      )}

      {/* Video Stage + Live In-Call Chat */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        {/* Video Tiles (2 cols on xl) */}
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Remote Participant Video */}
          <div className="relative rounded-2xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#1C2F47] overflow-hidden min-h-[260px] flex flex-col justify-between">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover absolute inset-0 ${
                hasRemoteVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
            {!hasRemoteVideo && (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
                <div className="w-14 h-14 rounded-2xl bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
                  <UserRound className="w-7 h-7" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                  {peerLabel}
                </p>
                <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                  {remotePeer ? `${remotePeer.name} (${copy.connectedStatus})` : copy.waitingPeer}
                </p>
              </div>
            )}
            <div className="relative z-10 px-3.5 py-2 bg-white/90 dark:bg-[#080F18]/85 border-t border-[#E1EEF3] dark:border-[#16263A] flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F2438] dark:text-[#E2EDF8] truncate">
                {peerLabel}
              </span>
              {remotePeer && (
                <span className="font-mono text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                  {formatTimer(callSeconds)}
                </span>
              )}
            </div>
          </div>

          {/* Local Participant Video */}
          <div className="relative rounded-2xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#1C2F47] overflow-hidden min-h-[260px] flex flex-col justify-between">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover absolute inset-0 ${
                inCall && camEnabled && hasLocalVideo
                  ? 'opacity-100'
                  : 'opacity-0 pointer-events-none'
              }`}
            />
            {(!inCall || !camEnabled || !hasLocalVideo) && (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF4FD] dark:bg-[#0B2038] border border-[#B8DCF7] dark:border-[#1C4B76] flex items-center justify-center text-[#0369A1] dark:text-[#38BDF8]">
                  <VideoOff className="w-7 h-7" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                  {userName}
                </p>
                <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                  {copy.localVideoLabel}
                </p>
              </div>
            )}
            <div className="relative z-10 px-3.5 py-2 bg-white/90 dark:bg-[#080F18]/85 border-t border-[#E1EEF3] dark:border-[#16263A] flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F2438] dark:text-[#E2EDF8] truncate">
                {copy.localVideoLabel}
              </span>
              <span className="text-[#58758E] dark:text-[#7B96B2]">
                {micEnabled ? copy.micOnLabel : copy.mutedLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Live In-Call Chat */}
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl flex flex-col h-[340px]">
          <div className="px-4 py-3 border-b border-[#E1EEF3] dark:border-[#16263A] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <h3 className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              {copy.inCallChatTitle}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {messages.length === 0 ? (
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] leading-relaxed">
                {copy.noMessagesYet}
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    m.senderRole === userRole
                      ? 'bg-[#EAF4FD] dark:bg-[#0B2038] border border-[#B8DCF7] dark:border-[#1C4B76] text-[#0F2438] dark:text-[#E2EDF8]'
                      : 'bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] text-[#35536D] dark:text-[#B6CBE0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] opacity-80 mb-0.5">
                    <span className="font-semibold">{m.senderName}</span>
                    <span className="font-mono tabular-nums">{m.timestamp}</span>
                  </div>
                  <p className="break-words">{m.text}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="p-3 border-t border-[#E1EEF3] dark:border-[#16263A] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={!inCall}
              placeholder={copy.inCallChatPlaceholder}
              maxLength={800}
              className="min-w-0 flex-1 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3 py-2 text-xs text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!inCall || !chatInput.trim()}
              className="px-3 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0EA5E9] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 shrink-0 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{copy.sendMsg}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
