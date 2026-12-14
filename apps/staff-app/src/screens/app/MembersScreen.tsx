import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Member } from '@pulse/shared';
import { membersApi } from '../../api/members.api';
import { theme } from '../../theme';

export function MembersScreen() {
  const [items, setItems] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      setItems(await membersApi.list(q));
    } catch {
      // В демо без бэкенда показываем заглушку
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const initials = (n: string) => n.split(' ').map((w) => w[0]).join('').slice(0, 2);

  return (
    <SafeAreaView style={s.wrap}>
      <View style={{ padding: 20, paddingBottom: 8 }}>
        <Text style={s.title}>Клиенты</Text>
        <TextInput
          style={s.search} placeholder="Поиск по имени или телефону"
          placeholderTextColor={theme.colors.dim}
          value={search}
          onChangeText={(t) => { setSearch(t); load(t); }}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 20, paddingTop: 4 }}
          ListEmptyComponent={<Text style={s.empty}>Нет данных. Запустите API и сидинг.</Text>}
          renderItem={({ item }) => (
            <View style={s.row}>
              <View style={s.av}><Text style={s.avText}>{initials(item.fullName)}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.fullName}</Text>
                <Text style={s.phone}>{item.phone}</Text>
              </View>
              <TouchableOpacity style={s.checkin} onPress={() => membersApi.checkIn(item.id)}>
                <Text style={s.checkinText}>Визит</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  title: { color: theme.colors.text, fontSize: 24, fontWeight: '800', marginBottom: 14 },
  search: { backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 12, padding: 13, color: theme.colors.text },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.panel, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  av: { width: 42, height: 42, borderRadius: 12, backgroundColor: theme.colors.panel2, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avText: { color: theme.colors.accent, fontWeight: '700' },
  name: { color: theme.colors.text, fontSize: 15, fontWeight: '600' },
  phone: { color: theme.colors.muted, fontSize: 13, marginTop: 2 },
  checkin: { backgroundColor: theme.colors.panel2, borderColor: theme.colors.line, borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  checkinText: { color: theme.colors.accent, fontWeight: '600', fontSize: 13 },
  empty: { color: theme.colors.dim, textAlign: 'center', marginTop: 40 },
});
