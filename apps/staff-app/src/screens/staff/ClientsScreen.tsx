import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity,
  ActivityIndicator, Modal, ScrollView, Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Member, Membership, MembershipStatus, SessionType } from '@pulse/shared';
import { membersApi } from '../../api/members.api';
import { membershipsApi } from '../../api/memberships.api';
import { classesApi } from '../../api/classes.api';
import { checkinsApi } from '../../api/checkins.api';
import { useAuth } from '../../store/auth.store';
import { api } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { theme } from '../../theme';

// ── Вспомогательные ────────────────────────────────────────────────────
function daysLeft(endDate: string) {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000));
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru', { day: 'numeric', month: 'short' });
}

// ── Фильтры ────────────────────────────────────────────────────────────
const FILTERS = [
  { key: 'all',      label: 'Все' },
  { key: 'ACTIVE',   label: 'Активные' },
  { key: 'EXPIRING', label: 'Истекают' },
  { key: 'EXPIRED',  label: 'Истекли' },
];

// ── Вспомогательные для выбора даты/времени ───────────────────────────
const DAY_SHORT_BM = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTH_SHORT  = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const TIME_SLOTS: string[] = [];
for (let h = 6; h <= 21; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2,'0')}:00`);
  if (h < 21) TIME_SLOTS.push(`${String(h).padStart(2,'0')}:30`);
}
function bmStartOfDay(d: Date) { const r = new Date(d); r.setHours(0,0,0,0); return r; }
function bmAddDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }

// ── Модалка «Записать на персоналку» ───────────────────────────────────
function BookPersonalModal({
  member,
  visible,
  onClose,
  onBooked,
}: {
  member: Member;
  visible: boolean;
  onClose: () => void;
  onBooked: () => void;
}) {
  const { user } = useAuth();
  const today = bmStartOfDay(new Date());
  const dates = Array.from({ length: 14 }, (_, i) => bmAddDays(today, i));

  const [selDate, setSelDate] = useState<Date>(today);
  const [selTime, setSelTime] = useState<string | null>(null);
  const [duration, setDuration] = useState('60');
  const [isTrial, setIsTrial] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleBook = async () => {
    if (!selTime) { Alert.alert('Выберите время'); return; }
    if (!user?.clubId) { Alert.alert('Ошибка', 'Нет привязки к клубу'); return; }
    setLoading(true);
    try {
      const trainersRes = await api.get<{ id: string; fullName: string; trainer: { id: string } | null }[]>('/users/trainers');
      const me = trainersRes.data.find(t => t.id === user.id);

      const [hh, mm] = selTime.split(':').map(Number);
      const startsAt = new Date(selDate);
      startsAt.setHours(hh, mm, 0, 0);
      const endsAt = new Date(startsAt.getTime() + Number(duration) * 60000);

      const session = await api.post('/classes/sessions', {
        title: `Персоналка — ${member.fullName}`,
        type: isTrial ? SessionType.TRIAL_PERSONAL : SessionType.PERSONAL,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        capacity: 1,
        trainerId: me?.trainer?.id ?? null,
      });

      await classesApi.book(session.data.id, member.id);
      Alert.alert('Готово', `${member.fullName} записан${isTrial ? ' на пробную' : ''}`);
      onBooked();
      onClose();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.response?.data?.message ?? 'Не удалось записать');
    } finally {
      setLoading(false);
    }
  };

  const isDateSame = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={bm.wrap}>
        <View style={bm.header}>
          <Text style={bm.title}>Запись на персоналку</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={bm.close}>Отмена</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={bm.body}>
          <Text style={bm.clientName}>{member.fullName}</Text>

          {/* Выбор даты */}
          <Text style={bm.label}>Дата</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bm.dateScroll} contentContainerStyle={bm.dateRow}>
            {dates.map(d => {
              const active = isDateSame(d, selDate);
              const isToday = isDateSame(d, today);
              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  style={[bm.dateBtn, active && bm.dateBtnActive]}
                  onPress={() => setSelDate(d)}
                >
                  <Text style={[bm.dateDow, active && bm.dateTxtActive]}>
                    {isToday ? 'Сег' : DAY_SHORT_BM[d.getDay()]}
                  </Text>
                  <Text style={[bm.dateNum, active && bm.dateTxtActive]}>{d.getDate()}</Text>
                  <Text style={[bm.dateMon, active && bm.dateTxtActive]}>{MONTH_SHORT[d.getMonth()]}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Выбор времени */}
          <Text style={bm.label}>Время</Text>
          <View style={bm.timeGrid}>
            {TIME_SLOTS.map(t => (
              <TouchableOpacity
                key={t}
                style={[bm.timeBtn, selTime === t && bm.timeBtnActive]}
                onPress={() => setSelTime(t)}
              >
                <Text style={[bm.timeTxt, selTime === t && bm.timeTxtActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Длительность */}
          <Text style={bm.label}>Длительность (мин)</Text>
          <View style={bm.durationRow}>
            {['30','45','60','90'].map(d => (
              <TouchableOpacity
                key={d}
                style={[bm.durBtn, duration === d && bm.durActive]}
                onPress={() => setDuration(d)}
              >
                <Text style={[bm.durTxt, duration === d && bm.durTxtActive]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={bm.trialRow} onPress={() => setIsTrial(!isTrial)}>
            <View style={[bm.trialCheck, isTrial && bm.trialCheckOn]}>
              {isTrial && <Text style={bm.trialMark}>✓</Text>}
            </View>
            <Text style={bm.trialLabel}>Пробная тренировка</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[bm.bookBtn, (!selTime || loading) && { opacity: 0.5 }]}
            onPress={handleBook}
            disabled={!selTime || loading}
          >
            {loading
              ? <ActivityIndicator color={theme.colors.bg} />
              : <Text style={bm.bookTxt}>
                  {selTime
                    ? `Записать · ${selDate.getDate()} ${MONTH_SHORT[selDate.getMonth()]} в ${selTime}`
                    : 'Выберите время'}
                </Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const bm = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  title:  { color: theme.colors.text, fontSize: 18, fontWeight: '800' },
  close:  { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },
  body:   { padding: 20, gap: 4, paddingBottom: 60 },
  clientName: { color: theme.colors.muted, fontSize: 14, marginBottom: 8 },
  label:  { color: theme.colors.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 20, marginBottom: 10 },

  // Дата
  dateScroll: { marginHorizontal: -20, paddingHorizontal: 20 },
  dateRow:    { flexDirection: 'row', gap: 8, paddingRight: 20 },
  dateBtn:    { width: 58, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: theme.colors.line, backgroundColor: theme.colors.panel, alignItems: 'center', gap: 2 },
  dateBtnActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  dateDow:    { color: theme.colors.muted, fontSize: 11, fontWeight: '600' },
  dateNum:    { color: theme.colors.text, fontSize: 18, fontWeight: '800' },
  dateMon:    { color: theme.colors.dim, fontSize: 10 },
  dateTxtActive: { color: theme.colors.bg },

  // Время
  timeGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeBtn:    { width: '22%', paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.line, backgroundColor: theme.colors.panel, alignItems: 'center' },
  timeBtnActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  timeTxt:    { color: theme.colors.muted, fontSize: 13, fontWeight: '600' },
  timeTxtActive: { color: theme.colors.bg },

  durationRow: { flexDirection: 'row', gap: 8 },
  durBtn:      { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.line, alignItems: 'center' },
  durActive:   { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  durTxt:      { color: theme.colors.muted, fontWeight: '700' },
  durTxtActive:{ color: theme.colors.bg },
  trialRow:    { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 },
  trialCheck:  { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: theme.colors.line, alignItems: 'center', justifyContent: 'center' },
  trialCheckOn:{ backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  trialMark:   { color: theme.colors.bg, fontSize: 14, fontWeight: '800' },
  trialLabel:  { color: theme.colors.text, fontSize: 15 },
  bookBtn:     { backgroundColor: theme.colors.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 32 },
  bookTxt:     { color: theme.colors.bg, fontWeight: '800', fontSize: 16 },
});

// ── Главный экран ──────────────────────────────────────────────────────
export function ClientsScreen() {
  const [items, setItems]         = useState<Member[]>([]);
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState('all');
  const [loading, setLoading]     = useState(true);

  const [detail, setDetail]             = useState<Member | null>(null);
  const [memberships, setMemberships]   = useState<Membership[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [bookModal, setBookModal]       = useState(false);

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    try { setItems(await membersApi.list(q)); }
    catch { setItems([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (member: Member) => {
    setDetail(member);
    setDetailLoading(true);
    setMemberships([]);
    try { setMemberships(await membershipsApi.byMember(member.id)); }
    catch { setMemberships([]); }
    finally { setDetailLoading(false); }
  };

  const handleCheckIn = async () => {
    if (!detail) return;
    try {
      await checkinsApi.checkIn(detail.id);
      Alert.alert('Визит отмечен', `${detail.fullName} вошёл в зал`);
    } catch {
      Alert.alert('Ошибка', 'Не удалось отметить визит');
    }
  };

  const callClient = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Ошибка', 'Не удалось открыть звонок'));
  };

  const filtered = items.filter(m =>
    filter === 'all' ? true : m.currentMembership?.status === filter
  );

  return (
    <SafeAreaView style={s.wrap}>
      {/* Шапка с поиском */}
      <View style={s.topBar}>
        <Text style={s.title}>Клиенты</Text>
        <View style={s.searchRow}>
          <Text style={s.searchIcon}>🔍</Text>
          <TextInput
            style={s.search}
            placeholder="Имя или телефон"
            placeholderTextColor={theme.colors.dim}
            value={search}
            onChangeText={t => { setSearch(t); load(t); }}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => { setSearch(''); load(); }}>
              <Text style={s.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[s.chip, filter === f.key && s.chipActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[s.chipTxt, filter === f.key && s.chipTxtActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={m => m.id}
          contentContainerStyle={{ padding: 20, paddingTop: 12 }}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Text style={s.emptyIcon}>👥</Text>
              <Text style={s.emptyText}>Клиентов не найдено</Text>
            </View>
          }
          renderItem={({ item: m }) => (
            <TouchableOpacity style={s.row} onPress={() => openDetail(m)} activeOpacity={0.7}>
              <Avatar name={m.fullName} size={46} radius={13} />
              <View style={s.rowBody}>
                <Text style={s.name}>{m.fullName}</Text>
                <Text style={s.phone}>{m.phone}</Text>
              </View>
              <View style={s.rowRight}>
                {m.currentMembership ? (
                  <>
                    <StatusBadge status={m.currentMembership.status} small />
                    <Text style={s.daysLeft}>{daysLeft(m.currentMembership.endDate)} дн.</Text>
                  </>
                ) : (
                  <View style={s.noBadge}><Text style={s.noTxt}>нет</Text></View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* ── Карточка клиента ── */}
      <Modal visible={!!detail} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setDetail(null)}>
        <View style={s.modal}>
          {detail && (
            <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
              {/* Шапка */}
              <View style={s.modalHead}>
                <Avatar name={detail.fullName} size={56} radius={16} />
                <View style={s.modalInfo}>
                  <Text style={s.modalName}>{detail.fullName}</Text>
                  {detail.currentMembership && (
                    <StatusBadge status={detail.currentMembership.status} />
                  )}
                </View>
                <TouchableOpacity onPress={() => setDetail(null)}>
                  <Text style={s.closeBtn}>Закрыть</Text>
                </TouchableOpacity>
              </View>

              {/* Контакты */}
              <View style={s.section}>
                <Text style={s.sectionLabel}>Контакты</Text>
                <View style={s.contactCard}>
                  <View style={s.contactRow}>
                    <Text style={s.contactPhone}>{detail.phone}</Text>
                    <TouchableOpacity style={s.callBtn} onPress={() => callClient(detail.phone)}>
                      <Text style={s.callTxt}>📞 Позвонить</Text>
                    </TouchableOpacity>
                  </View>
                  {detail.email && (
                    <Text style={s.contactEmail}>{detail.email}</Text>
                  )}
                </View>
              </View>

              {/* Действия */}
              <View style={s.actions}>
                <TouchableOpacity style={s.actionPrimary} onPress={() => setBookModal(true)}>
                  <Text style={s.actionPrimaryTxt}>+ Записать на персоналку</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actionSecondary} onPress={handleCheckIn}>
                  <Text style={s.actionSecondaryTxt}>Отметить визит</Text>
                </TouchableOpacity>
              </View>

              {/* Активный абонемент */}
              {detail.currentMembership && (
                <View style={s.section}>
                  <Text style={s.sectionLabel}>Текущий абонемент</Text>
                  <View style={s.membershipCard}>
                    <View style={s.membershipRow}>
                      <Text style={s.membershipPlan}>{detail.currentMembership.planName}</Text>
                      <StatusBadge status={detail.currentMembership.status} small />
                    </View>
                    <Text style={s.membershipMeta}>
                      до {fmtDate(detail.currentMembership.endDate)}
                      {detail.currentMembership.visitsLeft !== null && ` · ${detail.currentMembership.visitsLeft} визитов`}
                    </Text>
                    {detail.currentMembership.status === MembershipStatus.ACTIVE && (
                      <View style={s.progressRow}>
                        <View style={s.progressTrack}>
                          <View style={[s.progressFill, {
                            width: `${Math.min(100, (daysLeft(detail.currentMembership.endDate) / 30) * 100)}%` as any,
                          }]} />
                        </View>
                        <Text style={s.progressLabel}>{daysLeft(detail.currentMembership.endDate)} дн.</Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* История абонементов */}
              {detailLoading ? (
                <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 20 }} />
              ) : memberships.length > 0 && (
                <View style={s.section}>
                  <Text style={s.sectionLabel}>История абонементов</Text>
                  {memberships.map(ms => (
                    <View key={ms.id} style={s.histRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.histPlan}>{ms.plan.name}</Text>
                        <Text style={s.histDates}>{fmtDate(ms.startDate)} — {fmtDate(ms.endDate)}</Text>
                      </View>
                      <StatusBadge status={ms.status} small />
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* Модалка записи на персоналку */}
      {detail && (
        <BookPersonalModal
          member={detail}
          visible={bookModal}
          onClose={() => setBookModal(false)}
          onBooked={() => load()}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  title:  { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -1, marginBottom: 12 },

  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12 },
  searchIcon:{ fontSize: 16, marginRight: 8 },
  search:    { flex: 1, padding: 13, color: theme.colors.text, fontSize: 15 },
  clearBtn:  { color: theme.colors.dim, fontSize: 16, padding: 4 },

  chip:       { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1 },
  chipActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  chipTxt:    { color: theme.colors.muted, fontWeight: '600', fontSize: 13 },
  chipTxtActive: { color: theme.colors.bg },

  row:      { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  rowBody:  { flex: 1, marginLeft: 12 },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  name:     { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  phone:    { color: theme.colors.muted, fontSize: 13, marginTop: 2 },
  noBadge:  { backgroundColor: theme.colors.line, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  noTxt:    { color: theme.colors.dim, fontSize: 11, fontWeight: '600' },
  daysLeft: { color: theme.colors.dim, fontSize: 11 },
  emptyWrap:{ alignItems: 'center', paddingTop: 60 },
  emptyIcon:{ fontSize: 40 },
  emptyText:{ color: theme.colors.muted, fontSize: 16, fontWeight: '600', marginTop: 12 },

  modal:     { flex: 1, backgroundColor: theme.colors.bg },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', padding: 20, borderBottomWidth: 1, borderBottomColor: theme.colors.line, gap: 14 },
  modalInfo: { flex: 1, gap: 6 },
  modalName: { color: theme.colors.text, fontSize: 20, fontWeight: '800' },
  closeBtn:  { color: theme.colors.accent, fontSize: 15, fontWeight: '600' },

  section:      { paddingHorizontal: 20, paddingTop: 20 },
  sectionLabel: { color: theme.colors.muted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 },

  contactCard:  { backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 14, padding: 16 },
  contactRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contactPhone: { color: theme.colors.text, fontSize: 16, fontWeight: '600' },
  contactEmail: { color: theme.colors.muted, fontSize: 14, marginTop: 8 },
  callBtn:      { backgroundColor: theme.colors.panel2, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  callTxt:      { color: theme.colors.teal, fontWeight: '700', fontSize: 13 },

  actions:         { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  actionPrimary:   { backgroundColor: theme.colors.accent, borderRadius: 13, padding: 15, alignItems: 'center' },
  actionPrimaryTxt:{ color: theme.colors.bg, fontWeight: '800', fontSize: 15 },
  actionSecondary: { borderRadius: 13, padding: 15, alignItems: 'center', borderWidth: 1, borderColor: theme.colors.line },
  actionSecondaryTxt: { color: theme.colors.text, fontWeight: '700', fontSize: 15 },

  membershipCard: { backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  membershipRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  membershipPlan: { color: theme.colors.text, fontSize: 17, fontWeight: '700' },
  membershipMeta: { color: theme.colors.muted, fontSize: 13 },
  progressRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  progressTrack:  { flex: 1, height: 4, borderRadius: 2, backgroundColor: theme.colors.line },
  progressFill:   { height: 4, borderRadius: 2, backgroundColor: theme.colors.teal },
  progressLabel:  { color: theme.colors.teal, fontSize: 12, fontWeight: '600', width: 40, textAlign: 'right' },

  histRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  histPlan:  { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  histDates: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
});
