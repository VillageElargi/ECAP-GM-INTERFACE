import { COMMANDS, isCaseCommand } from "@/constants/commands";
import { BorderSize, Colors, RoundedSize, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import CaseLaunchModal from "./case-launch-modal";
import CaseManagerCodeModal from "./case-manager-code-modal";
import CaseValidateModal from "./case-validate-modal";
import FinderUnlock from "./finder-unlock";

const COLUMNS = 3;
const GAP = Spacing.two;

const CaseManager = () => {
  const { t } = useTranslation();
  const [containerWidth, setContainerWidth] = useState(0);
  const {
    status,
    currentCaseId,
    viewCase,
    cases,
    sendCaseCommand,
    isCommandAvailable,
    commsOpen,
    voiceStatus,
    openComms,
    closeComms,
  } = useApp();
  const [codesModal, setCodesModal] = useState(false);
  const [launchModal, setLaunchModal] = useState(false);
  const [validateModal, setValidateModal] = useState(false);

  const horizontalInsets = Spacing.two * 2 + BorderSize * 2;

  const itemWidth =
    (containerWidth - horizontalInsets - GAP * (COLUMNS - 1)) / COLUMNS;

  const currentCase = cases.find((caseItem) => caseItem.id === currentCaseId);

  const syncCodes = currentCase?.syncCodes ?? [];

  return (
    <>
      <View style={[styles.container, styles.generalActions]}>
        <Button
          title={t(commsOpen ? "actions.close_comms" : "actions.open_comms")}
          type={commsOpen ? "danger" : "primary"}
          disabled={!isCommandAvailable(commsOpen ? "comms.close" : "comms.open")}
          onPress={commsOpen ? closeComms : openComms}
        />
        <Text style={styles.voiceStatus}>
          {t(
            commsOpen && voiceStatus === "closed"
              ? "voice.waiting_game"
              : `voice.${voiceStatus}`,
          )}
        </Text>
        <FinderUnlock />
      </View>

      <CaseManagerCodeModal open={codesModal} setOpen={setCodesModal} />
      <CaseLaunchModal open={launchModal} setOpen={setLaunchModal} />
      <CaseValidateModal open={validateModal} setOpen={setValidateModal} />

      <View
        style={[styles.container, styles.caseActions]}
        onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
      >
        {COMMANDS.map((command, i) => (
          <Pressable
            key={i}
            disabled={!isCommandAvailable(command.command)}
            onPress={() => {
              // Valider saute des étapes : un double appui ne doit pas emporter aussi le cas suivant.
              if (command.command === "case.validate" &&
                status !== "convincing" &&
                status !== "intervening") {
                setValidateModal(true);
              } else if (isCaseCommand(command.command)) {
                sendCaseCommand(command.command);
              } else if (command.command === "case.launch") {
                setLaunchModal(true);
              } else {
                setCodesModal(true);
              }
            }}
            style={({ pressed }) => [
              styles.item,
              {
                width: itemWidth,
                borderColor: command.color,
              },
              !isCommandAvailable(command.command) && styles.unavailable,
              pressed && {
                backgroundColor: `${command.color}40`,
              },
            ]}
          >
            <View style={styles.numberWrapper}>
              <View
                style={[styles.numberContainer, { borderColor: command.color }]}
              >
                <Text style={{ color: command.color }}>{command.number}</Text>
              </View>
            </View>

            <Text style={styles.icon}>{command.icon}</Text>

            <Text style={styles.title}>
              {t(`commands.${command.task}`).replace(
                ":case",
                // Le lancement vise le cas sélectionné, les autres commandes le cas en cours.
                `${t("case")} ${command.command === "case.launch" ? viewCase : (currentCaseId ?? "")}`,
              )}
            </Text>

            <Text style={styles.dsc}>{t(`commands.${command.task}_dsc`)}</Text>

            {currentCase && command.task === "fill" && (
              <View style={styles.synccodeContainer}>
                {syncCodes.map((code, i) => (
                  <Text
                    key={`${code.code}-${i}`}
                    style={[
                      styles.synccode,
                      {
                        color: code.entered ? Colors.green : Colors.orange,
                      },
                    ]}
                  >
                    {code.code}
                  </Text>
                ))}
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.container_bg,
    padding: Spacing.two,
    borderWidth: BorderSize,
    borderColor: Colors.primary,
    borderRadius: RoundedSize,
  },
  generalActions: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: GAP,
  },
  voiceStatus: {
    color: Colors.discrete_txt,
    fontSize: 12,
    flexShrink: 1,
  },
  caseActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
  },
  item: {
    borderRadius: RoundedSize,
    borderWidth: BorderSize,
    flexDirection: "column",
    alignItems: "center",
    gap: Spacing.two,
    height: "auto",
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.three,
  },
  unavailable: {
    opacity: 0.35,
  },
  numberWrapper: {
    width: "100%",
  },
  numberContainer: {
    width: 20,
    height: 20,
    borderWidth: BorderSize,
    borderRadius: 999,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  icon: {
    fontSize: 30,
  },
  title: {
    color: Colors.main_txt,
    fontSize: 16,
    textTransform: "uppercase",
    fontWeight: 600,
    textAlign: "center",
  },
  dsc: {
    color: Colors.discrete_txt,
    fontSize: 12,
    fontWeight: 600,
    textAlign: "center",
  },
  synccodeContainer: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.two,
    flexWrap: "wrap",
  },
  synccode: {
    color: Colors.main_txt,
    fontSize: 12,
    fontWeight: 600,
    textAlign: "center",
  },
});

export default CaseManager;
