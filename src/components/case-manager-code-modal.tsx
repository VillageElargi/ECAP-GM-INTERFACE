import { Colors } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

interface CaseManagerCodeModalProps {
  open: boolean;
  setOpen: (v: boolean) => void;
}

const CaseManagerCodeModal = ({ open, setOpen }: CaseManagerCodeModalProps) => {
  const { t } = useTranslation();
  const { currentCaseId, cases, fillCode, isCommandAvailable } = useApp();

  const currentCase = cases.find((caseItem) => caseItem.id === currentCaseId);

  const syncCodes = currentCase?.syncCodes ?? [];

  return (
    <Modal
      modalOpen={open}
      setModalOpen={setOpen}
      title={t("commands.fill").replace(
        ":case",
        `${t("case")} ${currentCaseId ?? ""}`,
      )}
    >
      {currentCase && (
        <View style={styles.codesContainer}>
          {syncCodes.map((code, i) => (
            <View style={styles.code} key={`${code.code}-${i}`}>
              <Text
                style={code.entered ? styles.enteredCode : styles.pendingCode}
              >
                {code.code}
              </Text>

              <Button
                disabled={code.entered || !isCommandAvailable("syncCode.fill")}
                onPress={() => fillCode(code.code)}
                title={t("actions.fill")}
              />
            </View>
          ))}
        </View>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  codesContainer: {
    flexDirection: "column",
    gap: 20,
    paddingVertical: 10,
  },
  code: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  enteredCode: {
    color: Colors.green,
  },
  pendingCode: {
    color: Colors.orange,
  },
});

export default CaseManagerCodeModal;
