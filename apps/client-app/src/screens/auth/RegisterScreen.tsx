import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../store/auth.store';
import { authApi, PublicClub } from '../../api/auth.api';
import { theme } from '../../theme';

export function RegisterScreen({ navigation }: any) {
  const register = useAuth((s) => s.register);

  const [fullName, setFullName] = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  const [password, setPassword] = useState('');
  const [clubId, setClubId]     = useState<string | null>(null);
  const [clubs, setClubs]       = useState<PublicClub[]>([]);
  const [clubsLoading, setClubsLoading] = useState(true);
  const [busy, setBusy]         = useState(false);

  useEffect(() => {
    authApi.clubs()
      .then((list) => { setClubs(list); if (list.length === 1) setClubId(list[0].id); })
      .catch(() => setClubs([]))
      .finally(() => setClubsLoading(false));
  }, []);

  const onSubmit = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Заполните все поля', 'Пароль — минимум 6 символов');
      return;
    }
    if (!clubId) {
      Alert.alert('Выберите клуб', 'Укажите свой фитнес-клуб');
      return;
    }
    setBusy(true);
    try {
      await register(email.trim().toLowerCase(), password, fullName.trim(), phone.trim() || undefined, clubId);
    } catch (e: any) {
      const msg = e?.response?.data?.message ?? 'Ошибка регистрации';
      Alert.alert('Не удалось', Array.isArray(msg) ? msg.join('\n') : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
          <Text style={s.backTxt}>‹ Войти</Text>
        </TouchableOpacity>

        <Text style={s.title}>Создать аккаунт</Text>
        <Text style={s.sub}>Присоединяйтесь к PULSE</Text>

        <View style={s.form}>
          <Text style={s.label}>Имя и фамилия</Text>
          <TextInput
            style={s.input} placeholder="Анна Соколова" placeholderTextColor={theme.colors.dim}
            autoCapitalize="words" value={fullName} onChangeText={setFullName}
          />

          <Text style={s.label}>Телефон</Text>
          <TextInput
            style={s.input} placeholder="+7 900 000 00 00" placeholderTextColor={theme.colors.dim}
            keyboardType="phone-pad" value={phone} onChangeText={setPhone}
          />

          <Text style={s.label}>Email</Text>
          <TextInput
            style={s.input} placeholder="you@example.com" placeholderTextColor={theme.colors.dim}
            autoCapitalize="none" keyboardType="email-address"
            value={email} onChangeText={setEmail}
          />

          <Text style={s.label}>Пароль</Text>
          <TextInput
            style={s.input} placeholder="Минимум 6 символов" placeholderTextColor={theme.colors.dim}
            secureTextEntry value={password} onChangeText={setPassword}
          />

          <Text style={s.label}>Ваш клуб</Text>
          {clubsLoading ? (
            <ActivityIndicator color={theme.colors.accent} style={{ marginVertical: 12 }} />
          ) : clubs.length === 0 ? (
            <Text style={s.noClubs}>Клубы не найдены. Проверьте подключение.</Text>
          ) : (
            <View style={s.clubList}>
              {clubs.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[s.clubRow, clubId === c.id && s.clubRowActive]}
                  onPress={() => setClubId(c.id)}
                >
                  <View style={[s.clubRadio, clubId === c.id && s.clubRadioActive]}>
                    {clubId === c.id && <View style={s.clubRadioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.clubName, clubId === c.id && s.clubNameActive]}>{c.name}</Text>
                    {c.address && <Text style={s.clubAddr}>{c.address}</Text>}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity style={[s.btn, busy && s.btnBusy]} onPress={onSubmit} disabled={busy}>
            <Text style={s.btnTxt}>{busy ? 'Регистрация…' : 'Создать аккаунт'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap:    { flexGrow: 1, backgroundColor: theme.colors.bg, padding: 28, paddingTop: 60 },
  back:    { marginBottom: 28 },
  backTxt: { color: theme.colors.accent, fontSize: 16, fontWeight: '600' },
  title:   { color: theme.colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  sub:     { color: theme.colors.muted, fontSize: 15, marginTop: 4, marginBottom: 32 },
  form:    { gap: 6 },
  label:   { color: theme.colors.muted, fontSize: 13, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input:   {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 12, padding: 15, color: theme.colors.text, fontSize: 15,
  },

  noClubs: { color: theme.colors.coral, fontSize: 13, marginTop: 4 },
  clubList: { gap: 8, marginTop: 4 },
  clubRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 12, padding: 14,
  },
  clubRowActive: { borderColor: theme.colors.accent },
  clubRadio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: theme.colors.line,
    alignItems: 'center', justifyContent: 'center',
  },
  clubRadioActive: { borderColor: theme.colors.accent },
  clubRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.accent },
  clubName: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  clubNameActive: { color: theme.colors.accent },
  clubAddr: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },

  btn:     { backgroundColor: theme.colors.accent, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20 },
  btnBusy: { opacity: 0.7 },
  btnTxt:  { color: theme.colors.bg, fontWeight: '700', fontSize: 16 },
});
