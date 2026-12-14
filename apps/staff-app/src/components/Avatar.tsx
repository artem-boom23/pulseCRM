import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

const COLORS = ['#d8fb2e', '#36e6c6', '#ff5b39', '#7aa2ff', '#d98cff', '#ff9f3f'];

function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffffff;
  return COLORS[h % COLORS.length];
}

interface Props {
  name: string;
  size?: number;
  radius?: number;
}

export function Avatar({ name, size = 42, radius = 12 }: Props) {
  const color = colorFor(name);
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const fontSize = size * 0.38;

  return (
    <View style={[s.av, { width: size, height: size, borderRadius: radius, backgroundColor: color + '22' }]}>
      <Text style={[s.txt, { color, fontSize }]}>{initials}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  av: { alignItems: 'center', justifyContent: 'center' },
  txt: { fontWeight: '700' },
});
