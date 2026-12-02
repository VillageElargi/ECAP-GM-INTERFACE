import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Button from "./ui/button";
import Modal from "./ui/modal";

interface CaseValidateModalProps {
  open: boolean;
  setOpen: (v: boolean) => void;
}

const CaseValidateModal = ({ open, setOpen }: CaseValidateModalProps) => {
  const { t } = useTranslation();
  const { currentCaseId, sendCaseCommand } = useApp();

  return (
    <Modal
      modalOpen={open}
      setModalOpen={setOpen}
      title={t("confirm_action")}
      small={true}
    >
      <View style={styles.content}>
        <Text style={styles.title}>
          {t("skip_case").replace(":case", `${t("case")} ${currentCaseId}`)}
        </Text>
        <Text style={styles.text}>{t("skip_case_dsc")}</Text>
        <View style={styles.buttonsContainer}>
          <Button title={t("actions.cancel")} onPress={() => setOpen(false)} />
          <Button
            title={t("actions.confirm")}
            type="danger"
            onPress={() => {
              setOpen(false);
              sendCaseCommand("case.validate");
            }}
          />
        </View>
      </View>
    </Modal>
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

export default CaseValidateModal;
