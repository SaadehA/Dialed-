import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { coffeeBeans } from '../../CoffeeDataSet/Catalog';
import { beanImages } from '../../CoffeeDataSet/beanImages';
import { CoffeeEntry, LocalAccount } from '../types';
import { entryStyles, headerStyles, layoutStyles, summaryStyles } from '../theme/styles';
import { formatDate, ratio } from '../utils/coffee';

export function JournalScreen({ entries, account, onAdd, onOpenEntry, onOpenProfile }: {
  entries: CoffeeEntry[];
  account: LocalAccount | null;
  onAdd: () => void;
  onOpenEntry: (entry: CoffeeEntry) => void;
  onOpenProfile: () => void;
}) {
  const averageRatio = useMemo(() => {
    const ratios = entries.map((entry) => {
      const input = Number(entry.input);
      const output = Number(entry.output);
      return input && output ? output / input : 0;
    }).filter(Boolean);
    return ratios.length ? `1:${(ratios.reduce((a, b) => a + b, 0) / ratios.length).toFixed(1)}` : '—';
  }, [entries]);

  return (
    <ScrollView contentContainerStyle={layoutStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={headerStyles.container}>
        <View><Text style={headerStyles.eyebrow}>YOUR COFFEE JOURNAL</Text><Text style={headerStyles.title}>Good coffee, {account?.name?.split(' ')[0] || 'brewer'}.</Text></View>
        <Pressable style={headerStyles.avatar} onPress={onOpenProfile}><Text style={headerStyles.avatarText}>{account?.name?.slice(0, 1).toUpperCase() || 'D'}</Text></Pressable>
      </View>
      <View style={summaryStyles.card}>
        <View style={summaryStyles.top}>
          <View><Text style={summaryStyles.label}>AVG. RATIO</Text><Text style={summaryStyles.value}>{averageRatio}</Text></View>
          <View style={summaryStyles.divider} />
          <View><Text style={summaryStyles.label}>DIAL-INS</Text><Text style={summaryStyles.value}>{entries.length}</Text></View>
        </View>
        <Pressable style={summaryStyles.quickAdd} onPress={onAdd}><Text style={summaryStyles.quickAddPlus}>+</Text><Text style={summaryStyles.quickAddText}>Log a dial-in</Text></Pressable>
      </View>
      <View style={summaryStyles.sectionHeading}><Text style={summaryStyles.sectionTitle}>Recent dial-ins</Text></View>
      {entries.length === 0 ? (
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyIcon}>☕</Text><Text style={layoutStyles.emptyTitle}>No dial-ins yet</Text><Text style={layoutStyles.emptyText}>Log your first coffee and start dialing it in.</Text></View>
      ) : entries.map((entry) => (
        <Pressable key={entry.id} style={entryStyles.card} onPress={() => onOpenEntry(entry)}>
          <View style={entryStyles.top}>
            {(() => {
              const catalogItem = coffeeBeans.find((item) => item.name === entry.bean);
              const image = catalogItem?.image ? beanImages[catalogItem.image] : undefined;
              return (
                <View style={entryStyles.beanMark}>
                  {image ? (
                    <Image source={image} style={entryStyles.beanMarkImage} resizeMode="cover" accessibilityLabel={entry.bean} />
                  ) : (
                    <View style={entryStyles.beanMarkInner} />
                  )}
                </View>
              );
            })()}
            <View style={entryStyles.main}><Text style={entryStyles.bean}>{entry.bean}</Text><Text style={entryStyles.meta}>{entry.roast} roast · {entry.machine || 'No machine'}</Text></View>
            <View style={entryStyles.ratioBadge}><Text style={entryStyles.ratioText}>{ratio(entry)}</Text></View>
          </View>
          <View style={entryStyles.bottom}>
            <Text style={entryStyles.detail}>{entry.grindSize || '—'} grind</Text><Text style={entryStyles.detailDot}>•</Text><Text style={entryStyles.detail}>{entry.input}g in</Text><Text style={entryStyles.detailArrow}>→</Text><Text style={entryStyles.detail}>{entry.output}g out</Text><Text style={entryStyles.date}>{formatDate(entry.date)}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
