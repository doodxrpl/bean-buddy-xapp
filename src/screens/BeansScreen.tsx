import React from 'react';
import { Text, View } from 'react-native';
import { useBeanville } from '../data';
import { BeanList, useCensusItems } from '../listbar';
import { Loading, Muted, fmt } from '../ui';
import { C } from '../theme';
import { t, num } from '../i18n';

export default function BeansScreen({ onBean }: { onBean: (id: string) => void }) {
  const d = useBeanville();
  const items = useCensusItems(d, d.beans);
  if (!d.ready) return <Loading error={d.error} onRetry={d.refresh} />;
  return (
    <BeanList items={items} onBean={onBean} onRefresh={d.refresh} noun={t('beans.noun')}
      subOf={(b) => (b.rank ? t('rank', { n: num(b.rank) }) : t('oneOfOne'))}
      header={<View style={{ paddingHorizontal: 6 }}>
        <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('beans.title')}</Text>
        <Muted>{d.townLiving != null ? `${t('beans.inTown', { n: fmt(d.townLiving) })} ` : ''}{t('beans.note')}</Muted>
      </View>} />
  );
}
