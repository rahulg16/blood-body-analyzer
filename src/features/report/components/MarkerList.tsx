import React from 'react';
import { Tabs, TabsValue, TabsPanels } from '@mantine/core';
import { MarkerCard } from './MarkerCard';
import type { MarkerAnalysis } from '@/types/analysis';
import type { BodyPartId } from '@/types/body';
import { useAnalyzerStore } from '@/store/useAnalyzerStore';

/**
 * Filters markers by status and renders MarkerCard for each.
 *
 * Tabs: All / Good / Borderline / Needs attention / Concerning / No data
 * Part filtering: when a body part is selected, only show markers
 * related to that part.
 */
export interface MarkerListProps {
  markers: MarkerAnalysis[];
  onSelect: (markerId: string) => void;
  selectedMarkerId?: string;
  className?: string;
  onPartFocus?: (partId: BodyPartId) => void;
}

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'good', label: 'Good' },
  { value: 'borderline', label: 'Borderline' },
  { value: 'needs_attention', label: 'Needs attention' },
  { value: 'concerning', label: 'Concerning' },
  { value: 'unknown', label: 'No data' },
] as const;

/**
 * MarkerList - tabs-filtered list of marker cards with part-based filtering.
 */
export function MarkerList({
  markers,
  onSelect,
  selectedMarkerId,
  className,
}: MarkerListProps) {
  const [tab, setTab] = React.useState<'all' | 'good' | 'borderline' | 'needs_attention' | 'concerning' | 'unknown'>('all');
  const { selectedPartId } = useAnalyzerStore.getState();

  const filtered = React.useMemo(() => {
    if (tab === 'all') return markers;
    return markers.filter((m) => m.status === tab);
  }, [tab, markers]);

  // Further filter by selected part: only keep markers whose
  // relatedBodyParts includes the selected part.
  const partFiltered = React.useMemo(() => {
    if (!selectedPartId) return filtered;
    return filtered.filter((m) => m.relatedBodyParts?.includes(selectedPartId));
  }, [selectedPartId, filtered]);

  const displayPart = selectedPartId
    ? `Related to ${selectedPartId}`
    : 'All body parts';

  return (
    <Tabs
      value={tab as TabsValue}
      onChange={setTab}
      className={className}
      variant="outline"
    >
      {/* Part filter section displayed when a part is selected */}
      {selectedPartId && (
        <Tabs.Tab key="part-filter" value="part" disabled>
          <Tabs.Label style={{ fontWeight: 500, color: 'dimmed' }}>
            {displayPart}
          </Tabs.Label>
        </Tabs.Tab>
      )}

      {STATUS_TABS.map(({ value, label }) => (
        <Tabs.Tab key={value} value={value as TabsValue}>
          <Tabs.Label>{label}</Tabs.Label>
        </Tabs.Tab>
      ))}

      <TabsPanels>
        {STATUS_TABS.map(({ value }) => {
          const panelMarkers = value === 'part'
            ? partFiltered
            : filtered.filter((m) => m.status === value);
          return (
            <Tabs.Panel key={value}>
              {panelMarkers.length === 0 && (
                <Text size="sm" c="dimmed" style={{ textAlign: 'center', padding: '20px' }}>
                  {value === 'part'
                    ? 'No markers related to selected part.'
                    : 'No markers in this category.'}
                </Text>
              )}
              <div style={{ padding: '8px 0' }}>
                {panelMarkers.map((m) => (
                  <MarkerCard
                    key={m.markerId}
                    marker={m}
                    onSelect={onSelect}
                    selectedMarkerId={selectedMarkerId}
                    onPartFocus={onPartFocus}
                  />
                ))}
              </div>
            </Tabs.Panel>
          );
        })}
      </TabsPanels>
    </Tabs>
  );
}