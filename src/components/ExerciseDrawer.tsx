import { Suspense, lazy, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Body1,
  Button,
  Caption1,
  Divider,
  DrawerBody,
  DrawerHeader,
  DrawerHeaderTitle,
  Dropdown,
  Field,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  OptionGroup,
  OverlayDrawer,
  Slider,
  Tab,
  TabList,
  Tag,
  TagGroup,
  ToggleButton,
  Tooltip,
  ToolbarButton,
  Toolbar,
  ToolbarDivider,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  ArrowRotateClockwiseRegular,
  CubeRegular,
  DismissRegular,
  ImageRegular,
  PauseRegular,
  PlayRegular,
  StarFilled,
  StarRegular,
} from '@fluentui/react-icons';
import { AnimatedFigure } from '../anim/Figure';
import type { CameraPreset } from '../anim/Viewer3D';
import { EQUIPMENT, versionFor, type Equipment, type Exercise } from '../data/exercises';
import { EquipmentBadge, SectionBadge } from './badges';
import { useMediaQuery } from '../hooks';

const Viewer3D = lazy(() => import('../anim/Viewer3D'));

const PRESETS: { value: CameraPreset; label: string }[] = [
  { value: 'angle', label: 'Angle' },
  { value: 'front', label: 'Front' },
  { value: 'side', label: 'Side' },
  { value: 'back', label: 'Back' },
  { value: 'top', label: 'Top' },
];

/** More versions than this go in a dropdown grouped by equipment */
const MAX_TABS = 5;

/** General guidance shown with every exercise */
const BEFORE = [
  'Warm up for about 5 minutes, then do 1 or 2 light sets of the exercise.',
  'Pick a weight you can move with good form, with 1 to 3 reps left at the end of a set.',
  'Breathe out as you lift and in as you lower. Do not hold your breath for long.',
  'Tired muscles are normal. Stop for sharp pain, pain that spreads down an arm or leg, numbness, dizziness, or chest pain, and get medical help if it does not pass.',
  'New to training, pregnant, injured or living with a health condition? Ask a doctor or physical therapist first.',
];

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    paddingBottom: tokens.spacingVerticalXXL,
    overflowX: 'hidden',
    '& > *': { flexShrink: 0 },
  },
  stage: {
    aspectRatio: '6 / 5',
    width: '100%',
    maxHeight: '52vh',
    flexShrink: 0,
    boxSizing: 'border-box',
    borderRadius: tokens.borderRadiusXLarge,
    background: `radial-gradient(circle at 50% 35%, ${tokens.colorNeutralBackground1} 0%, ${tokens.colorNeutralBackground3} 100%)`,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    overflow: 'hidden',
    position: 'relative',
  },
  hint: {
    position: 'absolute',
    left: tokens.spacingHorizontalM,
    bottom: tokens.spacingVerticalS,
    color: tokens.colorNeutralForeground3,
    pointerEvents: 'none',
  },
  viewbar: { flexWrap: 'wrap', padding: 0, rowGap: tokens.spacingVerticalXS },
  controls: { display: 'flex', alignItems: 'flex-end', gap: tokens.spacingHorizontalL, flexWrap: 'wrap' },
  slider: { flexGrow: 1, minWidth: '160px' },
  badges: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalXS },
  summary: { color: tokens.colorNeutralForeground2 },
  list: { margin: 0, paddingLeft: '1.3em', display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalS },
  legend: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, color: tokens.colorNeutralForeground3 },
  swatch: { width: '12px', height: '12px', borderRadius: '50%', backgroundColor: tokens.colorPaletteRedBackground3 },
  note: { color: tokens.colorNeutralForeground3, marginBottom: tokens.spacingVerticalS },
  tabs: { flexWrap: 'wrap' },
  listbox: { maxHeight: '60vh' },
  star: { color: tokens.colorPaletteMarigoldForeground1 },
});

