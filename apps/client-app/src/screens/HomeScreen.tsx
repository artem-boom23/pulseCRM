import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession } from '@pulse/shared';
import { useAuth } from '../store/auth.store';
import { useMember } from '../store/member.store';
import { classesApi } from '../api/classes.api';
import { checkinsApi, VisitRecord } from '../api/checkins.api';
import { theme } from '../theme';

const MONTH_RU = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const DAY_RU = ['вс','пн','вт','ср','чт','пт','сб'];

function todayLabel() {
  const d = new Date();
  return `${DAY_RU[d.getDay()]}, ${d.getDate()} ${MONTH_RU[d.getMonth()]}`;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function daysLeft(endDate: string) {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000));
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

export function HomeScreen() {
  const { user } = useAuth();
  const { member, loading: memberLoading, fetched: memberFetched } = useMember();
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!member) { setLoading(false); return; }
    try {
      const todayStart = new Date(); todayStart.setHours(0,0,0,0);
      const todayEnd = new Date(); todayEnd.setHours(23,59,59,999);
      const [sess, hist] = await Promise.all([
        classesApi.schedule(member.id, todayStart.toISOString(), todayEnd.toISOString(), member.homeClub?.id),
        checkinsApi.myHistory(member.id, 30),
      ]);
      setSessions(sess);
      setVisits(hist);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [member]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Доброе утро';
    if (h < 17) return 'Добрый день';
    return 'Добрый вечер';
  };

  const activeMembership = member?.memberships?.[0];
  const myNextSession = sessions.find((s) => s.myBooking && new Date(s.startsAt) > new Date());
  const streak = calcStreak(visits);
  const monthVisits = visits.filter((v) => {
    const d = new Date(v.enteredAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
      >
        {/* Приветствие */}
        <View style={s.header}>
          <Text style={s.greeting}>{greeting()},</Text>
          <Text style={s.name}>{user?.fullName?.split(' ')[0] ?? 'Привет'}</Text>
          <Text style={s.date}>{todayLabel()}</Text>
        </View>

        {/* Карточка абонемента */}
        {!memberFetched || memberLoading ? (
          <View style={s.noMembership}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        ) : activeMembership ? (
          <MembershipCard
            planName={activeMembership.plan.name}
            status={activeMembership.status}
            endDate={activeMembership.endDate}
            visitsLeft={activeMembership.visitsLeft}
            visitLimit={activeMembership.plan.visitLimit}
          />
        ) : (
          <View style={s.noMembership}>
            <Text style={s.noMembershipTxt}>Нет активного абонемента</Text>
            <Text style={s.noMembershipHint}>Свяжитесь с администратором для оформления</Text>
          </View>
        )}

        {/* Следующая запись */}
        {myNextSession && (
          <View style={s.nextClass}>
            <Text style={s.sectionLabel}>Ближайшая запись</Text>
            <View style={s.nextCard}>
              <Text style={s.nextTime}>{formatTime(myNextSession.startsAt)}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.nextTitle}>{myNextSession.title}</Text>
                {myNextSession.trainerName && (
                  <Text style={s.nextTrainer}>{myNextSession.trainerName}</Text>
                )}
              </View>
              <View style={s.bookedChip}>
                <Text style={s.bookedTxt}>Записан</Text>
              </View>
            </View>
          </View>
        )}

        {/* Активность */}
        <View style={s.statsRow}>
          <View style={[s.statCard, { borderColor: streak > 0 ? theme.colors.accent + '55' : theme.colors.line }]}>
            <Text style={s.statVal}>{streak}</Text>
            <Text style={s.statLabel}>🔥 дней подряд</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statVal}>{monthVisits}</Text>
            <Text style={s.statLabel}>визитов в месяце</Text>
          </View>
        </View>

        {/* Занятия сегодня */}
        {sessions.length > 0 && (
          <>
            <Text style={s.sectionLabel}>Сегодня в клубе</Text>
            {sessions.slice(0, 4).map((ss) => (
              <TodaySessionRow key={ss.id} session={ss} memberId={member?.id} onUpdate={load} />
            ))}
          </>
        )}

        {loading && <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 40 }} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function MembershipCard({ planName, status, endDate, visitsLeft, visitLimit }: {
  planName: string; status: string; endDate: string;
  visitsLeft: number | null; visitLimit: number | null;
}) {
  const days = daysLeft(endDate);
  const isActive = status === 'ACTIVE';
  const pct = Math.min(1, days / 30);

  return (
    <View style={mc.card}>
      <View style={mc.top}>
        <Text style={mc.brand}>PULSE</Text>
        <View style={[mc.badge, !isActive && mc.badgeWarn]}>
          <Text style={[mc.badgeTxt, !isActive && mc.badgeWarnTxt]}>
            {status === 'ACTIVE' ? 'Активен' : status === 'FROZEN' ? 'Заморожен' : 'Истёк'}
          </Text>
        </View>
      </View>
      <Text style={mc.plan}>{planName}</Text>
      {visitLimit !== null && visitsLeft !== null && (
        <Text style={mc.visits}>{visitsLeft} из {visitLimit} визитов осталось</Text>
      )}
      <View style={mc.bottom}>
        <View style={mc.progress}>
          <View style={[mc.progressFill, { width: `${pct * 100}%` as any }]} />
        </View>
        <View style={mc.dateRow}>
          <Text style={mc.dateLabel}>до {new Date(endDate).toLocaleDateString('ru', { day: 'numeric', month: 'long' })}</Text>
          <Text style={mc.daysLeft}>{days} дн.</Text>
        </View>
      </View>
    </View>
  );
}

