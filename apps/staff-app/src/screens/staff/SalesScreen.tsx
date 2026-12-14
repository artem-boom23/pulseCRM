import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Member, Plan } from '@pulse/shared';
import { membersApi } from '../../api/members.api';
import { plansApi } from '../../api/plans.api';
import { membershipsApi } from '../../api/memberships.api';
import { Avatar } from '../../components/Avatar';
import { theme } from '../../theme';

type Step = 'client' | 'plan' | 'confirm' | 'done';

function formatPrice(cents: number) {
  return `₽ ${(cents / 100).toLocaleString('ru-RU')}`;
}

export function SalesScreen() {
  const [step, setStep] = useState<Step>('client');
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [selling, setSelling] = useState(false);

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const loadMembers = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      setMembers(await membersApi.list(q));
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      setPlans(await plansApi.list());
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (step === 'client') loadMembers();
    if (step === 'plan') loadPlans();
  }, [step, loadMembers, loadPlans]);

  const selectMember = (m: Member) => {
    setSelectedMember(m);
    setStep('plan');
  };

  const selectPlan = (p: Plan) => {
    setSelectedPlan(p);
    setStep('confirm');
  };

  const sell = async () => {
    if (!selectedMember || !selectedPlan) return;
    setSelling(true);
    try {
      await membershipsApi.assign(selectedMember.id, selectedPlan.id);
      setStep('done');
    } catch {
      Alert.alert('Ошибка', 'Не удалось оформить абонемент');
    } finally {
      setSelling(false);
    }
  };

  const reset = () => {
    setStep('client');
    setSelectedMember(null);
    setSelectedPlan(null);
    setSearch('');
  };

  return (
    <SafeAreaView style={s.wrap}>
      {/* Шаг-индикатор */}
      {step !== 'done' && (
        <View style={s.steps}>
          {(['client', 'plan', 'confirm'] as Step[]).map((st, i) => (
            <View key={st} style={s.stepWrap}>
              <View style={[s.stepDot, (step === st || (step === 'confirm' && i < 2) || (step === 'plan' && i === 0)) && s.stepDotActive]}>
                <Text style={s.stepNum}>{i + 1}</Text>
              </View>
              {i < 2 && <View style={[s.stepLine, i === 0 && step !== 'client' && s.stepLineActive]} />}
            </View>
          ))}
        </View>
      )}

      {/* Шаг 1 — выбор клиента */}
      {step === 'client' && (
        <>
          <View style={s.header}>
            <Text style={s.title}>Выберите клиента</Text>
            <TextInput
              style={s.search} placeholder="Поиск" placeholderTextColor={theme.colors.dim}
              value={search} onChangeText={(t) => { setSearch(t); loadMembers(t); }}
            />
          </View>
          {loading ? (
            <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
          ) : (
            <FlatList
              data={members} keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 20 }}
              ListEmptyComponent={<Text style={s.empty}>Нет клиентов</Text>}
              renderItem={({ item: m }) => (
                <TouchableOpacity style={s.row} onPress={() => selectMember(m)}>
                  <Avatar name={m.fullName} size={44} radius={12} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.name}>{m.fullName}</Text>
                    <Text style={s.phone}>{m.phone}</Text>
                  </View>
                  <Text style={s.arrow}>›</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </>
      )}

      {/* Шаг 2 — выбор тарифа */}
      {step === 'plan' && (
        <>
          <View style={s.header}>
            <TouchableOpacity onPress={() => setStep('client')} style={s.back}>
              <Text style={s.backTxt}>‹ Назад</Text>
            </TouchableOpacity>
            <Text style={s.title}>Выберите тариф</Text>
            <Text style={s.subtitle}>для {selectedMember?.fullName}</Text>
          </View>
          {loading ? (
            <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
          ) : (
            <FlatList
              data={plans} keyExtractor={(p) => p.id}
              contentContainerStyle={{ padding: 20 }}
              ListEmptyComponent={<Text style={s.empty}>Нет тарифов</Text>}
              renderItem={({ item: p }) => (
                <TouchableOpacity style={s.planCard} onPress={() => selectPlan(p)}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.planName}>{p.name}</Text>
                    <Text style={s.planMeta}>
                      {p.durationDays} дней
                      {p.visitLimit ? ` · ${p.visitLimit} визитов` : ' · безлимит'}
                    </Text>
                  </View>
                  <Text style={s.planPrice}>{formatPrice(p.priceCents)}</Text>
                </TouchableOpacity>
              )}
            />
          )}
        </>
      )}

      {/* Шаг 3 — подтверждение */}
      {step === 'confirm' && selectedMember && selectedPlan && (
        <ScrollView contentContainerStyle={s.confirmWrap}>
          <TouchableOpacity onPress={() => setStep('plan')} style={s.back}>
            <Text style={s.backTxt}>‹ Назад</Text>
          </TouchableOpacity>
          <Text style={s.title}>Подтверждение</Text>

          <View style={s.confirmCard}>
            <View style={s.confirmRow}>
              <Text style={s.confirmLabel}>Клиент</Text>
              <View style={s.confirmVal}>
                <Avatar name={selectedMember.fullName} size={28} radius={8} />
                <Text style={s.confirmTxt}>{selectedMember.fullName}</Text>
              </View>
            </View>
            <View style={[s.confirmRow, { borderTopWidth: 1, borderTopColor: theme.colors.line }]}>
              <Text style={s.confirmLabel}>Тариф</Text>
              <Text style={s.confirmTxt}>{selectedPlan.name}</Text>
            </View>
            <View style={[s.confirmRow, { borderTopWidth: 1, borderTopColor: theme.colors.line }]}>
              <Text style={s.confirmLabel}>Срок</Text>
              <Text style={s.confirmTxt}>{selectedPlan.durationDays} дней</Text>
            </View>
            {selectedPlan.visitLimit !== null && (
              <View style={[s.confirmRow, { borderTopWidth: 1, borderTopColor: theme.colors.line }]}>
                <Text style={s.confirmLabel}>Визиты</Text>
                <Text style={s.confirmTxt}>{selectedPlan.visitLimit}</Text>
              </View>
            )}
            <View style={[s.priceRow, { borderTopWidth: 1, borderTopColor: theme.colors.line }]}>
              <Text style={s.priceLabel}>Итого</Text>
              <Text style={s.priceVal}>{formatPrice(selectedPlan.priceCents)}</Text>
            </View>
          </View>

          <TouchableOpacity style={[s.sellBtn, selling && { opacity: 0.6 }]} onPress={sell} disabled={selling}>
            {selling ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <Text style={s.sellTxt}>Оформить · {formatPrice(selectedPlan.priceCents)}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Шаг 4 — успех */}
      {step === 'done' && (
        <View style={s.doneWrap}>
          <View style={s.doneCircle}>
            <Text style={s.doneCheck}>✓</Text>
          </View>
          <Text style={s.doneTitle}>Оформлено</Text>
          <Text style={s.doneSub}>
            {selectedMember?.fullName}{'\n'}
            {selectedPlan?.name} · {formatPrice(selectedPlan?.priceCents ?? 0)}
          </Text>
          <TouchableOpacity style={s.doneBtn} onPress={reset}>
            <Text style={s.doneBtnTxt}>Ещё одна продажа</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },

  steps: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 4 },
  stepWrap: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stepDot: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: theme.colors.panel, borderWidth: 1, borderColor: theme.colors.line,
    alignItems: 'center', justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  stepNum: { color: theme.colors.bg, fontSize: 12, fontWeight: '700' },
  stepLine: { flex: 1, height: 1, backgroundColor: theme.colors.line, marginHorizontal: 6 },
  stepLineActive: { backgroundColor: theme.colors.accent },

  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  back: { marginBottom: 8 },
  backTxt: { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },
  title: { color: theme.colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: theme.colors.muted, fontSize: 14, marginTop: 2 },
  search: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 12, padding: 13, color: theme.colors.text, marginTop: 12,
  },

  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 14, padding: 14, marginBottom: 10,
  },
  name: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  phone: { color: theme.colors.muted, fontSize: 13, marginTop: 2 },
  arrow: { color: theme.colors.dim, fontSize: 22 },
  empty: { color: theme.colors.dim, textAlign: 'center', marginTop: 40 },

  planCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 16, padding: 18, marginBottom: 10,
  },
  planName: { color: theme.colors.text, fontSize: 17, fontWeight: '700' },
  planMeta: { color: theme.colors.muted, fontSize: 13, marginTop: 3 },
  planPrice: { color: theme.colors.accent, fontSize: 18, fontWeight: '800' },

  confirmWrap: { padding: 20 },
  confirmCard: {
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 16, marginTop: 16, marginBottom: 20, overflow: 'hidden',
  },
  confirmRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  confirmVal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirmLabel: { color: theme.colors.muted, fontSize: 14 },
  confirmTxt: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  priceLabel: { color: theme.colors.muted, fontSize: 16, fontWeight: '600' },
  priceVal: { color: theme.colors.accent, fontSize: 22, fontWeight: '800' },

  sellBtn: {
    backgroundColor: theme.colors.accent, borderRadius: 14, padding: 18,
    alignItems: 'center',
  },
  sellTxt: { color: theme.colors.bg, fontWeight: '700', fontSize: 16 },

  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  doneCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: theme.colors.teal + '22', borderWidth: 2, borderColor: theme.colors.teal,
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  doneCheck: { color: theme.colors.teal, fontSize: 32, fontWeight: '700' },
  doneTitle: { color: theme.colors.text, fontSize: 28, fontWeight: '800', marginBottom: 8 },
  doneSub: { color: theme.colors.muted, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  doneBtn: {
    marginTop: 32, backgroundColor: theme.colors.panel, borderColor: theme.colors.line,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 14,
  },
  doneBtnTxt: { color: theme.colors.text, fontWeight: '600', fontSize: 15 },
});
