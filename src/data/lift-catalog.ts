import type { CatalogLift, LiftCategory } from '../types/plan';

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function lift(
  name: string,
  category: LiftCategory,
  extras?: Partial<Pick<CatalogLift, 'trackedLift' | 'defaultSets' | 'defaultReps'>>,
): CatalogLift {
  return {
    id: `cat-${slug(name)}`,
    name,
    category,
    defaultSets: extras?.defaultSets ?? 3,
    defaultReps: extras?.defaultReps ?? '8–12',
    trackedLift: extras?.trackedLift,
  };
}

export const LIFT_CATEGORIES: LiftCategory[] = [
  'Upper Push',
  'Lower Push',
  'Upper Pull',
  'Lower Pull',
];

export const LIFT_CATALOG: CatalogLift[] = [
  // Upper Push
  lift('Barbell Bench Press', 'Upper Push', { trackedLift: 'bench', defaultSets: 3, defaultReps: '5' }),
  lift('Dumbbell Bench Press', 'Upper Push'),
  lift('Incline Barbell Bench Press', 'Upper Push'),
  lift('Incline Dumbbell Press', 'Upper Push'),
  lift('Decline Barbell Bench Press', 'Upper Push'),
  lift('Close-Grip Bench Press', 'Upper Push'),
  lift('Paused Bench Press', 'Upper Push', { trackedLift: 'bench', defaultSets: 3, defaultReps: '5' }),
  lift('Dumbbell Floor Press', 'Upper Push'),
  lift('Standing Barbell Overhead Press', 'Upper Push', { defaultSets: 3, defaultReps: '6–8' }),
  lift('Seated Dumbbell Shoulder Press', 'Upper Push', { defaultSets: 3, defaultReps: '6–8' }),
  lift('Arnold Press', 'Upper Push'),
  lift('Landmine Shoulder Press', 'Upper Push'),
  lift('Machine Chest Press', 'Upper Push'),
  lift('Smith Machine Incline Press', 'Upper Push'),
  lift('Dumbbell Chest Fly', 'Upper Push'),
  lift('Cable Chest Fly', 'Upper Push'),
  lift('Pec Deck Fly', 'Upper Push'),
  lift('Dumbbell Lateral Raise', 'Upper Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Cable Lateral Raise', 'Upper Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Dumbbell Front Raise', 'Upper Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Rope Triceps Pushdown', 'Upper Push', { defaultSets: 3, defaultReps: '10–12' }),
  lift('Overhead Cable Triceps Extension', 'Upper Push', { defaultSets: 3, defaultReps: '10–12' }),
  lift('Dumbbell Skull Crushers', 'Upper Push', { defaultSets: 3, defaultReps: '10–12' }),
  lift('Assisted Triceps Dips', 'Upper Push'),
  lift('Weighted Push-Ups', 'Upper Push', { defaultSets: 2, defaultReps: '8–15' }),

  // Lower Push
  lift('Barbell Back Squat', 'Lower Push', { trackedLift: 'squat', defaultSets: 3, defaultReps: '5' }),
  lift('Barbell Front Squat', 'Lower Push', { defaultSets: 2, defaultReps: '5' }),
  lift('High-Bar Back Squat', 'Lower Push', { trackedLift: 'squat', defaultSets: 3, defaultReps: '5' }),
  lift('Paused Back Squat', 'Lower Push', { trackedLift: 'squat', defaultSets: 3, defaultReps: '5' }),
  lift('Box Squat', 'Lower Push', { trackedLift: 'squat', defaultSets: 3, defaultReps: '5' }),
  lift('Goblet Squat', 'Lower Push'),
  lift('Bulgarian Split Squat', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Dumbbell Walking Lunges', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Reverse Lunges', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Forward Lunges', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Barbell Step-Ups', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Dumbbell Step-Ups', 'Lower Push', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Barbell Hip Thrust', 'Lower Push'),
  lift('Dumbbell Glute Bridge', 'Lower Push'),
  lift('Leg Press', 'Lower Push', { defaultSets: 2, defaultReps: '10' }),
  lift('Hack Squat Machine', 'Lower Push'),
  lift('Smith Machine Squat', 'Lower Push'),
  lift('Belt Squat', 'Lower Push'),
  lift('Leg Extension', 'Lower Push'),
  lift('Heel-Elevated Goblet Squat', 'Lower Push'),
  lift('Cable Glute Kickback', 'Lower Push'),
  lift('Standing Calf Raise', 'Lower Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Seated Calf Raise', 'Lower Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Single-Leg Calf Raise', 'Lower Push', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Weighted Sled Push', 'Lower Push', { defaultSets: 4, defaultReps: '20–40 yd' }),

  // Upper Pull
  lift('Weighted Pull-Ups', 'Upper Pull', { defaultSets: 4, defaultReps: '5–8' }),
  lift('Assisted Pull-Ups', 'Upper Pull', { defaultSets: 4, defaultReps: '5–8' }),
  lift('Chin-Ups', 'Upper Pull', { defaultSets: 4, defaultReps: '5–8' }),
  lift('Barbell Bent-Over Row', 'Upper Pull', { defaultSets: 4, defaultReps: '8' }),
  lift('Pendlay Row', 'Upper Pull', { defaultSets: 4, defaultReps: '6–8' }),
  lift('Dumbbell Single-Arm Row', 'Upper Pull', { defaultSets: 3, defaultReps: '8 / arm' }),
  lift('Chest-Supported Dumbbell Row', 'Upper Pull', { defaultSets: 4, defaultReps: '8' }),
  lift('T-Bar Row', 'Upper Pull', { defaultSets: 4, defaultReps: '8' }),
  lift('Seated Cable Row', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Wide-Grip Lat Pulldown', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Neutral-Grip Lat Pulldown', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Single-Arm Cable Pulldown', 'Upper Pull'),
  lift('Straight-Arm Cable Pulldown', 'Upper Pull'),
  lift('Inverted Row', 'Upper Pull'),
  lift('Machine High Row', 'Upper Pull'),
  lift('Cable Face Pull', 'Upper Pull', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Reverse Pec Deck Fly', 'Upper Pull', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Bent-Over Rear Delt Raise', 'Upper Pull', { defaultSets: 3, defaultReps: '12–15' }),
  lift('Barbell Shrugs', 'Upper Pull'),
  lift('Dumbbell Shrugs', 'Upper Pull'),
  lift('Barbell Biceps Curl', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Alternating Dumbbell Curl', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Hammer Curl', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Preacher Curl', 'Upper Pull', { defaultSets: 3, defaultReps: '10' }),
  lift("Farmer's Carry", 'Upper Pull', { defaultSets: 3, defaultReps: '30–40 sec' }),

  // Lower Pull
  lift('Conventional Barbell Deadlift', 'Lower Pull', {
    trackedLift: 'deadlift',
    defaultSets: 2,
    defaultReps: '5',
  }),
  lift('Sumo Deadlift', 'Lower Pull', { trackedLift: 'deadlift', defaultSets: 2, defaultReps: '5' }),
  lift('Romanian Deadlift', 'Lower Pull', { defaultSets: 2, defaultReps: '8' }),
  lift('Stiff-Leg Deadlift', 'Lower Pull', { defaultSets: 2, defaultReps: '8' }),
  lift('Trap Bar Deadlift', 'Lower Pull', { trackedLift: 'deadlift', defaultSets: 3, defaultReps: '5' }),
  lift('Deficit Deadlift', 'Lower Pull', { trackedLift: 'deadlift', defaultSets: 2, defaultReps: '5' }),
  lift('Rack Pull', 'Lower Pull', { trackedLift: 'deadlift', defaultSets: 3, defaultReps: '5' }),
  lift('Paused Deadlift', 'Lower Pull', { trackedLift: 'deadlift', defaultSets: 2, defaultReps: '5' }),
  lift('Snatch-Grip Deadlift', 'Lower Pull', { defaultSets: 2, defaultReps: '5' }),
  lift('Barbell Power Clean', 'Lower Pull', { trackedLift: 'clean', defaultSets: 5, defaultReps: '2' }),
  lift('Hang Power Clean', 'Lower Pull', { trackedLift: 'clean', defaultSets: 4, defaultReps: '2' }),
  lift('Clean Pull', 'Lower Pull', { trackedLift: 'clean', defaultSets: 4, defaultReps: '3' }),
  lift('Clean High Pull', 'Lower Pull', { trackedLift: 'clean', defaultSets: 4, defaultReps: '3' }),
  lift('Hang Muscle Clean', 'Lower Pull', { trackedLift: 'clean', defaultSets: 3, defaultReps: '3' }),
  lift('Barbell Good Morning', 'Lower Pull'),
  lift('Dumbbell Romanian Deadlift', 'Lower Pull', { defaultSets: 2, defaultReps: '8' }),
  lift('Single-Leg Romanian Deadlift', 'Lower Pull', { defaultSets: 3, defaultReps: '8 / leg' }),
  lift('Nordic Hamstring Curl', 'Lower Pull', { defaultSets: 3, defaultReps: '6–8' }),
  lift('Seated Hamstring Curl', 'Lower Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Lying Hamstring Curl', 'Lower Pull', { defaultSets: 3, defaultReps: '10' }),
  lift('Glute-Ham Raise', 'Lower Pull'),
  lift('Weighted Back Extension', 'Lower Pull', { defaultSets: 2, defaultReps: '12' }),
  lift('Cable Pull-Through', 'Lower Pull'),
  lift('Kettlebell Swing', 'Lower Pull', { defaultSets: 4, defaultReps: '10–15' }),
  lift('Reverse Hyperextension', 'Lower Pull'),
];

export function catalogLiftToExercise(lift: CatalogLift): import('../types/plan').Exercise {
  return {
    id: lift.id,
    name: lift.name,
    sets: lift.defaultSets,
    reps: lift.defaultReps,
    cue: 'Added from lift catalog',
    trackedLift: lift.trackedLift,
    fromCatalog: true,
  };
}

export function templateCategoryHint(templateName: string): LiftCategory | null {
  const lower = templateName.toLowerCase();
  if (lower.includes('upper') && lower.includes('push')) return 'Upper Push';
  if (lower.includes('lower') && lower.includes('push')) return 'Lower Push';
  if (lower.includes('upper') && lower.includes('pull')) return 'Upper Pull';
  if (lower.includes('lower') && lower.includes('pull')) return 'Lower Pull';
  return null;
}
