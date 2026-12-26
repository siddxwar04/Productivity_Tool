import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { IconButton } from '../../components/ui/IconButton';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Text, TextInput } from '../../components/ui/Text';
import { RootScreenProps } from '../../navigation/types';
import { useNotesStore } from '../../stores/notesStore';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE, TOUCH, TYPE } from '../../theme/tokens';
import { Alert } from '../../utils/alert';
import { SECTION_HEADING } from '../../utils/typography';

type Props = RootScreenProps<'NoteEditor'>;

const CONTENT_MAX = 5000;
const SAVE_DELAY_MS = 500;

export function NoteEditorScreen({ navigation, route }: Props) {
  const noteId = route.params?.noteId;
  // Opening another note while this screen is showing only changes the params,
  // so the key is what stops one note's text landing in another.
  return <Editor key={noteId ?? 'new'} noteId={noteId} onClose={() => navigation.goBack()} />;
}

function Editor({ noteId, onClose }: { noteId?: string; onClose: () => void }) {
  const { colors } = useTheme();
  const [saved, setSaved] = useState(() => {
    const note = noteId ? useNotesStore.getState().getNote(noteId) : undefined;
    return { title: note?.title ?? '', content: note?.content ?? '' };
  });
  const [title, setTitle] = useState(saved.title);
  const [content, setContent] = useState(saved.content);
  const [cutShort, setCutShort] = useState(false);
  const savedId = useRef(noteId);
  const deleted = useRef(false);

  const isEmpty = !title.trim() && !content.trim();
  const isSaved = title === saved.title && content === saved.content;

  /** The stored note, if another browser tab changed it since this editor last read or saved it. */
  const changedElsewhere = () => {
    const note = savedId.current ? useNotesStore.getState().getNote(savedId.current) : undefined;
    return note && (note.title !== saved.title || note.content !== saved.content) ? note : undefined;
  };

  const adoptOtherTab = () => {
    const note = isSaved ? changedElsewhere() : undefined;
    if (!note) return;
    setSaved({ title: note.title, content: note.content });
    setTitle(note.title);
    setContent(note.content);
  };

  const save = () => {
    if (deleted.current || isSaved) return;
    const store = useNotesStore.getState();
    if (changedElsewhere()) {
      // Both versions matter, so this one becomes a note of its own.
      const copyTitle = `${title.trim() || 'Untitled'} (copy)`;
      savedId.current = store.addNote({ title: copyTitle, content });
      setSaved({ title: copyTitle, content });
      setTitle(copyTitle);
      return;
    }
    if (savedId.current && store.getNote(savedId.current)) {
      if (isEmpty && !noteId) {
        // A new note that was typed and then cleared shouldn't leave a blank one behind.
        store.deleteNote(savedId.current);
        savedId.current = undefined;
      } else {
        store.updateNote(savedId.current, { title, content });
      }
    } else if (!isEmpty) {
      savedId.current = store.addNote({ title, content });
    }
    setSaved({ title, content });
  };

  const latestSave = useRef(save);
  const latestAdopt = useRef(adoptOtherTab);
  useEffect(() => {
    latestSave.current = save;
    latestAdopt.current = adoptOtherTab;
  });

  useEffect(() => useNotesStore.subscribe(() => latestAdopt.current()), []);

  useEffect(() => {
    const timer = setTimeout(() => latestSave.current(), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [title, content]);

  // Leaving by any route, or the app closing, must not lose the last few words.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') latestSave.current();
    });
    return () => {
      subscription.remove();
      latestSave.current();
    };
  }, []);

  const changeContent = (text: string) => {
    setCutShort(text.length > CONTENT_MAX);
    setContent(text.slice(0, CONTENT_MAX));
  };

  const confirmDelete = () => {
    Alert.alert('Delete this note?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete note',
        style: 'destructive',
        onPress: () => {
          deleted.current = true;
          if (savedId.current) useNotesStore.getState().deleteNote(savedId.current);
          onClose();
        },
      },
    ]);
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const status = !isSaved ? 'Saving' : isEmpty ? 'Saves as you type' : 'Saved';

  return (
    <ScreenWrapper scroll={false} edges={['top', 'bottom', 'left', 'right']} style={styles.screen}>
      <View style={styles.bar}>
        <IconButton icon="arrow-back" label="Back" onPress={onClose} />
        {(noteId || !isEmpty) && <IconButton icon="trash-outline" label="Delete note" onPress={confirmDelete} />}
      </View>

      <View style={styles.flex}>
        <TextInput
          accessibilityLabel="Title"
          style={[styles.title, { color: colors.text, borderBottomColor: colors.border }]}
          placeholder="Title"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          returnKeyType="next"
          maxLength={120}
        />
        <TextInput
          accessibilityLabel="Note"
          style={[styles.content, { color: colors.text }]}
          placeholder="Start writing"
          placeholderTextColor={colors.textMuted}
          value={content}
          onChangeText={changeContent}
          multiline
        />
        {cutShort && (
          <Text style={[styles.limit, { color: colors.error }]} accessibilityLiveRegion="polite">
            This note is full, so the end of your text was left out. Continue in a new note.
          </Text>
        )}
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{status}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {content.length > CONTENT_MAX * 0.9
              ? `${content.length} of ${CONTENT_MAX} characters`
              : `${wordCount} ${wordCount === 1 ? 'word' : 'words'}`}
          </Text>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { paddingTop: SPACE.sm, paddingBottom: SPACE.md },
  // Matches ScreenHeader, whose title would only repeat the note's own.
  bar: { flexDirection: 'row', justifyContent: 'space-between', minHeight: TOUCH, marginHorizontal: -13 },
  title: {
    fontSize: TYPE.title,
    ...SECTION_HEADING,
    minHeight: TOUCH + 4,
    borderBottomWidth: 1,
    outlineWidth: 0,
  },
  // The cursor shows focus. The browser's own outline would box in the whole page.
  content: {
    flex: 1,
    outlineWidth: 0,
    fontSize: 16,
    lineHeight: 25,
    textAlignVertical: 'top',
    paddingHorizontal: 0,
    paddingVertical: SPACE.lg,
  },
  limit: { fontSize: TYPE.caption, lineHeight: 18, marginBottom: SPACE.sm },
  footer: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: SPACE.md },
  meta: { fontSize: TYPE.caption },
});
