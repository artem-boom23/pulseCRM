import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrainerStats } from '@pulse/shared';
import { api } from '../../api/client';
import { useAuth } from '../../store/auth.store';
import { theme } from '../../theme';

// ── Утилиты ──────────────────────────────────────────────────────────────
type Period = 'week' | 'month' | '3months';
const PERIODS: { key: Period; label: string }[] = [
  { key: 'week',    label: 'Неделя' },
  { key: 'month',   label: 'Месяц'  },
  { key: '3months', label: '3 мес'  },
];
function periodRange(p: Period) {
  const to = new Date(), from = new Date();
  if (p === 'week')    from.setDate(to.getDate() - 7);
  if (p === 'month')   from.setMonth(to.getMonth() - 1);
  if (p === '3months') from.setMonth(to.getMonth() - 3);
  return { from: from.toISOString(), to: to.toISOString() };
}
function greeting() {
  const h = new Date().getHours();
  if (h < 6)  return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}
function firstName(n: string) { return n.split(' ')[0]; }

// ── Анимированный счётчик ─────────────────────────────────────────────────
function AnimatedCount({ target }: { target: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (target === 0) { setV(0); return; }
    const dur = 900, t0 = performance.now();
    let raf = 0;
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      setV(Math.round(target * easeOut(p)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{v}</>;
}

// ── Пульсирующая точка ────────────────────────────────────────────────────
function PulseDot() {
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1.8, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1,   duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={pd.wrap}>
      <Animated.View style={[pd.ring, { transform: [{ scale: anim }] }]} />
      <View style={pd.dot} />
    </View>
  );
}
const pd = StyleSheet.create({
  wrap: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: theme.colors.accent + '33' },
  dot:  { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.accent },
});

// ── Аватарка ──────────────────────────────────────────────────────────────
function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(' ');
  const initials = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  return (
    <View style={av.wrap}>
      <Text style={av.text}>{initials.toUpperCase()}</Text>
    </View>
  );
}
const av = StyleSheet.create({
  wrap: { width: 46, height: 46, borderRadius: 14, backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center' },
  text: { color: theme.colors.bg, fontSize: 16, fontWeight: '800', letterSpacing: -0.5 },
});

// ── Дельта-бейдж ─────────────────────────────────────────────────────────
function Delta({ value }: { value: number | null }) {
  if (value === null) return <Text style={dl.none}>Нет данных за прошлый период</Text>;
  const up = value >= 0;
  return (
    <View style={[dl.wrap, { backgroundColor: up ? theme.colors.teal + '18' : theme.colors.coral + '18' }]}>
      <Text style={[dl.txt, { color: up ? theme.colors.teal : theme.colors.coral }]}>
        {up ? '↑' : '↓'} {Math.abs(value)}% к прошлому периоду
      </Text>
    </View>
  );
}
const dl = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 },
  txt:  { fontSize: 12, fontWeight: '700' },
  none: { fontSize: 12, color: theme.colors.dim, marginTop: 8 },
});

// ── Карточка статистики ──────────────────────────────────────────────────
function StatCard({ count, label, delta, accent = false }: {
  count: number; label: string; delta: number | null; accent?: boolean;
}) {
  return (
    <View style={[sc.card, accent && sc.cardAccent]}>
      <View style={sc.top}>
        <Text style={sc.label}>{label}</Text>
      </View>
      <Text style={[sc.count, accent && sc.countAccent]}>
        <AnimatedCount target={count} />
      </Text>
      <Delta value={delta} />
    </View>
  );
}
const sc = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line,
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    marginBottom: 12,
    // subtle top highlight
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 4,
  },
  cardAccent: {
    borderColor: theme.colors.accent + '40',
    shadowColor: theme.colors.accent,
    shadowOpacity: 0.12,
    shadowRadius: 20,
  },
  top:    { marginBottom: 4 },
  label:  { color: theme.colors.muted, fontSize: 13, fontWeight: '600', letterSpacing: 0.2 },
  count:  { color: theme.colors.text, fontSize: 52, fontWeight: '800', letterSpacing: -2, lineHeight: 60 },
  countAccent: { color: theme.colors.accent },
});

// ── Главный экран ─────────────────────────────────────────────────────────
export function DashboardScreen() {
  const { user } = useAuth();
  const [period, setPeriod]   = useState<Period>('month');
  const [stats, setStats]     = useState<TrainerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const load = useCallback(async (p: Period = period) => {
    try {
      const { from, to } = periodRange(p);
      const res = await api.get<TrainerStats>('/classes/my-stats', { params: { from, to } });
      setStats(res.data);
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    } catch {
      setStats({ group: 0, personal: 0, trial: 0, deltaGroup: null, deltaPersonal: null, deltaTrial: null });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useEffect(() => { fadeAnim.setValue(0); load(period); }, [period]);

  const onRefresh = () => { setRefreshing(true); load(period); };

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Шапка ── */}
        <View style={s.head}>
          <View>
            <View style={s.liveRow}>
              <PulseDot />
              <Text style={s.liveText}>LIVE</Text>
            </View>
            <Text style={s.greet}>{greeting()},</Text>
            <Text style={s.name}>{user ? firstName(user.fullName) : ''}!</Text>
          </View>
          {user && <Avatar name={user.fullName} />}
        </View>

        {/* ── Переключатель периода ── */}
        <View style={s.periodWrap}>
          {PERIODS.map(p => (
            <TouchableOpacity
              key={p.key}
              style={[s.periodBtn, period === p.key && s.periodActive]}
              onPress={() => { setPeriod(p.key); setLoading(true); fadeAnim.setValue(0); }}
            >
              <Text style={[s.periodTxt, period === p.key && s.periodTxtActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Статистика ── */}
        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 48 }} />
        ) : (
          <Animated.View style={{ opacity: fadeAnim }}>
            <StatCard
              count={stats?.group ?? 0}
              label="Групповых занятий"
              delta={stats?.deltaGroup ?? null}
              accent
            />
            <StatCard
              count={stats?.personal ?? 0}
              label="Персональных тренировок"
              delta={stats?.deltaPersonal ?? null}
            />
            <StatCard
              count={stats?.trial ?? 0}
              label="Пробных тренировок"
              delta={stats?.deltaTrial ?? null}
            />
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: 20, paddingBottom: 40 },

  head:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  liveText:{ color: theme.colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  greet:   { color: theme.colors.muted, fontSize: 15 },
  name:    { color: theme.colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -1.5, lineHeight: 36 },

  periodWrap: {
    flexDirection: 'row',
    backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line,
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 3,
    marginBottom: 24,
  },
  periodBtn:      { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 11 },
  periodActive:   { backgroundColor: theme.colors.accent },
  periodTxt:      { color: theme.colors.dim,  fontSize: 13, fontWeight: '600' },
  periodTxtActive:{ color: theme.colors.bg,   fontSize: 13, fontWeight: '700' },
});
