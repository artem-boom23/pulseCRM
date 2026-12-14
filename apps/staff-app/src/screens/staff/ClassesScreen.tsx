import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Modal, FlatList, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassSession } from '@pulse/shared';
import { classesApi, RosterEntry } from '../../api/classes.api';
import { Avatar } from '../../components/Avatar';
import { CapacityBar } from '../../components/CapacityBar';
import { theme } from '../../theme';

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function isoDate(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function dayLabel(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // вс=0, пн=1... смещаем на русскую неделю (пн=0)
  return DAYS[(d.getDay() + 6) % 7];
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDuration(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return `${Math.round(ms / 60000)} мин`;
}

const STATUS_LABEL: Record<string, string> = { BOOKED: 'Записан', ATTENDED: 'Явился', CANCELLED: 'Отменил' };
const STATUS_COLOR: Record<string, string> = { BOOKED: theme.colors.muted, ATTENDED: theme.colors.teal, CANCELLED: theme.colors.coral };

export function ClassesScreen() {
  const [dayOffset, setDayOffset] = useState(0);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);

  const [rosterSession, setRosterSession] = useState<ClassSession | null>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);

  const loadSchedule = useCallback(async (offset: number) => {
    setLoading(true);
    try {
      const date = isoDate(offset);
      const from = `${date}T00:00:00.000Z`;
      const to = `${date}T23:59:59.999Z`;
      setSessions(await classesApi.schedule(from, to));
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSchedule(dayOffset); }, [dayOffset, loadSchedule]);

  const openRoster = async (session: ClassSession) => {
    setRosterSession(session);
    setRosterLoading(true);
    setRoster([]);
    try {
      setRoster(await classesApi.roster(session.id));
    } catch {
      setRoster([]);
    } finally {
      setRosterLoading(false);
    }
  };

  const handleAttend = async (bookingId: string) => {
    try {
      await classesApi.markAttended(bookingId);
      setRoster((prev) =>
        prev.map((r) => (r.id === bookingId ? { ...r, status: 'ATTENDED' as any } : r))
      );
    } catch {
      Alert.alert('Ошибка', 'Не удалось отметить явку');
    }
  };

  const handleCancel = async (bookingId: string) => {
    Alert.alert('Убрать из занятия?', '', [
      { text: 'Отмена' },
      {
        text: 'Убрать', style: 'destructive', onPress: async () => {
          try {
            await classesApi.cancel(bookingId);
            setRoster((prev) =>
              prev.map((r) => (r.id === bookingId ? { ...r, status: 'CANCELLED' as any } : r))
            );
          } catch {
            Alert.alert('Ошибка', 'Не удалось отменить запись');
          }
        },
      },
    ]);
  };

  const markAllAttended = async () => {
    const booked = roster.filter((r) => r.status === 'BOOKED');
    if (!booked.length) return;
    try {
      await Promise.all(booked.map((r) => classesApi.markAttended(r.id)));
      setRoster((prev) => prev.map((r) => r.status === 'BOOKED' ? { ...r, status: 'ATTENDED' as any } : r));
    } catch {
      Alert.alert('Ошибка', 'Не удалось отметить явку');
    }
  };

  return (
    <SafeAreaView style={s.wrap}>
      {/* Заголовок */}
      <View style={s.header}>
        <Text style={s.title}>Занятия</Text>
      </View>

      {/* Табы дней */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dayTabs} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <TouchableOpacity
            key={i} style={[s.dayTab, dayOffset === i && s.dayTabActive]}
            onPress={() => setDayOffset(i)}
          >
            <Text style={[s.dayTabLabel, dayOffset === i && s.dayTabLabelActive]}>{dayLabel(i)}</Text>
            {i === 0 && <Text style={[s.dayTabSub, dayOffset === 0 && { color: theme.colors.bg }]}>сегодня</Text>}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Список занятий */}
      {loading ? (
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 60 }} />
      ) : sessions.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyText}>Занятий нет</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(ss) => ss.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item: ss }) => (
            <TouchableOpacity style={s.card} onPress={() => openRoster(ss)}>
              <View style={s.cardLeft}>
                <Text style={s.time}>{formatTime(ss.startsAt)}</Text>
                <Text style={s.dur}>{formatDuration(ss.startsAt, ss.endsAt)}</Text>
              </View>
              <View style={s.divider} />
              <View style={s.cardRight}>
                <Text style={s.cardTitle}>{ss.title}</Text>
                {ss.trainerName ? <Text style={s.trainerName}>{ss.trainerName}</Text> : null}
                <CapacityBar booked={ss.bookedCount} capacity={ss.capacity} />
              </View>
              <Text style={s.arrow}>›</Text>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Ростер — модальное окно */}
      <Modal visible={!!rosterSession} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setRosterSession(null)}>
        <View style={s.modal}>
          {rosterSession && (
            <>
              <View style={s.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.modalTitle}>{rosterSession.title}</Text>
                  <Text style={s.modalSub}>
                    {formatTime(rosterSession.startsAt)} · {rosterSession.bookedCount}/{rosterSession.capacity} мест
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setRosterSession(null)}>
                  <Text style={s.closeBtn}>Закрыть</Text>
                </TouchableOpacity>
              </View>

              {rosterLoading ? (
                <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 40 }} />
              ) : (
                <>
                  {roster.filter((r) => r.status === 'BOOKED').length > 0 && (
                    <TouchableOpacity style={s.allBtn} onPress={markAllAttended}>
                      <Text style={s.allBtnTxt}>Отметить всех явившихся</Text>
                    </TouchableOpacity>
                  )}

                  <FlatList
                    data={roster}
                    keyExtractor={(r) => r.id}
                    contentContainerStyle={{ paddingBottom: 40 }}
                    ListEmptyComponent={<Text style={s.emptyText}>Нет записей</Text>}
                    renderItem={({ item: r }) => (
                      <View style={s.rosterRow}>
                        <Avatar name={r.member.fullName} size={40} radius={11} />
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text style={s.rosterName}>{r.member.fullName}</Text>
                          <Text style={[s.rosterStatus, { color: STATUS_COLOR[r.status] }]}>
                            {STATUS_LABEL[r.status]}
                          </Text>
                        </View>
                        {r.status === 'BOOKED' && (
                          <View style={s.rosterActions}>
                            <TouchableOpacity style={s.attendBtn} onPress={() => handleAttend(r.id)}>
                              <Text style={s.attendTxt}>Явка</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={s.cancelBtn} onPress={() => handleCancel(r.id)}>
                              <Text style={s.cancelTxt}>✕</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    )}
                  />
                </>
              )}
            </>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },

  dayTabs: { flexShrink: 0, paddingVertical: 12 },
  dayTab: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    alignItems: 'center', minWidth: 52,
  },
  dayTabActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  dayTabLabel: { color: theme.colors.muted, fontWeight: '600', fontSize: 14 },
  dayTabLabelActive: { color: theme.colors.bg },
  dayTabSub: { color: theme.colors.dim, fontSize: 10, marginTop: 1 },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 14, marginBottom: 10,
  },
  cardLeft: { width: 62, alignItems: 'center', paddingVertical: 16 },
  time: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  dur: { color: theme.colors.dim, fontSize: 11, marginTop: 2 },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: theme.colors.line },
  cardRight: { flex: 1, padding: 14, gap: 6 },
  cardTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '700' },
  trainerName: { color: theme.colors.muted, fontSize: 13 },
  arrow: { color: theme.colors.dim, fontSize: 20, paddingRight: 14 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: theme.colors.muted, fontSize: 15 },

  modal: { flex: 1, backgroundColor: theme.colors.bg },
  modalHeader: {
    flexDirection: 'row', alignItems: 'flex-start', padding: 24,
    borderBottomWidth: 1, borderBottomColor: theme.colors.line,
  },
  modalTitle: { color: theme.colors.text, fontSize: 20, fontWeight: '800' },
  modalSub: { color: theme.colors.muted, fontSize: 14, marginTop: 3 },
  closeBtn: { color: theme.colors.accent, fontSize: 15, fontWeight: '600', paddingTop: 4 },

  allBtn: {
    margin: 20, marginBottom: 12,
    backgroundColor: theme.colors.accent + '22', borderColor: theme.colors.accent + '44', borderWidth: 1,
    borderRadius: 12, padding: 13, alignItems: 'center',
  },
  allBtnTxt: { color: theme.colors.accent, fontWeight: '700' },

  rosterRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: theme.colors.line,
  },
  rosterName: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  rosterStatus: { fontSize: 13, marginTop: 2 },
  rosterActions: { flexDirection: 'row', gap: 8 },
  attendBtn: {
    backgroundColor: theme.colors.teal + '22', borderColor: theme.colors.teal + '44', borderWidth: 1,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7,
  },
  attendTxt: { color: theme.colors.teal, fontWeight: '600', fontSize: 13 },
  cancelBtn: {
    backgroundColor: theme.colors.coral + '22', borderColor: theme.colors.coral + '44', borderWidth: 1,
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7,
  },
  cancelTxt: { color: theme.colors.coral, fontWeight: '600', fontSize: 13 },
});
