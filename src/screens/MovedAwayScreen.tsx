import React from 'react';
import { Text, View } from 'react-native';
import { useFeed, when } from '../feeds';
import { BeanList, ListBean } from '../listbar';
import { Loading, Muted, fmt } from '../ui';
import { C } from '../theme';
import { t } from '../i18n';

export default function MovedAwayScreen({ onBean }: { onBean: (id: string) => void }) {
  const f = useFeed<any>('/bean/moved-away');
  if (!f.data) return <Loading error={f.err} onRetry={f.reload} />;
  const items: ListBean[] = (f.data.wall || []).map((b: any) => ({
    nftokenId: String(b.nftokenId).toUpperCase(), number: b.number, name: b.name || `BEAN #${String(b.number).padStart(4, '0')}`, imageUri: b.imageUri,
    family: b.family, sub: t('moved.left', { when: when(b.movedAt) }), traits: [],
  }));
  return (
    <BeanList items={items} onBean={onBean} onRefresh={f.reload} noun={t('moved.noun')}
      header={<View style={{ paddingHorizontal: 6 }}>
        <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('moved.title')}</Text>
        <Muted>{t('moved.note', { n: fmt(items.length) })}</Muted>
      </View>} />
  );
}
