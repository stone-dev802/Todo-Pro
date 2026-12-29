import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';

import { ALARM_SOUNDS, DEFAULT_ALARM_SOUND } from '../constants/alarmSounds';
import { CATEGORIES, ColorScheme, darkTheme, lightTheme, PRIORITIES } from '../theme';
import { useTaskStore } from '../store/useTaskStore';
import { Category, Priority } from '../types';
import { RootStackParamList } from '../types/navigation';
import { requestNotificationPermissions } from '../services/notificationService';

type FormRoute = RouteProp<RootStackParamList, 'TaskForm'>;
type Nav = NativeStackNavigationProp<RootStackParamList, 'TaskForm'>;
type PickerMode = 'date' | 'time' | null;

export default function TaskFormScreen() {
  const nav = useNavigation<Nav>();
  const route = useRoute<FormRoute>();
  const { darkMode, tasks, addTask, updateTask } = useTaskStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const editTask = route.params?.taskId
    ? tasks.find(task => task.id === route.params!.taskId)
    : null;
  const isEdit = !!editTask;

  const initialDate = editTask?.dueAt || editTask?.reminderAt;
  const [title, setTitle] = useState(editTask?.title ?? '');
  const [description, setDescription] = useState(editTask?.description ?? '');
  const [priority, setPriority] = useState<Priority>(editTask?.priority ?? 'medium');
  const [category, setCategory] = useState<Category>(editTask?.category ?? 'personal');
  const [dueAt, setDueAt] = useState<Date>(initialDate ? new Date(initialDate) : new Date(Date.now() + 60 * 60 * 1000));
  const [reminderEnabled, setReminderEnabled] = useState(Boolean(editTask?.reminderAt ?? true));
  const [alarmSoundKey, setAlarmSoundKey] = useState(editTask?.alarmSoundKey ?? DEFAULT_ALARM_SOUND.key);
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const slideY = useRef(new Animated.Value(50)).current;
  const opAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
      Animated.timing(opAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [opAnim, slideY]);

  const formatDateOnly = (date: Date) =>
    new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);

  const formatDueLabel = (date: Date) =>
    new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

  const onPickerChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setPickerMode(null);
    if (!selected) return;

    setDueAt(current => {
      const next = new Date(current);
      if (pickerMode === 'date') {
        next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      }
      if (pickerMode === 'time') {
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      }
      return next;
    });
  };

  const confirmWithoutReminder = (message: string) =>
    new Promise<boolean>(resolve => {
      let settled = false;
      const finish = (value: boolean) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      Alert.alert(
        'Rappel',
        message,
        [
          { text: 'Annuler', style: 'cancel', onPress: () => finish(false) },
          { text: 'Continuer', onPress: () => finish(true) },
        ],
        { cancelable: true, onDismiss: () => finish(false) },
      );
    });

  const handleSave = async () => {
    if (saving) return;

    if (!title.trim()) {
      setTitleError('Le titre est obligatoire.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setSaving(true);

    try {
      const now = Date.now();
      const reminderInFuture = dueAt.getTime() > now;
      let reminderAt: string | undefined;

      if (reminderEnabled && reminderInFuture) {
        const granted = await requestNotificationPermissions();
        if (!granted) {
          const proceed = await confirmWithoutReminder(
            'Les notifications sont désactivées sur ce téléphone. Enregistrer la tâche sans rappel ?',
          );
          if (!proceed) return;
        } else {
          reminderAt = dueAt.toISOString();
        }
      } else if (reminderEnabled) {
        const proceed = await confirmWithoutReminder(
          'La date choisie est déjà passée. Le rappel ne sera pas programmé. Enregistrer quand même ?',
        );
        if (!proceed) return;
        reminderAt = dueAt.toISOString();
      }

      const data = {
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDate: formatDueLabel(dueAt),
        dueAt: dueAt.toISOString(),
        reminderAt,
        alarmSoundKey,
        alarmSoundName: ALARM_SOUNDS.find(sound => sound.key === alarmSoundKey)?.label,
      };

      if (isEdit) {
        await updateTask(editTask!.id, data);
      } else {
        await addTask(data);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (nav.canGoBack()) {
        nav.goBack();
      } else {
        nav.navigate('Home');
      }
    } catch {
      Alert.alert('Erreur', "Impossible d'enregistrer la tâche. Réessaie.");
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (nav.canGoBack()) {
      nav.goBack();
    } else {
      nav.navigate('Home');
    }
  };

  const priorityColor = (p: Priority) =>
    ({ high: theme.priorityHigh, medium: theme.priorityMedium, low: theme.priorityLow })[p];

  const categoryColor = (c: Category) =>
    ({
      personal: theme.catPersonal,
      work: theme.catWork,
      shopping: theme.catShopping,
      health: theme.catHealth,
      other: theme.catOther,
    })[c];

  const s = styles(theme, darkMode);

  return (
    <SafeAreaView style={s.root} edges={['bottom', 'top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={s.headerIcon}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Ionicons name="arrow-back-outline" size={26} color={theme.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{isEdit ? 'Modifier la tâche' : 'Nouvelle tâche'}</Text>
          <TouchableOpacity
            onPress={handleSave}
            style={[s.headerIcon, saving && { opacity: 0.4 }]}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="Enregistrer la tâche"
          >
            <Ionicons name="checkmark-outline" size={28} color={theme.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={{ opacity: opAnim, transform: [{ translateY: slideY }] }}>
            <View style={s.panel}>
              <Text style={s.label}>Titre</Text>
              <TextInput
                style={[s.input, titleError && s.inputErr]}
                placeholder="Nom de la tâche"
                placeholderTextColor={theme.textMuted}
                value={title}
                onChangeText={value => {
                  setTitle(value);
                  setTitleError(null);
                }}
                autoFocus={!isEdit}
                maxLength={80}
              />
              {titleError ? <Text style={s.errorText}>{titleError}</Text> : null}

              <Text style={s.label}>Description</Text>
              <TextInput
                style={[s.input, s.textArea]}
                placeholder="Détails de la tâche"
                placeholderTextColor={theme.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                maxLength={240}
                textAlignVertical="top"
              />

              <Text style={s.label}>Date et heure</Text>
              <View style={s.dateActions}>
                <TouchableOpacity
                  style={s.dateButton}
                  onPress={() => setPickerMode('date')}
                  accessibilityRole="button"
                  accessibilityLabel="Choisir la date"
                >
                  <Ionicons name="calendar-outline" size={20} color={theme.primary} />
                  <Text style={s.dateButtonText}>{formatDateOnly(dueAt)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.dateButton}
                  onPress={() => setPickerMode('time')}
                  accessibilityRole="button"
                  accessibilityLabel="Choisir l'heure"
                >
                  <Ionicons name="time-outline" size={20} color={theme.primary} />
                  <Text style={s.dateButtonText}>
                    {new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(dueAt)}
                  </Text>
                </TouchableOpacity>
              </View>

              {pickerMode ? (
                <DateTimePicker
                  value={dueAt}
                  mode={pickerMode}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  minimumDate={isEdit ? undefined : new Date()}
                  onChange={onPickerChange}
                  themeVariant={darkMode ? 'dark' : 'light'}
                />
              ) : null}

              <Text style={s.label}>Priorité</Text>
              <View style={s.segmentRow}>
                {PRIORITIES.map(item => {
                  const selected = priority === item.id;
                  const color = priorityColor(item.id as Priority);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[s.segment, selected && { borderColor: theme.primary, backgroundColor: theme.primary + '18' }]}
                      onPress={() => setPriority(item.id as Priority)}
                    >
                      <View style={[s.dot, { backgroundColor: color }]} />
                      <Text style={[s.segmentText, selected && { color: theme.text }]}>{item.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={s.label}>Catégorie</Text>
              <View style={s.selectRow}>
                <Ionicons name={CATEGORIES.find(item => item.id === category)?.icon} size={20} color={categoryColor(category)} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryPicker}>
                  {CATEGORIES.map(item => {
                    const selected = category === item.id;
                    const color = categoryColor(item.id as Category);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[s.categoryPill, selected && { borderColor: color, backgroundColor: color + '18' }]}
                        onPress={() => setCategory(item.id as Category)}
                      >
                        <Ionicons name={item.icon} size={16} color={selected ? color : theme.textMuted} />
                        <Text style={[s.categoryPillText, selected && { color }]}>{item.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <Text style={s.label}>Rappel</Text>
              <TouchableOpacity style={s.settingRow} onPress={() => setReminderEnabled(value => !value)}>
                <View style={s.settingLeft}>
                  <Ionicons name="notifications-outline" size={21} color={theme.textMuted} />
                  <Text style={s.settingText}>{reminderEnabled ? 'À l’heure de la tâche' : 'Désactivé'}</Text>
                </View>
                <View style={[s.switchTrack, reminderEnabled && s.switchTrackOn]}>
                  <View style={[s.switchThumb, reminderEnabled && s.switchThumbOn]} />
                </View>
              </TouchableOpacity>

              <Text style={s.label}>Son de rappel</Text>
              <View style={s.soundList}>
                {ALARM_SOUNDS.map(sound => {
                  const selected = alarmSoundKey === sound.key;
                  return (
                    <TouchableOpacity
                      key={sound.key}
                      style={[s.soundRow, selected && { borderColor: theme.primary, backgroundColor: theme.primary + '18' }]}
                      onPress={() => {
                        setAlarmSoundKey(sound.key);
                        Haptics.selectionAsync();
                      }}
                    >
                      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={21} color={selected ? theme.primary : theme.textMuted} />
                      <Text style={s.soundText} numberOfLines={1}>{sound.label}</Text>
                      <Ionicons name="musical-notes-outline" size={18} color={selected ? theme.primary : theme.textMuted} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (t: ColorScheme, dark: boolean) => {
  const bg = dark ? '#050910' : '#F5F7FB';
  const panel = dark ? '#0D141E' : '#FFFFFF';
  const input = dark ? '#151E2B' : '#F3F4F6';
  const border = dark ? '#1D2A3A' : '#E5E7EB';

  return StyleSheet.create({
    root: { flex: 1, backgroundColor: bg },
    header: {
      height: 62,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
    },
    headerIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: t.text, fontSize: 20, fontWeight: '800' },
    scroll: { padding: 18, paddingBottom: 34 },
    panel: {
      borderRadius: 20,
      padding: 18,
      backgroundColor: panel,
      borderWidth: 1,
      borderColor: border,
    },
    label: { color: t.textMuted, fontSize: 14, fontWeight: '700', marginBottom: 10, marginTop: 18 },
    input: {
      minHeight: 60,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: border,
      backgroundColor: input,
      paddingHorizontal: 18,
      paddingVertical: 12,
      color: t.text,
      fontSize: 17,
    },
    inputErr: { borderColor: t.danger },
    errorText: { color: t.danger, fontSize: 13, fontWeight: '600', marginTop: 6 },
    textArea: { minHeight: 138, textAlignVertical: 'top', lineHeight: 24 },
    dateActions: { flexDirection: 'row', gap: 10 },
    dateButton: {
      flex: 1,
      minHeight: 60,
      borderRadius: 13,
      backgroundColor: input,
      borderWidth: 1,
      borderColor: border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    dateButtonText: { color: t.text, fontSize: 15, fontWeight: '700', flex: 1 },
    segmentRow: { flexDirection: 'row', gap: 10 },
    segment: {
      flex: 1,
      minHeight: 58,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: border,
      backgroundColor: input,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    dot: { width: 13, height: 13, borderRadius: 7 },
    segmentText: { color: t.textSecondary, fontSize: 15, fontWeight: '700' },
    selectRow: {
      minHeight: 62,
      borderRadius: 13,
      backgroundColor: input,
      borderWidth: 1,
      borderColor: border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingLeft: 14,
    },
    categoryPicker: { gap: 8, paddingRight: 12 },
    categoryPill: {
      height: 38,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: border,
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    categoryPillText: { color: t.textMuted, fontSize: 13, fontWeight: '800' },
    settingRow: {
      minHeight: 58,
      borderRadius: 13,
      backgroundColor: input,
      borderWidth: 1,
      borderColor: border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
    },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    settingText: { color: t.text, fontSize: 16, fontWeight: '700' },
    switchTrack: { width: 52, height: 30, borderRadius: 15, backgroundColor: dark ? '#263244' : '#D1D5DB', padding: 3 },
    switchTrackOn: { backgroundColor: t.primary },
    switchThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
    switchThumbOn: { transform: [{ translateX: 22 }] },
    soundRow: {
      minHeight: 58,
      borderRadius: 13,
      backgroundColor: input,
      borderWidth: 1,
      borderColor: border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    soundList: { gap: 8 },
    soundText: { flex: 1, color: t.text, fontSize: 15, fontWeight: '700' },
  });
};
