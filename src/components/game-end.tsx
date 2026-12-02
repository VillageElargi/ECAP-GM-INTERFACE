import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import CaseLaunchModal from "./case-launch-modal";
import Button from "./ui/button";

const GameEnd = () => {
  const { t } = useTranslation();
  const { viewCase, isCommandAvailable } = useApp();
  const [launchModal, setLaunchModal] = useState(false);

  return (
    <View style={styles.content}>
      <CaseLaunchModal open={launchModal} setOpen={setLaunchModal} />
      <Text style={styles.title}>{t("game_end.finished")}</Text>
      <Text style={styles.text}>{t("game_end.finished_dsc")}</Text>
      <Button
        title={
          viewCase
            ? t("commands.launch").replace(":case", `${t("case")} ${viewCase}`)
            : t("actions.select_case")
        }
        disabled={!viewCase || !isCommandAvailable("case.launch")}
        onPress={() => setLaunchModal(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.three,
  },
  title: {
    color: Colors.main_txt,
    fontSize: 20,
  },
  text: {
    color: Colors.discrete_txt,
    textAlign: "center",
    maxWidth: 400,
    marginBottom: Spacing.three,
  },
});

export default GameEnd;