function TodaySessionRow({ session, memberId, onUpdate }: {
  session: ClassSession; memberId?: string; onUpdate: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const booked = !!session.myBooking;
  const full = session.spotsLeft === 0 && !booked;

  const toggle = async () => {
    if (!memberId || loading) return;
    setLoading(true);
    try {
      if (booked) await classesApi.cancel(session.myBooking!.id);
      else await classesApi.book(session.id, memberId);
      onUpdate();
    } catch {}
    setLoading(false);
  };

  return (
    <View style={sr.row}>
      <Text style={sr.time}>{formatTime(session.startsAt)}</Text>
      <View style={{ flex: 1 }}>
        <Text style={sr.title}>{session.title}</Text>
        {session.trainerName && <Text style={sr.trainer}>{session.trainerName}</Text>}
      </View>
      <TouchableOpacity
        style={[sr.btn, booked && sr.btnBooked, full && sr.btnFull]}
        onPress={toggle} disabled={full || loading}
      >
        <Text style={[sr.btnTxt, booked && sr.btnTxtBooked]}>
          {loading ? '…' : booked ? 'Отменить' : full ? 'Нет мест' : 'Записаться'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  header: { marginBottom: 24 },
  greeting: { color: theme.colors.muted, fontSize: 15 },
  name: { color: theme.colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  date: { color: theme.colors.dim, fontSize: 13, marginTop: 2 },

  noMembership: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 16, padding: 20, marginBottom: 20, alignItems: 'center',
  },
  noMembershipTxt: { color: theme.colors.muted, fontSize: 15, fontWeight: '600' },
  noMembershipHint: { color: theme.colors.dim, fontSize: 13, marginTop: 4, textAlign: 'center' },

  nextClass: { marginBottom: 20 },
  sectionLabel: {
    color: theme.colors.muted, fontSize: 11, fontWeight: '700',
    letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 10,
  },
  nextCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 14, padding: 16, gap: 12,
  },
  nextTime: { color: theme.colors.accent, fontSize: 18, fontWeight: '800', width: 52 },
  nextTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  nextTrainer: { color: theme.colors.muted, fontSize: 13 },
  bookedChip: {
    backgroundColor: theme.colors.teal + '22', borderColor: theme.colors.teal + '44', borderWidth: 1,
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
  },
  bookedTxt: { color: theme.colors.teal, fontSize: 12, fontWeight: '600' },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 14, padding: 16,
  },
  statVal: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  statLabel: { color: theme.colors.muted, fontSize: 12, marginTop: 4 },
});

const mc = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.panel2, borderRadius: 20,
    padding: 20, marginBottom: 20,
    borderWidth: 1, borderColor: theme.colors.line2,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  brand: { color: theme.colors.accent, fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  badge: {
    backgroundColor: theme.colors.teal + '22', borderColor: theme.colors.teal + '44',
    borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
  },
  badgeWarn: { backgroundColor: theme.colors.coral + '22', borderColor: theme.colors.coral + '44' },
  badgeTxt: { color: theme.colors.teal, fontSize: 11, fontWeight: '700' },
  badgeWarnTxt: { color: theme.colors.coral },
  plan: { color: theme.colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 },
  visits: { color: theme.colors.muted, fontSize: 13, marginBottom: 16 },
  bottom: { gap: 8 },
  progress: { height: 4, backgroundColor: theme.colors.line, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: theme.colors.accent, borderRadius: 2 },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dateLabel: { color: theme.colors.muted, fontSize: 13 },
  daysLeft: { color: theme.colors.accent, fontSize: 13, fontWeight: '700' },
});

const sr = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 12,
  },
  time: { color: theme.colors.text, fontSize: 14, fontWeight: '700', width: 44 },
  title: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  trainer: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  btn: {
    backgroundColor: theme.colors.accent, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  btnBooked: { backgroundColor: theme.colors.panel2, borderColor: theme.colors.line, borderWidth: 1 },
  btnFull: { backgroundColor: theme.colors.panel2, opacity: 0.5 },
  btnTxt: { color: theme.colors.bg, fontWeight: '700', fontSize: 12 },
  btnTxtBooked: { color: theme.colors.muted },
});
