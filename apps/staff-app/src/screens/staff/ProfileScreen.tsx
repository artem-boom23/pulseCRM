import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Modal, TextInput, Linking, Switch, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROLE_LABELS } from '@pulse/shared';
import { api } from '../../api/client';
import { useAuth } from '../../store/auth.store';
import { theme } from '../../theme';

// ── Типы ────────────────────────────────────────────────────────────────
interface TrainerProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  trainer: {
    id: string;
    specialty: string | null;
    bio: string | null;
    instagram: string | null;
    telegram: string | null;
    vk: string | null;
    youtube: string | null;
    workingHours: WorkingHours | null;
  } | null;
}

type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
interface DayHours { active: boolean; start: string; end: string }
type WorkingHours = Record<DayKey, DayHours>;

const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Пн', tue: 'Вт', wed: 'Ср', thu: 'Чт', fri: 'Пт', sat: 'Сб', sun: 'Вс',
};
const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const DEFAULT_HOURS: WorkingHours = {
  mon: { active: true,  start: '09:00', end: '20:00' },
  tue: { active: true,  start: '09:00', end: '20:00' },
  wed: { active: true,  start: '09:00', end: '20:00' },
  thu: { active: true,  start: '09:00', end: '20:00' },
  fri: { active: true,  start: '09:00', end: '20:00' },
  sat: { active: true,  start: '10:00', end: '18:00' },
  sun: { active: false, start: '10:00', end: '16:00' },
};

// ── Аватарка ────────────────────────────────────────────────────────────
function Avatar({ name, size = 72 }: { name: string; size?: number }) {
  const parts = name.trim().split(' ');
  const initials = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  return (
    <View style={[av.wrap, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[av.text, { fontSize: size * 0.35 }]}>{initials.toUpperCase()}</Text>
    </View>
  );
}
const av = StyleSheet.create({
  wrap: { backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center' },
  text: { color: theme.colors.bg, fontWeight: '800' },
});

// ── Строка меню ─────────────────────────────────────────────────────────
function MenuRow({ label, value, onPress }: { label: string; value?: string; onPress?: () => void }) {
  return (
    <TouchableOpacity style={mr.row} onPress={onPress} activeOpacity={onPress ? 0.6 : 1}>
      <View style={mr.body}>
        <Text style={mr.label}>{label}</Text>
        {value ? <Text style={mr.value}>{value}</Text> : null}
      </View>
      {onPress && <Text style={mr.arrow}>›</Text>}
    </TouchableOpacity>
  );
}
const mr = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  body:  { flex: 1 },
  label: { color: theme.colors.text, fontSize: 15, fontWeight: '500' },
  value: { color: theme.colors.muted, fontSize: 13, marginTop: 2 },
  arrow: { color: theme.colors.dim, fontSize: 20 },
});

