import React from "react";
import { Drawer } from "expo-router/drawer";
import { useResponsive, useTheme } from "react-native-fluid-styles";
import { LeadCareDrawerContent } from "../../src/shared/components/DrawerContent";

export default function DrawerLayout() {
  const r = useResponsive();
  const { theme } = useTheme();

  return (
    <Drawer
      drawerContent={(props) => <LeadCareDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: "slide",

        swipeEnabled: !r.isTablet,
        swipeEdgeWidth: Math.min(120, Math.round(r.width * 0.25)),
        drawerStyle: {
          width: Math.min(300, Math.round(r.width * 0.8)),
          backgroundColor: theme.colors.surface,
        },
        overlayColor: "rgba(17, 24, 39, 0.45)",
      }}
    >
      <Drawer.Screen name="(tabs)" options={{ title: "LeadCare" }} />
      <Drawer.Screen name="settings" options={{ title: "Settings" }} />
    </Drawer>
  );
}
