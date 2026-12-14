import { View, Text, StyleSheet } from 'react-native';
import { MembershipStatus } from '@pulse/shared';
import { theme } from '../theme';

const STATUS_CONFIG: Record<MembershipStatus, { label: string; color: string }> = {
  ACTIVE:   { label: 'Активен',    color: theme.colors.teal },
  EXPIRING: { label: 'Истекает',   color: theme.colors.accent },
  FROZEN:   { label: 'Заморожен',  color: '#7aa2ff' },
  EXPIRED:  { label: 'Истёк',      color: theme.colors.coral },
};

interface Props {
  status: MembershipStatus;
  small?: boolean;
}

export function StatusBadge({ status, small }: Props) {
  const cfg = STATUS_CONFIG[status];
  return (
    <View style={[s.badge, { backgroundColor: cfg.color + '22', borderColor: cfg.color + '44' }]}>
      <Text style={[s.txt, { color: cfg.color, fontSize: small ? 11 : 12 }]}>{cfg.label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  txt: { fontWeight: '600' },
});
