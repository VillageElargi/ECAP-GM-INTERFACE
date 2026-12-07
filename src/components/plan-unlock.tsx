import { BorderSize, Colors, RoundedSize, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

// Cas dont les codes se trouvent sur la tablette Plan (positions des objets).
export const PLAN_CASE_ID = 3;

// Plan s'ouvre quand Cinder est terminé ; le Game Master peut l'ouvrir sans attendre.
const PlanUnlock = () => {
  const { t } = useTranslation();
  const { cinderSolved, currentCaseId, isCommandAvailable, unlockPlan } =
    useApp();
  const [open, setOpen] = useState(false);

  if (currentCaseId !== PLAN_CASE_ID) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>{t("plan.hint")}</Text>
      <Button
        title={t(cinderSolved ? "plan.unlocked" : "plan.unlock")}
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
          <Text style={styles.title}>{t("plan.confirm")}</Text>
          <Text style={styles.text}>{t("plan.confirm_dsc")}</Text>
          <View style={styles.buttonsContainer}>
            <Button title={t("actions.cancel")} onPress={() => setOpen(false)} />
            <Button
              title={t("actions.confirm")}
              type="danger"
              onPress={() => {
                setOpen(false);
                unlockPlan();
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.two,
    padding: Spacing.two,
    borderWidth: BorderSize,
    borderColor: Colors.yellow,
    borderRadius: RoundedSize,
  },
  hint: {
    color: Colors.discrete_txt,
    fontSize: 12,
    fontWeight: 600,
    flexShrink: 1,
  },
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

export default PlanUnlock;
