import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getChildren, deleteChild, updateChildStatus } from '../../services/api';
import Header      from '../../components/Header';
import EmptyState  from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';

const GENDER_FILTERS = ['All', 'Male', 'Female'];
const STATUS_FILTERS = ['All', 'Active', 'Inactive', 'Graduated'];

const GENDER_COLOR = { Male: '#0288D1', Female: '#C2185B' };
const STATUS_COLOR = { Active: '#2E7D32', Inactive: '#E65100', Graduated: '#6A1B9A' };

export default function EnrollmentListScreen({ navigation }) {
  const [children,   setChildren]   = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [search,     setSearch]     = useState('');
  const [gender,     setGender]     = useState('All');
  const [status,     setStatus]     = useState('All');
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchChildren = async () => {
    try {
      const res = await getChildren();
      setChildren(res.data);
      applyFilters(res.data, search, gender, status);
    } catch (err) {
      Alert.alert('Error', 'Failed to load students.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchChildren(); }, []));

  const applyFilters = (data, s, g, st) => {
    let result = data;
    if (s)         result = result.filter(c =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(s.toLowerCase()) ||
      (c.lrn && c.lrn.includes(s))
    );
    if (g  !== 'All') result = result.filter(c => c.gender === g);
    if (st !== 'All') result = result.filter(c => c.status === st);
    setFiltered(result);
  };

  const handleSearch = (text) => { setSearch(text); applyFilters(children, text, gender, status); };
  const handleGender = (g)    => { setGender(g);    applyFilters(children, search, g, status); };
  const handleStatus = (st)   => { setStatus(st);   applyFilters(children, search, gender, st); };

  const handleDelete = (child) => {
    Alert.alert(
      'Delete Record',
      `Remove ${child.first_name} ${child.last_name} from the system? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await deleteChild(child.id);
              fetchChildren();
            } catch { Alert.alert('Error', 'Failed to delete record.'); }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
      activeOpacity={0.85}
    >
      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: GENDER_COLOR[item.gender] ?? '#90A4AE' }]}>
        <Text style={styles.avatarText}>
          {item.first_name[0]}{item.last_name[0]}
        </Text>
      </View>

      {/* Info */}
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{item.last_name}, {item.first_name} {item.middle_name ? item.middle_name[0] + '.' : ''}</Text>
        <Text style={styles.cardSub}>Age {item.age} · {item.gender} · SY {item.enrollment_year}</Text>
        {item.lrn ? <Text style={styles.cardLrn}>LRN: {item.lrn}</Text> : null}
      </View>

      {/* Status badge + actions */}
      <View style={styles.cardRight}>
        <View style={[styles.badge, { backgroundColor: STATUS_COLOR[item.status] + '20' }]}>
          <Text style={[styles.badgeText, { color: STATUS_COLOR[item.status] }]}>{item.status}</Text>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId: item.id })}
            style={styles.iconBtn}
          >
            <Ionicons name="create-outline" size={18} color="#1565C0" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={18} color="#C62828" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) return <LoadingSpinner message="Loading students..." />;

  return (
    <View style={styles.root}>
      <Header
        title="Enrolled Students"
        subtitle={`${filtered.length} student${filtered.length !== 1 ? 's' : ''}`}
        rightIcon="person-add"
        onRightPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
      />

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color="#90A4AE" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or LRN…"
          placeholderTextColor="#B0BEC5"
          value={search}
          onChangeText={handleSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={18} color="#90A4AE" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Gender filter */}
      <View style={styles.filterRow}>
        {GENDER_FILTERS.map(g => (
          <TouchableOpacity
            key={g}
            style={[styles.chip, gender === g && styles.chipActive]}
            onPress={() => handleGender(g)}
          >
            <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
          </TouchableOpacity>
        ))}
        <View style={styles.divider} />
        {STATUS_FILTERS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, status === s && styles.chipActive]}
            onPress={() => handleStatus(s)}
          >
            <Text style={[styles.chipText, status === s && styles.chipTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 100, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchChildren(); }} colors={['#1565C0']} />}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No students found"
            subtitle="Tap the + button to enroll a new child."
          />
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', margin: 12, borderRadius: 10,
    paddingHorizontal: 12, height: 46,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#263238' },

  filterRow: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 12, marginBottom: 4, alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
    backgroundColor: '#E3F2FD', marginRight: 6, marginBottom: 6,
  },
  chipActive:    { backgroundColor: '#1565C0' },
  chipText:      { fontSize: 12, color: '#1565C0', fontWeight: '600' },
  chipTextActive:{ color: '#fff' },
  divider:       { width: 1, height: 20, backgroundColor: '#B0BEC5', marginHorizontal: 6 },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 2,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cardInfo:   { flex: 1 },
  cardName:   { fontSize: 15, fontWeight: '700', color: '#1A237E' },
  cardSub:    { fontSize: 12, color: '#546E7A', marginTop: 2 },
  cardLrn:    { fontSize: 11, color: '#90A4AE', marginTop: 2 },

  cardRight:  { alignItems: 'flex-end', gap: 6 },
  badge: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  cardActions:{ flexDirection: 'row', gap: 4 },
  iconBtn:    { padding: 5 },

  fab: {
    position: 'absolute', right: 20, bottom: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#1565C0', alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: '#1565C0', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 6,
  },
});
