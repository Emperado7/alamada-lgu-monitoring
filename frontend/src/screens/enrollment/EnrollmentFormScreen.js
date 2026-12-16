import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { getChild, createChild, updateChild } from '../../services/api';
import Header from '../../components/Header';
import LoadingSpinner from '../../components/LoadingSpinner';

const CURRENT_YEAR = new Date().getFullYear();

function computeAge(birthDateStr) {
  if (!birthDateStr) return '';
  const dob   = new Date(birthDateStr);
  if (isNaN(dob)) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return String(age);
}

export default function EnrollmentFormScreen({ route, navigation }) {
  const { mode, childId } = route.params ?? {};
  const isEdit = mode === 'edit';

  const [loading,     setLoading]     = useState(isEdit);
  const [submitting,  setSubmitting]  = useState(false);

  // Form fields
  const [lrn,              setLrn]              = useState('');
  const [firstName,        setFirstName]        = useState('');
  const [middleName,       setMiddleName]       = useState('');
  const [lastName,         setLastName]         = useState('');
  const [birthDate,        setBirthDate]        = useState('');
  const [gender,           setGender]           = useState('');
  const [address,          setAddress]          = useState('');
  const [guardianName,     setGuardianName]     = useState('');
  const [guardianContact,  setGuardianContact]  = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [enrollmentYear,   setEnrollmentYear]   = useState(String(CURRENT_YEAR));
  const [status,           setStatus]           = useState('Active');
  const [notes,            setNotes]            = useState('');

  useEffect(() => {
    if (isEdit && childId) {
      getChild(childId)
        .then(res => {
          const c = res.data;
          setLrn(c.lrn ?? '');
          setFirstName(c.first_name);
          setMiddleName(c.middle_name ?? '');
          setLastName(c.last_name);
          setBirthDate(c.birth_date);
          setGender(c.gender);
          setAddress(c.address ?? '');
          setGuardianName(c.guardian_name);
          setGuardianContact(c.guardian_contact ?? '');
          setGuardianRelation(c.guardian_relation ?? '');
          setEnrollmentYear(String(c.enrollment_year));
          setStatus(c.status);
          setNotes(c.notes ?? '');
        })
        .catch(() => Alert.alert('Error', 'Could not load student data.'))
        .finally(() => setLoading(false));
    }
  }, []);

  const validate = () => {
    if (!firstName.trim())    return 'First name is required.';
    if (!lastName.trim())     return 'Last name is required.';
    if (!birthDate.trim())    return 'Birth date is required (YYYY-MM-DD).';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return 'Birth date must be in YYYY-MM-DD format.';
    if (!gender)              return 'Gender is required.';
    if (!guardianName.trim()) return 'Guardian name is required.';
    if (!enrollmentYear)      return 'Enrollment year is required.';
    return null;
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) { Alert.alert('Validation', err); return; }

    const payload = {
      lrn:               lrn.trim() || null,
      first_name:        firstName.trim(),
      middle_name:       middleName.trim() || null,
      last_name:         lastName.trim(),
      birth_date:        birthDate.trim(),
      gender,
      address:           address.trim() || null,
      guardian_name:     guardianName.trim(),
      guardian_contact:  guardianContact.trim() || null,
      guardian_relation: guardianRelation.trim() || null,
      enrollment_year:   Number(enrollmentYear),
      status,
      notes:             notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateChild(childId, payload);
        Alert.alert('Success', 'Student record updated.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
      } else {
        const res = await createChild(payload);
        Alert.alert('Enrolled', `${firstName} ${lastName} has been enrolled successfully.`, [
          { text: 'View Profile', onPress: () => navigation.replace('ChildProfile', { childId: res.data.child.id }) },
          { text: 'Add Another',  onPress: () => navigation.replace('EnrollmentForm', { mode: 'add' }) },
        ]);
      }
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to save. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading student data…" />;

  const Field = ({ label, required, children }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}{required && <Text style={styles.req}> *</Text>}</Text>
      {children}
    </View>
  );

  const Input = ({ value, onChangeText, placeholder, keyboardType, maxLength }) => (
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#B0BEC5"
      keyboardType={keyboardType ?? 'default'}
      maxLength={maxLength}
    />
  );

  return (
    <View style={styles.root}>
      <Header
        title={isEdit ? 'Edit Student' : 'Enroll Student'}
        subtitle="Alamada LGU Learning Center"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">

        {/* ── Basic Information ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="person-outline" size={14} /> Basic Information
          </Text>

          <Field label="LRN (Learner Reference Number)">
            <Input value={lrn} onChangeText={setLrn} placeholder="Optional" maxLength={12} keyboardType="numeric" />
          </Field>

          <Field label="First Name" required>
            <Input value={firstName} onChangeText={setFirstName} placeholder="e.g. Juan" />
          </Field>

          <Field label="Middle Name">
            <Input value={middleName} onChangeText={setMiddleName} placeholder="Optional" />
          </Field>

          <Field label="Last Name" required>
            <Input value={lastName} onChangeText={setLastName} placeholder="e.g. Dela Cruz" />
          </Field>

          <Field label="Birth Date (YYYY-MM-DD)" required>
            <Input
              value={birthDate}
              onChangeText={setBirthDate}
              placeholder="e.g. 2020-05-14"
              keyboardType="numeric"
              maxLength={10}
            />
            {birthDate && (
              <Text style={styles.hint}>Computed age: {computeAge(birthDate)} years old</Text>
            )}
          </Field>

          <Field label="Gender" required>
            <View style={styles.toggle}>
              {['Male', 'Female'].map(g => (
                <TouchableOpacity
                  key={g}
                  style={[styles.toggleBtn, gender === g && styles.toggleBtnActive]}
                  onPress={() => setGender(g)}
                >
                  <Ionicons
                    name={g === 'Male' ? 'male' : 'female'}
                    size={16}
                    color={gender === g ? '#fff' : '#1565C0'}
                  />
                  <Text style={[styles.toggleText, gender === g && styles.toggleTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>

          <Field label="Home Address">
            <TextInput
              style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
              value={address}
              onChangeText={setAddress}
              placeholder="Barangay, Municipality"
              placeholderTextColor="#B0BEC5"
              multiline
            />
          </Field>
        </View>

        {/* ── Guardian Information ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="people-outline" size={14} /> Guardian / Parent
          </Text>

          <Field label="Guardian Name" required>
            <Input value={guardianName} onChangeText={setGuardianName} placeholder="Full name" />
          </Field>

          <Field label="Contact Number">
            <Input value={guardianContact} onChangeText={setGuardianContact} placeholder="09XXXXXXXXX" keyboardType="phone-pad" maxLength={11} />
          </Field>

          <Field label="Relationship">
            <View style={styles.toggle}>
              {['Mother', 'Father', 'Guardian'].map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.toggleBtn, guardianRelation === r && styles.toggleBtnActive]}
                  onPress={() => setGuardianRelation(r)}
                >
                  <Text style={[styles.toggleText, guardianRelation === r && styles.toggleTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
        </View>

        {/* ── Enrollment Details ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="school-outline" size={14} /> Enrollment Details
          </Text>

          <Field label="School Year" required>
            <Input
              value={enrollmentYear}
              onChangeText={setEnrollmentYear}
              placeholder={String(CURRENT_YEAR)}
              keyboardType="numeric"
              maxLength={4}
            />
          </Field>

          <Field label="Status">
            <View style={styles.toggle}>
              {['Active', 'Inactive', 'Graduated'].map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.toggleBtn, status === s && styles.toggleBtnActive]}
                  onPress={() => setStatus(s)}
                >
                  <Text style={[styles.toggleText, status === s && styles.toggleTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>

          <Field label="Notes">
            <TextInput
              style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Additional notes…"
              placeholderTextColor="#B0BEC5"
              multiline
            />
          </Field>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting
            ? <ActivityIndicator color="#fff" />
            : <>
                <Ionicons name={isEdit ? 'save-outline' : 'person-add-outline'} size={20} color="#fff" />
                <Text style={styles.submitText}>{isEdit ? 'Save Changes' : 'Enroll Student'}</Text>
              </>
          }
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },
  form: { padding: 16 },

  section: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 16, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: '#1565C0',
    marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5,
  },

  field:  { marginBottom: 14 },
  label:  { fontSize: 13, fontWeight: '600', color: '#455A64', marginBottom: 6 },
  req:    { color: '#C62828' },
  hint:   { fontSize: 11, color: '#78909C', marginTop: 4 },

  input: {
    backgroundColor: '#F5F9FF', borderRadius: 10,
    borderWidth: 1, borderColor: '#E3F2FD',
    paddingHorizontal: 12, height: 46,
    fontSize: 14, color: '#263238',
  },

  toggle: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#1565C0',
  },
  toggleBtnActive: { backgroundColor: '#1565C0' },
  toggleText:      { fontSize: 13, color: '#1565C0', fontWeight: '600' },
  toggleTextActive:{ color: '#fff' },

  submitBtn: {
    backgroundColor: '#1565C0', borderRadius: 14,
    height: 54, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
    elevation: 4, shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5,
  },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
