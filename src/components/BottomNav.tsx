import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Tab } from '../types';
import { navBarStyles } from '../theme/styles';

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <View style={navBarStyles.container}>
      <Pressable style={navBarStyles.item} onPress={() => onChange('add')}>
        <Text style={[navBarStyles.icon, tab === 'add' && navBarStyles.iconActive]}>+</Text>
        <Text style={[navBarStyles.text, tab === 'add' && navBarStyles.textActive]}>Add Dial</Text>
      </Pressable>
      <Pressable style={navBarStyles.item} onPress={() => onChange('journal')}>
        <Text style={[navBarStyles.icon, tab === 'journal' && navBarStyles.iconActive]}>⌂</Text>
        <Text style={[navBarStyles.text, tab === 'journal' && navBarStyles.textActive]}>Journal</Text>
      </Pressable>
      <Pressable style={navBarStyles.item} onPress={() => onChange('shared')}>
        <Text style={[navBarStyles.icon, tab === 'shared' && navBarStyles.iconActive]}>↗</Text>
        <Text style={[navBarStyles.text, tab === 'shared' && navBarStyles.textActive]}>Shared</Text>
      </Pressable>
      <Pressable style={navBarStyles.item} onPress={() => onChange('Search')}>
        <Text style={[navBarStyles.icon, tab === 'Search' && navBarStyles.iconActive]}>🔎︎</Text>
        <Text style={[navBarStyles.text, tab === 'Search' && navBarStyles.textActive]}>Search</Text>
      </Pressable>
    </View>
  );
}
