import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useAuth } from '../../store/auth.store';
import { theme } from '../../theme';

export function LoginScreen({ navigation }: any) {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch {
      Alert.alert('Ошибка входа', 'Неверный email или пароль');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <View style={s.logoWrap}>
          <View style={s.logo}><Text style={s.logoLetter}>P</Text></View>
          <Text style={s.brand}>PULSE</Text>
          <Text style={s.tagline}>Твой фитнес-клуб</Text>
        </View>

        <View style={s.form}>
          <Text style={s.label}>Email</Text>
          <TextInput
            style={s.input} placeholder="you@example.com" placeholderTextColor={theme.colors.dim}
            autoCapitalize="none" keyboardType="email-address" autoComplete="email"
            value={email} onChangeText={setEmail}
          />
          <Text style={s.label}>Пароль</Text>
          <TextInput
            style={s.input} placeholder="••••••••" placeholderTextColor={theme.colors.dim}
            secureTextEntry autoComplete="password"
            value={password} onChangeText={setPassword}
          />
          <TouchableOpacity style={[s.btn, busy && s.btnBusy]} onPress={onSubmit} disabled={busy}>
            <Text style={s.btnTxt}>{busy ? 'Входим…' : 'Войти'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.regLink} onPress={() => navigation.navigate('Register')}>
          <Text style={s.regTxt}>Нет аккаунта? <Text style={{ color: theme.colors.accent }}>Зарегистрироваться</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, backgroundColor: theme.colors.bg, padding: 28, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 48 },
  logo: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  logoLetter: { color: theme.colors.bg, fontSize: 34, fontWeight: '800' },
  brand: { color: theme.colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  tagline: { color: theme.colors.muted, fontSize: 14, marginTop: 4 },
  form: { gap: 6 },
  label: { color: theme.colors.muted, fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 12, padding: 15, color: theme.colors.text, fontSize: 15,
  },
  btn: { backgroundColor: theme.colors.accent, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16 },
  btnBusy: { opacity: 0.7 },
  btnTxt: { color: theme.colors.bg, fontWeight: '700', fontSize: 16 },
  regLink: { marginTop: 28, alignItems: 'center' },
  regTxt: { color: theme.colors.muted, fontSize: 14 },
});
