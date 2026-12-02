// FICHIER PARTAGÉ — source : ECAP-SERVER/client/voice-channel.ts.
// Copié dans gm-interface et chronophone par `npm run sync:client` (dans ECAP-SERVER/) ; ne pas modifier les copies.
// Canal vocal WebRTC : le Game Master appelle, le jeu répond. L'ouverture est décidée par l'état de la partie.
import type { Role, VoiceSignal } from "./game-client";

export type VoiceStatus =
  | "closed"
  | "connecting"
  | "connected"
  | "microphone_error"
  | "unsupported"
  | "failed";

export type VoicePeer = {
  localDescription: { type: string; sdp?: string } | null;
  remoteDescription: unknown;
  connectionState: string;
  addEventListener: (type: string, listener: (event: any) => void) => void;
  addTrack: (track: unknown, stream: unknown) => unknown;
  createOffer: () => Promise<any>;
  createAnswer: () => Promise<any>;
  setLocalDescription: (description: any) => Promise<void>;
  setRemoteDescription: (description: any) => Promise<void>;
  addIceCandidate: (candidate: any) => Promise<void>;
  close: () => void;
};

export type VoiceMicrophone = {
  getTracks: () => { stop: () => void }[];
};

export type VoicePlatform = {
  createPeer: () => VoicePeer;
  getMicrophone: () => Promise<VoiceMicrophone>;
  playRemote: (stream: unknown | null) => void;
};

// API standard du navigateur et d'Electron ; null là où WebRTC n'existe pas (Expo Go, par exemple).
export const createBrowserVoicePlatform = (): VoicePlatform | null => {
  const scope = globalThis as any;

  if (typeof scope.RTCPeerConnection !== "function") return null;

  const audio = typeof scope.Audio === "function" ? new scope.Audio() : null;

  return {
    // Réseau local uniquement : aucun serveur STUN ou TURN.
    createPeer: () => new scope.RTCPeerConnection({ iceServers: [] }),
    getMicrophone: () => {
      if (!scope.navigator?.mediaDevices?.getUserMedia) {
        return Promise.reject(new Error("Micro indisponible sur cette page"));
      }

      return scope.navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
    },
    playRemote: (stream) => {
      if (!audio) return;

      audio.srcObject = stream;
      if (stream) audio.play().catch(console.warn);
    },
  };
};

type VoiceChannelOptions = {
  role: Role;
  platform: VoicePlatform | null;
  sendSignal: (signal: VoiceSignal) => void;
  retryMs?: number;
};

const randomSession = () => Math.random().toString(36).slice(2, 12);

