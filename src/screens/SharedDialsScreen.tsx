import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Share, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Catalog, CatalogItem, CatalogItemDraft, CatalogKind } from '../lib/catalog';
import { SearchSelect } from '../components/SearchSelect';
import { CoffeeEntry, RoastLevel } from '../types';
import { entryStyles, formStyles, headerStyles, layoutStyles, shareStyles } from '../theme/styles';
import { ratio, formatDate } from '../utils/coffee';
import { searchGlobalSharedEntries } from '../services/coffeeEntries';
import { getCatalogImageSource } from '../utils/catalogImage';

const roastLevels: RoastLevel[] = ['Light', 'Medium', 'Dark'];
const filterStorageKey = 'dialed.sharedSearchFilters';

type SharedSearchFilters = {
  machine: string;
  grinder: string;
  roast: RoastLevel | '';
};

export function SharedDialsScreen({ catalog, catalogLoading, catalogError, equipmentPreferences, equipmentPreferencesLoaded, userId, onOpenEntry, onAdd, onEquipmentSelected, onCreateCatalogItem }: {
  catalog: Catalog;
  catalogLoading: boolean;
  catalogError: string | null;
  equipmentPreferences: { grinder: string; machine: string };
  equipmentPreferencesLoaded: boolean;
  userId: string;
  onOpenEntry: (entry: CoffeeEntry) => void;
  onAdd: () => void;
  onEquipmentSelected: (field: 'grinder' | 'machine', value: string) => void;
  onCreateCatalogItem: (kind: CatalogKind, draft: CatalogItemDraft) => Promise<CatalogItem>;
}) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SharedSearchFilters>({
    machine: equipmentPreferences.machine,
    grinder: equipmentPreferences.grinder,
    roast: '',
  });
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);
  const [results, setResults] = useState<CoffeeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);

  const setActiveFilter = (id: string | null, expectedActiveId?: string) =>
    setActiveFilterId((current) => expectedActiveId && current !== expectedActiveId ? current : id);

  useEffect(() => {
    if (!equipmentPreferencesLoaded || filtersLoaded) return;
    let active = true;
    AsyncStorage.getItem(filterStorageKey)
      .then((saved) => {
        if (!active) return;
        let roast: RoastLevel | '' = '';
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (typeof parsed !== 'object' || parsed === null) {
            throw new Error('Saved search filters are invalid.');
          }
          const stored = parsed as Record<string, unknown>;
          roast = roastLevels.find((level) => level === stored.roast) || '';
        }
        setFilters({
          machine: equipmentPreferences.machine,
          grinder: equipmentPreferences.grinder,
          roast,
        });
      })
      .catch((storageError: unknown) => {
        if (active) {
          setFilters((current) => ({
            ...current,
            machine: equipmentPreferences.machine,
            grinder: equipmentPreferences.grinder,
          }));
          setPreferencesError(storageError instanceof Error ? storageError.message : 'Unable to restore recent filters.');
        }
      })
      .finally(() => {
        if (active) setFiltersLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [equipmentPreferences, equipmentPreferencesLoaded, filtersLoaded]);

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
      <SearchSelect
        label="BEAN"
        placeholder="Search coffee beans"
        value={query}
        items={catalog.beans}
        loading={catalogLoading}
        error={catalogError}
        onChange={setQuery}
        activeId={activeFilterId}
        setActiveId={setActiveFilter}
        id="shared-bean"
        clearLabel="All beans"
        kind="beans"
        onCreateItem={onCreateCatalogItem}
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
                items={catalog.machines}
                loading={catalogLoading}
                error={catalogError}
                onChange={(value) => updateFilter('machine', value)}
                onSelect={(value) => onEquipmentSelected('machine', value)}
                activeId={activeFilterId}
                setActiveId={setActiveFilter}
                id="shared-machine"
                clearLabel="All machines"
                kind="machines"
                onCreateItem={onCreateCatalogItem}
              />
            </View>
            <View style={formStyles.fieldHalf}>
              <SearchSelect
                label="GRINDER"
                placeholder="Any grinder"
                value={filters.grinder}
                items={catalog.grinders}
                loading={catalogLoading}
                error={catalogError}
                onChange={(value) => updateFilter('grinder', value)}
                onSelect={(value) => onEquipmentSelected('grinder', value)}
                activeId={activeFilterId}
                setActiveId={setActiveFilter}
                id="shared-grinder"
                clearLabel="All grinders"
                kind="grinders"
                onCreateItem={onCreateCatalogItem}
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
        <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyIcon}>◎</Text><Text style={layoutStyles.emptyTitle}>No shared dials found</Text><Text style={layoutStyles.emptyText}>Try another bean or adjust your filters.</Text><Text style={layoutStyles.emptyText}>Can’t find what you’re looking for? Log a dial.</Text></View>
      ) : results.map((entry) => (
        <Pressable key={entry.id} style={entryStyles.card} onPress={() => { setActiveFilter(null); onOpenEntry(entry); }}>
          <View style={entryStyles.top}>
            {(() => {
              const catalogItem = catalog.beans.find((item) => item.name === entry.bean);
              const image = getCatalogImageSource(catalogItem?.image);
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
            <Pressable style={shareStyles.button} onPress={() => { setActiveFilter(null); void shareEntry(entry); }}><Text style={shareStyles.buttonText}>Share</Text></Pressable>
          </View>
        </Pressable>
      ))}
      <Pressable style={formStyles.saveButton} onPress={onAdd}>
        <Text style={formStyles.saveButtonText}>+ Add a dial</Text>
      </Pressable>
    </ScrollView>
  );
}
