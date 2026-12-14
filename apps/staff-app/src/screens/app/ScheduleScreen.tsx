import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession, SessionType } from '@pulse/shared';
import { classesApi } from '../../api/classes.api';
import { api } from '../../api/client';
import { useAuth } from '../../store/auth.store';
import { theme } from '../../theme';

// ── Вспомогательные функции ───────────────────────────────────────────
const DAY_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const DAY_FULL  = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

function startOfDay(d: Date) {
  const r = new Date(d); r.setHours(0, 0, 0, 0); return r;
}
function endOfDay(d: Date) {
  const r = new Date(d); r.setHours(23, 59, 59, 999); return r;
}
function addDays(d: Date, n: number) {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}
function fmtTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

type ViewMode = 'mine' | 'all';

// ── Бейдж типа занятия ─────────────────────────────────────────────────
function TypeBadge({ type }: { type: SessionType }) {
  const cfg = {
    [SessionType.GROUP]:          { label: 'Группа',   color: theme.colors.teal },
    [SessionType.PERSONAL]:       { label: 'Персонал', color: theme.colors.accent },
    [SessionType.TRIAL_PERSONAL]: { label: 'Пробная',  color: theme.colors.coral },
  }[type] ?? { label: type, color: theme.colors.muted };
  return (
    <View style={[tb.wrap, { backgroundColor: cfg.color + '22', borderColor: cfg.color + '55' }]}>
      <Text style={[tb.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}
const tb = StyleSheet.create({
  wrap: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  text: { fontSize: 11, fontWeight: '700' },
});

// ── Карточка занятия ───────────────────────────────────────────────────
function SessionCard({ item, dim }: { item: ClassSession; dim?: boolean }) {
  const start = fmtTime(item.startsAt);
  const end   = fmtTime(item.endsAt);
  return (
    <View style={[card.wrap, dim && card.wrapDim]}>
      {/* Время слева */}
      <View style={card.timeCol}>
        <Text style={[card.timeStart, dim && card.dimText]}>{start}</Text>
        <View style={card.timeLine} />
        <Text style={card.timeEnd}>{end}</Text>
      </View>
      {/* Контент */}
      <View style={[card.body, dim && card.bodyDim]}>
        <View style={card.row}>
          <Text style={[card.title, dim && card.dimText]}>{item.title}</Text>
          <TypeBadge type={item.type} />
        </View>
        {item.trainerName && (
          <Text style={card.meta}>{item.trainerName}</Text>
        )}
        {item.type === SessionType.GROUP && (
          <Text style={card.meta}>
            {item.bookedCount} / {item.capacity} мест
            {item.spotsLeft === 0 ? '  · нет мест' : `  · ${item.spotsLeft} свободно`}
          </Text>
        )}
      </View>
    </View>
  );
}
const card = StyleSheet.create({
  wrap:      { flexDirection: 'row', marginBottom: 14 },
  wrapDim:   { opacity: 0.5 },
  timeCol:   { width: 52, alignItems: 'center', paddingTop: 4, marginRight: 14 },
  timeStart: { color: theme.colors.text, fontSize: 14, fontWeight: '800', letterSpacing: -0.5 },
  timeLine:  { flex: 1, width: 1, backgroundColor: theme.colors.line + '88', marginVertical: 5 },
  timeEnd:   { color: theme.colors.dim, fontSize: 12 },
  body:      {
    flex: 1, backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18, shadowRadius: 12, elevation: 3,
  },
  bodyDim:   { backgroundColor: theme.colors.bg },
  row:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title:     { color: theme.colors.text, fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8, letterSpacing: -0.3 },
  dimText:   { color: theme.colors.muted },
  meta:      { color: theme.colors.muted, fontSize: 13, marginTop: 5 },
});

// ── Главный экран ──────────────────────────────────────────────────────
interface TrainerUser { id: string; fullName: string; trainer: { id: string } | null }

export function ScheduleScreen() {
  const { user } = useAuth();

  const today = startOfDay(new Date());
  const [selected, setSelected] = useState(today);
  const [weekStart, setWeekStart] = useState(() => {
    const dow = today.getDay();
    return addDays(today, dow === 0 ? -6 : 1 - dow);
  });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Режим просмотра: мои / все
  const [view, setView]             = useState<ViewMode>('mine');
  const [trainers, setTrainers]     = useState<TrainerUser[]>([]);
  const [sessions, setSessions]     = useState<ClassSession[]>([]);
  const [myTrainerId, setMyTrainerId] = useState<string | null>(null);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Загружаем список тренеров и находим свой Trainer.id
  useEffect(() => {
    api.get<TrainerUser[]>('/users/trainers').then(r => {
      setTrainers(r.data);
      const me = r.data.find(t => t.id === user?.id);
      setMyTrainerId(me?.trainer?.id ?? null);
    }).catch(() => {});
  }, [user]);

  const load = useCallback(async (day = selected, v = view) => {
    setLoading(true);
    try {
      const from = startOfDay(day).toISOString();
      const to   = endOfDay(day).toISOString();
      // В режиме "мои" — если есть Trainer.id, передаём его; иначе грузим всё
      const trainerParam = (v === 'mine' && myTrainerId) ? myTrainerId : undefined;
      const data = await classesApi.schedule(from, to, undefined, undefined, trainerParam);
      setSessions(data);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selected, view, myTrainerId]);

  useEffect(() => { load(selected, view); }, [selected, view, myTrainerId]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const todayLabel = sameDay(selected, today) ? 'Сегодня' :
    sameDay(selected, addDays(today, 1)) ? 'Завтра' :
    sameDay(selected, addDays(today, -1)) ? 'Вчера' :
    `${DAY_FULL[selected.getDay()]}, ${selected.getDate()}`;

  // В режиме "все" — чужие занятия приглушаем
  const isMySession = (s: ClassSession) =>
    myTrainerId ? s.trainerId === user?.id : true;

  return (
    <SafeAreaView style={s.wrap}>

      {/* ── Переключатель режима ── */}
      <View style={s.modeRow}>
        <TouchableOpacity
          style={[s.modeBtn, view === 'mine' && s.modeBtnActive]}
          onPress={() => setView('mine')}
        >
          <Text style={[s.modeTxt, view === 'mine' && s.modeTxtActive]}>Мои тренировки</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.modeBtn, view === 'all' && s.modeBtnActive]}
          onPress={() => setView('all')}
        >
          <Text style={[s.modeTxt, view === 'all' && s.modeTxtActive]}>Весь клуб</Text>
        </TouchableOpacity>
      </View>

      {/* ── Недельный переключатель ── */}
      <View style={s.weekRow}>
        <TouchableOpacity onPress={() => setWeekStart(addDays(weekStart, -7))} style={s.weekNav}>
          <Text style={s.weekNavTxt}>‹</Text>
        </TouchableOpacity>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.daysRow}>
          {days.map((d) => {
            const active  = sameDay(d, selected);
            const isToday = sameDay(d, today);
            return (
              <TouchableOpacity
                key={d.toISOString()}
                style={[s.dayBtn, active && s.dayBtnActive]}
                onPress={() => setSelected(startOfDay(d))}
              >
                <Text style={[s.dayShort, active && s.dayShortActive]}>{DAY_SHORT[d.getDay()]}</Text>
                <Text style={[s.dayNum, active && s.dayNumActive, isToday && !active && s.dayNumToday]}>
                  {d.getDate()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity onPress={() => setWeekStart(addDays(weekStart, 7))} style={s.weekNav}>
          <Text style={s.weekNavTxt}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ── Заголовок дня ── */}
      <Text style={s.dayLabel}>{todayLabel} · {sessions.length} занятий</Text>

      {/* ── Список занятий ── */}
      <ScrollView
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
      >
        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 40 }} />
        ) : sessions.length === 0 ? (
          <View style={s.emptyWrap}>
            <Text style={s.emptyText}>{view === 'mine' ? 'У вас нет занятий' : 'Занятий нет'}</Text>
            <Text style={s.emptySub}>
              {view === 'mine' ? 'Переключитесь на «Весь клуб» чтобы увидеть расписание' : 'В этот день расписание пустое'}
            </Text>
          </View>
        ) : (
          sessions.map(item => (
            <SessionCard
              key={item.id}
              item={item}
              dim={view === 'all' && myTrainerId !== null && !isMySession(item)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },

  // Переключатель режима
  modeRow:       {
    flexDirection: 'row', margin: 16, marginBottom: 8,
    backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 14, padding: 4, gap: 4,
  },
  modeBtn:       { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 11 },
  modeBtnActive: { backgroundColor: theme.colors.accent },
  modeTxt:       { color: theme.colors.muted, fontSize: 13, fontWeight: '600' },
  modeTxtActive: { color: theme.colors.bg, fontSize: 13, fontWeight: '700' },

  // Неделя
  weekRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  weekNav:        { paddingHorizontal: 12 },
  weekNavTxt:     { color: theme.colors.muted, fontSize: 22, fontWeight: '300' },
  daysRow:        { flexDirection: 'row', gap: 4, paddingHorizontal: 4 },
  dayBtn:         { width: 40, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  dayBtnActive:   { backgroundColor: theme.colors.accent },
  dayShort:       { color: theme.colors.muted, fontSize: 11, fontWeight: '600' },
  dayShortActive: { color: theme.colors.bg },
  dayNum:         { color: theme.colors.text, fontSize: 16, fontWeight: '700', marginTop: 2 },
  dayNumActive:   { color: theme.colors.bg },
  dayNumToday:    { color: theme.colors.accent },

  // Заголовок дня
  dayLabel: { color: theme.colors.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.3, paddingHorizontal: 20, paddingVertical: 10, textTransform: 'uppercase' },

  // Список
  list:      { padding: 20, paddingTop: 4, paddingBottom: 40 },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: theme.colors.muted, fontSize: 17, fontWeight: '700', marginTop: 12 },
  emptySub:  { color: theme.colors.dim, fontSize: 13, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
});
