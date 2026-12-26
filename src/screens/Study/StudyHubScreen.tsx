import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { Section } from '../../components/ui/Section';
import { StudyStackParamList } from '../../navigation/types';
import { isCardDue } from '../../services/flashcards/spacedRepetition';
import { useDeadlinesStore } from '../../stores/deadlinesStore';
import { useFlashcardsStore } from '../../stores/flashcardsStore';
import { useNotesStore } from '../../stores/notesStore';
import { usePlannerStore } from '../../stores/plannerStore';
import { useResourcesStore } from '../../stores/resourcesStore';

type Props = NativeStackScreenProps<StudyStackParamList, 'StudyHub'>;

/** Empty tools say what they are for; used ones say what is in them. */
export function StudyHubScreen({ navigation }: Props) {
  const openDeadlines = useDeadlinesStore((s) => s.deadlines.filter((d) => !d.completed).length);
  const blocks = usePlannerStore((s) => s.blocks.length);
  const notes = useNotesStore((s) => s.notes.length);
  const cards = useFlashcardsStore((s) => s.cards.length);
  const dueCards = useFlashcardsStore((s) => s.cards.filter((c) => isCardDue(c)).length);
  const resources = useResourcesStore((s) => s.resources.length);

  return (
    <ScreenWrapper>
      <ScreenHeader title="Study" />
      <ListRow
        icon="timer-outline"
        title="Focus session"
        subtitle="One thing, one timer"
        onPress={() => navigation.navigate('Pomodoro')}
      />

      <Section title="Plan">
        <ListRow
          icon="calendar-outline"
          title="Deadlines"
          subtitle={openDeadlines > 0 ? `${openDeadlines} to do` : 'What you have to hand in, and when'}
          onPress={() => navigation.navigate('Deadlines')}
        />
        <ListRow
          icon="grid-outline"
          title="Planner"
          subtitle={blocks > 0 ? `${blocks} study ${blocks === 1 ? 'block' : 'blocks'} this week` : 'Your week, hour by hour'}
          onPress={() => navigation.navigate('Planner')}
        />
        <ListRow
          icon="list-outline"
          title="Suggested plan"
          subtitle="Today's study blocks from your deadlines"
          onPress={() => navigation.navigate('SmartSchedule')}
        />
      </Section>

      <Section title="Learn">
        <ListRow
          icon="albums-outline"
          title="Flashcards"
          subtitle={cards > 0 ? `${dueCards} of ${cards} due for review` : 'Cards that come back just before you forget'}
          onPress={() => navigation.navigate('Flashcards')}
        />
        <ListRow
          icon="help-circle-outline"
          title="Quiz"
          subtitle="Quick questions across common subjects"
          onPress={() => navigation.navigate('StudyBuddy')}
        />
        <ListRow
          icon="document-text-outline"
          title="Notes"
          subtitle={notes > 0 ? `${notes} ${notes === 1 ? 'note' : 'notes'}` : 'Write things down as you study'}
          onPress={() => navigation.navigate('Notes')}
        />
        <ListRow
          icon="folder-outline"
          title="Resources"
          subtitle={resources > 0 ? `${resources} saved` : 'PDFs, images and links in one place'}
          onPress={() => navigation.navigate('Resources')}
        />
        <ListRow
          icon="newspaper-outline"
          title="Articles"
          subtitle="Reading on study skills"
          onPress={() => navigation.navigate('Articles')}
        />
      </Section>

      <Section title="Results">
        <ListRow
          icon="school-outline"
          title="Grades"
          subtitle="Marks and CGPA against your target"
          onPress={() => navigation.navigate('Grades')}
        />
      </Section>
    </ScreenWrapper>
  );
}
