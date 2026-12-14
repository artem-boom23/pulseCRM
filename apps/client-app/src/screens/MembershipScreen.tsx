import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMember } from '../store/member.store';
import { membershipsApi } from '../api/memberships.api';
import { plansApi, ClientPlan } from '../api/plans.api';
import { theme } from '../theme';

export interface ClientMembership {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  visitsLeft: number | null;
  frozenUntil: string | null;
  plan: { name: string; priceCents: number; durationDays: number; visitLimit: number | null };
}

function daysLeft(endDate: string) {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000));
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtPrice(cents: number) {
  return `₽ ${(cents / 100).toLocaleString('ru-RU')}`;
}

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Активен', EXPIRING: 'Истекает', FROZEN: 'Заморожен', EXPIRED: 'Истёк',
};
const STATUS_COLOR: Record<string, string> = {
  ACTIVE: theme.colors.teal, EXPIRING: theme.colors.accent,
  FROZEN: '#7aa2ff', EXPIRED: theme.colors.coral,
};

export function MembershipScreen() {
  const { member, fetch: refetchMember } = useMember();
  const [memberships, setMemberships] = useState<ClientMembership[]>([]);
  const [plans, setPlans] = useState<ClientPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!member) { setLoading(false); return; }
    setLoading(true);
    try {
      const [msData, plansData] = await Promise.all([
        membershipsApi.byMember(member.id),
        plansApi.list().catch(() => [] as ClientPlan[]),
      ]);
      setMemberships(msData as any);
      setPlans(plansData);
    } catch {
      setMemberships([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [member]);

  useEffect(() => { load(); }, [load]);

  const handleFreeze = (ms: ClientMembership) => {
    Alert.alert(
      'Заморозить абонемент',
      'На сколько дней заморозить?',
      [
        { text: '7 дней', onPress: () => doFreeze(ms.id, 7) },
        { text: '14 дней', onPress: () => doFreeze(ms.id, 14) },
        { text: '30 дней', onPress: () => doFreeze(ms.id, 30) },
        { text: 'Отмена', style: 'cancel' },
      ],
    );
  };

  const doFreeze = async (id: string, days: number) => {
    const until = new Date();
    until.setDate(until.getDate() + days);
    try {
      await membershipsApi.freeze(id, until.toISOString());
      load();
    } catch {
      Alert.alert('Ошибка', 'Не удалось заморозить абонемент');
    }
  };

  const handleUnfreeze = async (id: string) => {
    try {
      await membershipsApi.unfreeze(id);
      load();
    } catch {
      Alert.alert('Ошибка', 'Не удалось разморозить абонемент');
    }
  };

  const active = memberships.find((m) => m.status === 'ACTIVE' || m.status === 'EXPIRING');
  const frozen = memberships.find((m) => m.status === 'FROZEN');
  const current = frozen ?? active;
  const history = memberships.filter((m) => m.status === 'EXPIRED');

  return (
    <SafeAreaView style={s.wrap}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.accent} />}
      >
        <Text style={s.title}>Абонемент</Text>

        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
        ) : !current ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🎟</Text>
            <Text style={s.emptyTxt}>Нет активного абонемента</Text>
            <Text style={s.emptyHint}>Обратитесь на ресепшн для оформления</Text>
          </View>
        ) : (
          <>
            {/* Главная карточка */}
            <View style={mc.card}>
              <View style={mc.header}>
                <Text style={mc.brand}>PULSE</Text>
                <View style={[mc.badge, { backgroundColor: STATUS_COLOR[current.status] + '22', borderColor: STATUS_COLOR[current.status] + '44' }]}>
                  <Text style={[mc.badgeTxt, { color: STATUS_COLOR[current.status] }]}>
                    {STATUS_LABEL[current.status]}
                  </Text>
                </View>
              </View>

              <Text style={mc.planName}>{current.plan.name}</Text>

              {current.status !== 'FROZEN' && (
                <View style={mc.progress}>
                  <View style={[mc.fill, { width: `${Math.min(100, (daysLeft(current.endDate) / current.plan.durationDays) * 100)}%` as any }]} />
                </View>
              )}

              <View style={mc.meta}>
                {current.status === 'FROZEN' ? (
                  <Text style={mc.metaTxt}>Заморожен до {fmtDate(current.frozenUntil!)}</Text>
                ) : (
                  <Text style={mc.metaTxt}>до {fmtDate(current.endDate)}</Text>
                )}
                <Text style={[mc.days, current.status === 'FROZEN' ? { color: '#7aa2ff' } : { color: theme.colors.accent }]}>
                  {current.status === 'FROZEN' ? '❄' : `${daysLeft(current.endDate)} дн.`}
                </Text>
              </View>

              {current.plan.visitLimit !== null && current.visitsLeft !== null && (
                <View style={mc.visitsRow}>
                  <Text style={mc.metaTxt}>Визитов осталось</Text>
                  <Text style={mc.visitVal}>{current.visitsLeft} / {current.plan.visitLimit}</Text>
                </View>
              )}

              <Text style={mc.price}>{fmtPrice(current.plan.priceCents)}</Text>
            </View>

            {/* Действия */}
            <View style={s.actions}>
              {current.status === 'ACTIVE' && (
                <TouchableOpacity style={s.actionBtn} onPress={() => handleFreeze(current)}>
                  <Text style={s.actionTxt}>Заморозить</Text>
                </TouchableOpacity>
              )}
              {current.status === 'FROZEN' && (
                <TouchableOpacity style={[s.actionBtn, { borderColor: theme.colors.teal + '55' }]} onPress={() => handleUnfreeze(current.id)}>
                  <Text style={[s.actionTxt, { color: theme.colors.teal }]}>Разморозить</Text>
                </TouchableOpacity>
              )}
            </View>
          </>
        )}

        {/* История */}
        {history.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>История</Text>
            {history.map((ms) => (
              <View key={ms.id} style={s.histRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.histPlan}>{ms.plan.name}</Text>
                  <Text style={s.histDates}>{fmtDate(ms.startDate)} — {fmtDate(ms.endDate)}</Text>
                </View>
                <Text style={s.histPrice}>{fmtPrice(ms.plan.priceCents)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Доступные тарифы */}
        {plans.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Доступные тарифы</Text>
            {plans.map((plan) => {
              const isCurrent = current?.plan.name === plan.name;
              return (
                <View key={plan.id} style={[pl.card, isCurrent && pl.cardCurrent]}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={pl.name}>{plan.name}</Text>
                      {isCurrent && (
                        <View style={pl.activeBadge}>
                          <Text style={pl.activeBadgeTxt}>Текущий</Text>
                        </View>
                      )}
                    </View>
                    <Text style={pl.meta}>
                      {plan.durationDays} дн.{plan.visitLimit ? ` · ${plan.visitLimit} визитов` : ' · безлимит'}
                    </Text>
                  </View>
                  <Text style={pl.price}>{fmtPrice(plan.priceCents)}</Text>
                </View>
              );
            })}
            <Text style={s.plansHint}>Для смены тарифа обратитесь на ресепшн</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}


const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 20 },
  empty: { alignItems: 'center', marginTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyTxt: { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  emptyHint: { color: theme.colors.dim, fontSize: 13 },
  actions: { gap: 10, marginBottom: 24 },
  actionBtn: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 12, padding: 15, alignItems: 'center',
  },
  actionTxt: { color: theme.colors.muted, fontWeight: '600', fontSize: 15 },
  section: { marginTop: 8 },
  sectionLabel: {
    color: theme.colors.muted, fontSize: 11, fontWeight: '700',
    letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 12,
  },
  histRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.line,
  },
  histPlan: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  histDates: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  histPrice: { color: theme.colors.dim, fontSize: 13 },
  plansHint: { color: theme.colors.dim, fontSize: 12, marginTop: 8, textAlign: 'center' },
});

const pl = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  cardCurrent: { borderColor: theme.colors.accent + '55' },
  name:        { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  meta:        { color: theme.colors.muted, fontSize: 12, marginTop: 3 },
  price:       { color: theme.colors.accent, fontSize: 16, fontWeight: '800' },
  activeBadge: {
    backgroundColor: theme.colors.accent + '22', borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  activeBadgeTxt: { color: theme.colors.accent, fontSize: 10, fontWeight: '700' },
});

const mc = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.panel2, borderRadius: 20,
    padding: 22, marginBottom: 16, borderWidth: 1, borderColor: theme.colors.line2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brand: { color: theme.colors.accent, fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  badge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt: { fontSize: 12, fontWeight: '700' },
  planName: { color: theme.colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5, marginBottom: 16 },
  progress: { height: 4, backgroundColor: theme.colors.line, borderRadius: 2, marginBottom: 10 },
  fill: { height: 4, backgroundColor: theme.colors.accent, borderRadius: 2 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  metaTxt: { color: theme.colors.muted, fontSize: 13 },
  days: { fontSize: 14, fontWeight: '800' },
  visitsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  visitVal: { color: theme.colors.text, fontSize: 13, fontWeight: '700' },
  price: { color: theme.colors.dim, fontSize: 20, fontWeight: '700', marginTop: 8 },
});
