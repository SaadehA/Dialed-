import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { AddCatalogItemModal } from './AddCatalogItemModal';
import type { CatalogItem, CatalogItemDraft, CatalogKind } from '../lib/catalog';
import { getCatalogImageSource } from '../utils/catalogImage';
import { formStyles, searchStyles } from '../theme/styles';

export function SearchSelect({ label, placeholder, value, items, loading = false, error, onChange, onSelect, activeId, setActiveId, id, clearLabel, kind, onCreateItem }: {
  label: string;
  placeholder: string;
  value: string;
  items: CatalogItem[];
  loading?: boolean;
  error?: string | null;
  onChange: (value: string) => void;
  onSelect?: (value: string) => void;
  activeId: string | null;
  setActiveId: (id: string | null, expectedActiveId?: string) => void;
  id: string;
  clearLabel?: string;
  kind: CatalogKind;
  onCreateItem: (kind: CatalogKind, draft: CatalogItemDraft) => Promise<CatalogItem>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [createFormKey, setCreateFormKey] = useState(0);
  const query = draft ?? value;
  const selectedName = items.find((item) => item.name.toLowerCase() === query.trim().toLowerCase())?.name || '';
  const open = activeId === id;
  const canCreate = !loading && !!query.trim() && !items.some((item) => item.name.toLowerCase() === query.trim().toLowerCase());
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
  }, []);

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return items;
    return items.filter((item) => `${item.name} ${item.detail || ''}`.toLowerCase().includes(search));
  }, [items, query]);

  const selectItem = (item: CatalogItem) => {
    if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    setDraft(null);
    setActiveId(null);
    onChange(item.name);
    onSelect?.(item.name);
  };

  const dismissAfterBlur = () => {
    blurTimeoutRef.current = setTimeout(() => {
      setActiveId(null, id);
    }, 100);
  };

  const handleCreated = (item: CatalogItem) => {
    setDraft(null);
    setActiveId(null);
    onChange(item.name);
    onSelect?.(item.name);
  };

  return (
    <View style={searchStyles.container}>
      <Text style={formStyles.fieldLabel}>{label}</Text>
      <View style={[searchStyles.inputWrap, open && searchStyles.inputWrapActive]}>
        <TextInput
          style={searchStyles.input}
          value={query}
          onChangeText={(text) => {
            setDraft(text);
            setActiveId(id);
            const exact = items.find((item) => item.name.toLowerCase() === text.trim().toLowerCase());
            onChange(exact?.name || '');
            if (exact) onSelect?.(exact.name);
          }}
          onFocus={() => {
            if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
            setActiveId(id);
          }}
          onBlur={dismissAfterBlur}
          placeholder={placeholder}
          placeholderTextColor="#AAA298"
          autoCorrect={false}
        />
        {selectedName ? <View style={searchStyles.checkMark}><Text style={searchStyles.checkMarkText}>✓</Text></View> : null}
      </View>
      {open ? (
        <View style={searchStyles.resultsCard}>
          {clearLabel ? (
            <Pressable
              style={searchStyles.item}
              onPressIn={() => {
                if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
                setDraft(null);
                setActiveId(null);
                onChange('');
              }}
            >
              <Text style={searchStyles.name}>{clearLabel}</Text>
            </Pressable>
          ) : null}
          {results.length ? <ScrollView
            style={searchStyles.resultsScroll}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {results.map((item) => {
              const imageSource = getCatalogImageSource(item.image);

              return (
                <Pressable key={item.id} style={[searchStyles.item, item.name === selectedName && searchStyles.itemSelected]} onPressIn={() => selectItem(item)}>
                  <View style={searchStyles.icon}>
                    {imageSource ? (
                      <Image
                        source={imageSource}
                        style={searchStyles.iconImage}
                        resizeMode="contain"
                        accessibilityLabel={item.name}
                      />
                    ) : (
                      <Text style={searchStyles.iconText}>{item.name.slice(0, 1)}</Text>
                    )}
                  </View>
                  <View style={searchStyles.textWrap}>
                    <Text style={searchStyles.name}>{item.name}</Text>
                    {item.detail ? <Text style={searchStyles.detail}>{item.detail}</Text> : null}
                  </View>
                  <Text style={searchStyles.arrow}>›</Text>
                </Pressable>
              );
            })}
          </ScrollView> : <View style={searchStyles.noResults}><Text style={searchStyles.noResultsText}>{loading ? 'Loading catalog…' : error || 'No exact catalog match'}</Text></View>}
          {canCreate ? (
            <Pressable
              style={searchStyles.item}
              onPressIn={() => {
                if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
                setActiveId(null);
                setCreateFormKey((current) => current + 1);
                setCreateVisible(true);
              }}
            >
              <View style={searchStyles.icon}><Text style={searchStyles.iconText}>+</Text></View>
              <View style={searchStyles.textWrap}>
                <Text style={searchStyles.name}>Add a {kind === 'beans' ? 'bean' : kind === 'grinders' ? 'grinder' : 'machine'}</Text>
                <Text style={searchStyles.detail}>Add &quot;{query.trim()}&quot; to the catalog</Text>
              </View>
              <Text style={searchStyles.arrow}>›</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <AddCatalogItemModal
        key={createFormKey}
        visible={createVisible}
        kind={kind}
        initialName={query.trim()}
        onClose={() => setCreateVisible(false)}
        onCreate={(itemDraft) => onCreateItem(kind, itemDraft)}
        onCreated={handleCreated}
      />
    </View>
  );
}
