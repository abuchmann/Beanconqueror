import { REFERENCE_GRAPH_TYPE } from '../../enums/brews/referenceGraphType';
import { IBrew } from '../../interfaces/brew/iBrew';
import { IRecipe } from '../../interfaces/recipe/iRecipe';
import { Recipe } from './recipe';

type RecipeBrewField = keyof IRecipe & keyof IBrew;

/**
 * Fields shared between a recipe and a brew, grouped so that values which
 * belong together (a time and its milliseconds, a quantity and its unit)
 * are always copied together.
 *
 * `values` decide whether the group is set on the recipe;
 * `companions` are copied along but never count as "set" on their own.
 */
export interface RecipeBrewFieldGroup {
  values: Array<RecipeBrewField>;
  companions?: Array<RecipeBrewField>;
}

export const RECIPE_BREW_FIELD_GROUPS: ReadonlyArray<RecipeBrewFieldGroup> = [
  { values: ['method_of_preparation'] },
  { values: ['bean'] },
  { values: ['mill'] },
  { values: ['water'] },
  { values: ['method_of_preparation_tools'] },
  { values: ['grind_size'] },
  { values: ['grind_weight'] },
  { values: ['mill_speed'] },
  { values: ['mill_timer', 'mill_timer_milliseconds'] },
  { values: ['pressure_profile'] },
  { values: ['brew_temperature'] },
  {
    values: ['brew_temperature_time', 'brew_temperature_time_milliseconds'],
  },
  { values: ['brew_time', 'brew_time_milliseconds'] },
  { values: ['brew_quantity'], companions: ['brew_quantity_type'] },
  {
    values: ['brew_beverage_quantity'],
    companions: ['brew_beverage_quantity_type'],
  },
  { values: ['bean_weight_in'] },
  { values: ['coffee_type'] },
  { values: ['coffee_concentration'] },
  {
    values: ['coffee_first_drip_time', 'coffee_first_drip_time_milliseconds'],
  },
  {
    values: ['coffee_blooming_time', 'coffee_blooming_time_milliseconds'],
  },
  { values: ['vessel_name', 'vessel_weight'] },
  { values: ['reference_flow_profile'] },
];

export const RECIPE_BREW_FIELDS: ReadonlyArray<RecipeBrewField> =
  RECIPE_BREW_FIELD_GROUPS.flatMap((g) => [
    ...g.values,
    ...(g.companions ?? []),
  ]);

export function isRecipeValueSet(value: unknown): boolean {
  if (value === undefined || value === null || value === '' || value === 0) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === 'object' && 'type' in (value as object)) {
    // Reference graph
    return (value as { type: string }).type !== REFERENCE_GRAPH_TYPE.NONE;
  }
  return true;
}

function cloneValue<T>(value: T): T {
  if (value === undefined || value === null || typeof value !== 'object') {
    return value;
  }
  return JSON.parse(JSON.stringify(value));
}

export interface ApplyRecipeOptions {
  /** Copy the recipe's bean onto the brew. Default true. */
  includeBean?: boolean;
  /** Copy the recipe's preparation onto the brew. Default true. */
  includePreparation?: boolean;
}

/**
 * Copies every parameter that is set on the recipe onto the brew.
 * Parameters left empty on the recipe keep the brew's current value.
 * Returns the list of fields that were written.
 */
export function applyRecipeToBrew(
  recipe: IRecipe,
  brew: IBrew,
  options: ApplyRecipeOptions = {},
): Array<RecipeBrewField> {
  const includeBean = options.includeBean !== false;
  const includePreparation = options.includePreparation !== false;
  const written: Array<RecipeBrewField> = [];

  for (const group of RECIPE_BREW_FIELD_GROUPS) {
    if (!includeBean && group.values.includes('bean')) {
      continue;
    }
    if (!includePreparation && group.values.includes('method_of_preparation')) {
      continue;
    }
    const isSet = group.values.some((f) => isRecipeValueSet(recipe[f]));
    if (!isSet) {
      continue;
    }
    for (const field of [...group.values, ...(group.companions ?? [])]) {
      (brew as any)[field] = cloneValue(recipe[field]);
      written.push(field);
    }
  }
  return written;
}

/**
 * Creates a new, unsaved recipe pre-filled from a brew.
 * The caller is expected to set a name before storing it.
 */
export function createRecipeFromBrew(brew: IBrew): Recipe {
  const recipe = new Recipe();
  for (const field of RECIPE_BREW_FIELDS) {
    const value = brew[field];
    if (value !== undefined && value !== null) {
      (recipe as any)[field] = cloneValue(value);
    }
  }
  return recipe;
}
