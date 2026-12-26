import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { Mark } from '../ui/Mark';
import { PlannerBlock } from '../../types';
import { PLANNER_DAY_INDICES, PLANNER_END_HOUR, PLANNER_ROW_HEIGHT, PLANNER_START_HOUR } from '../../types/planner';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/tokens';
import {
  blockStartMinutes,
  getBlockHeight,
  getBlockTopOffset,
  getSubjectLabel,
  minutesToTime,
  snapMinutesFromDrag,
  isBlockDone,
} from '../../services/planner/plannerUtils';
import { blockTimeRange, clockLabel } from './plannerTime';

interface DraggableStudyBlockProps {
  block: PlannerBlock;
  hasConflict: boolean;
  onPress: (block: PlannerBlock) => void;
  onMove: (blockId: string, dayOfWeek: number, startHour: number, startMinute: number) => void;
  /** Set when several days are side by side, so dragging sideways changes the day. */
  dayColumnWidth?: number;
}

const GRID_HEIGHT = (PLANNER_END_HOUR - PLANNER_START_HOUR) * PLANNER_ROW_HEIGHT;

export const DraggableStudyBlock = memo(function DraggableStudyBlock(props: DraggableStudyBlockProps) {
  const { block, hasConflict, onPress, dayColumnWidth } = props;
  const { colors } = useTheme();
  const pan = useRef(new Animated.ValueXY()).current;
  const [dragging, setDragging] = useState(false);

  // Browsers send a click after a drag, which would open the editor.
  const moved = useRef(false);

  // The responder is made once, so it reads the block's current time from here.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,
      onPanResponderGrant: () => {
        moved.current = true;
        setDragging(true);
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, gesture) => {
        const { block: current, dayColumnWidth: width, onMove } = latest.current;
        const start = blockStartMinutes(current);
        const nextStart = snapMinutesFromDrag(gesture.dy, start);
        let day = current.dayOfWeek;
        if (width) {
          const days: readonly number[] = PLANNER_DAY_INDICES;
          const index = days.indexOf(day) + Math.round(gesture.dx / width);
          day = days[Math.max(0, Math.min(days.length - 1, index))];
        }
        pan.setValue({ x: 0, y: 0 });
        setDragging(false);
        if (nextStart !== start || day !== current.dayOfWeek) {
          const { hour, minute } = minutesToTime(nextStart);
          onMove(current.id, day, hour, minute);
        }
      },
      onPanResponderTerminate: () => {
        pan.setValue({ x: 0, y: 0 });
        setDragging(false);
      },
    }),
  ).current;

  const top = getBlockTopOffset(block);
  const wide = !dayColumnWidth;
  const start = clockLabel(blockStartMinutes(block));
  const details = [
    wide ? blockTimeRange(block) : start,
    wide && block.priority === 'high' && 'high priority',
    hasConflict && 'overlaps',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.wrapper,
        {
          top,
          height: Math.min(getBlockHeight(block), GRID_HEIGHT - top),
          transform: [{ translateX: pan.x }, { translateY: pan.y }],
        },
        dragging && styles.dragging,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          getSubjectLabel(block),
          blockTimeRange(block),
          isBlockDone(block) && 'done',
          hasConflict && 'overlaps another block',
        ]
          .filter(Boolean)
          .join(', ')}
        onPressIn={() => {
          moved.current = false;
        }}
        onPress={() => {
          if (!moved.current) onPress(block);
        }}
        style={[
          styles.block,
          {
            backgroundColor: colors.surface,
            borderColor: hasConflict ? colors.error : dragging ? colors.primary : colors.border,
            borderLeftColor: block.color,
          },
        ]}
      >
        <Mark done={isBlockDone(block)} style={styles.title}>
          {getSubjectLabel(block)}
        </Mark>
        {block.durationMinutes >= 45 && (
          <Text style={[styles.time, { color: hasConflict ? colors.error : colors.textSecondary }]} numberOfLines={1}>
            {details}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 2, right: 2, paddingBottom: 2 },
  dragging: { zIndex: 3, opacity: 0.9 },
  block: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: RADIUS.mark,
    paddingLeft: SPACE.sm,
    paddingRight: SPACE.xs,
    paddingTop: SPACE.xs,
  },
  title: { fontSize: TYPE.caption, lineHeight: 18 },
  time: { fontSize: 12, lineHeight: 17 },
});
