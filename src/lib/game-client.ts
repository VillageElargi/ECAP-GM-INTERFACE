// FICHIER PARTAGÉ — source : ECAP-SERVER/client/game-client.ts.
// Copié dans gm-interface et chronophone par `npm run sync:client` (dans ECAP-SERVER/) ; ne pas modifier les copies.
// Contient le contrat du protocole et le transport, aucune règle métier.
import { io, type Socket } from "socket.io-client";

export const PROTOCOL_VERSION = 8;

export const LANGUAGES = ["fr", "en", "de", "it"] as const;

export type Language = (typeof LANGUAGES)[number];

const REFUSED_RETRY_MS = 3000;

export type Role = "gm" | "game";

export type GamePhase =
  | "waiting"
  | "loading"
  | "searching"
  | "briefing"
  | "navigating"
  | "preventing"
  | "convincing"
  | "intervening"
  | "finished";

export type SyncCodeState = {
  code: string;
  solutionId: number;
  entered: boolean;
  enteredBy: Role | null;
};

export type GameCase = {
  id: number;
  name: string;
  // null pour le climax : pas de catégorie dans le GRS.
  path: string[] | null;
  climax: boolean;
  // Un code peut aller dans n'importe quel champ du cas de même forme.
  codesAnyOrder: boolean;
  status: "pending" | "active" | "validated";
  validatedAt: string | null;
  validatedBy: Role | null;
  syncCodes: SyncCodeState[];
};

export type GameMedia = {
  seq: number;
  kind: "intro" | "success";
  caseId: number;
};

export type CommandPayloads = {
  "game.start": Record<string, never>;
  "game.bootCompleted": Record<string, never>;
  "game.reset": Record<string, never>;
  "cinder.solve": Record<string, never>;
  "game.setLanguage": { language: Language };
  "case.read": { caseId: number };
  "case.launch": { caseId: number };
  "case.forcePrevention": { caseId: number };
  "case.convince": { caseId: number };
  "comms.open": Record<string, never>;
  "comms.close": Record<string, never>;
  "case.validate": { caseId: number };
  "media.finished": { seq: number };
  "category.select": { caseId: number; path: string[] };
  "syncCode.submit": { caseId: number; solutionId: number; values: string[] };
  "syncCode.fill": { caseId: number; code: string };
};

export type CommandType = keyof CommandPayloads;

export type GameState = {
  gameId: string;
  version: number;
  phase: GamePhase;
  language: Language;
  // Tous les matchs de Cinder trouvés : ObjectsFinder est déverrouillé.
  cinderSolved: boolean;
  currentCaseId: number | null;
  cases: GameCase[];
  media: GameMedia | null;
  mediaSeq: number;
  commsOpen: boolean;
  updatedAt: string;
  available: Record<Role, CommandType[]>;
};

export type GameEvent = {
  type: string;
  gameId: string;
  version: number;
  commandId: string;
  origin: Role;
  at: string;
  caseId?: number;
};

export type Presence = Record<Role, number>;

// Ordres du Game Master sur la machine du chronophone : redémarrer l'application,
// redémarrer la machine, l'éteindre.
export const DEVICE_ACTIONS = [
  "app.restart",
  "machine.reboot",
  "machine.shutdown",
] as const;
export type DeviceAction = (typeof DEVICE_ACTIONS)[number];

export type VoiceSignal = {
  session: string;
  description?: { type: string; sdp?: string };
  candidate?: unknown;
};

export type CommandResult = {
  commandId: string | null;
  // applied : effet confirmé et état déjà reçu. noop : déjà dans l'état demandé, rien n'a changé.
  // rejected : aucun effet. timeout : issue inconnue, seul l'état diffusé fait foi.
  status: "applied" | "noop" | "rejected" | "timeout";
  code?: string;
  message?: string;
  gameId?: string;
  version?: number;
  duplicate?: boolean;
};

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

