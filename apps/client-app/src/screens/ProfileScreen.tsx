import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../store/auth.store';
import { useMember } from '../store/member.store';
import { theme } from '../theme';

function Avatar({ name, size = 72 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <View style={[av.wrap, { width: size, height: size, borderRadius: size / 4 }]}>
      <Text style={[av.txt, { fontSize: size * 0.35 }]}>{initials}</Text>
    </View>
  );
}
const av = StyleSheet.create({
  wrap: { backgroundColor: theme.colors.accent + '22', alignItems: 'center', justifyContent: 'center' },
  txt: { color: theme.colors.accent, fontWeight: '700' },
});

const MENU = [
  { label: 'Уведомления', hint: 'Напоминания о занятиях' },
  { label: 'Конфиденциальность', hint: 'Управление данными' },
  { label: 'Поддержка', hint: 'Чат с клубом' },
  { label: 'О приложении', hint: 'PULSE v0.1' },
];

export function ProfileScreen() {
  const { user, logout } = useAuth();
  const { member } = useMember();

  const confirmLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Выйти из аккаунта?')) logout();
    } else {
      Alert.alert('Выйти?', 'Вы будете перенаправлены на экран входа.', [
        { text: 'Отмена' },
        { text: 'Выйти', style: 'destructive', onPress: logout },
      ]);
    }
  };

  const displayName = user?.fullName ?? member?.fullName ?? 'Клиент';
  const displayPhone = member?.phone ?? '—';
  const displayEmail = member?.email ?? user?.email ?? '—';
  const clubName = member?.homeClub?.name;

  return (
    <SafeAreaView style={s.wrap}>
      {/* Профиль */}
      <View style={s.profile}>
        <Avatar name={displayName} />
        <Text style={s.name}>{displayName}</Text>
        {clubName && <Text style={s.club}>{clubName}</Text>}
        <View style={s.contacts}>
          <Text style={s.contact}>{displayEmail}</Text>
          <Text style={s.contact}>{displayPhone}</Text>
        </View>
      </View>

      {/* Меню */}
      <View style={s.menu}>
        {MENU.map((item) => (
          <TouchableOpacity key={item.label} style={s.menuRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.menuLabel}>{item.label}</Text>
              <Text style={s.menuHint}>{item.hint}</Text>
            </View>
            <Text style={s.menuArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Выход */}
      <TouchableOpacity style={s.logoutBtn} onPress={confirmLogout}>
        <Text style={s.logoutTxt}>Выйти из аккаунта</Text>
      </TouchableOpacity>

      <Text style={s.version}>PULSE · v0.1.0</Text>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },

  profile: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20 },
  name: { color: theme.colors.text, fontSize: 24, fontWeight: '800', marginTop: 14, letterSpacing: -0.5 },
  club: { color: theme.colors.accent, fontSize: 13, fontWeight: '600', marginTop: 4 },
  contacts: { marginTop: 8, alignItems: 'center', gap: 4 },
  contact: { color: theme.colors.muted, fontSize: 14 },

  menu: {
    marginHorizontal: 20, backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line, borderWidth: 1, borderRadius: 16, overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    borderBottomWidth: 1, borderBottomColor: theme.colors.line, gap: 14,
  },
  menuLabel: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  menuHint: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  menuArrow: { color: theme.colors.dim, fontSize: 22 },

  logoutBtn: {
    margin: 20, borderColor: theme.colors.coral + '44', borderWidth: 1,
    borderRadius: 12, padding: 15, alignItems: 'center',
    backgroundColor: theme.colors.coral + '11',
  },
  logoutTxt: { color: theme.colors.coral, fontWeight: '700', fontSize: 15 },
  version: { color: theme.colors.dim, fontSize: 12, textAlign: 'center', marginBottom: 8 },
});