export class VoiceChannel {
  private readonly options: VoiceChannelOptions;
  private readonly listeners = new Set<() => void>();
  private active = false;
  private status: VoiceStatus = "closed";
  private session: string | null = null;
  private peer: VoicePeer | null = null;
  private microphone: VoiceMicrophone | null = null;
  private pendingCandidates: unknown[] = [];
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: VoiceChannelOptions) {
    this.options = options;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getStatus = () => this.status;

  setActive = (active: boolean) => {
    if (active === this.active) return;

    this.active = active;
    this.teardown();

    if (!active) {
      this.setStatus("closed");
      return;
    }

    if (!this.options.platform) {
      this.setStatus("unsupported");
      return;
    }

    this.setStatus("connecting");
    if (this.options.role === "gm") void this.call();
  };

  handleSignal = (signal: VoiceSignal) => {
    if (!this.active || !this.options.platform) return;

    if (signal.description?.type === "offer") {
      if (this.options.role === "game") void this.answer(signal);
      return;
    }

    // Tout le reste appartient à une tentative précise : un ancien appel ne peut pas la perturber.
    if (signal.session !== this.session) return;

    if (signal.description?.type === "answer") {
      void this.receiveAnswer(signal);
    } else if (signal.candidate) {
      void this.receiveCandidate(signal.candidate);
    }
  };

  private async call() {
    const session = randomSession();

    this.teardown();
    this.session = session;

    await this.negotiate(session, async (peer) => {
      await peer.setLocalDescription(await peer.createOffer());
    });
  }

  private async answer(signal: VoiceSignal) {
    this.teardown();
    this.session = signal.session;

    await this.negotiate(signal.session, async (peer) => {
      await peer.setRemoteDescription(signal.description);
      await this.flushCandidates(peer);
      await peer.setLocalDescription(await peer.createAnswer());
    });
  }

  private async negotiate(
    session: string,
    describe: (peer: VoicePeer) => Promise<void>,
  ) {
    let microphone: VoiceMicrophone;

    try {
      microphone = await this.options.platform!.getMicrophone();
    } catch (error) {
      console.warn("Micro indisponible :", error);
      if (this.session === session) this.setStatus("microphone_error");
      return;
    }

    if (this.session !== session) {
      microphone.getTracks().forEach((track) => track.stop());
      return;
    }

    this.microphone = microphone;

    try {
      const peer = this.openPeer(session, microphone);

      await describe(peer);

      if (this.session !== session) return;

      this.options.sendSignal({
        session,
        description: {
          type: peer.localDescription!.type,
          sdp: peer.localDescription!.sdp,
        },
      });
    } catch (error) {
      console.warn("Négociation vocale impossible :", error);
      if (this.session === session) this.fail();
    }
  }

  private openPeer(session: string, microphone: VoiceMicrophone) {
    const peer = this.options.platform!.createPeer();

    this.peer = peer;

    microphone.getTracks().forEach((track) => peer.addTrack(track, microphone));

    peer.addEventListener("track", (event) => {
      if (this.peer === peer) {
        this.options.platform!.playRemote(event.streams?.[0] ?? null);
      }
    });

    peer.addEventListener("icecandidate", (event) => {
      if (this.peer === peer && event.candidate) {
        this.options.sendSignal({
          session,
          candidate: event.candidate.toJSON?.() ?? event.candidate,
        });
      }
    });

    peer.addEventListener("connectionstatechange", () => {
      if (this.peer !== peer) return;

      if (peer.connectionState === "connected") this.setStatus("connected");
      if (peer.connectionState === "failed") this.fail();
    });

    return peer;
  }

  private async receiveAnswer(signal: VoiceSignal) {
    const peer = this.peer;

    if (!peer) return;

    try {
      await peer.setRemoteDescription(signal.description);
      await this.flushCandidates(peer);
    } catch (error) {
      console.warn("Réponse vocale invalide :", error);
      this.fail();
    }
  }

  private async receiveCandidate(candidate: unknown) {
    if (!this.peer?.remoteDescription) {
      this.pendingCandidates.push(candidate);
      return;
    }

    await this.peer.addIceCandidate(candidate).catch(console.warn);
  }

  private async flushCandidates(peer: VoicePeer) {
    for (const candidate of this.pendingCandidates.splice(0)) {
      await peer.addIceCandidate(candidate).catch(console.warn);
    }
  }

  // Le Game Master rappelle tant que le canal doit rester ouvert ; le jeu attend son appel.
  private fail() {
    this.teardown();
    this.setStatus("failed");

    if (this.options.role !== "gm") return;

    this.retryTimer = setTimeout(() => {
      if (!this.active) return;

      this.setStatus("connecting");
      void this.call();
    }, this.options.retryMs ?? 2000);
  }

  private teardown() {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.session = null;
    this.pendingCandidates = [];

    this.peer?.close();
    this.peer = null;

    this.microphone?.getTracks().forEach((track) => track.stop());
    this.microphone = null;

    this.options.platform?.playRemote(null);
  }

  private setStatus(status: VoiceStatus) {
    if (status === this.status) return;

    this.status = status;
    this.listeners.forEach((listener) => listener());
  }
}
