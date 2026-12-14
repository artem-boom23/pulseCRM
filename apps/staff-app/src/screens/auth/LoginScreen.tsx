import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../../store/auth.store';
import { theme } from '../../theme';

export function LoginScreen() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('manager@pulse.ru');
  const [password, setPassword] = useState('password123');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch {
      Alert.alert('Ошибка', 'Неверный email или пароль');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.wrap}>
      <View style={s.logo}><Text style={s.logoText}>P</Text></View>
      <Text style={s.brand}>PULSE</Text>
      <Text style={s.sub}>CRM для фитнес-центра</Text>

      <TextInput
        style={s.input} placeholder="Email" placeholderTextColor={theme.colors.dim}
        autoCapitalize="none" keyboardType="email-address"
        value={email} onChangeText={setEmail}
      />
      <TextInput
        style={s.input} placeholder="Пароль" placeholderTextColor={theme.colors.dim}
        secureTextEntry value={password} onChangeText={setPassword}
      />
      <TouchableOpacity style={s.btn} onPress={onSubmit} disabled={busy}>
        <Text style={s.btnText}>{busy ? 'Вход…' : 'Войти'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg, padding: 28, justifyContent: 'center' },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoText: { color: theme.colors.bg, fontSize: 30, fontWeight: '800' },
  brand: { color: theme.colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -1 },
  sub: { color: theme.colors.muted, marginBottom: 32 },
  input: { backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 12, padding: 15, color: theme.colors.text, marginBottom: 14 },
  btn: { backgroundColor: theme.colors.accent, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 6 },
  btnText: { color: theme.colors.bg, fontWeight: '700', fontSize: 16 },
});
