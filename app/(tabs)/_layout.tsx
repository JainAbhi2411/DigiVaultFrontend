import { Tabs } from 'expo-router';
import { View, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/theme';

const VISIBLE_TABS = [
  { name: 'dashboard', label: 'Home',     icon: '⌂' },
  { name: 'vault',     label: 'Vault',    icon: '⊞' },
  { name: 'settings',  label: 'Settings', icon: '⚙' },
];

const HIDDEN_TABS = ['nominees', 'expenses', 'diary', 'prescriptions'];

function TabIcon({ icon, focused }: { icon: string; focused: boolean }) {
  return (
    <View style={[styles.tabItem, focused && styles.tabItemActive]}>
      <Text style={[styles.tabIcon, focused && styles.tabIconActive]}>{icon}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor:  colors.border,
          borderTopWidth:  1,
          height:  60 + insets.bottom,
          paddingBottom: insets.bottom + 6,
          paddingTop: 8,
        },
        tabBarActiveTintColor:   colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          marginTop: 2,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      {VISIBLE_TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.label,
            tabBarIcon: ({ focused }) => <TabIcon icon={t.icon} focused={focused} />,
          }}
        />
      ))}
      {HIDDEN_TABS.map((name) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ href: null }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem:       { width: 34, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  tabItemActive: { backgroundColor: colors.primary + '18' },
  tabIcon:       { fontSize: 19, color: colors.textMuted, lineHeight: 22 },
  tabIconActive: { color: colors.primary },
});
