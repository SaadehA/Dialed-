import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { Catalog, CatalogItem, CatalogItemDraft, CatalogKind } from '../lib/catalog';
import { SearchSelect } from '../components/SearchSelect';
import { formStyles, headerStyles, layoutStyles, shareStyles } from '../theme/styles';

export type DialInForm = { bean: string; roast: string; grinder: string; machine: string; grindSize: string; input: string; output: string; notes: string; shared: boolean };

export function AddDialInScreen({ catalog, catalogLoading, catalogError, form, update, activeId, setActiveId, isEditing, onEquipmentSelected, onCreateCatalogItem, onClose, onSave }: {
  catalog: Catalog;
  catalogLoading: boolean;
  catalogError: string | null;
  form: DialInForm;
  update: (key: keyof DialInForm, value: string | boolean) => void;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  isEditing: boolean;
  onEquipmentSelected: (field: 'grinder' | 'machine', value: string) => void;
  onCreateCatalogItem: (kind: CatalogKind, draft: CatalogItemDraft) => Promise<CatalogItem>;
  onClose: () => void;
  onSave: () => void | Promise<void>;
}) {
  return (
    <ScrollView contentContainerStyle={layoutStyles.scroll} keyboardShouldPersistTaps="handled">
      <View style={headerStyles.container}><View><Text style={headerStyles.eyebrow}>{isEditing ? 'EDIT ENTRY' : 'NEW ENTRY'}</Text><Text style={headerStyles.title}>{isEditing ? 'Update dial-in' : 'Log a dial-in'}</Text></View><Pressable style={headerStyles.closeButton} onPress={onClose}><Text style={headerStyles.closeText}>×</Text></Pressable></View>
      <SearchSelect label="BEAN" placeholder="Search coffee beans" value={form.bean} items={catalog.beans} loading={catalogLoading} error={catalogError} onChange={(value) => update('bean', value)} activeId={activeId} setActiveId={setActiveId} id="bean" kind="beans" onCreateItem={onCreateCatalogItem} />
      <Text style={formStyles.fieldLabel}>ROAST LEVEL</Text>
      <View style={formStyles.segmentRow}>{['Light', 'Medium', 'Dark'].map((level) => (
        <Pressable key={level} style={[formStyles.segment, form.roast === level && formStyles.segmentActive]} onPress={() => { setActiveId(null); update('roast', level); }}><Text style={[formStyles.segmentText, form.roast === level && formStyles.segmentTextActive]}>{level}</Text></Pressable>
      ))}</View>
      <View style={formStyles.fieldGrid}>
        <View style={formStyles.fieldHalf}><SearchSelect label="GRINDER" placeholder="Search grinders" value={form.grinder} items={catalog.grinders} loading={catalogLoading} error={catalogError} onChange={(value) => update('grinder', value)} onSelect={(value) => onEquipmentSelected('grinder', value)} activeId={activeId} setActiveId={setActiveId} id="grinder" kind="grinders" onCreateItem={onCreateCatalogItem} /></View>
        <View style={formStyles.fieldHalf}><Text style={formStyles.fieldLabel}>GRIND SIZE</Text><TextInput style={formStyles.input} value={form.grindSize} onChangeText={(value) => update('grindSize', value)} onFocus={() => setActiveId(null)} placeholder="27 clicks" placeholderTextColor="#B3A89F" /></View>
      </View>
      <SearchSelect label="MACHINE" placeholder="Search machines" value={form.machine} items={catalog.machines} loading={catalogLoading} error={catalogError} onChange={(value) => update('machine', value)} onSelect={(value) => onEquipmentSelected('machine', value)} activeId={activeId} setActiveId={setActiveId} id="machine" kind="machines" onCreateItem={onCreateCatalogItem} />
      <View style={formStyles.fieldGrid}>
        <View style={formStyles.fieldHalf}><Text style={formStyles.fieldLabel}>INPUT</Text><View style={formStyles.unitInput}><TextInput style={formStyles.unitText} keyboardType="decimal-pad" value={form.input} onChangeText={(value) => update('input', value)} onFocus={() => setActiveId(null)} placeholder="18" placeholderTextColor="#B3A89F" /><Text style={formStyles.unit}>g</Text></View></View>
        <View style={formStyles.fieldHalf}><Text style={formStyles.fieldLabel}>OUTPUT</Text><View style={formStyles.unitInput}><TextInput style={formStyles.unitText} keyboardType="decimal-pad" value={form.output} onChangeText={(value) => update('output', value)} onFocus={() => setActiveId(null)} placeholder="40" placeholderTextColor="#B3A89F" /><Text style={formStyles.unit}>g</Text></View></View>
      </View>
      {form.input && form.output && Number(form.input) > 0 ? <View style={formStyles.ratioPreview}><Text style={formStyles.ratioPreviewLabel}>BREW RATIO</Text><Text style={formStyles.ratioPreviewValue}>1:{(Number(form.output) / Number(form.input)).toFixed(1)}</Text></View> : null}
      <Text style={formStyles.fieldLabel}>TASTING NOTES</Text>
      <TextInput style={[formStyles.input, formStyles.notes]} multiline value={form.notes} onChangeText={(value) => update('notes', value)} onFocus={() => setActiveId(null)} placeholder="Chocolate, stone fruit, balanced…" placeholderTextColor="#B3A89F" />
      <Pressable style={[shareStyles.toggle, form.shared && shareStyles.toggleActive]} onPress={() => { setActiveId(null); update('shared', !form.shared); }}>
        <View style={[shareStyles.checkbox, form.shared && shareStyles.checkboxActive]}>{form.shared ? <Text style={shareStyles.checkboxText}>✓</Text> : null}</View>
        <View style={shareStyles.textWrap}><Text style={shareStyles.title}>Post to Shared Dials</Text><Text style={shareStyles.detail}>Make this dial searchable by the community</Text></View>
      </Pressable>
      <Pressable style={formStyles.saveButton} onPress={() => { void onSave(); }}><Text style={formStyles.saveButtonText}>Save dial-in</Text></Pressable>
    </ScrollView>
  );
}
