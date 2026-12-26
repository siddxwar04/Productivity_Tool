import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Alert } from '../../utils/alert';
import { SPACE } from '../../theme/tokens';
import { ScreenWrapper } from '../../components/ui/ScreenWrapper';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Button } from '../../components/ui/Button';
import { Choices } from '../../components/ui/Choices';
import { ListRow } from '../../components/ui/ListRow';
import { usePlannerStore } from '../../stores/plannerStore';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { RootScreenProps } from '../../navigation/types';
import { DayPicker } from '../../components/planner/DayPicker';
import { PlannerAnalyticsPanel } from '../../components/planner/PlannerAnalyticsPanel';
import { PlannerGrid } from '../../components/planner/PlannerGrid';
import { StudyBlockEditorModal } from '../../components/planner/StudyBlockEditorModal';
import { blockTimeRange, isOnGrid } from '../../components/planner/plannerTime';
import {
  PLANNER_DAY_INDICES,
  PLANNER_DAY_LABELS,
  PlannerBlockInput,
  PlannerViewMode,
} from '../../types/planner';
import { computeWeeklyAnalytics, getSubjectLabel } from '../../services/planner/plannerUtils';
import { PlannerBlock } from '../../types';

type Props = RootScreenProps<'Planner'>;

/** Below this, seven readable day columns don't fit. */
const WEEK_MIN_WIDTH = 760;

const WEEK: readonly number[] = PLANNER_DAY_INDICES;

const VIEWS: { value: PlannerViewMode; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
];

export function PlannerScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const blocks = usePlannerStore((s) => s.blocks);
  const addBlock = usePlannerStore((s) => s.addBlock);
  const updateBlock = usePlannerStore((s) => s.updateBlock);
  const deleteBlock = usePlannerStore((s) => s.deleteBlock);
  const duplicateBlock = usePlannerStore((s) => s.duplicateBlock);
  const moveBlock = usePlannerStore((s) => s.moveBlock);
  const toggleBlockComplete = usePlannerStore((s) => s.toggleBlockComplete);
  const weeklyGoalHours = useUserProfileStore((s) => s.goals.studyHoursPerDay) * 7;

  const [viewMode, setViewMode] = useState<PlannerViewMode>(width < WEEK_MIN_WIDTH ? 'day' : 'week');
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());
  const [showHour, setShowHour] = useState<number>();
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingBlock, setEditingBlock] = useState<PlannerBlock | null>(null);

  const analytics = useMemo(() => computeWeeklyAnalytics(blocks, weeklyGoalHours), [blocks, weeklyGoalHours]);
  const days = useMemo(() => (viewMode === 'day' ? [selectedDay] : WEEK), [viewMode, selectedDay]);
  const offGrid = blocks.filter((b) => !isOnGrid(b) && days.includes(b.dayOfWeek));

  const openEditor = useCallback((block: PlannerBlock | null) => {
    setEditingBlock(block);
    setEditorVisible(true);
  }, []);

  const closeEditor = () => {
    setEditorVisible(false);
    setEditingBlock(null);
  };

  const chooseDay = (day: number) => {
    setSelectedDay(day);
    setShowHour(undefined);
  };

  const handleSave = (input: PlannerBlockInput): boolean => {
    const saved = editingBlock ? updateBlock(editingBlock.id, input) : addBlock(input).length > 0;
    if (saved) {
      // Show where it went, even if it's on another day.
      setSelectedDay(input.dayOfWeek);
      setShowHour(input.startHour);
    }
    return saved;
  };

  const handleMove = useCallback(
    (blockId: string, dayOfWeek: number, startHour: number, startMinute: number) => {
      if (!moveBlock(blockId, dayOfWeek, startHour, startMinute)) {
        Alert.alert('That time is taken', 'It overlaps another study block, so this one stayed where it was.');
      }
    },
    [moveBlock],
  );

  const handleDelete = () => {
    if (!editingBlock) return;
    Alert.alert('Delete this study block?', `${getSubjectLabel(editingBlock)} will be removed from your planner.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteBlock(editingBlock.id);
          closeEditor();
        },
      },
    ]);
  };

  const handleDuplicate = () => {
    if (!editingBlock) return;
    if (!duplicateBlock(editingBlock.id)) {
      Alert.alert('No free time after this block', 'Move or delete a later block, then duplicate this one again.');
      return;
    }
    closeEditor();
  };

  const handleToggleComplete = () => {
    if (!editingBlock) return;
    toggleBlockComplete(editingBlock.id);
    closeEditor();
  };

  return (
    <ScreenWrapper style={[styles.screen, width >= WEEK_MIN_WIDTH && styles.wide]}>
      <ScreenHeader title="Planner" onBack={() => navigation.goBack()} />
      <PlannerAnalyticsPanel analytics={analytics} />

      <View style={styles.choices}>
        <Choices label="View" options={VIEWS} value={viewMode} onChange={setViewMode} fill />
        {viewMode === 'day' && <DayPicker value={selectedDay} onChange={chooseDay} />}
      </View>

      {offGrid.map((block) => (
        <ListRow
          key={block.id}
          title={getSubjectLabel(block)}
          subtitle={`${PLANNER_DAY_LABELS[WEEK.indexOf(block.dayOfWeek)]}, ${blockTimeRange(block)}`}
          onPress={() => openEditor(block)}
        />
      ))}

      {/* A new key scrolls the newly shown days back to their working hours. */}
      <PlannerGrid
        key={days.join()}
        days={days}
        blocks={blocks}
        showHour={showHour}
        onBlockPress={openEditor}
        onBlockMove={handleMove}
      />

      <Button title="Add study block" onPress={() => openEditor(null)} style={styles.add} />

      <StudyBlockEditorModal
        visible={editorVisible}
        initial={editingBlock}
        defaultDay={selectedDay}
        blocks={blocks}
        onClose={closeEditor}
        onSave={handleSave}
        onDelete={handleDelete}
        onDuplicate={handleDuplicate}
        onToggleComplete={handleToggleComplete}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingBottom: SPACE.lg },
  wide: { maxWidth: 960 },
  choices: { gap: SPACE.sm, marginBottom: SPACE.md },
  add: { marginTop: SPACE.md },
});
