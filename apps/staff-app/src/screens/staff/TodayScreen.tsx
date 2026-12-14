import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession } from '@pulse/shared';
import { classesApi } from '../../api/classes.api';
import { checkinsApi, CheckInRecord } from '../../api/checkins.api';
import { Avatar } from '../../components/Avatar';
import { CapacityBar } from '../../components/CapacityBar';
import { theme } from '../../theme';

const DAY_RU = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MONTH_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

function todayLabel() {
  const d = new Date();
  return `${d.getDate()} ${MONTH_RU[d.getMonth()]} · ${DAY_RU[d.getDay()]}`;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function classStatus(session: ClassSession): 'upcoming' | 'active' | 'done' {
  const now = Date.now();
  const start = new Date(session.startsAt).getTime();
  const end = new Date(session.endsAt).getTime();
  if (now > end) return 'done';
  if (now >= start) return 'active';
  return 'upcoming';
}

export function TodayScreen() {
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [inside, setInside] = useState<CheckInRecord[]>([]);
  const [checkInsToday, setCheckInsToday] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

      const [sess, ins, stats] = await Promise.all([
        classesApi.schedule(todayStart.toISOString(), todayEnd.toISOString()),
        checkinsApi.whoIsInside(),
        checkinsApi.todayStats(),
      ]);
      setSessions(sess);
      setInside(ins);
      setCheckInsToday(stats.checkInsToday);
    } catch {
      // нет бэкенда — оставляем пустым
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return (
      <SafeAreaView style={s.wrap}>
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  const upcoming = sessions.filter((ss) => classStatus(ss) === 'upcoming');
  const active = sessions.filter((ss) => classStatus(ss) === 'active');

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
      >
        {/* Заголовок */}
        <View style={s.header}>
          <Text style={s.title}>Сегодня</Text>
          <Text style={s.date}>{todayLabel()}</Text>
        </View>

        {/* Статы */}
        <View style={s.statRow}>
          <View style={s.stat}>
            <Text style={s.statVal}>{inside.length}</Text>
            <Text style={s.statLbl}>в зале</Text>
          </View>
          <View style={[s.stat, s.statBorder]}>
            <Text style={s.statVal}>{sessions.length}</Text>
            <Text style={s.statLbl}>занятий</Text>
          </View>
          <View style={[s.stat, s.statBorder]}>
            <Text style={s.statVal}>{checkInsToday}</Text>
            <Text style={s.statLbl}>визитов</Text>
          </View>
        </View>

        {/* Идут сейчас */}
        {active.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Идёт сейчас</Text>
            {active.map((ss) => <SessionCard key={ss.id} session={ss} status="active" />)}
          </>
        )}

        {/* Кто в зале */}
        {inside.length > 0 && (
          <>
            <Text style={s.sectionTitle}>В зале · {inside.length}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              <View style={s.insideRow}>
                {inside.map((r) => (
                  <View key={r.id} style={s.insideChip}>
                    <Avatar name={r.member.fullName} size={36} radius={10} />
                    <Text style={s.insideName} numberOfLines={1}>
                      {r.member.fullName.split(' ')[0]}
                    </Text>
                    <Text style={s.insideTime}>
                      {formatTime(r.enteredAt)}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </>
        )}

        {/* Предстоящие занятия */}
        {upcoming.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Предстоящие</Text>
            {upcoming.map((ss) => <SessionCard key={ss.id} session={ss} status="upcoming" />)}
          </>
        )}

        {sessions.length === 0 && inside.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyText}>Нет занятий на сегодня</Text>
            <Text style={s.emptyHint}>Запустите API и сидинг для тестовых данных</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SessionCard({ session, status }: { session: ClassSession; status: 'upcoming' | 'active' | 'done' }) {
  const borderColor = status === 'active' ? theme.colors.teal : status === 'upcoming' ? theme.colors.line : 'transparent';
  const timeColor = status === 'done' ? theme.colors.dim : theme.colors.text;

  return (
    <View style={[s.sessionCard, { borderColor }]}>
      <View style={s.sessionTime}>
        <Text style={[s.sessionH, { color: timeColor }]}>{formatTime(session.startsAt)}</Text>
        <Text style={s.sessionM}>{formatTime(session.endsAt)}</Text>
        {status === 'active' && (
          <View style={s.liveDot} />
        )}
      </View>
      <View style={s.sessionDivider} />
      <View style={s.sessionInfo}>
        <View style={s.sessionTitleRow}>
          <Text style={[s.sessionTitle, status === 'done' && { color: theme.colors.muted }]}>
            {session.title}
          </Text>
          {status === 'active' && (
            <View style={s.liveChip}>
              <Text style={s.liveTxt}>live</Text>
            </View>
          )}
        </View>
        {session.trainerName ? (
          <Text style={s.trainerName}>{session.trainerName}</Text>
        ) : null}
        <CapacityBar booked={session.bookedCount} capacity={session.capacity} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  header: { marginBottom: 20 },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  date: { color: theme.colors.muted, fontSize: 14, marginTop: 2 },

  statRow: {
    flexDirection: 'row', backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 16, marginBottom: 24,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: theme.colors.line },
  statVal: { color: theme.colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -1 },
  statLbl: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },

  sectionTitle: { color: theme.colors.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10, marginTop: 4 },

  insideRow: { flexDirection: 'row', gap: 10, paddingBottom: 16 },
  insideChip: {
    alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 14, padding: 10, width: 72,
  },
  insideName: { color: theme.colors.text, fontSize: 12, fontWeight: '600' },
  insideTime: { color: theme.colors.muted, fontSize: 11 },

  sessionCard: {
    flexDirection: 'row', alignItems: 'stretch',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 14, marginBottom: 10, overflow: 'hidden',
  },
  sessionTime: { width: 58, alignItems: 'center', justifyContent: 'center', padding: 14, gap: 2 },
  sessionH: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  sessionM: { color: theme.colors.dim, fontSize: 12 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.teal, marginTop: 4 },
  sessionDivider: { width: 1, backgroundColor: theme.colors.line },
  sessionInfo: { flex: 1, padding: 14, gap: 6 },
  sessionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sessionTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '700', flex: 1 },
  trainerName: { color: theme.colors.muted, fontSize: 13 },
  liveChip: { backgroundColor: theme.colors.teal + '22', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  liveTxt: { color: theme.colors.teal, fontSize: 11, fontWeight: '700' },

  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  emptyHint: { color: theme.colors.dim, fontSize: 13, marginTop: 6 },
});
