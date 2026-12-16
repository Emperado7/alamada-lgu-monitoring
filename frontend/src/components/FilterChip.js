import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Reusable filter chip button.
 * Props: label, active, onPress, icon (optional Ionicons name)
 */
export default function FilterChip({ label, active, onPress, icon }) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {icon ? (
        <Ionicons name={icon} size={12} color={active ? '#fff' : '#1565C0'} />
      ) : null}
      <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    marginRight: 6,
    marginBottom: 4,
  },
  chipActive: { backgroundColor: '#1565C0' },
  text:       { fontSize: 12, fontWeight: '600', color: '#1565C0' },
  textActive: { color: '#fff' },
});
