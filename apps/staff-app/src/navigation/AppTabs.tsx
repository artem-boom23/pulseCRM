import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { theme } from '../theme';
import { DashboardScreen } from '../screens/app/DashboardScreen';
import { MembersScreen } from '../screens/app/MembersScreen';
import { ScheduleScreen } from '../screens/app/ScheduleScreen';

const Tab = createBottomTabNavigator();

export function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: theme.colors.panel, borderTopColor: theme.colors.line },
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.muted,
      }}
    >
      <Tab.Screen name="Дашборд" component={DashboardScreen} />
      <Tab.Screen name="Клиенты" component={MembersScreen} />
      <Tab.Screen name="Расписание" component={ScheduleScreen} />
    </Tab.Navigator>
  );
}
