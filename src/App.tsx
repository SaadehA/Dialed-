import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, SafeAreaView, Text, View } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { BottomNav } from './components/BottomNav';
import { EntryDetailsModal } from './components/EntryDetailsModal';
import { ProfileModal } from './components/ProfileModal';
import { createCatalogItem, getCatalog, type Catalog, type CatalogItem, type CatalogItemDraft, type CatalogKind } from './lib/catalog';
import { getSupabaseClient, supabase } from './lib/supabase';
import { AddDialInScreen, DialInForm } from './screens/AddDialInScreen';
import { AuthScreen } from './screens/AuthScreen';
import { JournalScreen } from './screens/JournalScreen';
import { SharedDialsScreen } from './screens/SharedDialsScreen';
import { MySharedDialsScreen } from './screens/MySharedDialsScreen';
import {
  createCoffeeEntry,
  deleteCoffeeEntry,
  fetchMyEntries,
  saveSharedEntryToJournal,
  updateCoffeeEntry,
} from './services/coffeeEntries';
import { layoutStyles } from './theme/styles';
import { AuthMode, CoffeeEntry, LocalAccount, Tab } from './types';

const emptyForm: DialInForm = {
  bean: '',
  roast: 'Medium',
  grinder: '',
  machine: '',
  grindSize: '',
  input: '',
  output: '',
  notes: '',
  shared: false,
};

const equipmentPreferencesKey = 'dialed.equipmentPreferences';
const previousSearchFiltersKey = 'dialed.sharedSearchFilters';