// ── Модалка «Мой профиль» ───────────────────────────────────────────────
function EditProfileModal({ profile, visible, onClose, onSaved }: {
  profile: TrainerProfile;
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [phone,     setPhone]     = useState(profile.phone ?? '');
  const [specialty, setSpecialty] = useState(profile.trainer?.specialty ?? '');
  const [bio,       setBio]       = useState(profile.trainer?.bio ?? '');
  const [instagram, setInstagram] = useState(profile.trainer?.instagram ?? '');
  const [telegram,  setTelegram]  = useState(profile.trainer?.telegram ?? '');
  const [vk,        setVk]        = useState(profile.trainer?.vk ?? '');
  const [saving,    setSaving]    = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/users/trainer-profile', { phone, specialty, bio, instagram, telegram, vk });
      onSaved();
      onClose();
    } catch {
      Alert.alert('Ошибка', 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ label, value, onChange, multiline = false, placeholder = '' }: any) => (
    <View style={em.field}>
      <Text style={em.fieldLabel}>{label}</Text>
      <TextInput
        style={[em.input, multiline && em.inputMulti]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.dim}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
      />
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={em.wrap}>
        <View style={em.header}>
          <Text style={em.title}>Редактировать профиль</Text>
          <TouchableOpacity onPress={onClose}><Text style={em.cancel}>Отмена</Text></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={em.body}>
          <Text style={em.section}>Основное</Text>
          <Field label="Телефон" value={phone} onChange={setPhone} placeholder="+7 900 000 00 00" />
          <Field label="Специализация" value={specialty} onChange={setSpecialty} placeholder="Тренер тренажёрного зала" />

          <Text style={em.section}>Профиль для клиентов</Text>
          <Field label="О себе" value={bio} onChange={setBio} multiline placeholder="Расскажите о своём опыте и подходе к тренировкам..." />

          <Text style={em.section}>Соцсети</Text>
          <Field label="Instagram" value={instagram} onChange={setInstagram} placeholder="@username" />
          <Field label="Telegram"  value={telegram}  onChange={setTelegram}  placeholder="@username" />
          <Field label="ВКонтакте" value={vk}        onChange={setVk}        placeholder="vk.com/id" />

          <TouchableOpacity style={[em.saveBtn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
            {saving
              ? <ActivityIndicator color={theme.colors.bg} />
              : <Text style={em.saveTxt}>Сохранить</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}
const em = StyleSheet.create({
  wrap:    { flex: 1, backgroundColor: theme.colors.bg },
  header:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  title:   { color: theme.colors.text, fontSize: 18, fontWeight: '800' },
  cancel:  { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },
  body:    { padding: 20, paddingBottom: 40 },
  section: { color: theme.colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 24, marginBottom: 12 },
  field:   { marginBottom: 14 },
  fieldLabel: { color: theme.colors.muted, fontSize: 12, marginBottom: 6 },
  input:      { backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 12, padding: 14, color: theme.colors.text, fontSize: 15 },
  inputMulti: { height: 100, textAlignVertical: 'top' },
  saveBtn:    { backgroundColor: theme.colors.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 24 },
  saveTxt:    { color: theme.colors.bg, fontWeight: '800', fontSize: 16 },
});

// ── Модалка рабочего расписания ──────────────────────────────────────────
function EditScheduleModal({ hours, visible, onClose, onSaved }: {
  hours: WorkingHours;
  visible: boolean;
  onClose: () => void;
  onSaved: (h: WorkingHours) => void;
}) {
  const [local, setLocal] = useState<WorkingHours>({ ...hours });
  const [saving, setSaving] = useState(false);

  const toggle = (day: DayKey) =>
    setLocal(prev => ({ ...prev, [day]: { ...prev[day], active: !prev[day].active } }));

  const setTime = (day: DayKey, field: 'start' | 'end', val: string) =>
    setLocal(prev => ({ ...prev, [day]: { ...prev[day], [field]: val } }));

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/users/trainer-profile', { workingHours: local });
      onSaved(local);
      onClose();
    } catch {
      Alert.alert('Ошибка', 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={es.wrap}>
        <View style={es.header}>
          <Text style={es.title}>Рабочее расписание</Text>
          <TouchableOpacity onPress={onClose}><Text style={es.cancel}>Отмена</Text></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={es.body}>
          {DAY_KEYS.map(day => (
            <View key={day} style={es.row}>
              <View style={es.dayLeft}>
                <Switch
                  value={local[day].active}
                  onValueChange={() => toggle(day)}
                  trackColor={{ false: theme.colors.line, true: theme.colors.accent + '88' }}
                  thumbColor={local[day].active ? theme.colors.accent : theme.colors.dim}
                />
                <Text style={[es.dayLabel, !local[day].active && es.dayOff]}>
                  {DAY_LABELS[day]}
                </Text>
              </View>
              {local[day].active ? (
                <View style={es.times}>
                  <TextInput
                    style={es.timeInput}
                    value={local[day].start}
                    onChangeText={v => setTime(day, 'start', v)}
                    placeholderTextColor={theme.colors.dim}
                  />
                  <Text style={es.dash}>—</Text>
                  <TextInput
                    style={es.timeInput}
                    value={local[day].end}
                    onChangeText={v => setTime(day, 'end', v)}
                    placeholderTextColor={theme.colors.dim}
                  />
                </View>
              ) : (
                <Text style={es.dayOff}>Выходной</Text>
              )}
            </View>
          ))}
          <TouchableOpacity style={[es.saveBtn, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
            {saving
              ? <ActivityIndicator color={theme.colors.bg} />
              : <Text style={es.saveTxt}>Сохранить</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}
const es = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  title:  { color: theme.colors.text, fontSize: 18, fontWeight: '800' },
  cancel: { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },
  body:   { padding: 20, paddingBottom: 40 },
  row:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  dayLeft:  { flexDirection: 'row', alignItems: 'center', gap: 10, width: 80 },
  dayLabel: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  dayOff:   { color: theme.colors.dim },
  times:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeInput:{ backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 10, padding: 10, color: theme.colors.text, fontSize: 15, width: 70, textAlign: 'center' },
  dash:     { color: theme.colors.muted, fontSize: 15 },
  saveBtn:  { backgroundColor: theme.colors.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 28 },
  saveTxt:  { color: theme.colors.bg, fontWeight: '800', fontSize: 16 },
});

// ── Главный экран ────────────────────────────────────────────────────────
export function ProfileScreen() {
  const { user, logout } = useAuth();
  const [profile, setProfile]       = useState<TrainerProfile | null>(null);
  const [loading, setLoading]       = useState(true);
  const [editModal, setEditModal]   = useState(false);
  const [schedModal, setSchedModal] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<TrainerProfile>('/users/trainer-profile');
      setProfile(res.data);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const hours: WorkingHours = (profile?.trainer?.workingHours as WorkingHours) ?? DEFAULT_HOURS;

  const activeHoursStr = DAY_KEYS
    .filter(d => hours[d].active)
    .map(d => DAY_LABELS[d])
    .join(', ');

  if (loading) {
    return (
      <SafeAreaView style={s.wrap}>
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  const name = profile?.fullName ?? user?.fullName ?? '';
  const role = profile?.role ? ROLE_LABELS[profile.role as any] : '';

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>

        {/* ── Шапка профиля ── */}
        <View style={s.head}>
          <View style={s.headLeft}>
            <Avatar name={name} size={68} />
            <View style={s.headInfo}>
              <Text style={s.name}>{name}</Text>
              <Text style={s.role}>{role}</Text>
              {profile?.phone && <Text style={s.phone}>{profile.phone}</Text>}
              {profile?.trainer?.specialty && (
                <Text style={s.specialty}>{profile.trainer.specialty}</Text>
              )}
            </View>
          </View>
          <TouchableOpacity style={s.editBtn} onPress={() => setEditModal(true)}>
            <Text style={s.editIcon}>Изменить</Text>
          </TouchableOpacity>
        </View>

        {/* Описание */}
        {profile?.trainer?.bio && (
          <View style={s.bioWrap}>
            <Text style={s.bio}>{profile.trainer.bio}</Text>
          </View>
        )}

        {/* Соцсети */}
        {(profile?.trainer?.instagram || profile?.trainer?.telegram || profile?.trainer?.vk) && (
          <View style={s.socialRow}>
            {profile.trainer.instagram && (
              <TouchableOpacity style={s.socialBtn} onPress={() => Linking.openURL(`https://instagram.com/${profile!.trainer!.instagram!.replace('@', '')}`)}>
                <Text style={s.socialTxt}>Instagram</Text>
              </TouchableOpacity>
            )}
            {profile.trainer.telegram && (
              <TouchableOpacity style={s.socialBtn} onPress={() => Linking.openURL(`https://t.me/${profile!.trainer!.telegram!.replace('@', '')}`)}>
                <Text style={s.socialTxt}>Telegram</Text>
              </TouchableOpacity>
            )}
            {profile.trainer.vk && (
              <TouchableOpacity style={s.socialBtn} onPress={() => Linking.openURL(`https://${profile!.trainer!.vk}`)}>
                <Text style={s.socialTxt}>ВКонтакте</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Разделитель ── */}
        <View style={s.divider} />

        {/* ── Рабочее расписание ── */}
        <MenuRow
          label="Рабочее расписание"
          value={activeHoursStr || 'Не настроено'}
          onPress={() => setSchedModal(true)}
        />

        {/* ── Поддержка / About ── */}
        <View style={s.divider} />
        <MenuRow
          label="Поддержка"
          value="support@pulse.ru"
          onPress={() => Linking.openURL('mailto:support@pulse.ru')}
        />
        <MenuRow
          label="О приложении"
          value="PULSE Staff v0.1.0"
        />

        {/* ── Выйти ── */}
        <View style={s.divider} />
        <TouchableOpacity style={s.logoutBtn} onPress={logout}>
          <Text style={s.logoutTxt}>Выйти из аккаунта</Text>
        </TouchableOpacity>

      </ScrollView>

      {profile && (
        <EditProfileModal
          profile={profile}
          visible={editModal}
          onClose={() => setEditModal(false)}
          onSaved={load}
        />
      )}

      <EditScheduleModal
        hours={hours}
        visible={schedModal}
        onClose={() => setSchedModal(false)}
        onSaved={() => load()}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },

  head:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20 },
  headLeft: { flexDirection: 'row', gap: 16, flex: 1 },
  headInfo: { flex: 1, justifyContent: 'center', gap: 3 },
  name:     { color: theme.colors.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  role:     { color: theme.colors.accent, fontSize: 13, fontWeight: '700' },
  phone:    { color: theme.colors.muted, fontSize: 14 },
  specialty:{ color: theme.colors.dim,   fontSize: 13 },
  editBtn:  { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.line },
  editIcon: { color: theme.colors.muted, fontSize: 13, fontWeight: '600' },

  bioWrap: { marginHorizontal: 20, marginBottom: 16, padding: 16, backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 14 },
  bio:     { color: theme.colors.muted, fontSize: 14, lineHeight: 20 },

  socialRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, marginBottom: 20 },
  socialBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1 },
  socialTxt: { color: theme.colors.text, fontSize: 13, fontWeight: '600' },

  divider:   { height: 8, backgroundColor: theme.colors.panel2, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.line },

  logoutBtn: { margin: 20, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: theme.colors.coral + '55', alignItems: 'center' },
  logoutTxt: { color: theme.colors.coral, fontWeight: '700', fontSize: 15 },
});
