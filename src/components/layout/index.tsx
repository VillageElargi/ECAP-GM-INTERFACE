import { Colors, Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Aside from "./aside";
import Header from "./header";

interface LayoutProps {
  children: React.ReactNode;
}
const Layout = ({ children }: LayoutProps) => {
  const { t } = useTranslation();
  const { connected, synced, status, commandError, serverOutdated } = useApp();
  return (
    <View style={styles.mainContainer}>
      <Header />
      <View style={styles.appContainer}>
        <Aside />
        <View style={styles.content}>
          {serverOutdated && (
            <Text style={styles.warning}>{t("server_outdated")}</Text>
          )}
          {!synced && !serverOutdated && status !== "connecting" && (
            <Text style={styles.warning}>{t("connection_lost")}</Text>
          )}
          {commandError && (
            <Text style={styles.warning}>
              {t(`errors.${commandError}`, {
                defaultValue: t("errors.DEFAULT"),
              })}
            </Text>
          )}
          {children}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.main_bg,
    flexDirection: "column",
  },
  appContainer: {
    flex: 1,
    flexDirection: "row",
  },
  content: {
    flex: 1,
    padding: Spacing.two,
    flexDirection: "column",
    gap: Spacing.two,
  },
  warning: {
    color: Colors.orange,
    textAlign: "center",
  },
  pulserContainer: {
    position: "absolute",
    width: 20,
    height: 20,
    padding: Spacing.one,
    borderRadius: 999,
  },
  pulserContent: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
  },
});

export default Layout;
