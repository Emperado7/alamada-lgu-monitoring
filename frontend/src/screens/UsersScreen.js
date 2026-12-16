import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, Modal, TextInput, RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth }         from '../services/AuthContext';
import { getUsers, createUser, createParentAccount, deleteUser, getChildren } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState     from '../components/EmptyState';

const ROLE_COLORS = {
  admin:  { bg: '#EDE7F6', text: '#4527A0' },
  staff:  { bg: '#E3F2FD', text: '#1565C0' },
  parent: { bg: '#E8F5E9', text: '#2E7D32' },
};

export default function UsersScreen() {
  const { user: me }         = useAuth();
  const [users, setUsers]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType]       = useState('staff'); // 'staff' | 'parent'
  const [saving, setSaving]             = useState(false);
  const [children, setChildren]         = useState([]);
  const [form, setForm] = useState({ username: '', password: '', full_name: '', child_id: '', role: 'staff' });

  const fetchData = async () => {
    try {
      const res = await getUsers();
      setUsers(res.data);
    } catch (err) {
      console.warn(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const openModal = async (type) => {
    setModalType(type);
    setForm({ username: '', password: '', full_name: '', child_id: '', role: type === 'parent' ? 'parent' : 'staff' });
    if (type === 'parent') {
      try {
        const res = await getChildren({ status: 'Active' });
        setChildren(res.data.filter(c => !c.parent_user_id));
      } catch (_) {}
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    const { username, password, full_name, child_id, role } = form;
    if (!username.trim() || !password.trim() || !full_name.trim())
      return Alert.alert('Required', 'Username, password, and full name are required.');
    if (modalType === 'parent' && !child_id)
      return Alert.alert('Required', 'Please enter the Child ID to link this parent account.');

    setSaving(true);
    try {
      if (modalType === 'parent') {
        await createParentAccount({ child_id: Number(child_id), username: username.trim(), password, full_name: full_name.trim() });
      } else {
        await createUser({ username: username.trim(), password, full_name: full_name.trim(), role });
      }
      setModalVisible(false);
      fetchData();
      Alert.alert('Success', `${modalType === 'parent' ? 'Parent' : role.charAt(0).toUpperCase() + role.slice(1)} account created.`);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to create account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (u) => {
    if (u.id === me.id) return Alert.alert('Error', 'You cannot delete your own account.');
    Alert.alert('Delete User', `Delete account for ${u.full_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteUser(u.id);
            fetchData();
          } catch (err) {
            Alert.alert('Error', err.response?.data?.error || 'Failed to delete.');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }) => {
    const colors = ROLE_COLORS[item.role] || ROLE_COLORS.staff;
    return (
      <View style={styles.item}>
        <View style={[styles.avatar, { backgroundColor: colors.bg }]}>
          <Ionicons name={item.role === 'parent' ? 'people' : item.role === 'admin' ? 'shield' : 'person'} size={22} color={colors.text} />
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.full_name}</Text>
          <Text style={styles.username}>@{item.username}</Text>
        </View>
        <View style={[styles.roleBadge, { backgroundColor: colors.bg }]}>
          <Text style={[styles.roleText, { color: colors.text }]}>{item.role}</Text>
        </View>
        {me.role === 'admin' && item.role !== 'admin' && (
          <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color="#EF5350" />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) return <LoadingSpinner message="Loading users..." />;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>User Management</Text>
        {me.role === 'admin' && (
          <View style={styles.headerBtns}>
            <TouchableOpacity style={styles.addBtn} onPress={() => openModal('staff')}>
              <Ionicons name="person-add" size={16} color="#fff" />
              <Text style={styles.addBtnText}>Staff</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.addBtn, { backgroundColor: '#388E3C' }]} onPress={() => openModal('parent')}>
              <Ionicons name="people" size={16} color="#fff" />
              <Text style={styles.addBtnText}>Parent</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={users}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={users.length === 0 ? styles.empty : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
        ListEmptyComponent={<EmptyState icon="people-outline" message="No users found." />}
      />

      {/* Create user modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modalType === 'parent' ? 'Create Parent Account' : 'Create Staff Account'}
            </Text>

            <TextInput style={styles.input} placeholder="Full Name" value={form.full_name}
              onChangeText={v => setForm(f => ({ ...f, full_name: v }))} />
            <TextInput style={styles.input} placeholder="Username" autoCapitalize="none" value={form.username}
              onChangeText={v => setForm(f => ({ ...f, username: v }))} />
            <TextInput style={styles.input} placeholder="Password" secureTextEntry value={form.password}
              onChangeText={v => setForm(f => ({ ...f, password: v }))} />

            {modalType === 'staff' && (
              <View style={styles.roleRow}>
                {['staff', 'admin'].map(r => (
                  <TouchableOpacity key={r} style={[styles.roleOpt, form.role === r && styles.roleOptActive]}
                    onPress={() => setForm(f => ({ ...f, role: r }))}>
                    <Text style={[styles.roleOptText, form.role === r && { color: '#fff' }]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {modalType === 'parent' && (
              <>
                <Text style={styles.hint}>Enter the Child ID to link. Find it in the Enrollment list.</Text>
                <TextInput style={styles.input} placeholder="Child ID" keyboardType="numeric" value={form.child_id}
                  onChangeText={v => setForm(f => ({ ...f, child_id: v }))} />
              </>
            )}

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Create</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },
  header: {
    backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 20,
    paddingHorizontal: 20, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  title:      { color: '#fff', fontSize: 20, fontWeight: '700' },
  headerBtns: { flexDirection: 'row', gap: 8 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#0D47A1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
  },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  list:  { padding: 16 },
  empty: { flex: 1, padding: 16 },
  item: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 10,
    elevation: 1,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  info:     { flex: 1 },
  name:     { fontSize: 15, fontWeight: '600', color: '#1A237E' },
  username: { fontSize: 12, color: '#78909C', marginTop: 2 },
  roleBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginRight: 8 },
  roleText:  { fontSize: 12, fontWeight: '700' },
  deleteBtn: { padding: 6 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1A237E', marginBottom: 16 },
  input: {
    backgroundColor: '#F5F9FF', borderRadius: 10, borderWidth: 1, borderColor: '#E3F2FD',
    paddingHorizontal: 14, height: 48, fontSize: 15, color: '#263238', marginBottom: 12,
  },
  hint: { fontSize: 12, color: '#78909C', marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  roleOpt: { flex: 1, borderRadius: 8, borderWidth: 1, borderColor: '#E3F2FD', padding: 10, alignItems: 'center' },
  roleOptActive: { backgroundColor: '#1565C0', borderColor: '#1565C0' },
  roleOptText: { fontWeight: '600', color: '#607D8B' },
  modalBtns:  { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn:  { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: '#E3F2FD', height: 48, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#607D8B', fontWeight: '600' },
  saveBtn:    { flex: 2, backgroundColor: '#1565C0', borderRadius: 10, height: 48, alignItems: 'center', justifyContent: 'center' },
  saveText:   { color: '#fff', fontWeight: '700', fontSize: 15 },
});
