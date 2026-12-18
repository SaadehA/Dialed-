import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CatalogItem } from '../../CoffeeDataSet/Catalog';
import { beanImages } from '../../CoffeeDataSet/beanImages';
import { grinderImages } from '../../CoffeeDataSet/grinderImages';
import { machineImages } from '../../CoffeeDataSet/machineImages';
import { formStyles, searchStyles } from '../theme/styles';

export function SearchSelect({ label, placeholder, value, items, onChange, activeId, setActiveId, id, clearLabel }: {
  label: string;
  placeholder: string;
  value: string;
  items: CatalogItem[];
  onChange: (value: string) => void;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  id: string;
  clearLabel?: string;
}) {
  const [query, setQuery] = useState(value);
  const [selectedName, setSelectedName] = useState(value);
  const open = activeId === id;

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return items;
    return items.filter((item) => `${item.name} ${item.detail || ''}`.toLowerCase().includes(search));
  }, [items, query]);

  const selectItem = (item: CatalogItem) => {
    setQuery(item.name);
    setSelectedName(item.name);
    setActiveId(null);
    onChange(item.name);
  };

  return (
    <View style={searchStyles.container}>
      <Text style={formStyles.fieldLabel}>{label}</Text>
      <View style={[searchStyles.inputWrap, open && searchStyles.inputWrapActive]}>
        <TextInput
          style={searchStyles.input}
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            setActiveId(id);
            const exact = items.find((item) => item.name.toLowerCase() === text.trim().toLowerCase());
            setSelectedName(exact?.name || '');
            onChange(exact?.name || '');
          }}
          onFocus={() => setActiveId(id)}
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
                setQuery('');
                setSelectedName('');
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
            {results.map((item) => (
            <Pressable key={item.id} style={[searchStyles.item, item.name === selectedName && searchStyles.itemSelected]} onPressIn={() => selectItem(item)}>
              <View style={searchStyles.icon}>
                {item.image && (beanImages[item.image] || grinderImages[item.image] || machineImages[item.image]) ? (
                  <Image
                    source={beanImages[item.image] || grinderImages[item.image] || machineImages[item.image]}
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
            ))}
          </ScrollView> : <View style={searchStyles.noResults}><Text style={searchStyles.noResultsText}>No exact catalog match</Text></View>}
        </View>
      ) : null}
    </View>
  );
}
