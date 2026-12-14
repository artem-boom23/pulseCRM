import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../store/auth.store';
import { useMember } from '../store/member.store';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ClientTabs } from './ClientTabs';
import { theme } from '../theme';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { user, loading, hydrate } = useAuth();
  const fetchMember = useMember((s) => s.fetch);

  useEffect(() => { hydrate(); }, []);

  // Загружаем профиль клиента сразу после авторизации
  useEffect(() => {
    if (user) fetchMember();
  }, [user]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center' }}>
        <ActivityIndicator color={theme.colors.accent} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={ClientTabs} />
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
