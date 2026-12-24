import React from 'react';
import { Alert, Image, Modal, Pressable, Text, View } from 'react-native';
import type { Catalog } from '../lib/catalog';
import { CoffeeEntry } from '../types';
import { ratio } from '../utils/coffee';
import { detailStyles, modalStyles } from '../theme/styles';
import { getCatalogImageSource } from '../utils/catalogImage';

export function EntryDetailsModal({ catalog, entry, currentUserId, currentUserEmail, isSaving, isSaved, onClose, onDelete, onEdit, onSave }: { catalog: Catalog; entry: CoffeeEntry | null; currentUserId?: string; currentUserEmail?: string; isSaving: boolean; isSaved: boolean; onClose: () => void; onDelete: (entry: CoffeeEntry) => void | Promise<void>; onEdit: (entry: CoffeeEntry) => void; onSave: (entry: CoffeeEntry) => void | Promise<void> }) {
  const catalogItem = entry ? catalog.beans.find((item) => item.name === entry.bean) : undefined;
  const beanImage = getCatalogImageSource(catalogItem?.image);
  const isAuthor = !!entry && (
    (!!entry.userId && entry.userId === currentUserId)
    || (!!entry.authorEmail && entry.authorEmail === currentUserEmail)
  );
  return (
    <Modal visible={!!entry} transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.backdrop}><View style={modalStyles.sheet}>
        {entry && <>
          <View style={modalStyles.handle} />
          <View style={modalStyles.titleRow}>
            {beanImage ? <Image source={beanImage} style={modalStyles.beanImage} resizeMode="cover" accessibilityLabel={entry.bean} /> : null}
            <View style={modalStyles.titleTextWrap}><Text style={modalStyles.eyebrow}>DIAL-IN DETAILS</Text><Text style={modalStyles.title}>{entry.bean}</Text></View>
            <Pressable onPress={onClose}><Text style={modalStyles.close}>×</Text></Pressable>
          </View>
          <View style={detailStyles.grid}>
            <View style={detailStyles.box}><Text style={detailStyles.label}>GRIND</Text><Text style={detailStyles.value}>{entry.grindSize || '—'}</Text></View>
            <View style={detailStyles.box}><Text style={detailStyles.label}>RATIO</Text><Text style={detailStyles.value}>{ratio(entry)}</Text></View>
            <View style={detailStyles.box}><Text style={detailStyles.label}>INPUT</Text><Text style={detailStyles.value}>{entry.input}g</Text></View>
            <View style={detailStyles.box}><Text style={detailStyles.label}>OUTPUT</Text><Text style={detailStyles.value}>{entry.output}g</Text></View>
          </View>
          <Text style={detailStyles.label}>EQUIPMENT</Text><Text style={detailStyles.body}>{entry.grinder || 'No grinder'} · {entry.machine || 'No machine'}</Text>
          {entry.notes ? <><Text style={detailStyles.label}>NOTES</Text><Text style={detailStyles.body}>{entry.notes}</Text></> : null}
          {entry.shared && entry.authorName ? <><Text style={detailStyles.label}>SHARED BY</Text><Text style={detailStyles.body}>{entry.authorName}</Text></> : null}
          {entry.shared && !isAuthor ? (
            <Pressable
              style={detailStyles.editButton}
              disabled={isSaving || isSaved}
              onPress={() => { void onSave(entry); }}
            >
              <Text style={detailStyles.editText}>
                {isSaved ? 'Saved to journal' : isSaving ? 'Saving…' : 'Save to journal'}
              </Text>
            </Pressable>
          ) : null}
          {isAuthor ? <>
            <Pressable style={detailStyles.editButton} onPress={() => onEdit(entry)}><Text style={detailStyles.editText}>Edit dial-in</Text></Pressable>
            <Pressable style={detailStyles.deleteButton} onPress={() => {
              Alert.alert('Delete dial-in?', 'This entry will be permanently removed.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => { void onDelete(entry); } },
              ]);
            }}><Text style={detailStyles.deleteText}>Delete dial-in</Text></Pressable>
          </> : null}
        </>}
      </View></View>
    </Modal>
  );
}
