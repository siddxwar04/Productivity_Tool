import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { PlannerBlock } from '../../types';
import { useTheme } from '../../theme/ThemeContext';
import {
  PLANNER_DAY_INDICES,
  PLANNER_DAY_LABELS,
  PLANNER_END_HOUR,
  PLANNER_ROW_HEIGHT,
  PLANNER_START_HOUR,
} from '../../types/planner';
import { findConflicts } from '../../services/planner/plannerUtils';
import { DraggableStudyBlock } from './DraggableStudyBlock';
import { isOnGrid, PLANNER_HOURS } from './plannerTime';

interface PlannerGridProps {
  /** One day fills the width. Several sit side by side and scroll sideways when they don't fit. */
  days: readonly number[];
  blocks: PlannerBlock[];
  /** Scroll here instead of to the working hours, for example to a block that was just added. */
  showHour?: number;
  onBlockPress: (block: PlannerBlock) => void;
  onBlockMove: (blockId: string, dayOfWeek: number, startHour: number, startMinute: number) => void;
}

const RAIL_WIDTH = 48;
const MIN_COLUMN_WIDTH = 96;
const GRID_HEIGHT = PLANNER_HOURS.length * PLANNER_ROW_HEIGHT;
const WORKDAY_START = 8;

export function PlannerGrid({ days, blocks, showHour, onBlockPress, onBlockMove }: PlannerGridProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const verticalRef = useRef<ScrollView>(null);
  const horizontalRef = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const single = days.length === 1;
  const columnWidth = Math.max(single ? 0 : MIN_COLUMN_WIDTH, (width - RAIL_WIDTH) / days.length);

  const now = new Date();
  const today = now.getDay();
  const nowHours = now.getHours() + now.getMinutes() / 60;
  const nowOnGrid = nowHours >= PLANNER_START_HOUR && nowHours < PLANNER_END_HOUR;

  const nowTop = (nowHours - PLANNER_START_HOUR) * PLANNER_ROW_HEIGHT;

  const visible = useMemo(() => blocks.filter((b) => isOnGrid(b) && days.includes(b.dayOfWeek)), [blocks, days]);
  const conflictIds = useMemo(
    () => new Set(blocks.filter((b) => findConflicts(blocks, b).length > 0).map((b) => b.id)),
    [blocks],
  );

  const scrollToHour = (hour: number) =>
    verticalRef.current?.scrollTo({
      y: Math.max(0, hour - PLANNER_START_HOUR) * PLANNER_ROW_HEIGHT + 2,
      animated: false,
    });

  const showWorkingHours = () => {
    if (showHour !== undefined) {
      scrollToHour(showHour - 1);
      return;
    }
    let hour = Math.min(WORKDAY_START, ...visible.map((b) => b.startHour));
    // Later in the day, today opens near the current time instead.
    if (single && days[0] === today && nowOnGrid) hour = Math.max(hour, Math.floor(nowHours) - 3);
    scrollToHour(hour);
  };

  useEffect(() => {
    if (showHour !== undefined) scrollToHour(showHour - 1);
  }, [showHour]);

  const showToday = () => {
    const index = days.indexOf(today);
    horizontalRef.current?.scrollTo({ x: Math.max(0, index - 1) * columnWidth, animated: false });
  };

  return (
    <View
      style={[styles.container, { borderColor: colors.border }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={StyleSheet.absoluteFill}>
        {!single && (
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Animated.View
              style={[styles.row, { transform: [{ translateX: Animated.multiply(scrollX, -1) }] }]}
            >
              {days.map((day) => (
                <View key={day} style={{ width: columnWidth }}>
                  <Text
                    style={[
                      styles.dayLabel,
                      day === today ? { color: colors.text, fontWeight: '700' } : { color: colors.textSecondary },
                    ]}
                  >
                    {PLANNER_DAY_LABELS[(PLANNER_DAY_INDICES as readonly number[]).indexOf(day)]}
                  </Text>
                </View>
              ))}
            </Animated.View>
          </View>
        )}

        <ScrollView
          ref={verticalRef}
          style={styles.fill}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          onLayout={showWorkingHours}
        >
          <View style={[styles.row, { height: GRID_HEIGHT }]}>
            <View style={styles.rail}>
              {PLANNER_HOURS.map((hour) => (
                <Text key={hour} style={[styles.hour, { color: colors.textMuted }]}>
                  {`${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`}
                </Text>
              ))}
            </View>

            {width > 0 && (
              <Animated.ScrollView
                ref={horizontalRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={16}
                onLayout={showToday}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
                  useNativeDriver: Platform.OS !== 'web',
                })}
              >
                {days.map((day) => (
                  <View
                    key={day}
                    style={[styles.column, { width: columnWidth, borderLeftColor: colors.border }]}
                  >
                    {PLANNER_HOURS.map((hour) => (
                      <View key={hour} style={[styles.hourLine, { borderTopColor: colors.border }]} />
                    ))}
                    {day === today && nowOnGrid && (
                      <>
                        <View style={[styles.nowLine, { top: nowTop, backgroundColor: colors.text }]} />
                        <View style={[styles.nowDot, { top: nowTop - 4, backgroundColor: colors.text }]} />
                      </>
                    )}
                    {visible
                      .filter((b) => b.dayOfWeek === day)
                      .map((block) => (
                        <DraggableStudyBlock
                          key={block.id}
                          block={block}
                          hasConflict={conflictIds.has(block.id)}
                          dayColumnWidth={single ? undefined : columnWidth}
                          onPress={onBlockPress}
                          onMove={onBlockMove}
                        />
                      ))}
                  </View>
                ))}
              </Animated.ScrollView>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fills whatever the screen has left, and the page scrolls when that is too little.
  container: { flexGrow: 1, flexShrink: 0, flexBasis: 0, minHeight: 320, borderTopWidth: 1, borderBottomWidth: 1 },
  fill: { flex: 1 },
  row: { flexDirection: 'row' },
  header: { marginLeft: RAIL_WIDTH, overflow: 'hidden', borderBottomWidth: 1 },
  dayLabel: { fontSize: 13, paddingVertical: 8, textAlign: 'center' },
  rail: { width: RAIL_WIDTH },
  hour: { height: PLANNER_ROW_HEIGHT, fontSize: 12, lineHeight: 16, paddingTop: 2 },
  column: { height: GRID_HEIGHT, borderLeftWidth: 1 },
  hourLine: { height: PLANNER_ROW_HEIGHT, borderTopWidth: 1 },
  // The line runs behind the blocks so it never strikes out a title. The dot stays on top.
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2 },
  nowDot: { position: 'absolute', left: 0, width: 10, height: 10, borderRadius: 5, zIndex: 2, pointerEvents: 'none' },
});
