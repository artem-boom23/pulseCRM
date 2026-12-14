import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { theme } from '../theme';
import { DashboardScreen } from '../screens/app/DashboardScreen';
import { ScheduleScreen } from '../screens/app/ScheduleScreen';
import { TasksScreen } from '../screens/staff/TasksScreen';
import { ClientsScreen } from '../screens/staff/ClientsScreen';
import { ProfileScreen } from '../screens/staff/ProfileScreen';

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
  wrap:        { alignItems: 'center', paddingTop: 6, paddingBottom: 2, minWidth: 60 },
  wrapActive:  {},
  bar:         { position: 'absolute', top: 0, width: 24, height: 2, borderRadius: 2, backgroundColor: theme.colors.accent },
  label:       { fontSize: 12, fontWeight: '500', color: theme.colors.dim, marginTop: 4 },
  labelActive: { color: theme.colors.accent, fontWeight: '700' },
});

const TABS = [
  { name: 'Главная',    component: DashboardScreen },
  { name: 'Расписание', component: ScheduleScreen  },
  { name: 'Задачи',     component: TasksScreen      },
  { name: 'Клиенты',   component: ClientsScreen    },
  { name: 'Профиль',   component: ProfileScreen    },
];

export function StaffTabs() {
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
          options={{
            tabBarIcon: ({ focused }) => <TabIcon name={t.name} focused={focused} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
