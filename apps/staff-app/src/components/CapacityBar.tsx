import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

interface Props {
  booked: number;
  capacity: number;
}

export function CapacityBar({ booked, capacity }: Props) {
  const pct = capacity > 0 ? booked / capacity : 0;
  const color = pct >= 1 ? theme.colors.coral : pct >= 0.8 ? theme.colors.accent : theme.colors.teal;

  return (
    <View style={s.wrap}>
      <View style={s.track}>
        <View style={[s.fill, { width: `${Math.min(100, pct * 100)}%` as any, backgroundColor: color }]} />
      </View>
      <Text style={[s.txt, { color }]}>{booked}/{capacity}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: theme.colors.line },
  fill: { height: 4, borderRadius: 2 },
  txt: { fontSize: 12, fontWeight: '600', width: 40, textAlign: 'right' },
});
