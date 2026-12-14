import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMember } from '../store/member.store';
import { checkinsApi, VisitRecord } from '../api/checkins.api';
import { theme } from '../theme';

const DAY_SHORT = ['вс','пн','вт','ср','чт','пт','сб'];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('ru', { weekday: 'short', day: 'numeric', month: 'short' });
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function calcStreak(visits: VisitRecord[]): number {
  const days = new Set(visits.map((v) => v.enteredAt.slice(0, 10)));
  let streak = 0;
  for (let i = 0; i < 90; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    if (days.has(d.toISOString().slice(0, 10))) streak++;
    else if (i > 0) break;
  }
  return streak;
}

function buildWeek(visits: VisitRecord[]): { day: string; count: number }[] {
  const days = new Map<string, number>();
  visits.forEach((v) => {
    const k = v.enteredAt.slice(0, 10);
    days.set(k, (days.get(k) ?? 0) + 1);
  });
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + i);
    const k = d.toISOString().slice(0, 10);
    return { day: DAY_SHORT[(d.getDay() + 6) % 7].toUpperCase(), count: days.get(k) ?? 0 };
  });
}

export function ProgressScreen() {
  const { member } = useMember();
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!member) { setLoading(false); return; }
    try {
      setVisits(await checkinsApi.myHistory(member.id, 60));
    } catch { setVisits([]); }
    setLoading(false); setRefreshing(false);
  }, [member]);

  useEffect(() => { load(); }, [load]);

  const streak = calcStreak(visits);
  const week = buildWeek(visits);
  const maxWeek = Math.max(...week.map((d) => d.count), 1);
  const now = new Date();
  const monthVisits = visits.filter((v) => {
    const d = new Date(v.enteredAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <SafeAreaView style={s.wrap}>
      <FlatList
        data={visits}
        keyExtractor={(v) => v.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.accent} />}
        ListHeaderComponent={
          <>
            <Text style={s.title}>Прогресс</Text>

            {loading ? (
              <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
            ) : (
              <>
                {/* Стрик */}
                <View style={s.streakCard}>
                  <Text style={s.streakNum}>{streak}</Text>
                  <View>
                    <Text style={s.streakLabel}>🔥 дней подряд</Text>
                    <Text style={s.streakSub}>{monthVisits} визитов в этом месяце</Text>
                  </View>
                </View>

                {/* Недельный чарт */}
                <View style={s.chartCard}>
                  <Text style={s.sectionLabel}>Посещаемость · 7 дней</Text>
                  <View style={s.bars}>
                    {week.map((d, i) => (
                      <View key={i} style={s.barCol}>
                        <View style={s.barWrap}>
                          <View style={[s.bar, {
                            height: d.count > 0 ? Math.max(8, (d.count / maxWeek) * 64) : 4,
                            backgroundColor: d.count > 0 ? theme.colors.accent : theme.colors.line,
                          }]} />
                        </View>
                        <Text style={s.barDay}>{d.day}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {visits.length > 0 && <Text style={s.sectionLabel}>История визитов</Text>}
              </>
            )}
          </>
        }
        contentContainerStyle={{ padding: 20 }}
        ListEmptyComponent={!loading ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🏃</Text>
            <Text style={s.emptyTxt}>Пока нет визитов</Text>
            <Text style={s.emptyHint}>Начните ходить — здесь появится статистика</Text>
          </View>
        ) : null}
        renderItem={({ item: v }) => (
          <View style={s.visitRow}>
            <View style={s.visitDot} />
            <View style={{ flex: 1 }}>
              <Text style={s.visitDate}>{fmtDate(v.enteredAt)}</Text>
              <Text style={s.visitClub}>{v.club.name}</Text>
            </View>
            <Text style={s.visitTime}>{fmtTime(v.enteredAt)}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 20 },

  streakCard: {
    flexDirection: 'row', alignItems: 'center', gap: 20,
    backgroundColor: theme.colors.panel, borderColor: theme.colors.accent + '44', borderWidth: 1,
    borderRadius: 18, padding: 20, marginBottom: 14,
  },
  streakNum: { color: theme.colors.accent, fontSize: 52, fontWeight: '800', letterSpacing: -2 },
  streakLabel: { color: theme.colors.text, fontSize: 17, fontWeight: '700' },
  streakSub: { color: theme.colors.muted, fontSize: 13, marginTop: 3 },

  chartCard: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 16, padding: 18, marginBottom: 24,
  },
  sectionLabel: {
    color: theme.colors.muted, fontSize: 11, fontWeight: '700',
    letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 14,
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barWrap: { height: 64, justifyContent: 'flex-end', width: '100%' },
  bar: { width: '100%', borderRadius: 4 },
  barDay: { color: theme.colors.dim, fontSize: 10, fontWeight: '600' },

  visitRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.line, gap: 12,
  },
  visitDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.teal },
  visitDate: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  visitClub: { color: theme.colors.muted, fontSize: 13, marginTop: 2 },
  visitTime: { color: theme.colors.dim, fontSize: 13 },

  empty: { alignItems: 'center', marginTop: 40, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyTxt: { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  emptyHint: { color: theme.colors.dim, fontSize: 13, textAlign: 'center' },
});
