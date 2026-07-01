import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* 'index' is your home/registration screen */}
        <Stack.Screen name="index" options={{ title: "Register Face" }} />
        {/* 'camera' is your recognition screen */}
        <Stack.Screen name="camera" options={{ title: "Live Recognition" }} />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", title: "Details" }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
