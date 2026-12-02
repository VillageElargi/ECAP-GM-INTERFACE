import { NativeModules } from "react-native";

import type { VoicePlatform } from "./voice-channel";

// Application compilée. Expo Go n'embarque pas le module natif : le canal y est signalé indisponible.
export const createVoicePlatform = (): VoicePlatform | null => {
  if (!NativeModules.WebRTCModule) return null;

  const { mediaDevices, RTCPeerConnection } = require("react-native-webrtc");

  return {
    // Réseau local uniquement : aucun serveur STUN ou TURN.
    createPeer: () => new RTCPeerConnection({ iceServers: [] }),
    getMicrophone: () =>
      mediaDevices.getUserMedia({ audio: true, video: false }),
    // En natif, WebRTC joue lui-même le son distant.
    playRemote: () => {},
  };
};
