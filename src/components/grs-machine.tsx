import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import type { DeviceAction } from "@/lib/game-client";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

// Ordres du Game Master à l'ordinateur du GRS : redémarrer l'application ou la machine, l'éteindre.
// Chaque ordre demande une confirmation, puis dit si le GRS l'a bien reçu.
const GRSMachine = () => {
  const { t } = useTranslation();
  const { presence, synced, sendDeviceAction } = useApp();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<DeviceAction | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const gameOnline = synced && presence.game > 0;

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setConfirming(null);
      setResult(null);
    }
  };

  const send = async (action: DeviceAction) => {
    setSending(true);
    const delivered = await sendDeviceAction(action);
    setSending(false);
    setConfirming(null);
    setResult(t(delivered > 0 ? "machine.sent" : "machine.not_delivered"));
  };

  const LABELS: Record<DeviceAction, string> = {
    "app.restart": "machine.restart",
    "machine.reboot": "machine.reboot",
    "machine.shutdown": "machine.shutdown",
  };
  const label = (action: DeviceAction) => LABELS[action];

  return (
    <>
      <Button
        title={t("machine.button")}
        filled={false}
        onPress={() => close(true)}
      />

      <Modal
        modalOpen={open}
        setModalOpen={close}
        title={t("machine.title")}
        small={true}
      >
        <View style={styles.content}>
          {confirming ? (
            <>
              <Text style={styles.title}>{t(label(confirming))} ?</Text>
              <Text style={styles.text}>{t(`${label(confirming)}_dsc`)}</Text>
              <View style={styles.buttons}>
                <Button
                  title={t("actions.cancel")}
                  onPress={() => setConfirming(null)}
                />
                <Button
                  title={t("actions.confirm")}
                  type="danger"
                  disabled={sending}
                  onPress={() => void send(confirming)}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.text}>
                {t(gameOnline ? "machine.dsc" : "machine.offline")}
              </Text>
              {result && <Text style={styles.result}>{result}</Text>}
              <View style={styles.buttons}>
                <Button
                  title={t("machine.restart")}
                  disabled={!gameOnline}
                  onPress={() => {
                    setResult(null);
                    setConfirming("app.restart");
                  }}
                />
                <Button
                  title={t("machine.reboot")}
                  disabled={!gameOnline}
                  onPress={() => {
                    setResult(null);
                    setConfirming("machine.reboot");
                  }}
                />
                <Button
                  title={t("machine.shutdown")}
                  type="danger"
                  disabled={!gameOnline}
                  onPress={() => {
                    setResult(null);
                    setConfirming("machine.shutdown");
                  }}
                />
              </View>
            </>
          )}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  content: {
    flexDirection: "column",
    alignItems: "center",
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  title: {
    color: Colors.main_txt,
    fontSize: 20,
    textAlign: "center",
  },
  text: {
    color: Colors.main_txt,
    fontSize: 15,
    textAlign: "center",
  },
  result: {
    color: Colors.yellow,
    fontSize: 15,
    textAlign: "center",
  },
  buttons: {
    marginTop: Spacing.two,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

export default GRSMachine;
