import React, { useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { IconButton } from '../../components/ui/IconButton';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { Text } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { fileNameFromUri, saveResourceFile } from '../../services/resourceFiles';
import { useResourcesStore } from '../../stores/resourcesStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TYPE } from '../../theme/tokens';
import { Resource } from '../../types';
import { Alert } from '../../utils/alert';

type Props = RootScreenProps<'Resources'>;

type Filter = 'all' | 'pdf' | 'image' | 'link';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pdf', label: 'PDFs' },
  { value: 'image', label: 'Images' },
  { value: 'link', label: 'Links' },
];

const ICONS: Record<Resource['type'], keyof typeof Ionicons.glyphMap> = {
  pdf: 'document-text-outline',
  image: 'image-outline',
  link: 'link-outline',
  note: 'document-outline',
};

/** People type "example.com", which on its own opens nothing. */
function withScheme(address: string): string {
  const trimmed = address.trim();
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** The site's name, or null when the address isn't a web page. */
function siteName(address: string): string | null {
  try {
    const { protocol, hostname } = new URL(withScheme(address));
    if (!/^https?:$/.test(protocol) || !hostname.includes('.')) return null;
    return hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function describe(resource: Resource): string {
  if (resource.type === 'pdf') return 'PDF';
  if (resource.type === 'image') return 'Image';
  if (!resource.url) return 'No link saved';
  const site = siteName(resource.url) ?? resource.url;
  return site === resource.title ? 'Link' : site;
}

function matchesFilter(resource: Resource, filter: Filter): boolean {
  // Links saved without an address are stored as notes.
  return filter === 'all' || filter === (resource.type === 'note' ? 'link' : resource.type);
}

export function ResourcesScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const resources = useResourcesStore((s) => s.resources);
  const addResource = useResourcesStore((s) => s.addResource);
  const deleteResource = useResourcesStore((s) => s.deleteResource);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState<'no' | 'choose' | 'link'>('no');
  const [saving, setSaving] = useState(false);

  const words = query.trim().toLowerCase();
  const shown = resources.filter(
    (r) => matchesFilter(r, filter) && `${r.title}\n${r.url ?? ''}`.toLowerCase().includes(words),
  );

  const clearFilters = () => {
    setQuery('');
    setFilter('all');
  };

  const add = (resource: Parameters<typeof addResource>[0]) => {
    addResource(resource);
    setAdding('no');
    clearFilters(); // Otherwise the new item could be hidden.
  };

  const pickFile = async (type: 'pdf' | 'image') => {
    try {
      const result =
        type === 'pdf'
          ? await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
      const asset = result.assets?.[0];
      if (!asset) return;
      setSaving(true);
      const localUri = await saveResourceFile(asset.uri, type);
      const fileName = ('name' in asset ? asset.name : asset.fileName) || fileNameFromUri(asset.uri);
      add({
        title: fileName.replace(/\.[^.]+$/, '') || (type === 'pdf' ? 'PDF' : 'Image'),
        type,
        localUri,
      });
    } catch (err) {
      console.error('[ResourcesScreen] pickFile error:', err);
      Alert.alert(
        type === 'pdf' ? 'Could not add the PDF' : 'Could not add the image',
        'Try again, or choose a different file.',
      );
    } finally {
      setSaving(false);
    }
  };

  const open = (resource: Resource) => {
    if (resource.type === 'pdf' || resource.type === 'image') {
      navigation.navigate('ResourceViewer', {
        title: resource.title,
        type: resource.type,
        localUri: resource.localUri ?? '',
      });
    } else if (resource.url) {
      if (!siteName(resource.url)) {
        Alert.alert('Could not open this link', `Check the address: ${resource.url}`);
        return;
      }
      Linking.openURL(withScheme(resource.url)).catch(() => {
        Alert.alert('Could not open this link', `Check the address: ${resource.url}`);
      });
    }
  };

  const confirmDelete = ({ id, title, localUri }: Resource) => {
    Alert.alert(
      `Delete "${title}"?`,
      localUri ? 'Only the copy in Nexara is deleted. Your original file stays.' : 'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteResource(id) },
      ],
    );
  };

  return (
    <ScreenWrapper>
      <ScreenHeader title="Resources" onBack={() => navigation.goBack()} />

      {adding === 'link' ? (
        <LinkForm onAdd={(title, url) => add({ title, type: 'link', url })} onCancel={() => setAdding('no')} />
      ) : adding === 'choose' ? (
        <View style={styles.addPanel}>
          <Section title="Add resource" action={{ label: 'Cancel', onPress: () => setAdding('no') }}>
            <ListRow title="Add PDF" icon={ICONS.pdf} onPress={() => void pickFile('pdf')} />
            <ListRow title="Add image" icon={ICONS.image} onPress={() => void pickFile('image')} />
            <ListRow title="Add link" icon={ICONS.link} onPress={() => setAdding('link')} />
          </Section>
          {saving && (
            <View style={styles.saving}>
              <ActivityIndicator color={colors.text} />
              <Text style={[styles.note, { color: colors.textSecondary }]}>Saving a copy</Text>
            </View>
          )}
          {Platform.OS === 'web' && (
            <Text style={[styles.note, styles.webNote, { color: colors.textSecondary }]}>
              In the browser, PDFs and images only last until you close or reload this page. Links are kept.
            </Text>
          )}
        </View>
      ) : resources.length > 0 ? (
        <Button title="Add resource" onPress={() => setAdding('choose')} style={styles.add} />
      ) : (
        <EmptyState
          title="No resources yet"
          body="Keep the PDFs, images and links you study from here."
          action={{ label: 'Add resource', onPress: () => setAdding('choose') }}
        />
      )}

      {resources.length > 1 && (
        <>
          <Field
            label="Search resources"
            hideLabel
            placeholder="Search resources"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          <Choices label="Show" options={FILTERS} value={filter} onChange={setFilter} />
        </>
      )}

      <View style={styles.list}>
        {shown.map((resource) => (
          <View key={resource.id} style={styles.row}>
            <View style={styles.flex}>
              <ListRow
                title={resource.title}
                subtitle={describe(resource)}
                icon={ICONS[resource.type]}
                value={new Date(resource.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                onPress={resource.type === 'note' && !resource.url ? undefined : () => open(resource)}
              />
            </View>
            {/* Beside the row, not inside it: screen readers can't reach a button within a button. */}
            <View style={[styles.delete, { borderBottomColor: colors.border }]}>
              <IconButton
                icon="trash-outline"
                label={`Delete ${resource.title}`}
                color={colors.textSecondary}
                onPress={() => confirmDelete(resource)}
              />
            </View>
          </View>
        ))}
        {resources.length > 0 && shown.length === 0 && (
          <EmptyState
            title="No matching resources"
            body="Try a different word, or show every type."
            action={{ label: 'Show all resources', onPress: clearFilters }}
          />
        )}
      </View>
    </ScreenWrapper>
  );
}

function LinkForm({ onAdd, onCancel }: { onAdd: (title: string, url: string) => void; onCancel: () => void }) {
  const [address, setAddress] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const site = siteName(address);
    if (!site) {
      setError('Enter a web address, for example khanacademy.org');
      return;
    }
    onAdd(name.trim() || site, withScheme(address));
  };

  return (
    <View style={styles.addPanel}>
      <Section title="Add link">
        <Field
          label="Web address"
          placeholder="khanacademy.org"
          value={address}
          onChangeText={(text) => {
            setAddress(text);
            setError('');
          }}
          error={error}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onSubmitEditing={submit}
        />
        <Field label="Name (optional)" value={name} onChangeText={setName} onSubmitEditing={submit} />
        <Button title="Add link" onPress={submit} />
        <Button title="Cancel" variant="ghost" onPress={onCancel} />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  add: { marginBottom: SPACE.lg },
  // Section brings its own top margin, which the header above already provides.
  addPanel: { marginTop: -SPACE.gutter, marginBottom: SPACE.xl },
  saving: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.md },
  note: { fontSize: TYPE.caption, lineHeight: 18 },
  webNote: { marginTop: SPACE.md },
  list: { marginTop: SPACE.sm },
  row: { flexDirection: 'row' },
  delete: { justifyContent: 'center', borderBottomWidth: 1 },
});
