export const ALARM_SOUNDS = [
  {
    key: 'alarm_1',
    label: 'Akon - Keep You Much Longer',
    fileName: 'alarm_1.mp3',
    path: './assets/sounds/alarm_1.mp3',
  },
  {
    key: 'alarm_2',
    label: 'Akon - Lonely',
    fileName: 'alarm_2.mp3',
    path: './assets/sounds/alarm_2.mp3',
  },
  {
    key: 'alarm_3',
    label: 'Celine Dion - Je ne vous oublie pas',
    fileName: 'alarm_3.mp3',
    path: './assets/sounds/alarm_3.mp3',
  },
] as const;

export type AlarmSoundKey = (typeof ALARM_SOUNDS)[number]['key'];

export const DEFAULT_ALARM_SOUND = ALARM_SOUNDS[0];

export function getAlarmSound(key?: string) {
  return ALARM_SOUNDS.find(sound => sound.key === key) ?? DEFAULT_ALARM_SOUND;
}
