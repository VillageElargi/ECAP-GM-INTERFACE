import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

// ObjectsFinder s'ouvre quand Cinder est terminé ; le Game Master peut l'ouvrir sans attendre.
const FinderUnlock = () => {
  const { t } = useTranslation();
  const { cinderSolved, isCommandAvailable, unlockObjectsFinder } = useApp();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        title={t(cinderSolved ? "finder.unlocked" : "actions.unlock_finder")}
        disabled={cinderSolved || !isCommandAvailable("cinder.solve")}
        onPress={() => setOpen(true)}
      />

      <Modal
        modalOpen={open}
        setModalOpen={setOpen}
        title={t("confirm_action")}
        small={true}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{t("finder.unlock")}</Text>
          <Text style={styles.text}>{t("finder.unlock_dsc")}</Text>
          <View style={styles.buttonsContainer}>
            <Button title={t("actions.cancel")} onPress={() => setOpen(false)} />
            <Button
              title={t("actions.confirm")}
              type="danger"
              onPress={() => {
                setOpen(false);
                unlockObjectsFinder();
              }}
            />
          </View>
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
  buttonsContainer: {
    marginTop: Spacing.two,
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

export default FinderUnlock;
