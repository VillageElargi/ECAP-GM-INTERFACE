import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import type { GameStatus } from "../interfaces";
import {
  GameClient,
  type CommandPayloads,
  type CommandType,
  type Language,
} from "../lib/game-client";
import { VoiceChannel } from "../lib/voice-channel";
import { createVoicePlatform } from "../lib/voice-platform";
import type { CaseCommand, FullResetResult } from "./AppContext";

const SERVER_URL =
  process.env.EXPO_PUBLIC_GAME_SERVER_URL ?? "http://ecap-server.local:3001";

const client = new GameClient({ url: SERVER_URL, role: "gm" });
const voice = new VoiceChannel({
  role: "gm",
  platform: createVoicePlatform(),
  sendSignal: client.sendSignal,
});

client.onSignal(voice.handleSignal);

export const useAppState = () => {
  const snapshot = useSyncExternalStore(
    client.subscribe,
    client.getSnapshot,
    client.getSnapshot,
  );
  const game = snapshot.state;
  const { i18n } = useTranslation();
  const language = game?.language ?? null;
  const voiceStatus = useSyncExternalStore(
    voice.subscribe,
    voice.getStatus,
    voice.getStatus,
  );
  const commsOpen = game?.commsOpen ?? false;
  const voiceActive =
    commsOpen && snapshot.synced && snapshot.presence.game > 0;

  const [viewSelection, setViewSelection] = useState<{
    caseId: number;
    whileCurrent: number | null;
  } | null>(null);
  const [pendingCommand, setPendingCommand] = useState<CommandType | null>(
    null,
  );
  const [commandError, setCommandError] = useState<string | null>(null);

  const currentCaseId = game?.currentCaseId ?? null;
  const status: GameStatus = game?.phase ?? "connecting";

  // Le cas consulté suit le cas en cours dès que celui-ci change.
  const viewCase =
    viewSelection?.whileCurrent === currentCaseId
      ? viewSelection.caseId
      : (currentCaseId ?? 0);

  const setViewCase = (caseId: number) =>
    setViewSelection({ caseId, whileCurrent: currentCaseId });

  useEffect(() => {
    client.start();
    return client.stop;
  }, []);

  useEffect(() => {
    voice.setActive(voiceActive);
  }, [voiceActive]);

  // Le Game Master et le chronophone affichent la langue choisie pour la partie.
  useEffect(() => {
    if (language) void i18n.changeLanguage(language);
  }, [i18n, language]);

  // L'interface ne change qu'à la réception de l'état : ici, seul le refus est à montrer.
  const send = useCallback(
    async <T extends CommandType>(type: T, payload: CommandPayloads[T]) => {
      setPendingCommand(type);
      setCommandError(null);

      const result = await client.send(type, payload);

      setPendingCommand(null);

      if (result.status === "rejected" || result.status === "timeout") {
        console.warn(
          `Commande ${type} : ${result.status} ${result.code ?? ""}`,
        );
        setCommandError(result.code ?? "TIMEOUT");
      }

      if (result.status === "noop") setCommandError("NOOP");
    },
    [],
  );

  const isCommandAvailable = (type: CommandType) =>
    snapshot.synced &&
    pendingCommand === null &&
    (game?.available.gm.includes(type) ?? false);

  const sendCaseCommand = (type: CaseCommand) => {
    if (currentCaseId !== null) void send(type, { caseId: currentCaseId });
  };

  // Secours quand le serveur, cette interface et le chronophone ne montrent plus la même chose :
  // nouvelle partie sur le serveur, application du chronophone relancée (son état local repart
  // de zéro), puis reconnexion de cette interface pour relire l'état du serveur.
  const resetEverything = async (): Promise<FullResetResult> => {
    setPendingCommand("game.reset");
    setCommandError(null);

    const reset = await client.send("game.reset", {});
    const gameReset = reset.status === "applied" || reset.status === "noop";
    const chronophoneRestarted =
      (await client.sendDeviceAction("app.restart")) > 0;

    setViewSelection(null);
    client.stop();
    client.start();
    setPendingCommand(null);

    return { gameReset, chronophoneRestarted };
  };

  const fillCode = (code: string) => {
    if (currentCaseId !== null) {
      void send("syncCode.fill", { caseId: currentCaseId, code });
    }
  };

  return {
    language,
    setLanguage: (next: Language) =>
      void send("game.setLanguage", { language: next }),

    status,
    cases: game?.cases ?? [],
    currentCaseId,

    viewCase,
    setViewCase,

    connected: snapshot.connection === "connected",
    synced: snapshot.synced,
    presence: snapshot.presence,
    serverOutdated: snapshot.connectionError === "PROTOCOL_MISMATCH",

    commsOpen,
    voiceStatus,
    openComms: () => void send("comms.open", {}),
    closeComms: () => void send("comms.close", {}),

    cinderSolved: game?.cinderSolved ?? false,
    unlockObjectsFinder: () => void send("cinder.solve", {}),

    sendDeviceAction: client.sendDeviceAction,

    pendingCommand,
    commandError,
    isCommandAvailable,

    startGame: () => void send("game.start", {}),
    resetGame: () => void send("game.reset", {}),
    resetEverything,
    launchCase: (caseId: number) => void send("case.launch", { caseId }),
    sendCaseCommand,
    fillCode,
  };
};
