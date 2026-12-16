import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getChildren, deleteChild } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const G  = '#388E3C';
const GL = '#E8F5E9';
const GC = { Male: '#1565C0', Female: '#C2185B' };
const GB = { Male: '#E3F2FD', Female: '#FCE4EC' };
const SC = { Active: '#2E7D32', Inactive: '#E65100', Graduated: '#6A1B9A' };
const SB = { Active: '#E8F5E9', Inactive: '#FFF3E0', Graduated: '#F3E5F5' };

export default function EnrollmentListScreen({ navigation }) {
  const [children,   setChildren]   = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [search,     setSearch]     = useState('');
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchChildren = async () => {
    try {
      const res = await getChildren();
      setChildren(res.data);
      setFiltered(res.data);
    } catch {
      Alert.alert('Error', 'Failed to load children.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchChildren(); }, []));

  const onSearch = (t) => {
    setSearch(t);
    if (!t) { setFiltered(children); return; }
    setFiltered(children.filter(c =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(t.toLowerCase()) ||
      (c.lrn && c.lrn.includes(t))
    ));
  };

  const handleDelete = (child) => {
    Alert.alert('Delete', `Remove ${child.first_name} ${child.last_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteChild(child.id); fetchChildren(); }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={s.card}
      onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
      activeOpacity={0.85}
    >
      <View style={[s.avatar, { backgroundColor: GB[item.gender] ?? '#E0E0E0' }]}>
        <Text style={[s.avatarText, { color: GC[item.gender] ?? '#607D8B' }]}>
          {item.first_name[0]}{item.last_name[0]}
        </Text>
      </View>
      <View style={s.info}>
        <Text style={s.name}>{item.first_name} {item.last_name}</Text>
        <Text style={s.sub}>Age {item.age} · {item.gender} · SY {item.enrollment_year}</Text>
        {item.lrn ? <Text style={s.lrn}>LRN: {item.lrn}</Text> : null}
      </View>
      <View style={s.right}>
        <View style={[s.badge, { backgroundColor: SB[item.status] ?? '#F5F5F5' }]}>
          <Text style={[s.badgeText, { color: SC[item.status] ?? '#607D8B' }]}>{item.status}</Text>
        </View>
        <View style={s.actions}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId: item.id })}
          >
            <Ionicons name="create-outline" size={18} color={G} />
          </TouchableOpacity>
          <TouchableOpacity style={s.iconBtn} onPress={() => handleDelete(item)}>
            <Ionicons name="trash-outline" size={18} color="#C62828" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) return <LoadingSpinner message="Loading students..." />;

  const total  = children.length;
  const male   = children.filter(c => c.gender === 'Male').length;
  const female = children.filter(c => c.gender === 'Female').length;

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Child Information</Text>
          <Text style={s.headerSub}>Dashboard › Child Information</Text>
        </View>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.addBtnText}>Add New</Text>
        </TouchableOpacity>
      </View>

      {/* Stats row */}
      <View style={s.statsRow}>
        {[
          { label: 'Total', value: total,  color: G,       bg: GL       },
          { label: 'Male',  value: male,   color: '#1565C0', bg: '#E3F2FD' },
          { label: 'Female',value: female, color: '#C2185B', bg: '#FCE4EC' },
        ].map(st => (
          <View key={st.label} style={[s.statBox, { backgroundColor: st.bg }]}>
            <Text style={[s.statVal, { color: st.color }]}>{st.value}</Text>
            <Text style={s.statLbl}>{st.label}</Text>
          </View>
        ))}
      </View>

      {/* Search */}
      <View style={s.searchBar}>
        <Ionicons name="search-outline" size={18} color="#90A4AE" />
        <TextInput
          style={s.searchInput}
          placeholder="Search by name or LRN..."
          placeholderTextColor="#B0BEC5"
          value={search}
          onChangeText={onSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => onSearch('')}>
            <Ionicons name="close-circle" size={18} color="#90A4AE" />
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 100, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchChildren(); }} colors={[G]} />}
        ListEmptyComponent={<EmptyState icon="people-outline" title="No students found" subtitle="Tap + to enroll a new child." />}
      />

      <TouchableOpacity
        style={s.fab}
        onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  header: { backgroundColor: '#fff', paddingTop: 50, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: GL, elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1A237E' },
  headerSub:   { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  addBtn:      { flexDirection: 'row', alignItems: 'center', backgroundColor: G, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  addBtnText:  { color: '#fff', fontSize: 13, fontWeight: '700', marginLeft: 4 },
  statsRow:    { flexDirection: 'row', padding: 12, paddingBottom: 0 },
  statBox:     { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', marginHorizontal: 4 },
  statVal:     { fontSize: 24, fontWeight: '900' },
  statLbl:     { fontSize: 11, color: '#546E7A', marginTop: 2 },
  searchBar:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 12, borderRadius: 10, paddingHorizontal: 12, height: 46, elevation: 2 },
  searchInput: { flex: 1, fontSize: 14, color: '#263238', marginLeft: 8 },
  card:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, elevation: 2 },
  avatar:      { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText:  { fontSize: 16, fontWeight: '800' },
  info:        { flex: 1 },
  name:        { fontSize: 15, fontWeight: '700', color: '#1A237E' },
  sub:         { fontSize: 12, color: '#546E7A', marginTop: 2 },
  lrn:         { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  right:       { alignItems: 'flex-end' },
  badge:       { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginBottom: 6 },
  badgeText:   { fontSize: 11, fontWeight: '700' },
  actions:     { flexDirection: 'row' },
  iconBtn:     { padding: 5 },
  fab:         { position: 'absolute', right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: G, alignItems: 'center', justifyContent: 'center', elevation: 6 },
});
