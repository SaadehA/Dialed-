import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { CatalogItem, CatalogItemDraft } from '../lib/catalog';
import type { ImagePickerAsset } from 'expo-image-picker';
import { formStyles, modalStyles, shareStyles } from '../theme/styles';

const maxImageBytes = 5 * 1024 * 1024;

export function AddCatalogItemModal({ visible, kind, initialName, onClose, onCreate, onCreated }: {
  visible: boolean;
  kind: 'beans' | 'grinders' | 'machines';
  initialName: string;
  onClose: () => void;
  onCreate: (draft: CatalogItemDraft) => Promise<CatalogItem>;
  onCreated: (item: CatalogItem) => void;
}) {
  const label = kind === 'beans' ? 'bean' : kind === 'grinders' ? 'grinder' : 'machine';
  const [name, setName] = useState(initialName);
  const [detail, setDetail] = useState('');
  const [image, setImage] = useState<ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseImage = async () => {
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.75,
      });
      if (result.canceled) return;

      const selectedImage = result.assets[0];
      if (!selectedImage) return;
      const encodedSize = selectedImage.base64 ? selectedImage.base64.length * 0.75 : 0;
      if ((selectedImage.fileSize && selectedImage.fileSize > maxImageBytes) || encodedSize > maxImageBytes) {
        setError('Choose an image smaller than 5 MB.');
        return;
      }
      if (!selectedImage.base64) {
        setError('The selected image could not be read. Choose another image.');
        return;
      }
      setImage(selectedImage);
    } catch (pickerError) {
      setError(pickerError instanceof Error ? pickerError.message : 'Unable to select an image.');
    }
  };

  const submit = async () => {
    if (!name.trim()) {
      setError(`Enter a name for this ${label}.`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const created = await onCreate({ name: name.trim(), detail, image });
      onCreated(created);
      onClose();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : `Unable to add this ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (!saving) onClose(); }}>
      <View style={modalStyles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Close catalog item form"
          onPress={() => { if (!saving) onClose(); }}
        />
        <ScrollView
          style={createStyles.sheet}
          contentContainerStyle={createStyles.sheetContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={modalStyles.handle} />
          <View style={modalStyles.titleRow}>
            <View style={modalStyles.titleTextWrap}>
              <Text style={modalStyles.eyebrow}>CATALOG</Text>
              <Text style={modalStyles.title}>Add a {label}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              disabled={saving}
              onPress={onClose}
            >
              <Text style={modalStyles.close}>×</Text>
            </Pressable>
          </View>

          <Text style={formStyles.fieldLabel}>NAME</Text>
          <TextInput
            style={formStyles.input}
            value={name}
            onChangeText={setName}
            placeholder={`${label[0].toUpperCase()}${label.slice(1)} name`}
            placeholderTextColor="#AAA298"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={120}
            editable={!saving}
          />

          <Text style={formStyles.fieldLabel}>DESCRIPTION (OPTIONAL)</Text>
          <TextInput
            style={[formStyles.input, formStyles.notes]}
            value={detail}
            onChangeText={setDetail}
            placeholder="Add a description"
            placeholderTextColor="#AAA298"
            multiline
            maxLength={500}
            editable={!saving}
          />

          <Text style={formStyles.fieldLabel}>IMAGE (OPTIONAL)</Text>
          <Pressable style={formStyles.segment} onPress={() => { void chooseImage(); }} disabled={saving}>
            <Text style={formStyles.segmentText}>{image ? 'Choose a different image' : 'Choose an image'}</Text>
          </Pressable>
          {image ? (
            <View style={createStyles.imagePreviewWrap}>
              <Image source={{ uri: image.uri }} style={createStyles.imagePreview} resizeMode="cover" />
              <Pressable
                style={createStyles.removeImage}
                onPress={() => setImage(null)}
                disabled={saving}
              >
                <Text style={createStyles.removeImageText}>Remove image</Text>
              </Pressable>
            </View>
          ) : null}

          {error ? <Text style={shareStyles.error}>{error}</Text> : null}
          <Pressable
            style={[formStyles.saveButton, saving && createStyles.disabled]}
            onPress={() => { void submit(); }}
            disabled={saving}
          >
            <Text style={formStyles.saveButtonText}>{saving ? 'Adding…' : `Add ${label}`}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const createStyles = StyleSheet.create({
  sheet: {
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: '#E4E4E7',
  },
  sheetContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36 },
  imagePreviewWrap: { alignItems: 'center', marginTop: 12 },
  imagePreview: { width: '100%', height: 160, borderRadius: 12, backgroundColor: '#F4F4F5' },
  removeImage: { paddingVertical: 10 },
  removeImageText: { color: '#52525B', fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
