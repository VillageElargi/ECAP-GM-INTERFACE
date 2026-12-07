import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

const CaseProgress = () => {
  const { t } = useTranslation();
  const { currentCaseId, status, cases } = useApp();

  const currentCase = cases.find((caseItem) => caseItem.id === currentCaseId);

  const syncCodes = currentCase?.syncCodes ?? [];

  const entered = syncCodes.filter((code) => code.entered).length;
  const total = syncCodes.length;

  if (status === "preventing") {
    return (
      <Text style={styles.step}>
        {t("steps.preventing")
          .replace(":entered", String(entered))
          .replace(":total", String(total))}
      </Text>
    );
  }

  if (
    status === "searching" ||
    status === "briefing" ||
    status === "navigating" ||
    status === "convincing" ||
    status === "intervening" ||
    status === "finished"
  ) {
    return <Text style={styles.step}>{t(`steps.${status}`)}</Text>;
  }

  return <Text style={styles.step}>{t("steps.no_infos")}</Text>;
};

const styles = StyleSheet.create({
  step: {
    marginTop: Spacing.three,
    color: Colors.discrete_txt,
    fontSize: 16,
  },
});

export default CaseProgress;
