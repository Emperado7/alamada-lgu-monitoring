import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * Small colored badge for status/gender labels.
 * Props: label, color (text+border), bg
 */
export default function InfoBadge({ label, color = '#1565C0', bg = '#E3F2FD' }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 11, fontWeight: '700' },
});
