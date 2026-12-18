import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { AuthMode } from '../types';
import { authStyles, formStyles, headerStyles } from '../theme/styles';

export function AuthScreen({ mode, name, email, password, setName, setEmail, setPassword, loading, message, onSubmit, onSwitch }: {
  mode: AuthMode;
  name: string;
  email: string;
  password: string;
  setName: (value: string) => void;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  loading: boolean;
  message: string | null;
  onSubmit: () => Promise<void>;
  onSwitch: () => void;
}) {
  return (
    <ScrollView contentContainerStyle={authStyles.scroll} keyboardShouldPersistTaps="handled">
      <View style={authStyles.brand}><View style={authStyles.brandMark}><View style={authStyles.brandBean} /></View><Text style={authStyles.brandName}>DIALED</Text></View>
      <View style={headerStyles.container}><View><Text style={headerStyles.eyebrow}>{mode === 'signin' ? 'WELCOME BACK' : 'YOUR COFFEE JOURNEY'}</Text><Text style={headerStyles.title}>{mode === 'signin' ? 'Sign in' : 'Create account'}</Text></View></View>
      <View style={authStyles.form}>
        {mode === 'signup' && <><Text style={formStyles.fieldLabel}>NAME</Text><TextInput style={formStyles.input} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#B3A89F" /></>}
        <Text style={formStyles.fieldLabel}>EMAIL</Text>
        <TextInput style={formStyles.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#B3A89F" autoCapitalize="none" keyboardType="email-address" />
        <Text style={formStyles.fieldLabel}>PASSWORD</Text>
        <TextInput style={formStyles.input} value={password} onChangeText={setPassword} placeholder="••••••••" placeholderTextColor="#B3A89F" secureTextEntry autoCapitalize="none" />
        {message ? <Text style={authStyles.message}>{message}</Text> : null}
        <Pressable style={[formStyles.saveButton, loading && authStyles.disabledButton]} disabled={loading} onPress={() => void onSubmit()}><Text style={formStyles.saveButtonText}>{loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}</Text></Pressable>
        <Pressable onPress={onSwitch}><Text style={authStyles.switchText}>{mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}</Text></Pressable>
      </View>
    </ScrollView>
  );
}
