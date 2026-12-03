import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFeed } from '../feeds';
import { Card, H, Loading, Muted, OpenBtn, TierTag, fmt, s, slotLabelByName, fs } from '../ui';
import { C } from '../theme';
import { t } from '../i18n';

export default function SetsScreen() {
  const f = useFeed<any>('/bean/sets');
  const A = f.data?.album;
  if (!A) return <Loading error={f.err} onRetry={f.reload} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={f.busy} onRefresh={f.reload} />}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('sets.title')}</Text>
      <Muted>{t('sets.note', { n: fmt(A.sets.length) })}{A.reward ? ` ${t('sets.reward', { n: A.reward })}` : ''} {t('sets.progress')}</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="workbench" /></View>
      {A.sets.map((set: any) => (
        <Card key={set.id} style={{ marginTop: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: C.ink }}>{set.name} <Text style={{ color: C.soft, fontSize: fs(13) }}>· {t('sets.pieces', { n: set.total })}</Text></Text>
          {(set.pieces || []).map((p: any, i: number) => (
            <View key={i} style={{ marginTop: 6 }}>
              <Muted style={{ fontSize: fs(12), fontWeight: '800' }}>{slotLabelByName(String(p.slot))}</Muted>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
                {(p.options || []).map((o: any) => (
                  <View key={o.name} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8, marginTop: 2 }}>
                    <Text style={{ color: C.ink, fontWeight: '700', fontSize: fs(16)}}>{o.name}</Text><TierTag tier={o.tier} />{o.arcadeOnly ? <Text style={{ fontSize: fs(11), color: C.soft }}> · {t('sets.arcadeOnly')}</Text> : null}
                  </View>
                ))}
              </View>
            </View>
          ))}
        </Card>
      ))}
    </ScrollView>
  );
}
