import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getCatalog, type Catalog, type CatalogItem } from './src/lib/catalog';

const STORAGE_KEY = '@dialed_entries';
const ACCOUNT_KEY = '@dialed_account';
const SESSION_KEY = '@dialed_session';

type CoffeeEntry = {
  id: string;
  bean: string;
  roast: string;
  grinder: string;
  machine: string;
  grindSize: string;
  input: string;
  output: string;
  notes: string;
  date: string;
};

type LocalAccount = {
  name: string;
  email: string;
  password: string;
};

const seedEntries: CoffeeEntry[] = [
  {
    id: '1', bean: 'Ethiopia Konga', roast: 'Light', grinder: 'Comandante C40',
    machine: 'E61 Espresso', grindSize: '27 clicks', input: '18', output: '40',
    notes: 'Blueberry, bergamot, syrupy', date: '2026-12-03',
  },
  {
    id: '2', bean: 'Colombia El Vergel', roast: 'Medium', grinder: 'Fellow Ode 2',
    machine: 'V60', grindSize: '3.5', input: '20', output: '320',
    notes: 'Cacao nib, cherry, balanced', date: '2026-12-02',
  },
  {
    id: '3', bean: 'Brazil Fazenda', roast: 'Medium', grinder: 'Comandante C40',
    machine: 'E61 Espresso', grindSize: '24 clicks', input: '18', output: '36',
    notes: 'Chocolate, hazelnut, sweet', date: '2026-11-30',
  },
];

const emptyForm = {
  bean: '', roast: 'Medium', grinder: '', machine: '', grindSize: '',
  input: '', output: '', notes: '',
};