export default function App() {
  const [catalog, setCatalog] = useState<Catalog>({
    beans: [],
    grinders: [],
    machines: [],
  });
  const [catalogLoading, setCatalogLoading] = useState(Boolean(supabase));
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [entries, setEntries] = useState<CoffeeEntry[]>([]);
  const [equipmentPreferences, setEquipmentPreferences] = useState({ grinder: '', machine: '' });
  const [equipmentPreferencesLoaded, setEquipmentPreferencesLoaded] = useState(false);
  const [tab, setTab] = useState<Tab>('journal');
  const [form, setForm] = useState<DialInForm>(emptyForm);
  const [selected, setSelected] = useState<CoffeeEntry | null>(null);
  const [activeId, setActiveIdState] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [authReady, setAuthReady] = useState(!supabase);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(
    supabase ? null : 'Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to connect.',
  );
  const [showAccount, setShowAccount] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [savingSharedEntryId, setSavingSharedEntryId] = useState<string | null>(null);
  const [savedSharedEntryIds, setSavedSharedEntryIds] = useState<string[]>([]);
  const userId = user?.id;
  const equipmentPreferencesRef = useRef(equipmentPreferences);
  const setActiveId = (id: string | null, expectedActiveId?: string) =>
    setActiveIdState((current) => expectedActiveId && current !== expectedActiveId ? current : id);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(equipmentPreferencesKey),
      AsyncStorage.getItem(previousSearchFiltersKey),
    ])
      .then(([savedPreferences, previousSearchFilters]) => {
        const preferences = { grinder: '', machine: '' };
        if (savedPreferences) {
          const parsed: unknown = JSON.parse(savedPreferences);
          if (typeof parsed !== 'object' || parsed === null) {
            throw new Error('Saved equipment preferences are invalid.');
          }
          const saved = parsed as Record<string, unknown>;
          preferences.grinder = typeof saved.grinder === 'string' ? saved.grinder : '';
          preferences.machine = typeof saved.machine === 'string' ? saved.machine : '';
        }
        if (previousSearchFilters && (!preferences.grinder || !preferences.machine)) {
          const parsed: unknown = JSON.parse(previousSearchFilters);
          if (typeof parsed !== 'object' || parsed === null) {
            throw new Error('Saved search filters are invalid.');
          }
          const saved = parsed as Record<string, unknown>;
          preferences.grinder ||= typeof saved.grinder === 'string' ? saved.grinder : '';
          preferences.machine ||= typeof saved.machine === 'string' ? saved.machine : '';
        }

        const loadedPreferences = {
          grinder: equipmentPreferencesRef.current.grinder || preferences.grinder,
          machine: equipmentPreferencesRef.current.machine || preferences.machine,
        };
        if (active) {
          equipmentPreferencesRef.current = loadedPreferences;
          setEquipmentPreferences(loadedPreferences);
          setForm((current) => ({
            ...current,
            grinder: current.grinder || loadedPreferences.grinder,
            machine: current.machine || loadedPreferences.machine,
          }));
        }
        if (active && !savedPreferences && (preferences.grinder || preferences.machine)) {
          void AsyncStorage.setItem(equipmentPreferencesKey, JSON.stringify(loadedPreferences))
            .catch((error: unknown) => {
              Alert.alert(
                'Unable to save equipment preferences',
                error instanceof Error ? error.message : 'Your equipment preferences could not be saved.',
              );
            });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          Alert.alert(
            'Unable to restore equipment preferences',
            error instanceof Error ? error.message : 'Your equipment preferences could not be restored.',
          );
        }
      })
      .finally(() => {
        if (active) setEquipmentPreferencesLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!supabase || !authReady || !userId) return;

    let active = true;
    getCatalog()
      .then((loadedCatalog) => {
        if (active) {
          setCatalog(loadedCatalog);
          const emptyCatalogs = [
            loadedCatalog.beans.length === 0 ? 'Beans' : null,
            loadedCatalog.grinders.length === 0 ? 'Grinders' : null,
            loadedCatalog.machines.length === 0 ? 'Machines' : null,
          ].filter((table): table is string => table !== null);
          setCatalogError(
            emptyCatalogs.length > 0
              ? `No rows were returned from ${emptyCatalogs.join(', ')}. Check the table's SELECT policy and Data API access.`
              : null,
          );
        }
      })
      .catch((error: unknown) => {
        if (active) {
          const message = error instanceof Error
            ? error.message
            : 'The catalog could not be loaded from Supabase.';
          setCatalogError(message);
          Alert.alert(
            'Unable to load catalog',
            message,
          );
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, userId]);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active) setUser(data.session?.user ?? null);
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthNotice(error instanceof Error ? error.message : 'Unable to restore your Supabase session.');
        }
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setEntries([]);
      return;
    }

    let active = true;
    setEntriesLoading(true);

    fetchMyEntries(userId)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch((error: unknown) => {
        if (active) {
          Alert.alert(
            'Unable to load your journal',
            error instanceof Error ? error.message : 'Your entries could not be loaded from Supabase.',
          );
        }
      })
      .finally(() => {
        if (active) setEntriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const update = (key: keyof DialInForm, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const rememberEquipment = (field: 'grinder' | 'machine', value: string) => {
    if (!value) return;
    const nextPreferences = { ...equipmentPreferencesRef.current, [field]: value };
    equipmentPreferencesRef.current = nextPreferences;
    setEquipmentPreferences(nextPreferences);
    void AsyncStorage.setItem(equipmentPreferencesKey, JSON.stringify(nextPreferences))
      .catch((error: unknown) => {
        Alert.alert(
          'Unable to save equipment preferences',
          error instanceof Error ? error.message : 'Your equipment preferences could not be saved.',
        );
      });
  };

  const rememberSearchEquipment = (field: 'grinder' | 'machine', value: string) => {
    rememberEquipment(field, value);
    setForm((current) => ({ ...current, [field]: value }));
  };

  const addCatalogItem = async (kind: CatalogKind, draft: CatalogItemDraft): Promise<CatalogItem> => {
    if (!userId) throw new Error('Sign in before adding to the catalog.');
    const name = draft.name.trim();
    if (catalog[kind].some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`A ${kind === 'beans' ? 'bean' : kind === 'grinders' ? 'grinder' : 'machine'} with that name is already in the catalog.`);
    }

    const created = await createCatalogItem(kind, draft, userId);
    setCatalog((current) => ({
      ...current,
      [kind]: [...current[kind], created].sort((left, right) => left.name.localeCompare(right.name)),
    }));
    return created;
  };

  const getNewEntryForm = (): DialInForm => ({
    ...emptyForm,
    grinder: equipmentPreferencesRef.current.grinder,
    machine: equipmentPreferencesRef.current.machine,
  });

  const account: LocalAccount | null = user
    ? {
        name:
          typeof user.user_metadata.name === 'string' && user.user_metadata.name.trim()
            ? user.user_metadata.name.trim()
            : user.email?.split('@')[0] || 'Coffee brewer',
        email: user.email || '',
      }
    : null;

  const saveEntry = async () => {
    if (!userId) {
      return Alert.alert('Sign in required', 'Sign in before saving a dial-in.');
    }
    if (!form.bean.trim()) return Alert.alert('Select a bean', 'Choose an exact match from the coffee bean catalog.');
    if (!form.grinder.trim()) return Alert.alert('Select a grinder', 'Choose an exact match from the grinder catalog.');
    if (!form.machine.trim()) return Alert.alert('Select a machine', 'Choose an exact match from the machine catalog.');
    if (!form.input.trim() || !form.output.trim()) return Alert.alert('Missing details', 'Enter both input and output weight.');

    const inputWeight = Number(form.input);
    const outputWeight = Number(form.output);
    if (!Number.isFinite(inputWeight) || inputWeight <= 0 || !Number.isFinite(outputWeight) || outputWeight <= 0) {
      return Alert.alert('Check brew weights', 'Enter positive numbers for both input and output weight.');
    }

    try {
      if (editingEntryId) {
        const existing = entries.find((entry) => entry.id === editingEntryId);
        if (!existing || existing.userId !== userId) {
          setEditingEntryId(null);
          return Alert.alert('Not allowed', 'Only the author can edit this dial-in.');
        }

        const updated = await updateCoffeeEntry(editingEntryId, form);
        setEntries((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
      } else {
        const created = await createCoffeeEntry(form, userId);
        setEntries((current) => [created, ...current]);
      }

      setForm(getNewEntryForm());
      setEditingEntryId(null);
      setTab('journal');
    } catch (error) {
      Alert.alert(
        'Unable to save dial-in',
        error instanceof Error ? error.message : 'Your entry could not be saved to Supabase.',
      );
    }
  };

  const deleteEntry = async (entry: CoffeeEntry) => {
    if (entry.userId !== userId) {
      return Alert.alert('Not allowed', 'Only the author can delete this dial-in.');
    }

    try {
      await deleteCoffeeEntry(entry.id);
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      setSelected(null);
    } catch (error) {
      Alert.alert(
        'Unable to delete dial-in',
        error instanceof Error ? error.message : 'Your entry could not be deleted.',
      );
    }
  };

  const saveSharedEntry = async (entry: CoffeeEntry) => {
    if (!userId) {
      return Alert.alert('Sign in required', 'Sign in before saving a dial-in.');
    }
    if (!entry.shared || entry.userId === userId) {
      return Alert.alert('Not available', 'Only shared dials from other brewers can be saved.');
    }
    if (savedSharedEntryIds.includes(entry.id)) return;

    setSavingSharedEntryId(entry.id);
    try {
      const savedEntry = await saveSharedEntryToJournal(entry, userId);
      setEntries((current) => [savedEntry, ...current]);
      setSavedSharedEntryIds((current) => [...current, entry.id]);
    } catch (error) {
      Alert.alert(
        'Unable to save to journal',
        error instanceof Error ? error.message : 'The shared dial could not be saved to your journal.',
      );
    } finally {
      setSavingSharedEntryId(null);
    }
  };

  const editEntry = (entry: CoffeeEntry) => {
    if (entry.userId !== userId) {
      return Alert.alert('Not allowed', 'Only the author can edit this dial-in.');
    }

    setForm({
      bean: entry.bean,
      roast: entry.roast,
      grinder: entry.grinder,
      machine: entry.machine,
      grindSize: entry.grindSize,
      input: entry.input,
      output: entry.output,
      notes: entry.notes,
      shared: !!entry.shared,
    });
    setEditingEntryId(entry.id);
    setSelected(null);
    setTab('add');
  };

  const signUp = async () => {
    const name = authName.trim();
    const email = authEmail.trim().toLowerCase();
    if (!name) return Alert.alert('Add your name', 'Enter a name for your account.');
    if (!email.includes('@')) return Alert.alert('Check your email', 'Enter a valid email address.');
    if (authPassword.length < 6) return Alert.alert('Create a password', 'Use at least 6 characters.');

    setAuthLoading(true);
    setAuthNotice(null);
    try {
      const { data, error } = await getSupabaseClient().auth.signUp({
        email,
        password: authPassword,
        options: { data: { name } },
      });
      if (error) throw error;
      setAuthName(name);
      if (!data.session) setAuthNotice('Check your email to confirm your account, then sign in.');
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : 'Unable to create your account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const signIn = async () => {
    const email = authEmail.trim().toLowerCase();
    setAuthLoading(true);
    setAuthNotice(null);
    try {
      const { error } = await getSupabaseClient().auth.signInWithPassword({ email, password: authPassword });
      if (error) throw error;
    } catch (error) {
      setAuthNotice(error instanceof Error ? error.message : 'Unable to sign in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      setShowAccount(false);
      setSelected(null);
      setForm(getNewEntryForm());
      setEditingEntryId(null);
      setEntries([]);
      setSavedSharedEntryIds([]);
      setTab('journal');
      if (error) Alert.alert('Signed out on this device', error.message);
    } catch (error) {
      Alert.alert('Unable to sign out', error instanceof Error ? error.message : 'Your session could not be closed.');
    }
  };

  let content;
  if (!user) {
    content = authReady ? (
      <AuthScreen
        mode={authMode}
        name={authName}
        email={authEmail}
        password={authPassword}
        setName={setAuthName}
        setEmail={setAuthEmail}
        setPassword={setAuthPassword}
        loading={authLoading}
        message={authNotice}
        onSubmit={authMode === 'signin' ? signIn : signUp}
        onSwitch={() => {
          setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
          setAuthPassword('');
          setAuthNotice(null);
        }}
      />
    ) : null;
  } else if (tab === 'add' && !equipmentPreferencesLoaded) {
    content = <View style={layoutStyles.emptyState}><Text style={layoutStyles.emptyText}>Loading equipment preferences…</Text></View>;
  } else if (tab === 'add') {
    content = (
      <AddDialInScreen
        catalog={catalog}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        form={form}
        update={update}
        onEquipmentSelected={rememberEquipment}
        onCreateCatalogItem={addCatalogItem}
        activeId={activeId}
        setActiveId={setActiveId}
        isEditing={!!editingEntryId}
        onClose={() => {
          setActiveId(null);
          setEditingEntryId(null);
          setForm(getNewEntryForm());
          setTab('journal');
        }}
        onSave={() => {
          setActiveId(null);
          return saveEntry();
        }}
      />
    );
  } else if (tab === 'shared') {
    content = <MySharedDialsScreen catalog={catalog} entries={entries} userId={user.id} loading={entriesLoading} onOpenEntry={setSelected} />;
  } else if (tab === 'Search') {
    content = <SharedDialsScreen catalog={catalog} catalogLoading={catalogLoading} catalogError={catalogError} equipmentPreferences={equipmentPreferences} equipmentPreferencesLoaded={equipmentPreferencesLoaded} userId={user.id} onOpenEntry={setSelected} onAdd={() => setTab('add')} onEquipmentSelected={rememberSearchEquipment} onCreateCatalogItem={addCatalogItem} />;
  } else {
    content = (
      <JournalScreen
        catalog={catalog}
        entries={entries}
        account={account}
        onAdd={() => setTab('add')}
        onOpenEntry={setSelected}
        onOpenProfile={() => setShowAccount(true)}
      />
    );
  }

  return (
    <SafeAreaView style={layoutStyles.safe}>
      <StatusBar style="dark" />
      {content}
      {tab !== 'add' && user && <BottomNav tab={tab} onChange={setTab} />}
      <EntryDetailsModal
        catalog={catalog}
        entry={selected}
        currentUserId={userId}
        currentUserEmail={account?.email}
        isSaving={selected ? savingSharedEntryId === selected.id : false}
        isSaved={selected ? savedSharedEntryIds.includes(selected.id) : false}
        onClose={() => setSelected(null)}
        onDelete={deleteEntry}
        onEdit={editEntry}
        onSave={saveSharedEntry}
      />
      <ProfileModal visible={showAccount} account={account} onClose={() => setShowAccount(false)} onSignOut={signOut} />
    </SafeAreaView>
  );
}