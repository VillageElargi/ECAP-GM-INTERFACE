import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

// Secours : remet le serveur, le GRS et cette interface dans le même état initial.
const FullReset = () => {
  const { t } = useTranslation();
  const { resetEverything, synced } = useApp();
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const close = (next: boolean) => {
    if (running) return;
    setOpen(next);
    if (!next) setResult(null);
  };

  const run = async () => {
    setRunning(true);
    const { gameReset, chronophoneRestarted } = await resetEverything();
    setRunning(false);
    setResult(
      t(
        !gameReset
          ? "full_reset.game_failed"
          : chronophoneRestarted
            ? "full_reset.done"
            : "full_reset.grs_offline",
      ),
    );
  };

  return (
    <>
      <Button
        title={t("full_reset.button")}
        type="danger"
        disabled={!synced}
        onPress={() => close(true)}
      />

      <Modal
        modalOpen={open}
        setModalOpen={close}
        title={t("confirm_action")}
        small={true}
      >
        <View style={styles.content}>
          {result ? (
            <>
              <Text style={styles.text}>{result}</Text>
              <Button title={t("full_reset.close")} onPress={() => close(false)} />
            </>
          ) : (
            <>
              <Text style={styles.title}>{t("full_reset.title")}</Text>
              <Text style={styles.text}>{t("full_reset.dsc")}</Text>
              <View style={styles.buttons}>
                <Button
                  title={t("actions.cancel")}
                  disabled={running}
                  onPress={() => close(false)}
                />
                <Button
                  title={t("actions.confirm")}
                  type="danger"
                  disabled={running}
                  onPress={() => void run()}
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
  buttons: {
    marginTop: Spacing.two,
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

export default FullReset;
