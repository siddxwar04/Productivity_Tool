import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { StudyStackParamList } from '../../navigation/types';
import { useNotesStore } from '../../stores/notesStore';
import { SPACE } from '../../theme/tokens';

type Props = NativeStackScreenProps<StudyStackParamList, 'Notes'>;

/** Below this many notes the whole list is quicker to read than to search. */
const SEARCH_FROM = 6;

function firstLine(content: string): string {
  const line = content.split('\n').find((l) => l.trim())?.trim() ?? '';
  return line.length > 80 ? `${line.slice(0, 80).trimEnd()}…` : line;
}

function shortDate(iso: string): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  });
}

export function NotesListScreen({ navigation }: Props) {
  const notes = useNotesStore((s) => s.notes);
  const [query, setQuery] = useState('');

  const newestFirst = useMemo(
    () => [...notes].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [notes],
  );
  const canSearch = notes.length >= SEARCH_FROM;
  const words = canSearch ? query.trim().toLowerCase() : '';
  const shown = newestFirst.filter((n) => `${n.title}\n${n.content}`.toLowerCase().includes(words));

  const newNote = () => navigation.navigate('NoteEditor', {});

  return (
    <ScreenWrapper>
      <ScreenHeader title="Notes" onBack={() => navigation.goBack()} />

      {notes.length === 0 ? (
        <EmptyState
          title="No notes yet"
          body="Lecture notes, summaries and ideas you write go here."
          action={{ label: 'New note', onPress: newNote }}
        />
      ) : (
        <>
          <Button title="New note" onPress={newNote} style={styles.add} />
          {canSearch && (
            <Field
              label="Search notes"
              hideLabel
              placeholder="Search notes"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
          )}
          {shown.map((note) => (
            <ListRow
              key={note.id}
              title={note.title.trim() || 'Untitled note'}
              subtitle={firstLine(note.content)}
              value={shortDate(note.updatedAt)}
              onPress={() => navigation.navigate('NoteEditor', { noteId: note.id })}
            />
          ))}
          {shown.length === 0 && (
            <EmptyState
              title="No matching notes"
              body={`Nothing in your notes contains "${query.trim()}".`}
              action={{ label: 'Clear search', onPress: () => setQuery('') }}
            />
          )}
        </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  add: { marginBottom: SPACE.lg },
});
