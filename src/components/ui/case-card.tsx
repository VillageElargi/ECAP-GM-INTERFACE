import { STEPS } from "@/constants/steps";
import {
  BorderSize,
  Colors,
  RoundedSizeSmall,
  Spacing,
} from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import CaseProgress from "./case-progress";
import AnimatedProgressBar from "./progress-bar";

const CaseCard = () => {
  const { t } = useTranslation();
  const { currentCaseId, cases, status } = useApp();

  const [steps, setSteps] = useState<string[]>([]);

  const currentCase = cases.find((caseItem) => caseItem.id === currentCaseId);

  useEffect(() => {
    const caseSteps = [...STEPS];

    currentCase?.syncCodes.forEach((code) => {
      caseSteps.push(code.code);
    });

    setSteps(caseSteps);
  }, [currentCase]);

  const countStep = () => {
    let step = 0;

    switch (status) {
      case "navigating":
        step = 1;
        break;
      case "preventing":
      case "convincing":
      case "intervening":
        step = 2;
        break;
      default:
        step = 0;
    }

    const syncCodes = currentCase?.syncCodes ?? [];

    step += syncCodes.filter((code) => code.entered).length;

    return step;
  };

  return (
    <View style={styles.container}>
      {currentCase ? (
        <>
          <Text style={styles.actual}>{t("actual_case")}</Text>
          <Text style={styles.case}>
            {t("case")} {currentCase.id}
          </Text>
          <CaseProgress />
          <AnimatedProgressBar
            currentStep={countStep()}
            totalSteps={steps.length - 1}
          />
        </>
      ) : (
        <>
          <Text style={styles.actual}>{t("actual_case")}</Text>
          <Text style={styles.case}>
            {status === "finished" ? t("game_end.finished") : t("waiting")}
          </Text>
          <CaseProgress />
          <AnimatedProgressBar currentStep={0} totalSteps={0} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderRadius: RoundedSizeSmall,
    borderWidth: BorderSize,
    borderColor: Colors.primary,
    padding: Spacing.two,
    flexDirection: "column",
    gap: Spacing.one,
  },
  actual: {
    textTransform: "uppercase",
    color: Colors.discrete_txt,
    fontSize: 12,
  },
  case: {
    textTransform: "uppercase",
    color: Colors.primary,
    fontSize: 20,
    fontWeight: 800,
  },
});

export default CaseCard;
