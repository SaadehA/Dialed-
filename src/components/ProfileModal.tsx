import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { LocalAccount } from '../types';
import { accountStyles, modalStyles } from '../theme/styles';

export function ProfileModal({ visible, account, onClose, onSignOut }: { visible: boolean; account: LocalAccount | null; onClose: () => void; onSignOut: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.backdrop}><View style={modalStyles.sheet}>
        <View style={modalStyles.handle} />
        <View style={modalStyles.titleRow}><View><Text style={modalStyles.eyebrow}>YOUR ACCOUNT</Text><Text style={modalStyles.title}>Profile</Text></View><Pressable onPress={onClose}><Text style={modalStyles.close}>×</Text></Pressable></View>
        <View style={accountStyles.card}>
          <Text style={accountStyles.label}>NAME</Text><Text style={accountStyles.value}>{account?.name || '—'}</Text>
          <Text style={accountStyles.label}>EMAIL</Text><Text style={accountStyles.value}>{account?.email || '—'}</Text>
        </View>
        <Pressable style={accountStyles.signOutButton} onPress={onSignOut}><Text style={accountStyles.signOutText}>Sign out</Text></Pressable>
      </View></View>
    </Modal>
  );
}
