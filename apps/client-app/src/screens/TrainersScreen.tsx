import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, Modal, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession } from '@pulse/shared';
import { trainersApi, TrainerProfile } from '../api/trainers.api';
import { useMember } from '../store/member.store';
import { theme } from '../theme';

// ─── helpers ────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru', { day: 'numeric', month: 'short' });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
}

function next7Days() {
  const days = [];
  const DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    d.setHours(0, 0, 0, 0);
    days.push({ date: d, label: DAY_NAMES[d.getDay()], num: d.getDate() });
  }
  return days;
}

const TIME_SLOTS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((h) => ({
  label: `${h}:00`,
  hour: h,
}));

// ─── booking modal ───────────────────────────────────────────────────────────

function BookingModal({
  trainer,
  memberId,
  onClose,
}: {
  trainer: TrainerProfile;
  memberId: string;
  onClose: () => void;
}) {
  const days = next7Days();
  const [selectedDay, setSelectedDay] = useState<Date>(days[0].date);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (selectedHour === null) {
      Alert.alert('Выберите время', 'Укажите удобный час для тренировки');
      return;
    }
    if (!trainer.trainer) {
      Alert.alert('Ошибка', 'Данные тренера недоступны');
      return;
    }
    const startsAt = new Date(selectedDay);
    startsAt.setHours(selectedHour, 0, 0, 0);
    setBusy(true);
    try {
      await trainersApi.bookPersonal(trainer.trainer.id, memberId, startsAt.toISOString());
      Alert.alert('Готово!', 'Персональная тренировка запланирована. Тренер подтвердит запись.');
      onClose();
    } catch (e: any) {
      const msg = e?.response?.data?.message ?? 'Не удалось создать запись';
      Alert.alert('Ошибка', Array.isArray(msg) ? msg.join('\n') : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={bm.wrap}>
        <View style={bm.handle} />
        <Text style={bm.title}>Персональная тренировка</Text>
        <Text style={bm.sub}>{trainer.fullName}</Text>

        <Text style={bm.label}>Выберите дату</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bm.dayScroll} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => {
            const active = d.date.toDateString() === selectedDay.toDateString();
            return (
              <TouchableOpacity
                key={d.date.toISOString()}
                style={[bm.dayChip, active && bm.dayChipActive]}
                onPress={() => setSelectedDay(d.date)}
              >
                <Text style={[bm.dayName, active && bm.dayNameActive]}>{d.label}</Text>
                <Text style={[bm.dayNum, active && bm.dayNumActive]}>{d.num}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={bm.label}>Выберите время</Text>
        <View style={bm.timeGrid}>
          {TIME_SLOTS.map((t) => {
            const active = selectedHour === t.hour;
            return (
              <TouchableOpacity
                key={t.hour}
                style={[bm.timeChip, active && bm.timeChipActive]}
                onPress={() => setSelectedHour(t.hour)}
              >
                <Text style={[bm.timeTxt, active && bm.timeTxtActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={bm.actions}>
          <TouchableOpacity style={bm.cancel} onPress={onClose}>
            <Text style={bm.cancelTxt}>Отмена</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[bm.confirm, busy && { opacity: 0.6 }]} onPress={confirm} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <Text style={bm.confirmTxt}>Записаться</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── trainer detail ───────────────────────────────────────────────────────────

function TrainerDetail({
  trainer,
  clubId,
  memberId,
  onBack,
}: {
  trainer: TrainerProfile;
  clubId: string;
  memberId: string;
  onBack: () => void;
}) {
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [showBooking, setShowBooking] = useState(false);

  useEffect(() => {
    if (!trainer.trainer) { setLoadingSessions(false); return; }
    trainersApi.schedule(trainer.trainer.id, clubId)
      .then(setSessions)
      .catch(() => setSessions([]))
      .finally(() => setLoadingSessions(false));
  }, [trainer, clubId]);

  const openLink = (url: string) => {
    const full = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(full).catch(() => {});
  };

  const t = trainer.trainer;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <TouchableOpacity onPress={onBack} style={dt.backBtn}>
          <Text style={dt.backTxt}>‹ Тренера</Text>
        </TouchableOpacity>

        {/* Avatar */}
        <View style={dt.avatarWrap}>
          <View style={dt.avatar}>
            <Text style={dt.avatarTxt}>{initials(trainer.fullName)}</Text>
          </View>
        </View>

        <Text style={dt.name}>{trainer.fullName}</Text>
        {t?.specialty ? <Text style={dt.specialty}>{t.specialty}</Text> : null}

        {/* Bio */}
        {t?.bio ? (
          <View style={dt.bioCard}>
            <Text style={dt.bioTxt}>{t.bio}</Text>
          </View>
        ) : null}

        {/* Social links */}
        {(t?.instagram || t?.telegram || t?.vk) ? (
          <View style={dt.socialRow}>
            {t.instagram ? (
              <TouchableOpacity style={dt.socialChip} onPress={() => openLink(`https://instagram.com/${t.instagram!.replace('@', '')}`)}>
                <Text style={dt.socialTxt}>📸 Instagram</Text>
              </TouchableOpacity>
            ) : null}
            {t.telegram ? (
              <TouchableOpacity style={dt.socialChip} onPress={() => openLink(`https://t.me/${t.telegram!.replace('@', '')}`)}>
                <Text style={dt.socialTxt}>✈️ Telegram</Text>
              </TouchableOpacity>
            ) : null}
            {t.vk ? (
              <TouchableOpacity style={dt.socialChip} onPress={() => openLink(`https://vk.com/${t.vk!.replace('@', '')}`)}>
                <Text style={dt.socialTxt}>🔵 VK</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* Book button */}
        {t && (
          <TouchableOpacity style={dt.bookBtn} onPress={() => setShowBooking(true)}>
            <Text style={dt.bookTxt}>Записаться на персональную</Text>
          </TouchableOpacity>
        )}

        {/* Upcoming sessions */}
        <Text style={dt.sectionLabel}>Ближайшие занятия</Text>
        {loadingSessions ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginVertical: 20 }} />
        ) : sessions.length === 0 ? (
          <Text style={dt.empty}>Занятия не запланированы</Text>
        ) : (
          sessions.map((s) => (
            <View key={s.id} style={dt.sessionCard}>
              <View style={{ flex: 1 }}>
                <Text style={dt.sessionTitle}>{s.title}</Text>
                <Text style={dt.sessionTime}>{fmtDate(s.startsAt)} · {fmtTime(s.startsAt)} — {fmtTime(s.endsAt)}</Text>
              </View>
              <View style={[dt.typeBadge, s.type === 'PERSONAL' && { backgroundColor: theme.colors.teal + '22' }]}>
                <Text style={[dt.typeTxt, s.type === 'PERSONAL' && { color: theme.colors.teal }]}>
                  {s.type === 'PERSONAL' ? 'Персо' : 'Группа'}
                </Text>
              </View>
            </View>
          ))
        )}

        {/* Reviews placeholder */}
        <Text style={dt.sectionLabel}>Отзывы</Text>
        <View style={dt.reviewsPlaceholder}>
          <Text style={dt.reviewsIcon}>⭐</Text>
          <Text style={dt.reviewsTxt}>Скоро здесь появятся отзывы клиентов</Text>
        </View>
      </ScrollView>

      {showBooking && (
        <BookingModal
          trainer={trainer}
          memberId={memberId}
          onClose={() => setShowBooking(false)}
        />
      )}
    </SafeAreaView>
  );
}

// ─── trainers list ───────────────────────────────────────────────────────────

export function TrainersScreen() {
  const { member } = useMember();
  const [trainers, setTrainers] = useState<TrainerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<TrainerProfile | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await trainersApi.list();
      setTrainers(data);
    } catch {
      setTrainers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (selected && member) {
    return (
      <TrainerDetail
        trainer={selected}
        clubId={member.homeClub?.id ?? ''}
        memberId={member.id}
        onBack={() => setSelected(null)}
      />
    );
  }

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={theme.colors.accent}
          />
        }
      >
        <Text style={s.title}>Тренера</Text>

        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
        ) : trainers.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🏋️</Text>
            <Text style={s.emptyTxt}>Тренера не найдены</Text>
          </View>
        ) : (
          trainers.map((tr) => (
            <TouchableOpacity key={tr.id} style={s.card} onPress={() => setSelected(tr)}>
              <View style={s.avatarSmall}>
                <Text style={s.avatarSmallTxt}>{initials(tr.fullName)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{tr.fullName}</Text>
                {tr.trainer?.specialty ? (
                  <Text style={s.specialty}>{tr.trainer.specialty}</Text>
                ) : null}
                {tr.trainer?.bio ? (
                  <Text style={s.bio} numberOfLines={2}>{tr.trainer.bio}</Text>
                ) : null}
              </View>
              <Text style={s.arrow}>›</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },
  title:  { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 20 },
  empty:  { alignItems: 'center', marginTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyTxt:  { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 10,
  },
  avatarSmall: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: theme.colors.accent + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarSmallTxt: { color: theme.colors.accent, fontSize: 18, fontWeight: '800' },
  name:      { color: theme.colors.text, fontSize: 16, fontWeight: '700' },
  specialty: { color: theme.colors.teal, fontSize: 12, fontWeight: '600', marginTop: 2 },
  bio:       { color: theme.colors.muted, fontSize: 13, marginTop: 4 },
  arrow:     { color: theme.colors.dim, fontSize: 22 },
});

const dt = StyleSheet.create({
  backBtn: { marginBottom: 24 },
  backTxt: { color: theme.colors.accent, fontSize: 16, fontWeight: '600' },
  avatarWrap: { alignItems: 'center', marginBottom: 16 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: theme.colors.accent + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarTxt:  { color: theme.colors.accent, fontSize: 32, fontWeight: '800' },
  name:       { color: theme.colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  specialty:  { color: theme.colors.teal, fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 4, marginBottom: 20 },
  bioCard: {
    backgroundColor: theme.colors.panel, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: theme.colors.line, marginBottom: 16,
  },
  bioTxt:     { color: theme.colors.muted, fontSize: 14, lineHeight: 22 },
  socialRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  socialChip: {
    backgroundColor: theme.colors.panel, borderWidth: 1, borderColor: theme.colors.line,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
  },
  socialTxt: { color: theme.colors.text, fontSize: 13, fontWeight: '600' },
  bookBtn: {
    backgroundColor: theme.colors.accent, borderRadius: 14,
    padding: 16, alignItems: 'center', marginBottom: 28,
  },
  bookTxt:    { color: theme.colors.bg, fontWeight: '800', fontSize: 16 },
  sectionLabel: {
    color: theme.colors.muted, fontSize: 11, fontWeight: '700',
    letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 12,
  },
  empty:      { color: theme.colors.dim, fontSize: 14, marginBottom: 24 },
  sessionCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderWidth: 1, borderColor: theme.colors.line,
    borderRadius: 12, padding: 14, marginBottom: 8,
  },
  sessionTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  sessionTime:  { color: theme.colors.muted, fontSize: 12, marginTop: 3 },
  typeBadge: {
    backgroundColor: theme.colors.accent + '22', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  typeTxt: { color: theme.colors.accent, fontSize: 11, fontWeight: '700' },
  reviewsPlaceholder: {
    alignItems: 'center', padding: 28,
    backgroundColor: theme.colors.panel, borderRadius: 14,
    borderWidth: 1, borderColor: theme.colors.line, gap: 8, marginBottom: 12,
  },
  reviewsIcon: { fontSize: 32 },
  reviewsTxt:  { color: theme.colors.dim, fontSize: 13, textAlign: 'center' },
});

const bm = StyleSheet.create({
  wrap: {
    flex: 1, backgroundColor: theme.colors.bg2,
    padding: 24, paddingTop: 16,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: theme.colors.line2, alignSelf: 'center', marginBottom: 24,
  },
  title:  { color: theme.colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  sub:    { color: theme.colors.muted, fontSize: 14, marginTop: 4, marginBottom: 28 },
  label:  { color: theme.colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 12 },
  dayScroll:    { marginBottom: 24 },
  dayChip: {
    alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: theme.colors.panel, borderWidth: 1, borderColor: theme.colors.line,
    borderRadius: 12,
  },
  dayChipActive: { backgroundColor: theme.colors.accent + '22', borderColor: theme.colors.accent },
  dayName:       { color: theme.colors.muted, fontSize: 11, fontWeight: '700' },
  dayNameActive: { color: theme.colors.accent },
  dayNum:        { color: theme.colors.text, fontSize: 20, fontWeight: '800', marginTop: 2 },
  dayNumActive:  { color: theme.colors.accent },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 32 },
  timeChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: theme.colors.panel, borderWidth: 1, borderColor: theme.colors.line,
    borderRadius: 10,
  },
  timeChipActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  timeTxt:        { color: theme.colors.muted, fontSize: 14, fontWeight: '600' },
  timeTxtActive:  { color: theme.colors.bg },
  actions:  { flexDirection: 'row', gap: 12 },
  cancel: {
    flex: 1, backgroundColor: theme.colors.panel, borderWidth: 1,
    borderColor: theme.colors.line, borderRadius: 14, padding: 16, alignItems: 'center',
  },
  cancelTxt:  { color: theme.colors.muted, fontWeight: '600', fontSize: 16 },
  confirm: {
    flex: 2, backgroundColor: theme.colors.accent,
    borderRadius: 14, padding: 16, alignItems: 'center',
  },
  confirmTxt: { color: theme.colors.bg, fontWeight: '800', fontSize: 16 },
});
