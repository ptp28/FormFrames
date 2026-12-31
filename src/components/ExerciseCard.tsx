import {
  Button,
  Caption1,
  Card,
  CardFooter,
  CardHeader,
  CardPreview,
  Text,
  Tooltip,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { StarFilled, StarRegular } from '@fluentui/react-icons';
import { AnimatedFigure } from '../anim/Figure';
import { versionFor, type Equipment, type Exercise } from '../data/exercises';
import { EquipmentBadge } from './badges';

const useStyles = makeStyles({
  card: {
    height: '100%',
    transitionProperty: 'transform, box-shadow',
    transitionDuration: tokens.durationNormal,
    ':hover': { transform: 'translateY(-2px)', boxShadow: tokens.shadow16 },
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0s', ':hover': { transform: 'none' } },
  },
  preview: {
    aspectRatio: '6 / 5',
    background: `linear-gradient(180deg, ${tokens.colorNeutralBackground2} 0%, ${tokens.colorNeutralBackground3} 100%)`,
    borderRadius: tokens.borderRadiusMedium,
    overflow: 'hidden',
  },
  name: { lineHeight: tokens.lineHeightBase300 },
  muscles: { color: tokens.colorNeutralForeground3 },
  footer: { flexWrap: 'wrap', gap: tokens.spacingHorizontalXS, marginTop: 'auto' },
  ways: { color: tokens.colorNeutralForeground3, marginLeft: 'auto' },
  star: { color: tokens.colorPaletteMarigoldForeground1 },
});

export function ExerciseCard({
  exercise,
  playing,
  chosen,
  favorite,
  onToggleFavorite,
  onOpen,
  index,
}: {
  exercise: Exercise;
  playing: boolean;
  /** equipment picked in the filter */
  chosen: Equipment[];
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (e: Exercise) => void;
  index: number;
}) {
  const s = useStyles();
  // the picked equipment first, then as many as fit on a line or two
  const tags = [...exercise.equipment].sort((a, b) => Number(chosen.includes(b)) - Number(chosen.includes(a)));
  const shown = tags.slice(0, 3);
  const ways = exercise.variants.length;
  return (
    <Card className={s.card} onClick={() => onOpen(exercise)} aria-label={`${exercise.name}. Open details`}>
      <CardPreview className={s.preview}>
        <AnimatedFigure anim={exercise.variants[versionFor(exercise, chosen)].anim} playing={playing} title={`${exercise.name} animation`} offset={(index % 5) * 0.37} />
      </CardPreview>
      <CardHeader
        header={
          <Text weight="semibold" size={400} className={s.name}>
            {exercise.name}
          </Text>
        }
        description={<Caption1 className={s.muscles}>{exercise.muscles.slice(0, 3).join(' · ')}</Caption1>}
        action={
          <Tooltip content={favorite ? 'Remove from favorites' : 'Add to favorites'} relationship="label">
            <Button
              appearance="transparent"
              icon={favorite ? <StarFilled className={s.star} /> : <StarRegular />}
              aria-pressed={favorite}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(exercise.id);
              }}
            />
          </Tooltip>
        }
      />
      <CardFooter className={s.footer}>
        {shown.map((eq) => (
          <EquipmentBadge key={eq} value={eq} size="small" />
        ))}
        {tags.length > shown.length && (
          <Tooltip content={tags.slice(3).join(', ')} relationship="description">
            <Caption1 className={s.muscles}>+{tags.length - shown.length}</Caption1>
          </Tooltip>
        )}
        {ways > 1 && <Caption1 className={s.ways}>{ways} versions</Caption1>}
      </CardFooter>
    </Card>
  );
}
