// Web build only (see metro.config.js): local reminders are a phone-app feature, so the web/xApp build swaps expo-notifications for this
// inert stub. That keeps notification + push-token code (and its exp.host URLs) out of the xApp bundle entirely.
export const AndroidImportance = { DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const setNotificationHandler = () => {};
export const getPermissionsAsync = async () => ({ granted: false, status: 'denied' });
export const requestPermissionsAsync = async () => ({ granted: false, status: 'denied' });
export const setNotificationChannelAsync = async () => null;
export const cancelScheduledNotificationAsync = async () => {};
export const scheduleNotificationAsync = async () => '';
export const addNotificationResponseReceivedListener = () => ({ remove() {} });
