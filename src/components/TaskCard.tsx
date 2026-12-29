import React, { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Task } from '../types';
import { ColorScheme, CATEGORIES, PRIORITIES } from '../theme';
import { useTaskStore } from '../store/useTaskStore';

interface Props {
  task: Task;
  theme: ColorScheme;
  index: number;
  onEdit: () => void;
}

export default function TaskCard({ task, theme, index, onEdit }: Props) {
  const { toggleTask, deleteTask } = useTaskStore();
  const [now, setNow] = useState(Date.now());

  /* ── animations ── */
  const entranceY  = useRef(new Animated.Value(30)).current;
  const entranceOp = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(task.completed ? 1 : 0)).current;
  const deleteOp   = useRef(new Animated.Value(1)).current;
  const deleteScale= useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(entranceY,  { toValue: 0, tension: 80, friction: 8,  useNativeDriver: true, delay: index * 60 }),
      Animated.timing(entranceOp, { toValue: 1, duration: 300, useNativeDriver: true, delay: index * 60 }),
    ]).start();
  }, []);

  useEffect(() => {
    if ((!task.reminderAt && !task.dueAt) || task.completed) return undefined;

    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [task.completed, task.dueAt, task.reminderAt]);

  /* keep checkbox in sync if task arrives already completed */
  useEffect(() => {
    Animated.spring(checkScale, {
      toValue: task.completed ? 1 : 0,
      tension: 200, friction: 7, useNativeDriver: true,
    }).start();
  }, [task.completed]);

  const handleToggle = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask(task.id);
  }, [task.id, toggleTask]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Supprimer',
      `Supprimer "${task.title}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Animated.parallel([
              Animated.timing(deleteOp,    { toValue: 0, duration: 220, useNativeDriver: true }),
              Animated.spring(deleteScale, { toValue: 0.85, tension: 100, friction: 8, useNativeDriver: true }),
            ]).start(() => deleteTask(task.id));
          },
        },
      ],
    );
  }, [task.id, task.title, deleteTask]);

  /* ── derived ── */
  const priorityColor = {
    high:   theme.priorityHigh,
    medium: theme.priorityMedium,
    low:    theme.priorityLow,
  }[task.priority];

  const catColor = {
    personal: theme.catPersonal,
    work:     theme.catWork,
    shopping: theme.catShopping,
    health:   theme.catHealth,
    other:    theme.catOther,
  }[task.category];

  const cat      = CATEGORIES.find(c => c.id === task.category) ?? CATEGORIES[CATEGORIES.length - 1];
  const priority = PRIORITIES.find(p => p.id === task.priority) ?? PRIORITIES[1];

  const checkBg = checkScale.interpolate({ inputRange: [0, 1], outputRange: [theme.card, theme.success] });
  const countdown = useMemo(() => {
    if (task.completed) return null;

    const deadline = task.reminderAt || task.dueAt;
    if (!deadline) return null;

    const diff = new Date(deadline).getTime() - now;
    if (Number.isNaN(diff)) return null;
    if (diff <= 0) return { label: 'En retard', urgent: true };

    const totalMinutes = Math.ceil(diff / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return { label: `J-${days} ${hours}h`, urgent: false };
    if (hours > 0) return { label: `${hours}h ${minutes}min`, urgent: hours < 2 };
    return { label: `${minutes}min`, urgent: true };
  }, [now, task.completed, task.dueAt, task.reminderAt]);
  const s = styles(theme);

  return (
    <Animated.View
      style={[
        s.wrapper,
        {
          opacity:   Animated.multiply(entranceOp, deleteOp),
          transform: [
            { translateY: entranceY },
            { scale: deleteScale },
          ],
        },
      ]}
    >
      <View style={s.body}>
        {/* Row 1 – checkbox · title · actions */}
        <View style={s.topRow}>
          {/* Checkbox */}
          <TouchableOpacity
            onPress={handleToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: task.completed }}
            accessibilityLabel={
              task.completed ? `Marquer ${task.title} comme à faire` : `Marquer ${task.title} comme terminée`
            }
          >
            <Animated.View
              style={[
                s.checkbox,
                {
                  backgroundColor: checkBg,
                  borderColor: task.completed ? theme.success : theme.border,
                  transform: [
                    {
                      scale: checkScale.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [1, 1.25, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {task.completed && (
                <Ionicons name="checkmark" size={13} color="#fff" />
              )}
            </Animated.View>
          </TouchableOpacity>

          {/* Title */}
          <Text
            style={[s.title, task.completed && s.titleDone]}
            numberOfLines={1}
          >
            {task.title}
          </Text>

          {/* Edit / Delete */}
          <View style={s.actions}>
            <TouchableOpacity
              onPress={onEdit}
              style={s.iconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Modifier ${task.title}`}
            >
              <Ionicons name="create-outline" size={15} color={theme.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDelete}
              style={s.iconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Supprimer ${task.title}`}
            >
              <Ionicons name="trash-outline" size={15} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Description */}
        {task.description ? (
          <Text style={s.desc} numberOfLines={2}>
            {task.description}
          </Text>
        ) : null}

        {/* Meta chips */}
        <View style={s.meta}>
          {/* Category */}
          <View style={[s.chip, { backgroundColor: catColor + '20' }]}>
            <Ionicons name={cat.icon} size={12} color={catColor} />
            <Text style={[s.chipText, { color: catColor }]}>{cat.label}</Text>
          </View>

          {/* Due date */}
          {task.dueDate ? (
            <View style={s.dateRow}>
              <Ionicons name="time-outline" size={11} color={theme.textMuted} />
              <Text style={s.dateText}>{task.dueDate}</Text>
            </View>
          ) : null}

          {task.reminderAt && !task.completed ? (
            <View style={s.dateRow}>
              <Ionicons name="notifications-outline" size={11} color={theme.warning} />
              <Text style={[s.dateText, { color: theme.warning }]}>
                {new Intl.DateTimeFormat('fr-FR', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date(task.reminderAt))}
              </Text>
            </View>
          ) : null}

          {countdown ? (
            <View
              style={[
                s.countdownChip,
                { backgroundColor: (countdown.urgent ? theme.danger : theme.warning) + '18' },
              ]}
            >
              <Ionicons
                name={countdown.urgent ? 'alarm-outline' : 'hourglass-outline'}
                size={11}
                color={countdown.urgent ? theme.danger : theme.warning}
              />
              <Text
                style={[
                  s.countdownText,
                  { color: countdown.urgent ? theme.danger : theme.warning },
                ]}
              >
                {countdown.label}
              </Text>
            </View>
          ) : null}

          {/* Priority */}
          <View style={[s.chip, { backgroundColor: priorityColor + '18' }]}>
            <Ionicons name={priority.icon} size={12} color={priorityColor} />
            <Text style={[s.chipText, { color: priorityColor }]}>{priority.label}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = (t: ColorScheme) =>
  StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      backgroundColor: t.card,
      borderRadius: 13,
      marginBottom: 8,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: t.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.18,
      shadowRadius: 12,
      elevation: 2,
    },
    body: { flex: 1, padding: 16 },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      flex: 1,
      fontSize: 16,
      fontWeight: '700',
      color: t.text,
      letterSpacing: 0.1,
    },
    titleDone: {
      textDecorationLine: 'line-through',
      color: t.textMuted,
      fontWeight: '500',
    },
    actions: { flexDirection: 'row', gap: 4 },
    iconBtn: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor: t.inputBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    desc: {
      fontSize: 13,
      color: t.textSecondary,
      marginTop: 5,
      marginLeft: 34,
      lineHeight: 18,
    },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 11,
      marginLeft: 34,
      gap: 6,
      flexWrap: 'wrap',
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 9,
      paddingHorizontal: 8,
      paddingVertical: 3,
      gap: 4,
    },
    chipText: { fontSize: 11, fontWeight: '700' },
    dateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    dateText: { fontSize: 11, color: t.textMuted, fontWeight: '500' },
    countdownChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    countdownText: { fontSize: 11, fontWeight: '800' },
  });
