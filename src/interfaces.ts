import type { GameCase, GamePhase } from "./lib/game-client";

export type Case = GameCase;

// "connecting" est local : l'état de la partie n'a pas encore été reçu du serveur.
export type GameStatus = GamePhase | "connecting";
