import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Task } from '@pulse/shared';
import { api } from '../../api/client';
import { theme } from '../../theme';

// ── Фильтры ────────────────────────────────────────────────────────────
type Filter = 'active' | 'done' | 'all';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'active', label: 'Активные' },
  { key: 'done',   label: 'Выполненные' },
  { key: 'all',    label: 'Все' },
];

// ── Форматирование даты ────────────────────────────────────────────────
function fmtDate(iso: string) {
  const d = new Date(iso);
  const today = new Date(); today.setHours(0,0,0,0);
  const tom = new Date(today); tom.setDate(tom.getDate() + 1);
  const dd = new Date(d); dd.setHours(0,0,0,0);
  if (dd.getTime() === today.getTime()) return 'Сегодня';
  if (dd.getTime() === tom.getTime())  return 'Завтра';
  const diff = Math.ceil((dd.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return `Просрочено ${Math.abs(diff)} дн.`;
  return d.toLocaleDateString('ru', { day: 'numeric', month: 'short' });
}

function isOverdue(iso: string) {
  return new Date(iso) < new Date();
}

// ── Карточка задачи ────────────────────────────────────────────────────
function TaskCard({
  task,
  onToggle,
}: {
  task: Task;
  onToggle: (id: string) => void;
}) {
  const overdue = task.dueDate && !task.isDone && isOverdue(task.dueDate);

  return (
    <View style={[tc.wrap, task.isDone && tc.wrapDone]}>
      {/* Чекбокс */}
      <TouchableOpacity style={tc.check} onPress={() => onToggle(task.id)}>
        <View style={[tc.checkBox, task.isDone && tc.checkBoxDone]}>
          {task.isDone && <Text style={tc.checkMark}>✓</Text>}
        </View>
      </TouchableOpacity>

      {/* Контент */}
      <View style={tc.body}>
        <Text style={[tc.title, task.isDone && tc.titleDone]}>{task.title}</Text>

        {task.description ? (
          <Text style={tc.desc} numberOfLines={2}>{task.description}</Text>
        ) : null}

        <View style={tc.meta}>
          <Text style={tc.author}>от {task.author.fullName}</Text>
          {task.dueDate && (
            <Text style={[tc.due, overdue && tc.overdue]}>
              {overdue ? '⚠ ' : '📅 '}{fmtDate(task.dueDate)}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const tc = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: theme.colors.panel,
    borderColor: theme.colors.line, borderWidth: 1,
    borderRadius: 20, padding: 18, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 3,
  },
  wrapDone: { opacity: 0.45 },

  check:       { marginRight: 14, paddingTop: 1 },
  checkBox:    {
    width: 26, height: 26, borderRadius: 9,
    borderWidth: 2, borderColor: theme.colors.line2,
    alignItems: 'center', justifyContent: 'center',
  },
  checkBoxDone: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  checkMark:    { color: theme.colors.bg, fontSize: 14, fontWeight: '900' },

  body:      { flex: 1 },
  title:     { color: theme.colors.text, fontSize: 15, fontWeight: '700', lineHeight: 21, letterSpacing: -0.2 },
  titleDone: { textDecorationLine: 'line-through', color: theme.colors.muted },
  desc:      { color: theme.colors.muted, fontSize: 13, marginTop: 5, lineHeight: 19 },

  meta:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  author:  { color: theme.colors.dim, fontSize: 12 },
  due:     { color: theme.colors.muted, fontSize: 12, fontWeight: '600' },
  overdue: { color: theme.colors.coral },
});

// ── Главный экран ──────────────────────────────────────────────────────
export function TasksScreen() {
  const [filter, setFilter]       = useState<Filter>('active');
  const [tasks, setTasks]         = useState<Task[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (f: Filter = filter) => {
    try {
      const params = f === 'all' ? {} : { done: f === 'done' };
      const res = await api.get<Task[]>('/tasks/my', { params });
      setTasks(res.data);
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { load(filter); }, [filter]);

  const onRefresh = () => { setRefreshing(true); load(filter); };

  const handleToggle = async (id: string) => {
    try {
      await api.patch(`/tasks/${id}/toggle`);
      load(filter);
    } catch {}
  };

  const active = tasks.filter(t => !t.isDone).length;

  return (
    <SafeAreaView style={s.wrap}>
      {/* Шапка */}
      <View style={s.header}>
        <View>
          <Text style={s.title}>Задачи</Text>
          {active > 0 && (
            <Text style={s.subtitle}>{active} активных задач</Text>
          )}
        </View>
      </View>

      {/* Фильтры */}
      <View style={s.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[s.filterBtn, filter === f.key && s.filterActive]}
            onPress={() => { setFilter(f.key); setLoading(true); }}
          >
            <Text style={[s.filterTxt, filter === f.key && s.filterTxtActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Список */}
      <ScrollView
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
      >
        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 40 }} />
        ) : tasks.length === 0 ? (
          <View style={s.emptyWrap}>
            <Text style={s.emptyIcon}>{filter === 'done' ? '🎉' : '✅'}</Text>
            <Text style={s.emptyText}>
              {filter === 'done' ? 'Нет выполненных задач' : 'Нет активных задач'}
            </Text>
            <Text style={s.emptySub}>
              {filter === 'done' ? 'Выполненные задачи появятся здесь' : 'Администратор пока не назначил задач'}
            </Text>
          </View>
        ) : (
          tasks.map(t => <TaskCard key={t.id} task={t} onToggle={handleToggle} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap:   { flex: 1, backgroundColor: theme.colors.bg },

  header:   { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  title:    { color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: theme.colors.muted, fontSize: 14, marginTop: 2 },

  filterRow: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 16,
    backgroundColor: theme.colors.panel, borderRadius: theme.radius.md,
    padding: 4, gap: 2,
  },
  filterBtn:      { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: theme.radius.sm },
  filterActive:   { backgroundColor: theme.colors.accent },
  filterTxt:      { color: theme.colors.muted, fontSize: 13, fontWeight: '600' },
  filterTxtActive:{ color: theme.colors.bg,    fontSize: 13, fontWeight: '700' },

  list:      { paddingHorizontal: 20, paddingBottom: 40 },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 44 },
  emptyText: { color: theme.colors.muted, fontSize: 17, fontWeight: '700', marginTop: 14 },
  emptySub:  { color: theme.colors.dim,   fontSize: 13, marginTop: 6, textAlign: 'center' },
});