export function ExerciseDrawer({
  exercise,
  chosen,
  open,
  onClose,
  favorite,
  onToggleFavorite,
}: {
  exercise: Exercise | null;
  /** equipment picked in the filter: opens on a version that uses it */
  chosen: Equipment[];
  open: boolean;
  onClose: () => void;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
}) {
  const s = useStyles();
  const mobile = useMediaQuery('(max-width: 640px)');
  const [variant, setVariant] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [preset, setPreset] = useState<CameraPreset>('angle');
  const [presetNonce, setPresetNonce] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    setVariant(exercise ? versionFor(exercise, chosen) : 0);
    setPlaying(true);
    setPreset('angle');
    // only when another exercise opens or the filter changes, not while a version is being read
  }, [exercise?.id, chosen]);

  const pickPreset = (p: CameraPreset) => {
    setPreset(p);
    setPresetNonce((n) => n + 1);
    setAutoRotate(false);
  };

  // the index can belong to the previous exercise for one render
  const current = exercise && (exercise.variants[variant] ?? exercise.variants[0]);

  return (
    <OverlayDrawer
      open={open}
      onOpenChange={(_, d) => !d.open && onClose()}
      position={mobile ? 'bottom' : 'end'}
      size={mobile ? 'full' : 'medium'}
      aria-label={exercise ? `${exercise.name} details` : 'Exercise details'}
    >
      {exercise && current && (
        <>
          <DrawerHeader>
            <DrawerHeaderTitle
              action={
                <>
                  <Tooltip content={favorite ? 'Remove from favorites' : 'Add to favorites'} relationship="label">
                    <ToggleButton
                      appearance="subtle"
                      checked={favorite}
                      icon={favorite ? <StarFilled className={s.star} /> : <StarRegular />}
                      onClick={() => onToggleFavorite(exercise.id)}
                    />
                  </Tooltip>
                  <Button appearance="subtle" aria-label="Close" icon={<DismissRegular />} onClick={onClose} />
                </>
              }
            >
              {exercise.name}
            </DrawerHeaderTitle>
          </DrawerHeader>
          <DrawerBody className={s.body}>
            <div className={s.badges}>
              {exercise.sections.map((x) => (
                <SectionBadge key={x} value={x} />
              ))}
              {current.equipment.map((x) => (
                <EquipmentBadge key={x} value={x} />
              ))}
            </div>

            {exercise.variants.length > MAX_TABS ? (
              <Field label={`Version (${exercise.variants.length} to choose from)`}>
                <Dropdown
                  value={current.label}
                  selectedOptions={[String(variant)]}
                  onOptionSelect={(_, d) => setVariant(Number(d.optionValue ?? variant))}
                  listbox={{ className: s.listbox }}
                >
                  {EQUIPMENT.map((eq) => {
                    const items = exercise.variants.map((v, i) => ({ v, i })).filter(({ v }) => v.equipment[0] === eq);
                    return items.length > 0 && (
                      <OptionGroup key={eq} label={eq}>
                        {items.map(({ v, i }) => (
                          <Option key={v.label} value={String(i)}>
                            {v.label}
                          </Option>
                        ))}
                      </OptionGroup>
                    );
                  })}
                </Dropdown>
              </Field>
            ) : (
              exercise.variants.length > 1 && (
                <TabList className={s.tabs} selectedValue={String(variant)} onTabSelect={(_, d) => setVariant(Number(d.value))} size="small" appearance="subtle-circular">
                  {exercise.variants.map((v, i) => (
                    <Tab key={v.label} value={String(i)}>
                      {v.label}
                    </Tab>
                  ))}
                </TabList>
              )
            )}

            <div className={s.stage}>
              {mode === '3d' ? (
                <Suspense
                  fallback={<AnimatedFigure anim={current.anim} playing={playing} speed={speed} title="Loading 3D view" />}
                >
                  <Viewer3D
                    key={exercise.id}
                    anim={current.anim}
                    playing={playing}
                    speed={speed}
                    preset={preset}
                    presetNonce={presetNonce}
                    autoRotate={autoRotate}
                    title={`${exercise.name} (${current.label}) 3D animation`}
                  />
                  <Caption1 className={s.hint}>Drag to rotate · scroll or pinch to zoom</Caption1>
                </Suspense>
              ) : (
                <AnimatedFigure
                  key={`${exercise.id}-${variant}`}
                  anim={current.anim}
                  playing={playing}
                  speed={speed}
                  title={`${exercise.name} (${current.label}) animation`}
                />
              )}
            </div>

            <Toolbar aria-label="View" size="small" className={s.viewbar}>
              <ToolbarButton
                aria-label={mode === '3d' ? 'Showing 3D. Switch to flat 2D view' : 'Showing 2D. Switch to rotatable 3D view'}
                appearance="subtle"
                icon={mode === '3d' ? <CubeRegular /> : <ImageRegular />}
                onClick={() => setMode((m) => (m === '3d' ? '2d' : '3d'))}
              >
                {mode === '3d' ? '3D' : '2D'}
              </ToolbarButton>
              {mode === '3d' && (
                <>
                  <ToolbarDivider />
                  {PRESETS.map((p) => (
                    <ToolbarButton
                      key={p.value}
                      appearance={preset === p.value ? 'primary' : 'subtle'}
                      aria-pressed={preset === p.value}
                      onClick={() => pickPreset(p.value)}
                    >
                      {p.label}
                    </ToolbarButton>
                  ))}
                  <ToolbarDivider />
                  <Tooltip content="Slowly orbit around the figure" relationship="description">
                    <ToolbarButton
                      appearance={autoRotate ? 'primary' : 'subtle'}
                      aria-pressed={autoRotate}
                      icon={<ArrowRotateClockwiseRegular />}
                      onClick={() => setAutoRotate((a) => !a)}
                    >
                      Auto-rotate
                    </ToolbarButton>
                  </Tooltip>
                </>
              )}
            </Toolbar>

            <div className={s.controls}>
              <Button
                appearance="primary"
                icon={playing ? <PauseRegular /> : <PlayRegular />}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? 'Pause' : 'Play'}
              </Button>
              <Field label={`Speed: ${speed.toFixed(2).replace(/0$/, '')}×`} className={s.slider}>
                <Slider min={0.25} max={2} step={0.25} value={speed} onChange={(_, d) => setSpeed(d.value)} />
              </Field>
            </div>
            <div className={s.legend}>
              <span className={s.swatch} />
              <Caption1>Highlighted = target muscles</Caption1>
            </div>

            <Body1 className={s.summary}>{exercise.summary}</Body1>

            {exercise.sections.length > 1 && (
              <MessageBar intent="info">
                <MessageBarBody>This exercise appears in {exercise.sections.length} sections: {exercise.sections.join(', ')}.</MessageBarBody>
              </MessageBar>
            )}

            {exercise.safety && (
              <MessageBar intent="warning" layout="multiline">
                <MessageBarBody>
                  <MessageBarTitle>Stay safe</MessageBarTitle>
                  {exercise.safety}
                </MessageBarBody>
              </MessageBar>
            )}

            <Divider />

            <Accordion multiple collapsible defaultOpenItems={['how', 'tips', 'easier']}>
              <AccordionItem value="how">
                <AccordionHeader size="large">How to do it{exercise.variants.length > 1 ? `: ${current.label}` : ''}</AccordionHeader>
                <AccordionPanel>
                  <ol className={s.list}>
                    {(current.steps ?? exercise.steps).map((x) => (
                      <li key={x}>
                        <Body1>{x}</Body1>
                      </li>
                    ))}
                  </ol>
                </AccordionPanel>
              </AccordionItem>
              <AccordionItem value="tips">
                <AccordionHeader size="large">Tips</AccordionHeader>
                <AccordionPanel>
                  <ul className={s.list}>
                    {(current.tips ?? exercise.tips).map((x) => (
                      <li key={x}>
                        <Body1>{x}</Body1>
                      </li>
                    ))}
                  </ul>
                </AccordionPanel>
              </AccordionItem>
              {exercise.easier && (
                <AccordionItem value="easier">
                  <AccordionHeader size="large">Make it easier</AccordionHeader>
                  <AccordionPanel>
                    <Body1>{exercise.easier}</Body1>
                  </AccordionPanel>
                </AccordionItem>
              )}
              <AccordionItem value="before">
                <AccordionHeader size="large">Before you start</AccordionHeader>
                <AccordionPanel>
                  <ul className={s.list}>
                    {BEFORE.map((x) => (
                      <li key={x}>
                        <Body1>{x}</Body1>
                      </li>
                    ))}
                  </ul>
                </AccordionPanel>
              </AccordionItem>
              <AccordionItem value="muscles">
                <AccordionHeader size="large">Muscles worked</AccordionHeader>
                <AccordionPanel>
                  <Caption1 block className={s.note}>
                    Main muscles first, then the ones that assist.
                  </Caption1>
                  <TagGroup aria-label="Muscles worked">
                    {exercise.muscles.map((m) => (
                      <Tag key={m} size="small" appearance="brand">
                        {m}
                      </Tag>
                    ))}
                  </TagGroup>
                </AccordionPanel>
              </AccordionItem>
              {exercise.aka.length > 0 && (
                <AccordionItem value="aka">
                  <AccordionHeader size="large">Also known as</AccordionHeader>
                  <AccordionPanel>
                    <TagGroup aria-label="Other names">
                      {exercise.aka.map((m) => (
                        <Tag key={m} size="small" appearance="outline">
                          {m}
                        </Tag>
                      ))}
                    </TagGroup>
                  </AccordionPanel>
                </AccordionItem>
              )}
            </Accordion>
          </DrawerBody>
        </>
      )}
    </OverlayDrawer>
  );
}