function ratio(entry: CoffeeEntry) {
  const input = Number(entry.input);
  const output = Number(entry.output);
  if (!input || !output) return '—';
  return `1:${(output / input).toFixed(1)}`;
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function SearchSelect({
  label,
  placeholder,
  value,
  items,
  onChange,
  activeId,
  setActiveId,
  id,
}: {
  label: string;
  placeholder: string;
  value: string;
  items: CatalogItem[];
  onChange: (value: string) => void;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  id: string;
}) {
  const [query, setQuery] = useState(value);
  const [selectedName, setSelectedName] = useState(value);
  const open = activeId === id;

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return items.slice(0, 8);
    return items
      .filter((item) => `${item.name} ${item.detail || ''}`.toLowerCase().includes(search))
      .slice(0, 8);
  }, [items, query]);

  const selectItem = (item: CatalogItem) => {
    setQuery(item.name);
    setSelectedName(item.name);
    setActiveId(null);
    onChange(item.name);
  };

  return (
    <View style={styles.searchSelect}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.searchInputWrap, open && styles.searchInputWrapActive]}>
        <TextInput
          style={styles.searchInput}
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
        {selectedName ? <View style={styles.checkMark}><Text style={styles.checkMarkText}>✓</Text></View> : null}
      </View>
      {open ? (
        <View style={styles.resultsCard}>
          {results.length ? results.map((item) => (
            <Pressable
              key={item.id}
              style={[styles.resultItem, item.name === selectedName && styles.resultItemSelected]}
              onPress={() => selectItem(item)}
            >
              <View style={styles.resultIcon}><Text style={styles.resultIconText}>{item.name.slice(0, 1)}</Text></View>
              <View style={styles.resultTextWrap}>
                <Text style={styles.resultName}>{item.name}</Text>
                {item.detail ? <Text style={styles.resultDetail}>{item.detail}</Text> : null}
              </View>
              <Text style={styles.resultArrow}>›</Text>
            </Pressable>
          )) : (
            <View style={styles.noResults}><Text style={styles.noResultsText}>No exact catalog match</Text></View>
          )}
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  const [catalog, setCatalog] = useState<Catalog>({
    beans: [],
    grinders: [],
    machines: [],
  });
  const [entries, setEntries] = useState<CoffeeEntry[]>([]);
  const [tab, setTab] = useState<'journal' | 'add' | 'beans'>('journal');
  const [form, setForm] = useState(emptyForm);
  const [selected, setSelected] = useState<CoffeeEntry | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [account, setAccount] = useState<LocalAccount | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    let active = true;
    getCatalog()
      .then((loadedCatalog) => {
        if (active) setCatalog(loadedCatalog);
      })
      .catch((error: unknown) => {
        if (active) {
          Alert.alert(
            'Unable to load catalog',
            error instanceof Error ? error.message : 'The catalog could not be loaded from Supabase.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        setEntries(saved ? JSON.parse(saved) : seedEntries);
      } catch {
        setEntries(seedEntries);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries)).catch(() => {});
  }, [entries, loaded]);

  useEffect(() => {
    (async () => {
      try {
        const [savedAccount, savedSession] = await Promise.all([
          AsyncStorage.getItem(ACCOUNT_KEY),
          AsyncStorage.getItem(SESSION_KEY),
        ]);
        if (savedAccount) {
          const parsed = JSON.parse(savedAccount) as LocalAccount;
          setAccount(parsed);
          setAuthName(parsed.name);
          setAuthEmail(parsed.email);
          setAuthMode('signin');
          setSignedIn(savedSession === parsed.email);
        }
      } catch {
        setAccount(null);
        setSignedIn(false);
      } finally {
        setAuthReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (account) AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)).catch(() => {});
  }, [account]);

  const beans = useMemo(() => {
    const map = new Map<string, CoffeeEntry[]>();
    entries.forEach((entry) => map.set(entry.bean, [...(map.get(entry.bean) || []), entry]));
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [entries]);

  const update = (key: keyof typeof emptyForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const saveEntry = () => {
    if (!form.bean.trim()) return Alert.alert('Select a bean', 'Choose an exact match from the coffee bean catalog.');
    if (!form.grinder.trim()) return Alert.alert('Select a grinder', 'Choose an exact match from the grinder catalog.');
    if (!form.machine.trim()) return Alert.alert('Select a machine', 'Choose an exact match from the machine catalog.');
    if (!form.input.trim() || !form.output.trim()) return Alert.alert('Missing details', 'Enter both input and output weight.');
    const entry: CoffeeEntry = {
      ...form,
      id: Date.now().toString(),
      bean: form.bean.trim(),
      date: new Date().toISOString().slice(0, 10),
    };
    setEntries((current) => [entry, ...current]);
    setForm(emptyForm);
    setTab('journal');
  };

  const deleteEntry = (entry: CoffeeEntry) => {
    Alert.alert('Delete dial-in?', 'This entry will be permanently removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        setEntries((current) => current.filter((item) => item.id !== entry.id));
        setSelected(null);
      } },
    ]);
  };

  const averageRatio = useMemo(() => {
    const ratios = entries.map((entry) => {
      const input = Number(entry.input);
      const output = Number(entry.output);
      return input && output ? output / input : 0;
    }).filter(Boolean);
    return ratios.length ? `1:${(ratios.reduce((a, b) => a + b, 0) / ratios.length).toFixed(1)}` : '—';
  }, [entries]);

  const signUp = () => {
    const name = authName.trim();
    const email = authEmail.trim().toLowerCase();
    if (!name) return Alert.alert('Add your name', 'Enter a name for your account.');
    if (!email.includes('@')) return Alert.alert('Check your email', 'Enter a valid email address.');
    if (authPassword.length < 6) return Alert.alert('Create a password', 'Use at least 6 characters.');

    const nextAccount = { name, email, password: authPassword };
    setAccount(nextAccount);
    setSignedIn(true);
    AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(nextAccount)).catch(() => {});
    AsyncStorage.setItem(SESSION_KEY, email).catch(() => {});
  };

  const signIn = () => {
    const email = authEmail.trim().toLowerCase();
    if (!account) {
      setAuthMode('signup');
      return;
    }
    if (email !== account.email || authPassword !== account.password) {
      return Alert.alert('Couldn’t sign in', 'Check your email and password.');
    }
    setSignedIn(true);
    AsyncStorage.setItem(SESSION_KEY, account.email).catch(() => {});
  };

  const signOut = () => {
    setSignedIn(false);
    setShowAccount(false);
    setAuthPassword('');
    setAuthMode('signin');
    AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
  };

  const journalView = (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR COFFEE JOURNAL</Text>
          <Text style={styles.title}>Good coffee, {account?.name?.split(' ')[0] || 'brewer'}.</Text>
        </View>
        <Pressable style={styles.avatar} onPress={() => setShowAccount(true)}><Text style={styles.avatarText}>{account?.name?.slice(0, 1).toUpperCase() || 'D'}</Text></Pressable>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryLabel}>CURRENT BEANS</Text>
            <Text style={styles.summaryValue}>{beans.length}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summaryLabel}>AVG. RATIO</Text>
            <Text style={styles.summaryValue}>{averageRatio}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summaryLabel}>DIAL-INS</Text>
            <Text style={styles.summaryValue}>{entries.length}</Text>
          </View>
        </View>
        <Pressable style={styles.quickAdd} onPress={() => setTab('add')}>
          <Text style={styles.quickAddPlus}>+</Text>
          <Text style={styles.quickAddText}>Log a dial-in</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Recent dial-ins</Text></View>
      {entries.length === 0 ? (
        <View style={styles.emptyState}><Text style={styles.emptyIcon}>☕</Text><Text style={styles.emptyTitle}>No dial-ins yet</Text><Text style={styles.emptyText}>Log your first coffee and start dialing it in.</Text></View>
      ) : entries.map((entry) => (
        <Pressable key={entry.id} style={styles.entryCard} onPress={() => setSelected(entry)}>
          <View style={styles.entryTop}>
            <View style={styles.beanMark}><View style={styles.beanMarkInner} /></View>
            <View style={styles.entryMain}>
              <Text style={styles.entryBean}>{entry.bean}</Text>
              <Text style={styles.entryMeta}>{entry.roast} roast · {entry.machine || 'No machine'}</Text>
            </View>
            <View style={styles.ratioBadge}><Text style={styles.ratioText}>{ratio(entry)}</Text></View>
          </View>
          <View style={styles.entryBottom}>
            <Text style={styles.entryDetail}>{entry.grindSize || '—'} grind</Text>
            <Text style={styles.entryDetailDot}>•</Text>
            <Text style={styles.entryDetail}>{entry.input}g in</Text>
            <Text style={styles.entryDetailArrow}>→</Text>
            <Text style={styles.entryDetail}>{entry.output}g out</Text>
            <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );

  const addView = (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      onTouchStart={() => setActiveId(null)}
    >
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>NEW ENTRY</Text><Text style={styles.title}>Log a dial-in</Text></View>
        <Pressable style={styles.closeButton} onPress={() => { setActiveId(null); setTab('journal'); }}><Text style={styles.closeText}>×</Text></Pressable>
      </View>

      <Text style={styles.fieldLabel}>BEAN</Text>
      <SearchSelect label="BEAN" placeholder="Search coffee beans" value={form.bean} items={catalog.beans} onChange={(value) => update('bean', value)} activeId={activeId} setActiveId={setActiveId} id="bean" />

      <Text style={styles.fieldLabel}>ROAST LEVEL</Text>
      <View style={styles.segmentRow}>{['Light', 'Medium', 'Dark'].map((level) => (
        <Pressable key={level} style={[styles.segment, form.roast === level && styles.segmentActive]} onPress={() => { setActiveId(null); update('roast', level); }}>
          <Text style={[styles.segmentText, form.roast === level && styles.segmentTextActive]}>{level}</Text>
        </Pressable>
      ))}</View>

      <View style={styles.fieldGrid}>
        <View style={styles.fieldHalf}><SearchSelect label="GRINDER" placeholder="Search grinders" value={form.grinder} items={catalog.grinders} onChange={(value) => update('grinder', value)} activeId={activeId} setActiveId={setActiveId} id="grinder" /></View>
        <View style={styles.fieldHalf}><Text style={styles.fieldLabel}>GRIND SIZE</Text><TextInput style={styles.input} value={form.grindSize} onChangeText={(v) => update('grindSize', v)} onFocus={() => setActiveId(null)} placeholder="27 clicks" placeholderTextColor="#B3A89F" /></View>
      </View>

      <SearchSelect label="MACHINE" placeholder="Search machines" value={form.machine} items={catalog.machines} onChange={(value) => update('machine', value)} activeId={activeId} setActiveId={setActiveId} id="machine" />

      <View style={styles.fieldGrid}>
        <View style={styles.fieldHalf}><Text style={styles.fieldLabel}>INPUT</Text><View style={styles.unitInput}><TextInput style={styles.unitText} keyboardType="decimal-pad" value={form.input} onChangeText={(v) => update('input', v)} onFocus={() => setActiveId(null)} placeholder="18" placeholderTextColor="#B3A89F" /><Text style={styles.unit}>g</Text></View></View>
        <View style={styles.fieldHalf}><Text style={styles.fieldLabel}>OUTPUT</Text><View style={styles.unitInput}><TextInput style={styles.unitText} keyboardType="decimal-pad" value={form.output} onChangeText={(v) => update('output', v)} onFocus={() => setActiveId(null)} placeholder="40" placeholderTextColor="#B3A89F" /><Text style={styles.unit}>g</Text></View></View>
      </View>

      {form.input && form.output && Number(form.input) > 0 ? (
        <View style={styles.ratioPreview}><Text style={styles.ratioPreviewLabel}>BREW RATIO</Text><Text style={styles.ratioPreviewValue}>1:{(Number(form.output) / Number(form.input)).toFixed(1)}</Text></View>
      ) : null}

      <Text style={styles.fieldLabel}>TASTING NOTES</Text>
      <TextInput style={[styles.input, styles.notes]} multiline value={form.notes} onChangeText={(v) => update('notes', v)} onFocus={() => setActiveId(null)} placeholder="Chocolate, stone fruit, balanced…" placeholderTextColor="#B3A89F" />

      <Pressable style={styles.saveButton} onPress={() => { setActiveId(null); saveEntry(); }}><Text style={styles.saveButtonText}>Save dial-in</Text></Pressable>
    </ScrollView>
  );

  const beansView = (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>YOUR PANTRY</Text><Text style={styles.title}>Coffee beans</Text></View></View>
      {beans.length === 0 ? (
        <View style={styles.emptyState}><Text style={styles.emptyIcon}>◉</Text><Text style={styles.emptyTitle}>No beans yet</Text></View>
      ) : beans.map(([bean, items]) => {
        const latest = items[0];
        return (
          <Pressable key={bean} style={styles.beanCard} onPress={() => setSelected(latest)}>
            <View style={styles.beanBag}><Text style={styles.beanBagText}>{bean.slice(0, 1).toUpperCase()}</Text></View>
            <View style={styles.beanCardMain}><Text style={styles.entryBean}>{bean}</Text><Text style={styles.entryMeta}>{latest.roast} roast · {items.length} dial-in{items.length === 1 ? '' : 's'}</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        );
      })}
      <Pressable style={styles.secondaryButton} onPress={() => setTab('add')}><Text style={styles.secondaryButtonText}>+ Add a dial-in</Text></Pressable>
    </ScrollView>
  );

  const signInView = (
    <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
      <View style={styles.authBrand}>
        <View style={styles.brandMark}><View style={styles.brandBean} /></View>
        <Text style={styles.brandName}>DIALED</Text>
      </View>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>WELCOME BACK</Text><Text style={styles.title}>Sign in</Text></View>
      </View>

      <View style={styles.authForm}>
        <Text style={styles.fieldLabel}>EMAIL</Text>
        <TextInput
          style={styles.input}
          value={authEmail}
          onChangeText={setAuthEmail}
          placeholder="you@example.com"
          placeholderTextColor="#B3A89F"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.fieldLabel}>PASSWORD</Text>
        <TextInput
          style={styles.input}
          value={authPassword}
          onChangeText={setAuthPassword}
          placeholder="••••••••"
          placeholderTextColor="#B3A89F"
          secureTextEntry
        />

        <Pressable style={styles.saveButton} onPress={signIn}>
          <Text style={styles.saveButtonText}>Sign in</Text>
        </Pressable>

        <Pressable onPress={() => { setAuthMode('signup'); setAuthName(''); setAuthEmail(''); setAuthPassword(''); }}>
          <Text style={styles.authSwitchText}>Need an account? Sign up</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const signUpView = (
    <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
      <View style={styles.authBrand}>
        <View style={styles.brandMark}><View style={styles.brandBean} /></View>
        <Text style={styles.brandName}>DIALED</Text>
      </View>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>YOUR COFFEE JOURNEY</Text><Text style={styles.title}>Create account</Text></View>
      </View>

      <View style={styles.authForm}>
        <Text style={styles.fieldLabel}>NAME</Text>
        <TextInput
          style={styles.input}
          value={authName}
          onChangeText={setAuthName}
          placeholder="Your name"
          placeholderTextColor="#B3A89F"
        />

        <Text style={styles.fieldLabel}>EMAIL</Text>
        <TextInput
          style={styles.input}
          value={authEmail}
          onChangeText={setAuthEmail}
          placeholder="you@example.com"
          placeholderTextColor="#B3A89F"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.fieldLabel}>PASSWORD</Text>
        <TextInput
          style={styles.input}
          value={authPassword}
          onChangeText={setAuthPassword}
          placeholder="••••••••"
          placeholderTextColor="#B3A89F"
          secureTextEntry
        />

        <Pressable style={styles.saveButton} onPress={signUp}>
          <Text style={styles.saveButtonText}>Sign up</Text>
        </Pressable>

        <Pressable onPress={() => { setAuthMode('signin'); setAuthEmail(''); setAuthPassword(''); }}>
          <Text style={styles.authSwitchText}>Already have an account? Sign in</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const content = signedIn ? (tab === 'journal' ? journalView : tab === 'add' ? addView : beansView) : authReady ? (authMode === 'signin' ? signInView : signUpView) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {content}

      {tab !== 'add' && signedIn && (
        <View style={styles.nav}>
          <Pressable style={styles.navItem} onPress={() => setTab('journal')}><Text style={[styles.navIcon, tab === 'journal' && styles.navIconActive]}>⌂</Text><Text style={[styles.navText, tab === 'journal' && styles.navTextActive]}>Journal</Text></Pressable>
          <Pressable style={styles.navAdd} onPress={() => setTab('add')}><Text style={styles.navAddText}>+</Text></Pressable>
          <Pressable style={styles.navItem} onPress={() => setTab('beans')}><Text style={[styles.navIcon, tab === 'beans' && styles.navIconActive]}>◉</Text><Text style={[styles.navText, tab === 'beans' && styles.navTextActive]}>Beans</Text></Pressable>
        </View>
      )}

      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}><View style={styles.modalSheet}>
          {selected && <>
            <View style={styles.modalHandle} />
            <View style={styles.modalTitleRow}><View><Text style={styles.modalEyebrow}>DIAL-IN DETAILS</Text><Text style={styles.modalTitle}>{selected.bean}</Text></View><Pressable onPress={() => setSelected(null)}><Text style={styles.modalClose}>×</Text></Pressable></View>
            <View style={styles.detailGrid}>
              <View style={styles.detailBox}><Text style={styles.detailLabel}>GRIND</Text><Text style={styles.detailValue}>{selected.grindSize || '—'}</Text></View>
              <View style={styles.detailBox}><Text style={styles.detailLabel}>RATIO</Text><Text style={styles.detailValue}>{ratio(selected)}</Text></View>
              <View style={styles.detailBox}><Text style={styles.detailLabel}>INPUT</Text><Text style={styles.detailValue}>{selected.input}g</Text></View>
              <View style={styles.detailBox}><Text style={styles.detailLabel}>OUTPUT</Text><Text style={styles.detailValue}>{selected.output}g</Text></View>
            </View>
            <Text style={styles.detailLabel}>EQUIPMENT</Text><Text style={styles.detailBody}>{selected.grinder || 'No grinder'} · {selected.machine || 'No machine'}</Text>
            {selected.notes ? <><Text style={styles.detailLabel}>NOTES</Text><Text style={styles.detailBody}>{selected.notes}</Text></> : null}
            <Pressable style={styles.deleteButton} onPress={() => deleteEntry(selected)}><Text style={styles.deleteText}>Delete dial-in</Text></Pressable>
          </>}
        </View></View>
      </Modal>

      <Modal visible={showAccount} transparent animationType="slide" onRequestClose={() => setShowAccount(false)}>
        <View style={styles.modalBackdrop}><View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <View style={styles.modalTitleRow}>
            <View><Text style={styles.modalEyebrow}>YOUR ACCOUNT</Text><Text style={styles.modalTitle}>Profile</Text></View>
            <Pressable onPress={() => setShowAccount(false)}><Text style={styles.modalClose}>×</Text></Pressable>
          </View>
          <View style={styles.accountCard}>
            <Text style={styles.accountLabel}>NAME</Text>
            <Text style={styles.accountValue}>{account?.name || '—'}</Text>

            <Text style={styles.accountLabel}>EMAIL</Text>
            <Text style={styles.accountValue}>{account?.email || '—'}</Text>
          </View>

          <Pressable style={styles.signOutButton} onPress={signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F5F0' },
  scroll: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 112 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  eyebrow: { color: '#C46943', fontSize: 10, fontWeight: '900', letterSpacing: 1.8, marginBottom: 5 },
  title: { color: '#1D241D', fontSize: 36, fontWeight: '900', letterSpacing: -1.5, maxWidth: 290 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#1D241D', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#E9E1D5' },
  avatarText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  summaryCard: { backgroundColor: '#1D241D', borderRadius: 28, padding: 20, marginBottom: 28, shadowColor: '#1D241D', shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { color: '#AEB7A8', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  summaryValue: { color: '#FFFDF8', fontSize: 28, fontWeight: '900', marginTop: 4 },
  summaryDivider: { width: 1, height: 48, backgroundColor: '#3A4237' },
  quickAdd: { height: 52, borderRadius: 16, backgroundColor: '#E9A26F', marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  quickAddPlus: { color: '#1D241D', fontSize: 24, marginRight: 8, marginTop: -2 },
  quickAddText: { color: '#1D241D', fontSize: 15, fontWeight: '900' },
  sectionHeading: { marginBottom: 12 },
  sectionTitle: { color: '#1D241D', fontSize: 20, fontWeight: '900', letterSpacing: -0.4 },
  entryCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, marginBottom: 13, borderWidth: 1, borderColor: '#ECE7DD', shadowColor: '#3A342C', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  entryTop: { flexDirection: 'row', alignItems: 'center' },
  beanMark: { width: 43, height: 43, borderRadius: 22, backgroundColor: '#E9DDCC', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  beanMarkInner: { width: 23, height: 31, borderRadius: 12, backgroundColor: '#A67C52', transform: [{ rotate: '-18deg' }] },
  entryMain: { flex: 1 },
  entryBean: { color: '#1D241D', fontSize: 16, fontWeight: '900' },
  entryMeta: { color: '#918A80', fontSize: 12, marginTop: 4 },
  ratioBadge: { backgroundColor: '#F1E9DD', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 7 },
  ratioText: { color: '#806746', fontSize: 12, fontWeight: '800' },
  entryBottom: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F1EEE8', marginTop: 12, paddingTop: 10 },
  entryDetail: { color: '#706961', fontSize: 12, fontWeight: '700' },
  entryDetailDot: { color: '#C6BFBF', marginHorizontal: 7 },
  entryDetailArrow: { color: '#A67C52', marginHorizontal: 6 },
  entryDate: { marginLeft: 'auto', color: '#AAA199', fontSize: 11 },
  closeButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#EBE7DE', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#5F645C', fontSize: 26, lineHeight: 28 },
  fieldLabel: { color: '#77766F', fontSize: 10, fontWeight: '900', letterSpacing: 1.3, marginBottom: 8, marginTop: 12 },
  input: { height: 54, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7E1D7', paddingHorizontal: 16, color: '#1D241D', fontSize: 15 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, height: 46, borderRadius: 15, backgroundColor: '#EBE7DE', alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: '#1D241D' },
  segmentText: { color: '#77766F', fontWeight: '900' },
  segmentTextActive: { color: '#FFFFFF' },
  fieldGrid: { flexDirection: 'row', gap: 10 },
  fieldHalf: { flex: 1 },
  unitInput: { height: 54, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7E1D7', flexDirection: 'row', alignItems: 'center' },
  unitText: { flex: 1, height: '100%', paddingHorizontal: 15, color: '#2D2925', fontSize: 15 },
  unit: { color: '#C46943', fontWeight: '900', marginRight: 16 },
  ratioPreview: { height: 62, backgroundColor: '#EDF0E5', borderRadius: 17, marginTop: 14, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ratioPreviewLabel: { color: '#66705C', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  ratioPreviewValue: { color: '#1D241D', fontSize: 21, fontWeight: '900' },
  notes: { height: 94, paddingTop: 16, textAlignVertical: 'top' },
  saveButton: { height: 58, borderRadius: 18, backgroundColor: '#1D241D', alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  saveButtonText: { color: '#FFFDF8', fontSize: 16, fontWeight: '900' },
  beanCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 15, marginBottom: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ECE7DD' },
  beanBag: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#E6B78C', alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  beanBagText: { color: '#5D4633', fontSize: 20, fontWeight: '900' },
  secondaryButton: { height: 52, borderRadius: 16, borderWidth: 1.5, borderColor: '#D9D1C4', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  nav: { position: 'absolute', bottom: 10, left: 14, right: 14, height: 72, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE7DD', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 2, shadowColor: '#1D241D', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  navItem: { width: 72, alignItems: 'center' },
  navIcon: { color: '#ACA49B', fontSize: 21, lineHeight: 24 },
  navIconActive: { color: '#1D241D' },
  navText: { color: '#ACA49B', fontSize: 10, marginTop: 3, fontWeight: '700' },
  navTextActive: { color: '#1D241D' },
  navAdd: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#C46943', alignItems: 'center', justifyContent: 'center', marginTop: -28, borderWidth: 5, borderColor: '#F7F5F0' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
  emptyIcon: { fontSize: 36, marginBottom: 10 },
  emptyTitle: { color: '#3D3A36', fontSize: 17, fontWeight: '800' },
  emptyText: { color: '#9A9288', marginTop: 6, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(29,36,29,0.48)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFDF8', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 36 },
  modalHandle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#DDD5C8', alignSelf: 'center', marginBottom: 18 },
  modalTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  modalEyebrow: { color: '#C46943', fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  modalTitle: { color: '#1D241D', fontSize: 27, fontWeight: '900', marginTop: 4 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 18 },
  detailBox: { width: '48.5%', backgroundColor: '#F1EEE6', borderRadius: 16, padding: 14 },
  detailLabel: { color: '#9A8F81', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 5, marginBottom: 4 },
  detailValue: { color: '#2D2925', fontSize: 17, fontWeight: '800' },
  detailBody: { color: '#5F5952', fontSize: 14, lineHeight: 21, marginBottom: 8 },
  deleteButton: { height: 48, borderRadius: 13, backgroundColor: '#F7ECE8', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  deleteText: { color: '#A85543', fontWeight: '800' },
  searchSelect: { marginTop: 4 },
  searchInputWrap: { height: 54, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7E1D7', flexDirection: 'row', alignItems: 'center' },
  searchInputWrapActive: { borderColor: '#C46943', borderWidth: 1.5 },
  searchInput: { flex: 1, height: '100%', paddingHorizontal: 16, color: '#1D241D', fontSize: 15 },
  resultsCard: { backgroundColor: '#FFFFFF', borderRadius: 16, marginTop: 7, borderWidth: 1, borderColor: '#E7E1D7', overflow: 'hidden' },
  resultItem: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, borderBottomWidth: 1, borderBottomColor: '#F2EEE7' },
  resultItemSelected: { backgroundColor: '#EDF1E7' },
  resultIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#EFE6D8', alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  resultIconText: { color: '#806746', fontSize: 14, fontWeight: '900' },
  resultTextWrap: { flex: 1 },
  resultName: { color: '#2D2925', fontSize: 14, fontWeight: '800' },
  resultDetail: { color: '#9A9288', fontSize: 11, marginTop: 2 },
  resultArrow: { color: '#B4ACA3', fontSize: 24, marginRight: 4 },
  noResults: { height: 52, alignItems: 'center', justifyContent: 'center' },
  noResultsText: { color: '#9A9288', fontSize: 12, fontWeight: '700' },
  authForm: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, marginTop: 8, borderWidth: 1, borderColor: '#ECE7DD', shadowColor: '#1D241D', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  authScroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 36, paddingBottom: 24, backgroundColor: '#F7F5F0' },
  authBrand: { alignItems: 'center', marginBottom: 34 },
  brandMark: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#1D241D', alignItems: 'center', justifyContent: 'center', marginBottom: 14, shadowColor: '#1D241D', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  brandBean: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E9A26F', transform: [{ rotate: '-18deg' }] },
  brandName: { color: '#1D241D', fontSize: 22, fontWeight: '900', letterSpacing: 3 },
  authSwitchText: { color: '#C46943', marginTop: 16, textAlign: 'center', fontWeight: '800' },
  accountCard: { backgroundColor: '#F1EEE6', borderRadius: 20, padding: 18, marginTop: 18 },
  signOutButton: { height: 56, borderRadius: 18, backgroundColor: '#F3E1D9', alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  signOutText: { color: '#A85543', fontWeight: '900' },
  checkMark: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#EDF1E7', alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  checkMarkText: { color: '#4E6342', fontSize: 12, fontWeight: '900' },
  beanCardMain: { flex: 1 },
  chevron: { color: '#B4ACA3', fontSize: 28, marginRight: 4 },
  secondaryButtonText: { color: '#1D241D', fontWeight: '900' },
  navAddText: { color: '#FFF', fontSize: 28, lineHeight: 30, marginTop: -2 },
  modalClose: { color: '#77766F', fontSize: 30, lineHeight: 32 },
  accountLabel: { color: '#77766F', fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 5 },
  accountValue: { color: '#1D241D', fontSize: 17, fontWeight: '900', marginBottom: 14 },
});