export type GameClientSnapshot = {
  connection: ConnectionStatus;
  // Faux tant que l'état courant du serveur n'a pas été reçu sur cette connexion.
  synced: boolean;
  // Motif du dernier échec de connexion, par exemple PROTOCOL_MISMATCH.
  connectionError: string | null;
  state: GameState | null;
  presence: Presence;
};

type GameClientOptions = {
  url: string;
  role: Role;
  clientId?: string;
  ackTimeoutMs?: number;
  commandDeadlineMs?: number;
  refusedRetryMs?: number;
  onEvent?: (event: GameEvent) => void;
};

type PendingCommand = {
  command: {
    id: string;
    type: CommandType;
    gameId: string;
    payload: object;
  };
  resolve: (result: CommandResult) => void;
  deadline: ReturnType<typeof setTimeout> | null;
};

const randomId = () => Math.random().toString(36).slice(2, 12);

export class GameClient {
  private readonly options: GameClientOptions;
  private readonly clientId: string;
  private readonly listeners = new Set<() => void>();
  private readonly pending = new Map<string, PendingCommand>();
  private readonly signalListeners = new Set<(signal: VoiceSignal) => void>();
  private readonly deviceListeners = new Set<(action: DeviceAction) => void>();
  private socket: Socket | null = null;
  private counter = 0;
  private snapshot: GameClientSnapshot = {
    connection: "connecting",
    synced: false,
    connectionError: null,
    state: null,
    presence: { gm: 0, game: 0 },
  };

