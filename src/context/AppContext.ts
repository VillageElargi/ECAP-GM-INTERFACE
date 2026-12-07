import { createContext } from "react";

import type {
  CommandType,
  DeviceAction,
  Language,
  Presence,
} from "../lib/game-client";
import type { VoiceStatus } from "../lib/voice-channel";
import type { Case, GameStatus } from "../interfaces";

export type AppContextValue = {
  language: Language | null;
  setLanguage: (language: Language) => void;

  status: GameStatus;
  cases: Case[];
  currentCaseId: number | null;

  viewCase: number;
  setViewCase: (caseId: number) => void;

  connected: boolean;
  synced: boolean;
  presence: Presence;
  serverOutdated: boolean;

  commsOpen: boolean;
  voiceStatus: VoiceStatus;
  openComms: () => void;
  closeComms: () => void;

  // Tous les matchs de Cinder trouvés : ObjectsFinder est déverrouillé.
  cinderSolved: boolean;
  unlockObjectsFinder: () => void;

  // Ordre à la machine du GRS ; résout le nombre de chronophones qui l'ont reçu.
  sendDeviceAction: (action: DeviceAction) => Promise<number>;

  pendingCommand: CommandType | null;
  commandError: string | null;
  isCommandAvailable: (type: CommandType) => boolean;

  startGame: () => void;
  resetGame: () => void;
  // Tout remettre à l'état initial : serveur, chronophone et cette interface.
  resetEverything: () => Promise<FullResetResult>;
  launchCase: (caseId: number) => void;
  sendCaseCommand: (type: CaseCommand) => void;
  fillCode: (code: string) => void;
};

export type FullResetResult = {
  gameReset: boolean;
  chronophoneRestarted: boolean;
};

export type CaseCommand =
  | "case.read"
  | "case.forcePrevention"
  | "case.convince"
  | "case.validate";

export const AppContext = createContext<AppContextValue | undefined>(undefined);
