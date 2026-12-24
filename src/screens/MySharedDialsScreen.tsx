import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import type { Catalog } from '../lib/catalog';
import { CoffeeEntry } from '../types';
import { entryStyles, headerStyles, layoutStyles, shareStyles } from '../theme/styles';
import { formatDate, ratio } from '../utils/coffee';
import { getCatalogImageSource } from '../utils/catalogImage';

export function MySharedDialsScreen({ catalog, entries, userId, loading, onOpenEntry }: {
  catalog: Catalog;
  entries: CoffeeEntry[];
  userId: string;
  loading: boolean;
  onOpenEntry: (entry: CoffeeEntry) => void;
}) {
  const sharedEntries = entries.filter((entry) => entry.userId === userId && entry.shared);

  return (
    <ScrollView contentContainerStyle={layoutStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={headerStyles.container}>
        <View><Text style={headerStyles.eyebrow}>YOUR SHARED DIALS</Text><Text style={headerStyles.title}>Shared entries</Text></View>
      </View>
      {loading ? (
        <View style={layoutStyles.emptyState}>
          <Text style={layoutStyles.emptyText}>Loading your shared dials…</Text>
        </View>
      ) : sharedEntries.length === 0 ? (
        <View style={layoutStyles.emptyState}>
          <Text style={layoutStyles.emptyIcon}>◎</Text>
          <Text style={layoutStyles.emptyTitle}>No shared dials yet</Text>
          <Text style={layoutStyles.emptyText}>Mark a dial-in as shared to see it here.</Text>
        </View>
      ) : sharedEntries.map((entry) => {
        const catalogItem = catalog.beans.find((item) => item.name === entry.bean);
        const image = getCatalogImageSource(catalogItem?.image);
        return (
          <Pressable key={entry.id} style={entryStyles.card} onPress={() => onOpenEntry(entry)}>
            <View style={entryStyles.top}>
              <View style={entryStyles.beanMark}>
                {image ? (
                  <Image source={image} style={entryStyles.beanMarkImage} resizeMode="cover" accessibilityLabel={entry.bean} />
                ) : (
                  <View style={entryStyles.beanMarkInner} />
                )}
              </View>
              <View style={entryStyles.main}>
                <Text style={entryStyles.bean}>{entry.bean}</Text>
                <Text style={entryStyles.meta}>{entry.roast} roast · {entry.grinder}</Text>
              </View>
              <View style={entryStyles.ratioBadge}><Text style={entryStyles.ratioText}>{ratio(entry)}</Text></View>
            </View>
            {entry.notes ? <Text style={shareStyles.notes}>{entry.notes}</Text> : null}
            <View style={entryStyles.bottom}>
              <Text style={entryStyles.detail}>{entry.input}g → {entry.output}g</Text>
              <Text style={entryStyles.date}>{formatDate(entry.date)}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
