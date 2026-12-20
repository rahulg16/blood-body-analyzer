/**
 * src/features/report/components/ReviewExtractedValues.tsx
 *
 * Plan 03: Review extracted marker values before analysis.
 *
 * - Renders editable rows (desktop table; stacked cards on mobile).
 * - Row state (`clear | needs_review | invalid`) from parser confidence +
 *   Zod validation + value normalization.
 * - Actions: edit fields, remap marker, remove row, add marker.
 * - `Confirm & Analyze` sends `ANALYZE_REPORT` to the report worker and
 *   advances to `results` on `ANALYZE_SUCCESS`.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { z } from 'zod';
import {
  Alert,
  Button,
  Card,
  Collapse,
  Container,
  Group,
  Stack,
  Table,
  TableTbody,
  TableTd,
  TableThead,
  TableTh,
  TableTr,
  Text,
  TextInput,
  NumberInput,
  Select,
  Tooltip,
  Title,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  Plus,
  AlertTriangle,
  Trash2,
  Info,
} from 'lucide-react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import {
  normalizeMarkerValue,
  buildReferenceRange,
  validateReferenceRange,
} from '../../../domain/markers/normalize';
import {
  getMarkerById,
  getMarkerOptions,
  markerLabel,
  type MarkerEntry,
} from '../../../domain/markers/markerDictionary';
import type { ParsedMarkerCandidate, ReferenceRange } from '../../../types/marker';
import type { ConfirmedMarker } from '../../../types/report';
import { MarkerStatusBadge, RowState } from './MarkerStatusBadge';
import { ErrorState } from '../../../components/common/ErrorState';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ReviewRow {
  id: string;
  markerId: string;
  name: string;
  value: number | undefined;
  unit: string | undefined;
  refRangeText: string;
  rawValue: string | undefined;
  rawLine: string;
  page: number | undefined;
  confidence: number;
  source: 'pdf' | 'sample' | 'manual';
}

interface ReviewRowHandlers {
  onUpdate: (index: number, patch: Partial<ReviewRow>) => void;
  onRemove: (index: number) => void;
}

// Zod drives row-level validation (row state) and confirm-time validation.
const reviewRowSchema = z.object({
  markerId: z.string().trim().min(1, 'Marker is required'),
  name: z.string().trim().min(1, 'Name is required'),
  value: z
    .preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
      z.number().optional()
    )
    .optional(),
  unit: z.string().optional(),
  refRangeText: z.string().optional(),
});

const CONFIDENCE_REVIEW_THRESHOLD = 0.7;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rowFromCandidate(
  candidate: ParsedMarkerCandidate,
  source: 'pdf' | 'sample' | 'manual'
): ReviewRow {
  return {
    id: candidate.id,
    markerId: candidate.markerId ?? candidate.name,
    name: candidate.name,
    value: candidate.value,
    unit: candidate.unit,
    refRangeText: rangeToText(candidate.refRange),
    rawValue: candidate.rawValue,
    rawLine: candidate.rawLine,
    page: candidate.page,
    confidence: candidate.confidence,
    source,
  };
}

function rangeToText(range?: ReferenceRange | null): string {
  if (!range) return '';
  if (range.text) return range.text;
  if (range.min !== undefined && range.max !== undefined) {
    return `${range.min} – ${range.max}${range.unit ? ` ${range.unit}` : ''}`;
  }
  if (range.min !== undefined) return `≥ ${range.min}${range.unit ? ` ${range.unit}` : ''}`;
  if (range.max !== undefined) return `≤ ${range.max}${range.unit ? ` ${range.unit}` : ''}`;
  return '';
}

function rangeTextFromEntry(entry: MarkerEntry): string {
  const { typicalRange } = entry;
  if (!typicalRange) return '';
  if (typicalRange.min !== undefined && typicalRange.max !== undefined) {
    return `${typicalRange.min} – ${typicalRange.max}${typicalRange.unit ? ` ${typicalRange.unit}` : ''}`;
  }
  return '';
}

function computeRowState(row: ReviewRow): RowState {
  const validation = reviewRowSchema.safeParse({
    markerId: row.markerId,
    name: row.name,
    value: row.value,
    unit: row.unit,
    refRangeText: row.refRangeText,
  });
  const norm = normalizeMarkerValue(
    row.value === undefined ? '' : String(row.value),
    row.unit,
    row.markerId
  );
  const range = row.refRangeText
    ? buildReferenceRange(row.refRangeText, row.unit, 'manual')
    : undefined;
  const rangeValid = validateReferenceRange(range);

  if (!validation.success || !norm.safe || !rangeValid.valid) return 'invalid';
  if (
    row.confidence < CONFIDENCE_REVIEW_THRESHOLD ||
    norm.flags.length > 0 ||
    (row.value === undefined && !norm.text)
  ) {
    return 'needs_review';
  }
  return 'clear';
}

function rowToConfirmed(row: ReviewRow): ConfirmedMarker {
  return {
    id: row.id,
    markerId: row.markerId,
    name: row.name,
    value: row.value,
    unit: row.unit || undefined,
    refRange: row.refRangeText
      ? buildReferenceRange(row.refRangeText, row.unit, 'manual')
      : undefined,
    source: row.source,
    confidence: row.confidence,
    rawLine: row.rawLine,
  };
}

// ---------------------------------------------------------------------------
// Single row (renders a table row on desktop, a stacked card on mobile)
// ---------------------------------------------------------------------------

interface ReviewRowProps {
  row: ReviewRow;
  index: number;
  markerOptions: Array<{ value: string; label: string }>;
  isMobile: boolean;
  handlers: ReviewRowHandlers;
}

function ReviewRow({ row, index, markerOptions, isMobile, handlers }: ReviewRowProps) {
  const { onUpdate, onRemove } = handlers;
  const [openDetail, setOpenDetail] = useState(false);
  const state = computeRowState(row);

  const coerceNumber = (value: string | number | undefined): number | undefined => {
    if (value === undefined || value === '') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const toggleDetail = () => setOpenDetail((prev) => !prev);

  const handleRemap = (value: string | null) => {
    if (!value) return;
    const entry = getMarkerById(value);
    if (!entry) return;
    onUpdate(index, {
      markerId: value,
      name: markerLabel(value),
      unit: entry.defaultUnit ?? undefined,
      refRangeText: rangeTextFromEntry(entry),
    });
  };

  const field = (label: string, input: ReactNode) => (
    <Stack gap="xs">
      <Text size="xs" fw={600} c="dimmed">
        {label}
      </Text>
      {input}
    </Stack>
  );

  const common = (
    <>
      {field('Marker name', (
        <TextInput
          required
          label="Marker name"
          value={row.name}
          onChange={(event) => onUpdate(index, { name: event.target.value })}
        />
      ))}
      {field('Remap to', (
        <Select
          label="Remap marker"
          data={markerOptions}
          value={row.markerId}
          onChange={handleRemap}
          searchable
          placeholder="Choose a marker"
        />
      ))}
      {field('Value', (
        <NumberInput
          label="Value"
          value={row.value}
          onChange={(value) => onUpdate(index, { value: coerceNumber(value) })}
          placeholder="0"
        />
      ))}
      {field('Unit', (
        <TextInput
          label="Unit"
          value={row.unit ?? ''}
          onChange={(event) => onUpdate(index, { unit: event.target.value || undefined })}
        />
      ))}
      {field('Reference range', (
        <TextInput
          label="Reference range"
          value={row.refRangeText}
          placeholder="e.g. 70 – 100 mg/dL"
          onChange={(event) => onUpdate(index, { refRangeText: event.target.value })}
        />
      ))}
    </>
  );

  if (isMobile) {
    return (
      <Card p="md" shadow="sm" withBorder mb="md" key={row.id}>
        <Group justify="space-between" align="center" mb="md" wrap="wrap">
          <Text fw={700}>{row.name}</Text>
          <MarkerStatusBadge state={state} size="xs" />
        </Group>
        {common}
        <Group justify="space-between" wrap="wrap" mt="md">
          <Button
            variant="subtle"
            size="xs"
            onClick={toggleDetail}
            aria-label={openDetail ? 'Collapse details' : 'Show details'}
            leftSection={openDetail ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          >
            {openDetail ? 'Hide details' : 'Show details'}
          </Button>
          <Button
            variant="outline"
            color="red"
            size="xs"
            onClick={() => onRemove(index)}
            aria-label={`Remove ${row.name}`}
            leftSection={<Trash2 size={14} />}
          >
            Remove
          </Button>
        </Group>
        {openDetail && (
          <Collapse in={openDetail} mt="sm">
            <Stack gap="xs">
              <Text size="xs" c="dimmed">
                <b>Raw line:</b> {' '}
                {row.rawLine || '(none)'}
              </Text>
              {row.page !== undefined && (
                <Text size="xs" c="dimmed">
                  <b>Page:</b> {' '}
                  {row.page + 1}
                </Text>
              )}
              <Text size="xs" c="dimmed">
                <b>Source:</b> {' '}
                {row.source}
              </Text>
              <Text size="xs" c="dimmed">
                <b>Confidence:</b> {' '}
                {(row.confidence * 100).toFixed(0)}%
              </Text>
            </Stack>
          </Collapse>
        )}
      </Card>
    );
  }

  return (
    <>
      <TableTr key={row.id}>
        <TableTd style={{ minWidth: 220 }}>{common}</TableTd>
        <TableTd>
          <NumberInput
            label="Value"
            value={row.value}
            onChange={(value) => onUpdate(index, { value: coerceNumber(value) })}
            placeholder="0"
            style={{ width: 120 }}
          />
        </TableTd>
        <TableTd>
          <TextInput
            label="Unit"
            value={row.unit ?? ''}
            onChange={(event) => onUpdate(index, { unit: event.target.value || undefined })}
            style={{ width: 110 }}
          />
        </TableTd>
        <TableTd>
          <TextInput
            label="Reference range"
            value={row.refRangeText}
            placeholder="e.g. 70 – 100 mg/dL"
            onChange={(event) => onUpdate(index, { refRangeText: event.target.value })}
            style={{ width: 170 }}
          />
        </TableTd>
        <TableTd>
          <Tooltip
            label={
              state === 'clear'
                ? 'No issues detected'
                : state === 'needs_review'
                  ? 'Review this row'
                  : 'Invalid row — fix before confirming'
            }
          >
            <MarkerStatusBadge state={state} size="xs" />
          </Tooltip>
          <Text size="xs" c="dimmed">
            {(row.confidence * 100).toFixed(0)}% confidence
          </Text>
        </TableTd>
        <TableTd style={{ width: 210 }}>
          <Group justify="flex-end" gap="xs" wrap="wrap">
            <Button
              variant="subtle"
              size="xs"
              onClick={toggleDetail}
              aria-label={openDetail ? 'Collapse details' : 'Show details'}
              leftSection={openDetail ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            >
              {openDetail ? 'Hide' : 'Show'}
            </Button>
            <Button
              variant="outline"
              color="red"
              size="xs"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${row.name}`}
              leftSection={<Trash2 size={14} />}
            >
              Remove
            </Button>
          </Group>
        </TableTd>
      </TableTr>

      {/* Raw extracted line detail, expanded below the row on desktop. */}
      {openDetail && (
        <TableTr key={`${row.id}-detail`}>
          <TableTd colSpan={6}>
            <Collapse in={openDetail} mt="sm">
              <Stack gap="xs" p="xs">
                <Text size="xs" c="dimmed">
                  <b>Raw line:</b> {' '}
                  {row.rawLine || '(none)'}
                </Text>
                {row.page !== undefined && (
                  <Text size="xs" c="dimmed">
                    <b>Page:</b> {' '}
                    {row.page + 1}
                  </Text>
                )}
                <Text size="xs" c="dimmed">
                  <b>Source:</b> {' '}
                  {row.source}
                </Text>
                <Text size="xs" c="dimmed">
                  <b>Confidence:</b> {' '}
                  {(row.confidence * 100).toFixed(0)}%
                </Text>
              </Stack>
            </Collapse>
          </TableTd>
        </TableTr>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ReviewExtractedValues() {
  const {
    parsedReport,
    analysisStatus,
    analysisError,
    confirmReviewedMarkers,
    setStep,
    resetFlow,
    loadSampleReport,
  } = useAnalyzerStore((state) => ({
    parsedReport: state.parsedReport,
    analysisStatus: state.analysisStatus,
    analysisError: state.analysisError,
    confirmReviewedMarkers: state.confirmReviewedMarkers,
    setStep: state.setStep,
    resetFlow: state.resetFlow,
    loadSampleReport: state.loadSampleReport,
  }));

  const reportSource = parsedReport?.sourceMeta.source ?? 'pdf';
  const isMobile = useMediaQuery('(max-width: 767px)');
  const markerOptions = useMemo(() => getMarkerOptions(), []);

  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [adding, setAdding] = useState(false);
  const [newMarkerId, setNewMarkerId] = useState('');
  const [newValue, setNewValue] = useState<number | undefined>(undefined);
  const [newUnit, setNewUnit] = useState('');

  // (Re)build editable rows whenever the parsed report changes.
  useEffect(() => {
    const next = (parsedReport?.markers ?? []).map((c) =>
      rowFromCandidate(c, reportSource)
    );
    setRows((current) =>
      current.length === 0 || JSON.stringify(current) !== JSON.stringify(next) ? next : current
    );
  }, [parsedReport, reportSource]);

  const onUpdate = useCallback(
    (index: number, patch: Partial<ReviewRow>) => {
      setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    },
    []
  );
  const onRemove = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const rowStates = useMemo(
    () => rows.map((row) => computeRowState(row)),
    [rows]
  );
  const hasInvalid = rowStates.some((s) => s === 'invalid');
  const isAnalyzing = analysisStatus === 'analyzing';

  const handleConfirm = async () => {
    if (hasInvalid || isAnalyzing || rows.length === 0) return;
    await confirmReviewedMarkers(rows.map(rowToConfirmed));
  };

  const handleAddMarker = () => {
    if (!newMarkerId) return;
    const entry = getMarkerById(newMarkerId);
    const row: ReviewRow = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      markerId: newMarkerId,
      name: entry ? markerLabel(newMarkerId) : newMarkerId,
      value: newValue,
      unit: newUnit || entry?.defaultUnit || undefined,
      refRangeText: entry ? rangeTextFromEntry(entry) : '',
      rawValue: newValue === undefined ? '' : String(newValue),
      rawLine: 'manual entry',
      page: undefined,
      confidence: 1,
      source: 'manual',
    };
    setRows((prev) => [...prev, row]);
    setAdding(false);
    setNewMarkerId('');
    setNewValue(undefined);
    setNewUnit('');
  };

  const handleLoadSample = () => {
    void loadSampleReport();
  };

  const navButtons = (
    <Group gap="sm" wrap="wrap" justify="center">
      <Button variant="outline" size="sm" onClick={() => setStep('upload')} disabled={isAnalyzing}>
        Back to upload
      </Button>
      <Button variant="outline" size="sm" onClick={() => setStep('profile')} disabled={isAnalyzing}>
        Edit profile
      </Button>
      <Button variant="outline" color="red" size="sm" onClick={resetFlow} disabled={isAnalyzing}>
        Start over
      </Button>
    </Group>
  );

  const banner = (
    <Alert color="blue" variant="light" my="md" icon={<Info size={16} />}>
      <Text fw={700}>We read your report automatically.</Text>
      <Text size="sm">Please review highlighted rows before analysis.</Text>
    </Alert>
  );

  const addFormProps = {
    markerId: newMarkerId,
    value: newValue,
    unit: newUnit,
    onChangeMarkerId: (value: string) => setNewMarkerId(value),
    onChangeValue: (value: number | undefined) => setNewValue(value),
    onChangeUnit: (value: string) => setNewUnit(value),
    onAdd: handleAddMarker,
    onCancel: () => setAdding(false),
    disabled: isAnalyzing || !newMarkerId,
  } as const;

  // ---- No markers extracted: manual-entry CTA + sample report option ----
  if (!parsedReport || parsedReport.markers.length === 0) {
    const warnings = parsedReport?.warnings ?? [];
    const noText = parsedReport?.sourceMeta.extractedTextAvailable === false;
    return (
      <Container size="xl" px="md">
        {banner}
        {analysisStatus === 'error' ? (
          <ErrorState
            title="Analysis failed"
            message={analysisError ?? 'Unknown error'}
            retryLabel="Try again"
            onRetry={handleConfirm}
          />
        ) : null}
        <Card p="xl" shadow="sm" withBorder>
          <Title order={3}>
            {noText
              ? 'No extractable text in this PDF'
              : parsedReport
              ? 'No markers were extracted'
              : 'No report loaded'}
          </Title>
          <Text size="sm" c="dimmed" mt="xs">
            {noText
              ? 'The PDF may be a scanned image. Text extraction is not supported in this phase.'
              : 'No markers could be auto-detected. You can add markers manually or try the sample report.'}
          </Text>
          {warnings.length > 0 && (
            <Stack gap="xs" align="start" mt="md">
              {warnings.map((w, i) => (
                <Text key={i} size="sm" c="dimmed">
                  • {w}
                </Text>
              ))}
            </Stack>
          )}
          <Group justify="center" gap="sm" wrap="wrap" mt="xl">
            <Button
              variant="teal"
              leftSection={<Plus size={16} />}
              onClick={() => setAdding(true)}
              disabled={isAnalyzing}
            >
              Add marker manually
            </Button>
            <Button
              variant="outline"
              leftSection={<AlertTriangle size={16} />}
              onClick={handleLoadSample}
              disabled={isAnalyzing}
            >
              Use sample report
            </Button>
          </Group>
          {navButtons}
        </Card>
        {adding && <AddMarkerForm {...addFormProps} />}
      </Container>
    );
  }

  // ---- All rows removed: nothing to confirm ----
  if (rows.length === 0) {
    return (
      <Container size="xl" px="md">
        {banner}
        <Card p="xl" shadow="sm" withBorder>
          <Text fw={700}>All marker rows were removed.</Text>
          <Text size="sm" c="dimmed" mt="xs">
            Add at least one marker before running analysis.
          </Text>
          <Group justify="center" gap="sm" wrap="wrap" mt="xl">
            <Button variant="teal" leftSection={<Plus size={16} />} onClick={() => setAdding(true)} disabled={isAnalyzing}>
              Add marker manually
            </Button>
            <Button variant="outline" onClick={handleLoadSample} disabled={isAnalyzing}>
              Use sample report
            </Button>
          </Group>
          {navButtons}
        </Card>
        {adding && <AddMarkerForm {...addFormProps} />}
      </Container>
    );
  }

  // ---- Editable review list ----
  return (
    <Container size="xl" px="md">
      {banner}
      {analysisStatus === 'error' ? (
        <ErrorState
          title="Analysis failed"
          message={analysisError ?? 'Unknown error'}
          retryLabel="Try again"
          onRetry={handleConfirm}
        />
      ) : null}

      <Card p="md" shadow="sm" withBorder>
        <Text size="xs" c="dimmed">
          Rows marked <span style={{ color: '#f59e0b' }}><b>Needs review</b></span> should be checked;
          <span style={{ color: '#ef4444' }}><b>Invalid</b></span> rows block confirmation until fixed or removed.
        </Text>
        {isMobile ? (
          <Stack>
            {rows.map((row, i) => (
              <ReviewRow
                key={row.id}
                row={row}
                index={i}
                markerOptions={markerOptions}
                isMobile
                handlers={{ onUpdate, onRemove }}
              />
            ))}
            {adding && <AddMarkerForm {...addFormProps} />}
          </Stack>
        ) : (
          <Table>
            <TableThead>
              <TableTr>
                <TableTh>Marker</TableTh>
                <TableTh>Value</TableTh>
                <TableTh>Unit</TableTh>
                <TableTh>Reference range</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Actions</TableTh>
              </TableTr>
            </TableThead>
            <TableTbody>
              {rows.map((row, i) => (
                <ReviewRow
                  key={row.id}
                  row={row}
                  index={i}
                  markerOptions={markerOptions}
                  isMobile={false}
                  handlers={{ onUpdate, onRemove }}
                />
              ))}
            </TableTbody>
          </Table>
        )}
        {adding && !isMobile && <AddMarkerForm {...addFormProps} />}
      </Card>

      <Group justify="space-between" align="center" mt="xl" wrap="wrap">
        <Text size="sm" c="dimmed">
          {rows.length} marker row{rows.length !== 1 ? 's' : ''} •{' '}
          {rowStates.filter((s) => s === 'needs_review').length} needs review •{' '}
          {rowStates.filter((s) => s === 'invalid').length} invalid
        </Text>
        <Button
          variant="teal"
          disabled={hasInvalid || isAnalyzing || rows.length === 0}
          onClick={handleConfirm}
          leftSection={<Edit3 size={16} />}
        >
          {isAnalyzing ? 'Analyzing…' : 'Confirm & Analyze'}
        </Button>
      </Group>
      {navButtons}
    </Container>
  );
}

// ---------------------------------------------------------------------------
// "Add marker" inline form
// ---------------------------------------------------------------------------

interface AddMarkerFormProps {
  markerId: string;
  value: number | undefined;
  unit: string;
  onChangeMarkerId: (value: string) => void;
  onChangeValue: (value: number | undefined) => void;
  onChangeUnit: (value: string) => void;
  onAdd: () => void;
  onCancel: () => void;
  disabled: boolean;
}

function AddMarkerForm({
  markerId,
  value,
  unit,
  onChangeMarkerId,
  onChangeValue,
  onChangeUnit,
  onAdd,
  onCancel,
  disabled,
}: AddMarkerFormProps) {
  const coerceNumber = (value: string | number | undefined): number | undefined => {
    if (value === undefined || value === '') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  return (
    <Card p="md" shadow="xs" withBorder mt="md">
      <Stack>
        <Text size="xs" fw={600} c="dimmed">
          Add a missing marker
        </Text>
        <Group gap="xs" wrap="wrap">
          <Select
            label="Marker"
            data={getMarkerOptions()}
            value={markerId}
            onChange={(value) => onChangeMarkerId(value ?? '')}
            searchable
            placeholder="Choose a marker"
            style={{ flex: 1, minWidth: 160 }}
          />
          <NumberInput
            label="Value"
            value={value}
            onChange={(value) => onChangeValue(coerceNumber(value))}
            placeholder="0"
            style={{ flex: 1, minWidth: 120 }}
          />
          <TextInput
            label="Unit"
            value={unit}
            onChange={(event) => onChangeUnit(event.target.value)}
            placeholder="e.g. mg/dL"
            style={{ flex: 1, minWidth: 110 }}
          />
        </Group>
        <Group justify="flex-end" gap="xs" mt="md" wrap="wrap">
          <Button variant="outline" size="xs" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="teal" size="xs" disabled={disabled || !markerId} onClick={onAdd}>
            Add row
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
