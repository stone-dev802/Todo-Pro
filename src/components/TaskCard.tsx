import React, { useRef, useEffect, useCallback } from 'react';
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

  const cat      = CATEGORIES.find(c => c.id === task.category)!;
  const priority = PRIORITIES.find(p => p.id === task.priority)!;

  const checkBg = checkScale.interpolate({ inputRange: [0, 1], outputRange: [theme.card, theme.success] });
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
      {/* Priority left bar */}
      <View style={[s.bar, { backgroundColor: priorityColor }]} />

      <View style={s.body}>
        {/* Row 1 – checkbox · title · actions */}
        <View style={s.topRow}>
          {/* Checkbox */}
          <TouchableOpacity
            onPress={handleToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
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
            <TouchableOpacity onPress={onEdit} style={s.iconBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="pencil-outline" size={15} color={theme.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={s.iconBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="trash-outline" size={15} color={theme.danger} />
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
            <Text style={s.chipEmoji}>{cat.emoji}</Text>
            <Text style={[s.chipText, { color: catColor }]}>{cat.label}</Text>
          </View>

          {/* Due date */}
          {task.dueDate ? (
            <View style={s.dateRow}>
              <Ionicons name="time-outline" size={11} color={theme.textMuted} />
              <Text style={s.dateText}>{task.dueDate}</Text>
            </View>
          ) : null}

          {/* Priority */}
          <View style={[s.chip, { backgroundColor: priorityColor + '18' }]}>
            <Text style={s.chipEmoji}>{priority.icon}</Text>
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
      borderRadius: 18,
      marginBottom: 10,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 4,
    },
    bar: { width: 5 },
    body: { flex: 1, padding: 14 },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 8,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      flex: 1,
      fontSize: 15,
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
      backgroundColor: t.background,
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
      marginTop: 10,
      marginLeft: 34,
      gap: 6,
      flexWrap: 'wrap',
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
      gap: 4,
    },
    chipEmoji: { fontSize: 11 },
    chipText: { fontSize: 11, fontWeight: '700' },
    dateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    dateText: { fontSize: 11, color: t.textMuted, fontWeight: '500' },
  });
