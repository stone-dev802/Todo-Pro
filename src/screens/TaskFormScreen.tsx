import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

import { useTaskStore } from '../store/useTaskStore';
import { lightTheme, darkTheme, CATEGORIES, PRIORITIES } from '../theme';
import { Priority, Category } from '../types';
import { RootStackParamList } from '../types/navigation';

type FormRoute = RouteProp<RootStackParamList, 'TaskForm'>;

export default function TaskFormScreen() {
  const nav   = useNavigation();
  const route = useRoute<FormRoute>();
  const { darkMode, tasks, addTask, updateTask } = useTaskStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const editTask = route.params?.taskId
    ? tasks.find(t => t.id === route.params!.taskId)
    : null;
  const isEdit = !!editTask;

  const [title,       setTitle]       = useState(editTask?.title       ?? '');
  const [description, setDescription] = useState(editTask?.description ?? '');
  const [priority,    setPriority]    = useState<Priority>(editTask?.priority ?? 'medium');
  const [category,    setCategory]    = useState<Category>(editTask?.category ?? 'personal');
  const [dueDate,     setDueDate]     = useState(editTask?.dueDate     ?? '');
  const [titleError,  setTitleError]  = useState(false);

  /* entrance animation */
  const slideY = useRef(new Animated.Value(60)).current;
  const opAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
      Animated.timing(opAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleSave = async () => {
    if (!title.trim()) {
      setTitleError(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const data = {
      title:       title.trim(),
      description: description.trim(),
      priority,
      category,
      dueDate: dueDate.trim(),
    };
    if (isEdit) {
      await updateTask(editTask!.id, data);
    } else {
      await addTask(data);
    }
    nav.goBack();
  };

  const s = styles(theme);

  /* helper: priority color */
  const prioColor = (p: Priority) =>
    ({ high: theme.priorityHigh, medium: theme.priorityMedium, low: theme.priorityLow })[p];

  /* helper: category color */
  const catColor = (c: Category) =>
    ({ personal: theme.catPersonal, work: theme.catWork, shopping: theme.catShopping, health: theme.catHealth, other: theme.catOther })[c];

  return (
    <SafeAreaView style={s.root} edges={['bottom', 'top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* handle */}
        <View style={s.handle} />

        {/* header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={s.closeBtn}>
            <Ionicons name="close" size={22} color={theme.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>
            {isEdit ? 'Modifier la tâche' : 'Nouvelle tâche'}
          </Text>
          <TouchableOpacity
            style={[s.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark" size={18} color="#fff" />
            <Text style={s.saveTxt}>
              {isEdit ? 'Modifier' : 'Créer'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={{ opacity: opAnim, transform: [{ translateY: slideY }] }}>

            {/* ── Title ── */}
            <View style={s.section}>
              <Text style={s.label}>Titre *</Text>
              <TextInput
                style={[s.input, titleError && s.inputErr]}
                placeholder="Que devez-vous faire ?"
                placeholderTextColor={theme.textMuted}
                value={title}
                onChangeText={v => { setTitle(v); setTitleError(false); }}
                autoFocus={!isEdit}
                maxLength={80}
                returnKeyType="next"
              />
              {titleError && (
                <Text style={[s.errText, { color: theme.danger }]}>
                  Le titre est requis
                </Text>
              )}
            </View>

            {/* ── Description ── */}
            <View style={s.section}>
              <Text style={s.label}>Description</Text>
              <TextInput
                style={[s.input, s.textArea]}
                placeholder="Détails optionnels…"
                placeholderTextColor={theme.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                maxLength={200}
                textAlignVertical="top"
              />
            </View>

            {/* ── Priority ── */}
            <View style={s.section}>
              <Text style={s.label}>Priorité</Text>
              <View style={s.chipRow}>
                {PRIORITIES.map(p => {
                  const sel = priority === p.id;
                  const col = prioColor(p.id as Priority);
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        s.chip,
                        sel
                          ? { backgroundColor: col, borderColor: col }
                          : { borderColor: theme.border },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setPriority(p.id as Priority);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={s.chipEmoji}>{p.icon}</Text>
                      <Text style={[s.chipTxt, { color: sel ? '#fff' : theme.textSecondary }, sel && { fontWeight: '800' }]}>
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* ── Category ── */}
            <View style={s.section}>
              <Text style={s.label}>Catégorie</Text>
              <View style={[s.chipRow, { flexWrap: 'wrap' }]}>
                {CATEGORIES.map(c => {
                  const sel = category === c.id;
                  const col = catColor(c.id as Category);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        s.chip,
                        sel
                          ? { backgroundColor: col, borderColor: col }
                          : { borderColor: theme.border },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setCategory(c.id as Category);
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={s.chipEmoji}>{c.emoji}</Text>
                      <Text style={[s.chipTxt, { color: sel ? '#fff' : theme.textSecondary }, sel && { fontWeight: '800' }]}>
                        {c.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* ── Due Date ── */}
            <View style={s.section}>
              <Text style={s.label}>Date d'échéance</Text>
              <View style={[s.input, s.dateRow]}>
                <Ionicons name="calendar-outline" size={18} color={theme.textMuted} />
                <TextInput
                  style={[{ flex: 1, color: theme.text, fontSize: 15, paddingVertical: 0 }]}
                  placeholder="Ex : Aujourd'hui, Demain, Vendredi…"
                  placeholderTextColor={theme.textMuted}
                  value={dueDate}
                  onChangeText={setDueDate}
                  maxLength={30}
                  returnKeyType="done"
                />
              </View>
            </View>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (t: typeof lightTheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: t.surface },
    handle: {
      width: 40, height: 4, borderRadius: 2,
      backgroundColor: t.border,
      alignSelf: 'center',
      marginTop: 10,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: t.border,
    },
    closeBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: t.background,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    saveBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
    },
    saveTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },

    scroll: { padding: 20, paddingBottom: 40 },

    section: { marginBottom: 24 },
    label: {
      fontSize: 11,
      fontWeight: '800',
      color: t.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 10,
    },
    input: {
      backgroundColor: t.inputBg,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: t.border,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 15,
      color: t.text,
    },
    inputErr: { borderColor: t.danger },
    errText:  { fontSize: 12, marginTop: 5, marginLeft: 4 },
    textArea: { height: 90, paddingTop: 13 },

    chipRow: { flexDirection: 'row', gap: 8 },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, paddingVertical: 9,
      borderRadius: 12, borderWidth: 1.5,
    },
    chipEmoji: { fontSize: 14 },
    chipTxt: { fontSize: 13, fontWeight: '600' },

    dateRow: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingVertical: 0, height: 48,
    },
  });
