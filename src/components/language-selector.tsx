import { Spacing } from "@/constants/theme";
import { useApp } from "@/context/useApp";
import { LANGUAGES } from "@/lib/game-client";
import { StyleSheet, View } from "react-native";
import Button from "./ui/button";

const LanguageSelector = () => {
  const { language, setLanguage, isCommandAvailable } = useApp();

  return (
    <View style={styles.container}>
      {LANGUAGES.map((option) => (
        <Button
          key={option}
          title={option.toUpperCase()}
          filled={option === language}
          disabled={!isCommandAvailable("game.setLanguage")}
          onPress={() => setLanguage(option)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: Spacing.one,
  },
});

export default LanguageSelector;
