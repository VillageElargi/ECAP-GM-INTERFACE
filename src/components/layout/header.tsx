import { BorderSize, Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import FullReset from "../full-reset";
import GRSMachine from "../grs-machine";
import LanguageSelector from "../language-selector";
import Button from "../ui/button";
import Modal from "../ui/modal";

const Header = () => {
  const { t } = useTranslation();
  const { presence, synced, resetGame, isCommandAvailable } = useApp();
  const [resetOpen, setResetOpen] = useState(false);

  const gameOnline = synced && presence.game > 0;

  return (
    <View style={styles.container}>
      <Modal
        modalOpen={resetOpen}
        setModalOpen={setResetOpen}
        title={t("confirm_action")}
        small={true}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{t("reset_game")}</Text>
          <Text style={styles.modalTxt}>{t("reset_game_dsc")}</Text>
          <View style={styles.buttonsContainer}>
            <Button
              title={t("actions.cancel")}
              onPress={() => setResetOpen(false)}
            />
            <Button
              title={t("actions.confirm")}
              type="danger"
              onPress={() => {
                setResetOpen(false);
                resetGame();
              }}
            />
          </View>
        </View>
      </Modal>

      <Text style={{ color: gameOnline ? Colors.green : Colors.red }}>
        {t(gameOnline ? "presence.online" : "presence.offline")}
      </Text>

      <View style={styles.actions}>
        <LanguageSelector />
        <GRSMachine />
        <Button
          title={t("actions.reset_game")}
          type="danger"
          filled={false}
          disabled={!isCommandAvailable("game.reset")}
          onPress={() => setResetOpen(true)}
        />
        <FullReset />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.container_bg,
    borderBottomWidth: BorderSize,
    borderBottomColor: Colors.primary,
    padding: Spacing.two,
    paddingTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  modalContent: {
    flexDirection: "column",
    alignItems: "center",
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  modalTitle: {
    color: Colors.main_txt,
    fontSize: 20,
  },
  modalTxt: {
    color: Colors.main_txt,
    fontSize: 15,
    textAlign: "center",
  },
  buttonsContainer: {
    marginTop: Spacing.two,
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

export default Header;
