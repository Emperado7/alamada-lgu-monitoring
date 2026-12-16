import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth }         from '../services/AuthContext';
import { getParentChild }  from '../services/api';
import LoadingSpinner      from '../components/LoadingSpinner';

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value ?? '—'}</Text>
    </View>
  );
}

export default function ParentProfileScreen() {
  const { user }             = useAuth();
  const [child, setChild]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const res = await getParentChild(user.id);
      setChild(res.data);
    } catch (err) {
      console.warn(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  if (loading) return <LoadingSpinner message="Loading profile..." />;
  if (!child) return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>No child linked to this account.</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
    >
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={40} color="#fff" />
        </View>
        <Text style={styles.name}>{child.first_name} {child.middle_name ? child.middle_name + ' ' : ''}{child.last_name}</Text>
        <Text style={styles.sub}>{child.gender} · Age {child.age}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Personal Information</Text>
        <Row label="LRN"         value={child.lrn} />
        <Row label="Birth Date"  value={child.birth_date} />
        <Row label="Gender"      value={child.gender} />
        <Row label="Address"     value={child.address} />

        <Text style={styles.section}>Enrollment</Text>
        <Row label="School Year"       value={child.enrollment_year} />
        <Row label="Enrollment Date"   value={child.enrollment_date} />
        <Row label="Status"            value={child.status} />

        <Text style={styles.section}>Guardian</Text>
        <Row label="Guardian Name"     value={child.guardian_name} />
        <Row label="Contact"           value={child.guardian_contact} />
        <Row label="Relationship"      value={child.guardian_relation} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },
  header: {
    backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 28,
    alignItems: 'center',
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  name: { color: '#fff', fontSize: 20, fontWeight: '700' },
  sub:  { color: '#BBDEFB', fontSize: 13, marginTop: 4 },

  card: { margin: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, elevation: 2 },
  section: { fontSize: 13, fontWeight: '700', color: '#1565C0', marginTop: 12, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  row:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F0F4F8' },
  label: { fontSize: 13, color: '#78909C', flex: 1 },
  value: { fontSize: 13, color: '#263238', fontWeight: '500', flex: 2, textAlign: 'right' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#78909C', fontSize: 15 },
});
