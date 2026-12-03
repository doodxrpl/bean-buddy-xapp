// One place for "open this page outside the app": Xaman's openBrowser inside the xApp, the normal link opener everywhere else.
import { Linking } from 'react-native';
import { IS_XAPP, xappOpenBrowser } from './xapp';

export async function openExternal(url: string) {
  if (IS_XAPP && (await xappOpenBrowser(url))) return;
  Linking.openURL(url).catch(() => {});
}
