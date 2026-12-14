import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/HomeScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { MembershipScreen } from '../screens/MembershipScreen';
import { TrainersScreen } from '../screens/TrainersScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { theme } from '../theme';

const Tab = createBottomTabNavigator();

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <View style={[ic.wrap, focused && ic.wrapActive]}>
      {focused && <View style={ic.bar} />}
      <Text style={[ic.label, focused && ic.labelActive]}>{name}</Text>
    </View>
  );
}

const ic = StyleSheet.create({
  wrap:        { alignItems: 'center', paddingTop: 6, paddingBottom: 2, minWidth: 64 },
  wrapActive:  {},
  bar:         { position: 'absolute', top: 0, width: 20, height: 2, borderRadius: 2, backgroundColor: theme.colors.accent },
  label:       { fontSize: 11, fontWeight: '500', color: theme.colors.dim, marginTop: 4 },
  labelActive: { color: theme.colors.accent, fontWeight: '700' },
});

const TABS = [
  { name: 'Главная',    component: HomeScreen       },
  { name: 'Расписание', component: ScheduleScreen   },
  { name: 'Абонемент',  component: MembershipScreen },
  { name: 'Тренера',    component: TrainersScreen   },
  { name: 'Профиль',    component: ProfileScreen     },
];

export function ClientTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.panel,
          borderTopColor: theme.colors.line,
          borderTopWidth: 1,
          height: 58,
          paddingBottom: 0,
          paddingTop: 0,
        },
        tabBarShowLabel: false,
      }}
    >
      {TABS.map(t => (
        <Tab.Screen
          key={t.name}
          name={t.name}
          component={t.component}
          options={{ tabBarIcon: ({ focused }) => <TabIcon name={t.name} focused={focused} /> }}
        />
      ))}
    </Tab.Navigator>
  );
}
