import React, { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import { Mic, MicOff, Phone, PhoneOff, ShieldCheck } from 'lucide-react';

export interface ActiveVoiceCallState {
  mode: 'outgoing' | 'incoming';
  callId?: string;
  peerKey: string;
  peerName: string;
  peerEmail?: string;
}

interface VoiceCallModalProps {
  callState: ActiveVoiceCallState;
  socket: Socket | null;
  myName: string;
  myEmail?: string;
  onClose: (logSummary?: { peerKey: string; logText: string }) => void;
}

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];
  const turnUrl = (import.meta as any).env?.VITE_TURN_URL as string | undefined;
  const turnUser = (import.meta as any).env?.VITE_TURN_USERNAME as string | undefined;
  const turnCred = (import.meta as any).env?.VITE_TURN_CREDENTIAL as string | undefined;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      ...(turnUser ? { username: turnUser } : {}),
      ...(turnCred ? { credential: turnCred } : {}),
    });
  }
  return servers;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  callState,
  socket,
  myName,
  myEmail,
  onClose,
}) => {
  const [status, setStatus] = useState<'ringing' | 'connecting' | 'connected' | 'ended'>(
    'ringing'
  );
  const [statusDetail, setStatusDetail] = useState(
    callState.mode === 'outgoing' ? 'Calling...' : 'Incoming voice call...'
  );
  const [muted, setMuted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const callIdRef = useRef<string>(callState.callId || '');
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const connectedAtRef = useRef<number | null>(null);
  const closedRef = useRef(false);

  const cleanupMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
  };

  const finishCall = (logText?: string) => {
    if (closedRef.current) return;
    closedRef.current = true;
    cleanupMedia();
    onClose(
      logText ? { peerKey: callState.peerKey, logText } : undefined
    );
  };

  const setupPeerConnection = async (): Promise<RTCPeerConnection> => {
    if (pcRef.current) return pcRef.current;

    let stream: MediaStream;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.');
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Microphone permission denied. Allow microphone access in App Settings.'
          : err?.message || 'Could not access microphone.';
      setErrorMsg(msg);
      throw err;
    }

    const pc = new RTCPeerConnection({ iceServers: buildIceServers() });
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      if (remoteAudioRef.current && event.streams[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
        void remoteAudioRef.current.play().catch(() => null);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('call:ice-candidate', {
          callId: callIdRef.current,
          toUserKey: callState.peerKey,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setStatus('connected');
        setStatusDetail('Connected');
        if (!connectedAtRef.current) connectedAtRef.current = Date.now();
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        setStatusDetail('Connection lost');
      }
    };

    return pc;
  };

  const flushPendingCandidates = async (pc: RTCPeerConnection) => {
    for (const candidate of pendingCandidatesRef.current) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore stale candidate
      }
    }
    pendingCandidatesRef.current = [];
  };

  // Outgoing call initiation + Socket.IO signaling listeners
  useEffect(() => {
    if (!socket) {
      setErrorMsg('Real-time connection unavailable.');
      return;
    }

    if (callState.mode === 'outgoing') {
      socket.emit('call:initiate', {
        toUserKey: callState.peerKey,
        callerName: myName,
        callerEmail: myEmail,
      });
    }

    const onRinging = ({ callId }: { callId: string }) => {
      callIdRef.current = callId;
      setStatusDetail('Ringing...');
    };

    const onUnavailable = ({ reason }: { reason?: string }) => {
      setErrorMsg(reason || 'Friend is unavailable.');
      setStatus('ended');
      window.setTimeout(() => {
        finishCall('📞 Missed voice call (Unavailable)');
      }, 1500);
    };

    const onAccepted = async ({ callId }: { callId: string }) => {
      callIdRef.current = callId;
      setStatus('connecting');
      setStatusDetail('Connecting audio...');
      try {
        const pc = await setupPeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:offer', {
          callId,
          toUserKey: callState.peerKey,
          sdp: pc.localDescription,
        });
      } catch {
        socket.emit('call:end', { callId, toUserKey: callState.peerKey, durationSeconds: 0 });
        window.setTimeout(() => finishCall(), 1500);
      }
    };

    const onRejected = ({ reason }: { reason?: string }) => {
      setStatusDetail(reason || 'Call declined');
      setStatus('ended');
      window.setTimeout(() => finishCall('📞 Declined voice call'), 1200);
    };

    const onOffer = async ({ callId, sdp }: { callId: string; sdp: RTCSessionDescriptionInit }) => {
      callIdRef.current = callId;
      try {
        const pc = await setupPeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingCandidates(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', {
          callId,
          toUserKey: callState.peerKey,
          sdp: pc.localDescription,
        });
        setStatus('connected');
        setStatusDetail('Connected');
        if (!connectedAtRef.current) connectedAtRef.current = Date.now();
      } catch {
        finishCall();
      }
    };

    const onAnswer = async ({ sdp }: { sdp: RTCSessionDescriptionInit }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingCandidates(pc);
        setStatus('connected');
        setStatusDetail('Connected');
        if (!connectedAtRef.current) connectedAtRef.current = Date.now();
      } catch {
        // ignore
      }
    };

    const onIceCandidate = async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      const pc = pcRef.current;
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // ignore
        }
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onEnded = ({ durationSeconds }: { durationSeconds?: number }) => {
      const secs =
        durationSeconds ||
        (connectedAtRef.current
          ? Math.max(1, Math.round((Date.now() - connectedAtRef.current) / 1000))
          : 0);
      setStatus('ended');
      setStatusDetail('Call ended');
      window.setTimeout(() => {
        finishCall(secs > 0 ? `📞 Voice call · ${formatDuration(secs)}` : undefined);
      }, 800);
    };

    socket.on('call:ringing', onRinging);
    socket.on('call:unavailable', onUnavailable);
    socket.on('call:accepted', onAccepted);
    socket.on('call:rejected', onRejected);
    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice-candidate', onIceCandidate);
    socket.on('call:ended', onEnded);

    // 30s unanswered auto-timeout for outgoing calls
    const timeoutId =
      callState.mode === 'outgoing'
        ? window.setTimeout(() => {
            if (!connectedAtRef.current && !closedRef.current) {
              socket.emit('call:end', {
                callId: callIdRef.current,
                toUserKey: callState.peerKey,
                durationSeconds: 0,
              });
              finishCall('📞 Missed voice call');
            }
          }, 30000)
        : null;

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      socket.off('call:ringing', onRinging);
      socket.off('call:unavailable', onUnavailable);
      socket.off('call:accepted', onAccepted);
      socket.off('call:rejected', onRejected);
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice-candidate', onIceCandidate);
      socket.off('call:ended', onEnded);
      cleanupMedia();
    };
  }, []);

  // Live call duration timer
  useEffect(() => {
    if (status !== 'connected') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const handleAccept = async () => {
    if (!socket) return;
    setStatus('connecting');
    setStatusDetail('Connecting audio...');
    try {
      await setupPeerConnection();
      socket.emit('call:accept', {
        callId: callIdRef.current,
        toUserKey: callState.peerKey,
      });
    } catch {
      socket.emit('call:reject', {
        callId: callIdRef.current,
        toUserKey: callState.peerKey,
        reason: 'Mic permission denied',
      });
      window.setTimeout(() => finishCall(), 1500);
    }
  };

  const handleReject = () => {
    socket?.emit('call:reject', {
      callId: callIdRef.current,
      toUserKey: callState.peerKey,
      reason: 'Declined',
    });
    finishCall();
  };

  const handleEndCall = () => {
    const secs = connectedAtRef.current
      ? Math.max(1, Math.round((Date.now() - connectedAtRef.current) / 1000))
      : 0;
    socket?.emit('call:end', {
      callId: callIdRef.current,
      toUserKey: callState.peerKey,
      durationSeconds: secs,
    });
    finishCall(
      callState.mode === 'outgoing'
        ? secs > 0
          ? `📞 Voice call · ${formatDuration(secs)}`
          : '📞 Cancelled voice call'
        : undefined
    );
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !next;
      });
    }
  };

  const initials = callState.peerName.slice(0, 2).toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden flex flex-col justify-between pt-safe pb-safe bg-gradient-to-b from-slate-950 via-[#0F172A] to-indigo-950 text-white px-6 py-8"
    >
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Top Badge */}
      <div className="flex items-center justify-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-cyan-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>AcademiaPYQ Encrypted Voice Call</span>
        </span>
      </div>

      {/* Center Caller Avatar & Status */}
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="relative">
          {status === 'ringing' && (
            <span className="animate-ping absolute inset-0 rounded-full bg-cyan-400/30" />
          )}
          <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center text-3xl font-extrabold shadow-2xl border-4 border-white/20">
            {initials}
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold tracking-tight">{callState.peerName}</h2>
          {callState.peerEmail && (
            <p className="text-xs text-slate-300">{callState.peerEmail}</p>
          )}
          <p className="text-sm font-semibold text-cyan-300 pt-1">
            {status === 'connected' ? formatDuration(elapsedSeconds) : statusDetail}
          </p>
        </div>

        {errorMsg && (
          <div className="max-w-xs px-4 py-2.5 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-xs font-semibold text-rose-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-6 pb-4">
        {callState.mode === 'incoming' && status === 'ringing' ? (
          <>
            <button
              type="button"
              onClick={handleReject}
              aria-label="Decline call"
              className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 cursor-pointer active:scale-95 transition"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
            <button
              type="button"
              onClick={() => void handleAccept()}
              aria-label="Accept call"
              className="w-16 h-16 rounded-full bg-[#84CC16] hover:brightness-105 text-slate-950 flex items-center justify-center shadow-lg shadow-[#84CC16]/40 cursor-pointer active:scale-95 transition"
            >
              <Phone className="w-7 h-7" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-14 h-14 rounded-full flex items-center justify-center border transition cursor-pointer ${
                muted
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/15 text-white border-white/20 hover:bg-white/25'
              }`}
            >
              {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <button
              type="button"
              onClick={handleEndCall}
              aria-label="End call"
              className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 cursor-pointer active:scale-95 transition"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