  constructor(options: GameClientOptions) {
    this.options = options;
    this.clientId = options.clientId ?? `${options.role}-${randomId()}`;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  start = () => {
    if (this.socket) return;

    const socket = io(this.options.url, {
      transports: ["websocket"],
      auth: {
        role: this.options.role,
        clientId: this.clientId,
        protocol: PROTOCOL_VERSION,
      },
    });

    this.socket = socket;
    this.update({ connection: "connecting", synced: false });

    socket.on("connect", () => {
      this.update({ connection: "connected", connectionError: null });
      this.pending.forEach((entry) => this.transmit(entry));
    });

    socket.on("disconnect", () => {
      this.update({ connection: "disconnected", synced: false });
    });

    socket.on("connect_error", (error: Error) => {
      console.warn("Connexion au serveur impossible :", error.message);
      this.update({
        connection: "disconnected",
        synced: false,
        connectionError: error.message,
      });

      // Socket.IO ne réessaie pas seul après un refus du serveur : celui-ci peut être mis à jour.
      if (!socket.active) {
        setTimeout(() => {
          if (this.socket === socket) socket.connect();
        }, this.options.refusedRetryMs ?? REFUSED_RETRY_MS);
      }
    });

    socket.on("game:state", (state: GameState) => this.receiveState(state));
    socket.on("game:presence", (presence: Presence) => {
      this.update({ presence });
    });
    socket.on("game:signal", (signal: VoiceSignal) => {
      this.signalListeners.forEach((listener) => listener(signal));
    });
    socket.on("device:action", (message: { action?: DeviceAction }) => {
      const action = message?.action;
      if (action && DEVICE_ACTIONS.includes(action)) {
        this.deviceListeners.forEach((listener) => listener(action));
      }
    });
    socket.on("game:event", (event: GameEvent) => {
      this.options.onEvent?.(event);
    });
  };

  stop = () => {
    this.socket?.disconnect();
    this.socket = null;

    this.pending.forEach((entry) =>
      this.settle(entry, {
        commandId: entry.command.id,
        status: "rejected",
        code: "OFFLINE",
        message: "Client arrêté",
      }),
    );

    this.update({ connection: "disconnected", synced: false });
  };

  onSignal = (listener: (signal: VoiceSignal) => void) => {
    this.signalListeners.add(listener);
    return () => {
      this.signalListeners.delete(listener);
    };
  };

  sendSignal = (signal: VoiceSignal) => {
    if (this.socket?.connected) this.socket.emit("game:signal", signal);
  };

  // Chronophone : ordre du Game Master sur la machine (voir DeviceAction).
  onDeviceAction = (listener: (action: DeviceAction) => void) => {
    this.deviceListeners.add(listener);
    return () => {
      this.deviceListeners.delete(listener);
    };
  };

  // Game Master : envoie l'ordre aux chronophones connectés. Résout leur nombre (0 : personne
  // ne l'a reçu, chronophone hors ligne ou serveur injoignable).
  sendDeviceAction = (action: DeviceAction) =>
    new Promise<number>((resolve) => {
      if (!this.socket?.connected) {
        resolve(0);
        return;
      }

      this.socket
        .timeout(this.options.ackTimeoutMs ?? 4000)
        .emit(
          "device:action",
          { action },
          (error: Error | null, reply?: { delivered?: number }) => {
            resolve(error ? 0 : (reply?.delivered ?? 0));
          },
        );
    });

  // Demande au serveur de s'arrêter pour être relancé par son gestionnaire de service.
  // Résout `true` seulement si le serveur a accepté ; impossible s'il est injoignable.
  requestServerRestart = () =>
    new Promise<boolean>((resolve) => {
      if (!this.socket?.connected) {
        resolve(false);
        return;
      }

      this.socket
        .timeout(this.options.ackTimeoutMs ?? 4000)
        .emit(
          "server:restart",
          (error: Error | null, reply?: { accepted?: boolean }) => {
            resolve(!error && reply?.accepted === true);
          },
        );
    });

  // Une promesse résolue n'est pas un envoi réussi : seul `result.status` dit ce que le serveur a décidé.
  // `durable` conserve hors ligne un fait à signaler au serveur (rejeté sans effet s'il est devenu caduc).
  send = <T extends CommandType>(
    type: T,
    payload: CommandPayloads[T],
    { durable = false }: { durable?: boolean } = {},
  ): Promise<CommandResult> => {
    const { state, connection } = this.snapshot;

    if (!state) {
      return Promise.resolve({
        commandId: null,
        status: "rejected",
        code: "NOT_SYNCED",
        message: "État de la partie encore inconnu",
      });
    }

    if (connection !== "connected" && !durable) {
      return Promise.resolve({
        commandId: null,
        status: "rejected",
        code: "OFFLINE",
        message: "Connexion au serveur perdue",
      });
    }

    this.counter += 1;
    const id = `${this.clientId}-${Date.now().toString(36)}-${this.counter}`;

    return new Promise((resolve) => {
      const entry: PendingCommand = {
        command: { id, type, gameId: state.gameId, payload },
        resolve,
        deadline: null,
      };

      if (!durable) {
        entry.deadline = setTimeout(() => {
          this.settle(entry, {
            commandId: id,
            status: "timeout",
            message: "Pas de réponse du serveur",
          });
        }, this.options.commandDeadlineMs ?? 15000);
      }

      this.pending.set(id, entry);
      this.transmit(entry);
    });
  };

  // La réémission garde le même identifiant : le serveur renvoie le résultat déjà décidé.
  private transmit(entry: PendingCommand) {
    if (!this.socket?.connected) return;

    this.socket
      .timeout(this.options.ackTimeoutMs ?? 4000)
      .emit(
        "game:command",
        entry.command,
        (error: Error | null, ack: CommandResult) => {
          if (!this.pending.has(entry.command.id)) return;

          if (error) {
            this.transmit(entry);
            return;
          }

          this.settle(entry, ack);
        },
      );
  }

  private settle(entry: PendingCommand, result: CommandResult) {
    if (entry.deadline) clearTimeout(entry.deadline);
    this.pending.delete(entry.command.id);
    entry.resolve(result);
  }

  // Un état plus ancien que celui connu ne peut jamais écraser le plus récent.
  private receiveState(state: GameState) {
    const current = this.snapshot.state;

    if (
      current &&
      current.gameId === state.gameId &&
      state.version < current.version
    ) {
      return;
    }

    this.update({ state, synced: true });
  }

  private update(patch: Partial<GameClientSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}
