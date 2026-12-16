import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getChild, deleteChild, updateChildStatus, getAttendance } from '../../services/api';
import Header         from '../../components/Header';
import LoadingSpinner from '../../components/LoadingSpinner';

const STATUS_COLOR  = { Active: '#2E7D32', Inactive: '#E65100', Graduated: '#6A1B9A' };
const GENDER_COLOR  = { Male: '#0288D1', Female: '#C2185B' };
const ATTEND_COLOR  = { Present: '#2E7D32', Absent: '#C62828', Late: '#E65100', Excused: '#6A1B9A' };

export default function ChildProfileScreen({ route, navigation }) {
  const { childId }         = route.params;
  const [child, setChild]   = useState(null);
  const [recentAtt, setRecentAtt] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [childRes, attRes] = await Promise.all([
        getChild(childId),
        getAttendance({ child_id: childId }),
      ]);
      setChild(childRes.data);
      setRecentAtt(attRes.data.slice(0, 10));
    } catch {
      Alert.alert('Error', 'Failed to load profile.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const handleDelete = () => {
    Alert.alert(
      'Delete Record',
      `Permanently remove ${child?.first_name} ${child?.last_name}? All attendance records will also be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteChild(childId);
              navigation.goBack();
            } catch { Alert.alert('Error', 'Failed to delete record.'); }
          },
        },
      ]
    );
  };

  const handleStatusChange = (newStatus) => {
    Alert.alert('Change Status', `Set status to "${newStatus}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm', onPress: async () => {
          try {
            await updateChildStatus(childId, newStatus);
            fetchData();
          } catch { Alert.alert('Error', 'Failed to update status.'); }
        },
      },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading profile…" />;
  if (!child)  return <LoadingSpinner message="Not found…" />;

  const InfoRow = ({ icon, label, value }) => (
    value ? (
      <View style={styles.infoRow}>
        <Ionicons name={icon} size={16} color="#90A4AE" style={{ width: 22 }} />
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    ) : null
  );

  // Attendance stats from recent records
  const present = recentAtt.filter(a => a.status === 'Present').length;
  const absent  = recentAtt.filter(a => a.status === 'Absent').length;

  return (
    <View style={styles.root}>
      <Header
        title="Student Profile"
        onBack={() => navigation.goBack()}
        rightIcon="create-outline"
        onRightPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId })}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
      >
        {/* Profile hero */}
        <View style={styles.hero}>
          <View style={[styles.bigAvatar, { backgroundColor: GENDER_COLOR[child.gender] ?? '#90A4AE' }]}>
            <Text style={styles.bigAvatarText}>{child.first_name[0]}{child.last_name[0]}</Text>
          </View>
          <Text style={styles.heroName}>{child.first_name} {child.middle_name ? child.middle_name + ' ' : ''}{child.last_name}</Text>
          <View style={[styles.heroBadge, { backgroundColor: STATUS_COLOR[child.status] + '20' }]}>
            <Text style={[styles.heroBadgeText, { color: STATUS_COLOR[child.status] }]}>{child.status}</Text>
          </View>
          {child.lrn && <Text style={styles.heroLrn}>LRN: {child.lrn}</Text>}
        </View>

        {/* Quick stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Age',    value: child.age + ' yrs', color: '#1565C0' },
            { label: 'Gender', value: child.gender,        color: GENDER_COLOR[child.gender] },
            { label: 'SY',     value: String(child.enrollment_year), color: '#388E3C' },
          ].map(s => (
            <View key={s.label} style={styles.statBox}>
              <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLbl}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Basic info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Personal Information</Text>
          <InfoRow icon="calendar-outline"  label="Birth Date"  value={child.birth_date} />
          <InfoRow icon="location-outline"  label="Address"     value={child.address} />
          <InfoRow icon="school-outline"    label="Enrolled"    value={child.enrollment_date} />
          <InfoRow icon="document-outline"  label="Notes"       value={child.notes} />
        </View>

        {/* Guardian */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Guardian / Parent</Text>
          <InfoRow icon="person-outline"    label="Name"         value={child.guardian_name} />
          <InfoRow icon="call-outline"      label="Contact"      value={child.guardian_contact} />
          <InfoRow icon="heart-outline"     label="Relationship" value={child.guardian_relation} />
        </View>

        {/* Recent attendance */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Attendance (last 10)</Text>
          <View style={styles.attSummaryRow}>
            <View style={styles.attStat}>
              <Text style={[styles.attStatVal, { color: '#2E7D32' }]}>{present}</Text>
              <Text style={styles.attStatLbl}>Present</Text>
            </View>
            <View style={styles.attStat}>
              <Text style={[styles.attStatVal, { color: '#C62828' }]}>{absent}</Text>
              <Text style={styles.attStatLbl}>Absent</Text>
            </View>
            <View style={styles.attStat}>
              <Text style={[styles.attStatVal, { color: '#1565C0' }]}>{recentAtt.length}</Text>
              <Text style={styles.attStatLbl}>Total</Text>
            </View>
          </View>
          {recentAtt.length === 0 && (
            <Text style={styles.noAtt}>No attendance records yet.</Text>
          )}
          {recentAtt.map(a => (
            <View key={a.id} style={styles.attRow}>
              <Text style={styles.attDate}>{a.date}</Text>
              <View style={[styles.attBadge, { backgroundColor: ATTEND_COLOR[a.status] + '20' }]}>
                <Text style={[styles.attBadgeText, { color: ATTEND_COLOR[a.status] }]}>{a.status}</Text>
              </View>
              {a.remarks ? <Text style={styles.attRemarks}>{a.remarks}</Text> : null}
            </View>
          ))}
        </View>

        {/* Change status */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Change Enrollment Status</Text>
          <View style={styles.statusRow}>
            {['Active', 'Inactive', 'Graduated'].filter(s => s !== child.status).map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.statusBtn, { borderColor: STATUS_COLOR[s] }]}
                onPress={() => handleStatusChange(s)}
              >
                <Text style={[styles.statusBtnText, { color: STATUS_COLOR[s] }]}>Set {s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Danger zone */}
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={18} color="#C62828" />
          <Text style={styles.deleteBtnText}>Delete Record</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  hero: { backgroundColor: '#1565C0', alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
  bigAvatar: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)', marginBottom: 12,
  },
  bigAvatarText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  heroName:      { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  heroBadge:     { marginTop: 8, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20 },
  heroBadgeText: { fontSize: 13, fontWeight: '700' },
  heroLrn:       { color: '#BBDEFB', fontSize: 12, marginTop: 6 },

  statsRow: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#E3F2FD' },
  statBox:  { flex: 1, alignItems: 'center', paddingVertical: 14, borderRightWidth: 1, borderColor: '#E3F2FD' },
  statVal:  { fontSize: 17, fontWeight: '800' },
  statLbl:  { fontSize: 11, color: '#90A4AE', marginTop: 2 },

  card: {
    margin: 12, marginBottom: 0, backgroundColor: '#fff', borderRadius: 14, padding: 16,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  cardTitle: { fontSize: 13, fontWeight: '700', color: '#1565C0', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },

  infoRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  infoLabel:  { fontSize: 12, color: '#78909C', width: 90 },
  infoValue:  { flex: 1, fontSize: 13, color: '#263238', fontWeight: '500' },

  attSummaryRow: { flexDirection: 'row', marginBottom: 12 },
  attStat:       { flex: 1, alignItems: 'center' },
  attStatVal:    { fontSize: 20, fontWeight: '800' },
  attStatLbl:    { fontSize: 11, color: '#90A4AE' },
  noAtt:         { color: '#90A4AE', textAlign: 'center', fontSize: 13, paddingVertical: 8 },

  attRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 8,
    borderTopWidth: 1, borderColor: '#F5F9FF', gap: 8,
  },
  attDate:      { fontSize: 13, color: '#455A64', width: 96 },
  attBadge:     { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  attBadgeText: { fontSize: 11, fontWeight: '700' },
  attRemarks:   { flex: 1, fontSize: 11, color: '#90A4AE' },

  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statusBtn: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5,
  },
  statusBtnText: { fontSize: 13, fontWeight: '700' },

  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, margin: 16, padding: 14,
    borderRadius: 14, borderWidth: 1.5, borderColor: '#FFCDD2',
    backgroundColor: '#FFF8F8',
  },
  deleteBtnText: { color: '#C62828', fontSize: 14, fontWeight: '700' },
});
