import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../theme';

export function TrainerToolsScreen() {
  return (
    <SafeAreaView style={s.wrap}>
      <View style={s.inner}>
        <Text style={s.icon}>🏋️</Text>
        <Text style={s.title}>Инструменты тренера</Text>
        <Text style={s.sub}>Программы тренировок, замеры прогресса, задания — в следующей версии</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  icon: { fontSize: 48, marginBottom: 16 },
  title: { color: theme.colors.text, fontSize: 22, fontWeight: '800', marginBottom: 8 },
  sub: { color: theme.colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
