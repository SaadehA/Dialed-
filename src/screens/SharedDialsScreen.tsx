import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { coffeeBeans, grinders, machines } from '../../CoffeeDataSet/Catalog';
import { beanImages } from '../../CoffeeDataSet/beanImages';
import { SearchSelect } from '../components/SearchSelect';
import { CoffeeEntry, RoastLevel } from '../types';
import { entryStyles, formStyles, headerStyles, layoutStyles, shareStyles } from '../theme/styles';
import { ratio, formatDate } from '../utils/coffee';
import { searchGlobalSharedEntries } from '../services/coffeeEntries';

const roastLevels: RoastLevel[] = ['Light', 'Medium', 'Dark'];
const filterStorageKey = 'dialed.sharedSearchFilters';

type SharedSearchFilters = {
  machine: string;
  grinder: string;
  roast: RoastLevel | '';
};

export function SharedDialsScreen({ userId, onOpenEntry }: {
  userId: string;
  onOpenEntry: (entry: CoffeeEntry) => void;
}) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SharedSearchFilters>({ machine: '', grinder: '', roast: '' });
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);
  const [results, setResults] = useState<CoffeeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(filterStorageKey)
      .then((saved) => {
        if (!active || !saved) return;

        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed !== 'object' || parsed === null) return;
        const stored = parsed as Record<string, unknown>;
        const roast = roastLevels.find((level) => level === stored.roast) || '';
        setFilters({
          machine: typeof stored.machine === 'string' ? stored.machine : '',
          grinder: typeof stored.grinder === 'string' ? stored.grinder : '',
          roast,
        });
      })
      .catch((storageError: unknown) => {
        if (active) {
          setPreferencesError(storageError instanceof Error ? storageError.message : 'Unable to restore recent filters.');
        }
      })
      .finally(() => {
        if (active) setFiltersLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!filtersLoaded) return;
    let active = true;
    AsyncStorage.setItem(filterStorageKey, JSON.stringify(filters))
      .then(() => {
        if (active) setPreferencesError(null);
      })
      .catch((storageError: unknown) => {
        if (active) {
          setPreferencesError(storageError instanceof Error ? storageError.message : 'Unable to save recent filters.');
        }
      });

    return () => {
      active = false;
    };
  }, [filters, filtersLoaded]);

  useEffect(() => {
    if (!filtersLoaded) return;
    let active = true;
    const timeout = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchGlobalSharedEntries(query, userId, {
        machine: filters.machine,
        grinder: filters.grinder,
        roast: filters.roast || undefined,
      })
        .then((entries) => {
          if (active) setResults(entries);
        })
        .catch((searchError: unknown) => {
          if (active) {
            setError(searchError instanceof Error ? searchError.message : 'Unable to search shared dials.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [filters, filtersLoaded, query, userId]);

  const updateFilter = <Key extends keyof SharedSearchFilters>(key: Key, value: SharedSearchFilters[Key]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const shareEntry = async (entry: CoffeeEntry) => {
    await Share.share({
      title: `${entry.bean} dial-in`,
      message: `${entry.bean} — ${entry.roast} roast\nShared by: ${entry.authorName || 'Unknown author'}\n${entry.grinder}\nBrew ratio: ${ratio(entry)}\nNotes: ${entry.notes || 'No notes'}`,
    });
  };

  return (
    <ScrollView contentContainerStyle={layoutStyles.scroll} keyboardShouldPersistTaps="handled">
      <View style={headerStyles.container}><View><Text style={headerStyles.eyebrow}>COMMUNITY</Text><Text style={headerStyles.title}>Shared dials</Text></View></View>
      <TextInput
        style={shareStyles.search}
        value={query}
        onChangeText={(text) => {
          setActiveFilterId(null);
          setQuery(text);
        }}
        onFocus={() => setActiveFilterId(null)}
        placeholder="Search beans, notes, or brew ratio"
        placeholderTextColor="#AAA298"
        autoCorrect={false}
      />
      {filtersLoaded ? (
        <>
          <Text style={formStyles.fieldLabel}>FILTER BY</Text>
          <View style={formStyles.fieldGrid}>
            <View style={formStyles.fieldHalf}>
              <SearchSelect
                label="MACHINE"
                placeholder="Any machine"
                value={filters.machine}
                items={machines}
                onChange={(value) => updateFilter('machine', value)}
                activeId={activeFilterId}
                setActiveId={setActiveFilterId}
                id="shared-machine"
                clearLabel="All machines"
              />
            </View>
            <View style={formStyles.fieldHalf}>
              <SearchSelect
                label="GRINDER"
                placeholder="Any grinder"
                value={filters.grinder}
                items={grinders}
                onChange={(value) => updateFilter('grinder', value)}
                activeId={activeFilterId}
                setActiveId={setActiveFilterId}
                id="shared-grinder"
                clearLabel="All grinders"
              />
            </View>
          </View>
          <Text style={formStyles.fieldLabel}>ROAST LEVEL</Text>
          <View style={formStyles.segmentRow}>
            <Pressable
              style={[formStyles.segment, !filters.roast && formStyles.segmentActive]}
              onPress={() => {
                setActiveFilterId(null);
                updateFilter('roast', '');
              }}
            >
              <Text style={[formStyles.segmentText, !filters.roast && formStyles.segmentTextActive]}>Any</Text>
            </Pressable>
            {roastLevels.map((level) => (
              <Pressable
                key={level}
                style={[formStyles.segment, filters.roast === level && formStyles.segmentActive]}
                onPress={() => {
                  setActiveFilterId(null);
                  updateFilter('roast', level);
                }}
              >
                <Text style={[formStyles.segmentText, filters.roast === level && formStyles.segmentTextActive]}>{level}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyText}>Restoring recent filters…</Text></View>
      )}
      {preferencesError ? <Text style={shareStyles.error}>{preferencesError}</Text> : null}
      {error ? (
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyTitle}>Couldn’t load shared dials</Text><Text style={shareStyles.error}>{error}</Text></View>
      ) : loading ? (
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyText}>Searching shared dials…</Text></View>
      ) : results.length === 0 ? (
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyIcon}>◎</Text><Text style={layoutStyles.emptyTitle}>No shared dials found</Text><Text style={layoutStyles.emptyText}>Try another bean or note, or adjust your filters.</Text></View>
      ) : results.map((entry) => (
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
            <View style={entryStyles.main}><Text style={entryStyles.bean}>{entry.bean}</Text><Text style={entryStyles.meta}>{entry.roast} roast · {entry.grinder}</Text></View>
            <View style={entryStyles.ratioBadge}><Text style={entryStyles.ratioText}>{ratio(entry)}</Text></View>
          </View>
          {entry.authorName ? <Text style={shareStyles.author}>Shared by {entry.authorName}</Text> : null}
          {entry.notes ? <Text style={shareStyles.notes}>{entry.notes}</Text> : null}
          <View style={entryStyles.bottom}>
            <Text style={entryStyles.detail}>{entry.input}g → {entry.output}g</Text><Text style={entryStyles.date}>{formatDate(entry.date)}</Text>
            <Pressable style={shareStyles.button} onPress={() => void shareEntry(entry)}><Text style={shareStyles.buttonText}>Share</Text></Pressable>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
