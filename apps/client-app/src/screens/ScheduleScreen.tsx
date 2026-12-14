import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession } from '@pulse/shared';
import { useMember } from '../store/member.store';
import { classesApi } from '../api/classes.api';
import { theme } from '../theme';

const DAY_SHORT = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTH_SHORT = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];

function dayLabel(offset: number): { short: string; num: number; active: boolean } {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return { short: DAY_SHORT[d.getDay()], num: d.getDate(), active: offset === 0 };
}

function isoDay(offset: number): string {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function formatDuration(start: string, end: string) {
  return `${Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000)} мин`;
}

export function ScheduleScreen() {
  const { member } = useMember();
  const [dayOffset, setDayOffset] = useState(0);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const date = isoDay(dayOffset);
      const sessions = await classesApi.schedule(
        member?.id,
        `${date}T00:00:00.000Z`,
        `${date}T23:59:59.999Z`,
        member?.homeClub?.id,
      );
      setSessions(sessions);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dayOffset, member?.id]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (session: ClassSession) => {
    if (!member) return;
    try {
      if (session.myBooking) await classesApi.cancel(session.myBooking.id);
      else await classesApi.book(session.id, member.id);
      load();
    } catch {}
  };

  const dateHeader = (() => {
    const d = new Date(); d.setDate(d.getDate() + dayOffset);
    return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
  })();

  return (
    <SafeAreaView style={s.wrap}>
      <View style={s.header}>
        <Text style={s.title}>Расписание</Text>
      </View>

      {/* Табы дней */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={s.dayScroll} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const { short, num, active } = dayLabel(i);
          const isSelected = i === dayOffset;
          return (
            <TouchableOpacity key={i} style={[s.dayTab, isSelected && s.dayTabSel]} onPress={() => setDayOffset(i)}>
              <Text style={[s.dayShort, isSelected && s.dayShortSel]}>{short}</Text>
              <Text style={[s.dayNum, isSelected && s.dayNumSel]}>{num}</Text>
              {active && <View style={[s.dot, isSelected && s.dotSel]} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={s.dateHeader}>{dateHeader} · {sessions.length} занятий</Text>

      {loading ? (
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
      ) : sessions.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTxt}>Занятий нет</Text>
          <Text style={s.emptyHint}>Попробуйте другой день</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ padding: 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.accent} />}
          renderItem={({ item: ss }) => {
            const booked = !!ss.myBooking;
            const full = ss.spotsLeft === 0 && !booked;
            const spotsColor = full ? theme.colors.coral : ss.spotsLeft <= 3 ? theme.colors.accent : theme.colors.teal;

            return (
              <View style={[c.card, booked && c.cardBooked]}>
                <View style={c.timeCol}>
                  <Text style={c.time}>{formatTime(ss.startsAt)}</Text>
                  <Text style={c.dur}>{formatDuration(ss.startsAt, ss.endsAt)}</Text>
                </View>
                <View style={c.divider} />
                <View style={c.info}>
                  <Text style={c.name}>{ss.title}</Text>
                  {ss.trainerName && <Text style={c.trainer}>{ss.trainerName}</Text>}
                  <Text style={[c.spots, { color: spotsColor }]}>
                    {full ? 'Нет мест' : `${ss.spotsLeft} мест свободно`}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[c.btn, booked && c.btnBooked, full && c.btnFull]}
                  onPress={() => toggle(ss)} disabled={full}
                >
                  <Text style={[c.btnTxt, booked && c.btnTxtBooked]}>
                    {booked ? '✓' : full ? '–' : '+'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8 },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  dayScroll: { flexShrink: 0, paddingVertical: 14 },
  dayTab: {
    width: 50, paddingVertical: 10, borderRadius: 14, alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
  },
  dayTabSel: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  dayShort: { color: theme.colors.muted, fontSize: 12, fontWeight: '600' },
  dayShortSel: { color: theme.colors.bg },
  dayNum: { color: theme.colors.text, fontSize: 17, fontWeight: '700', marginTop: 2 },
  dayNumSel: { color: theme.colors.bg },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: theme.colors.accent, marginTop: 4 },
  dotSel: { backgroundColor: theme.colors.bg },
  dateHeader: { color: theme.colors.muted, fontSize: 12, fontWeight: '600', paddingHorizontal: 20, paddingBottom: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTxt: { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  emptyHint: { color: theme.colors.dim, fontSize: 13, marginTop: 6 },
});

const c = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 14, marginBottom: 10,
  },
  cardBooked: { borderColor: theme.colors.teal + '55' },
  timeCol: { width: 62, alignItems: 'center', paddingVertical: 18 },
  time: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  dur: { color: theme.colors.dim, fontSize: 11, marginTop: 2 },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: theme.colors.line },
  info: { flex: 1, padding: 14, gap: 3 },
  name: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  trainer: { color: theme.colors.muted, fontSize: 13 },
  spots: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  btn: {
    width: 40, height: 40, borderRadius: 12, margin: 12,
    backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  btnBooked: { backgroundColor: theme.colors.teal + '22', borderColor: theme.colors.teal, borderWidth: 1 },
  btnFull: { backgroundColor: theme.colors.panel2, opacity: 0.4 },
  btnTxt: { color: theme.colors.bg, fontSize: 18, fontWeight: '800' },
  btnTxtBooked: { color: theme.colors.teal },
});
