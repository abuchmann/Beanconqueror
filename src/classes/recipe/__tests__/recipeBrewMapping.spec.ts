import { REFERENCE_GRAPH_TYPE } from '../../../enums/brews/referenceGraphType';
import { Brew } from '../../brew/brew';
import { Recipe } from '../recipe';
import {
  applyRecipeToBrew,
  createRecipeFromBrew,
  isRecipeValueSet,
  RECIPE_BREW_FIELDS,
} from '../recipeBrewMapping';

describe('recipeBrewMapping', () => {
  function createRecipe(): Recipe {
    const recipe = new Recipe();
    recipe.name = 'Espresso base';
    recipe.method_of_preparation = 'prep-espresso';
    recipe.mill = 'mill-1';
    recipe.grind_size = '12';
    recipe.grind_weight = 18;
    recipe.brew_temperature = 93;
    recipe.brew_time = 28;
    recipe.brew_time_milliseconds = 500;
    recipe.brew_beverage_quantity = 36;
    recipe.brew_beverage_quantity_type = 'ML' as any;
    recipe.method_of_preparation_tools = ['tool-1'];
    return recipe;
  }

  describe('RECIPE_BREW_FIELDS', () => {
    it('should only contain properties that exist on both Brew and Recipe', () => {
      // Arrange
      const brew = new Brew();
      const recipe = new Recipe();

      // Act & Assert
      for (const field of RECIPE_BREW_FIELDS) {
        expect(field in brew)
          .withContext(`Brew.${field}`)
          .toBe(true);
        expect(field in recipe)
          .withContext(`Recipe.${field}`)
          .toBe(true);
      }
    });
  });

  describe('isRecipeValueSet', () => {
    it('should treat empty-ish values as not set', () => {
      expect(isRecipeValueSet(undefined)).toBe(false);
      expect(isRecipeValueSet(null)).toBe(false);
      expect(isRecipeValueSet('')).toBe(false);
      expect(isRecipeValueSet(0)).toBe(false);
      expect(isRecipeValueSet([])).toBe(false);
      expect(
        isRecipeValueSet({ type: REFERENCE_GRAPH_TYPE.NONE, uuid: '' }),
      ).toBe(false);
    });

    it('should treat real values as set', () => {
      expect(isRecipeValueSet('12')).toBe(true);
      expect(isRecipeValueSet(18)).toBe(true);
      expect(isRecipeValueSet(['tool-1'])).toBe(true);
      expect(
        isRecipeValueSet({ type: REFERENCE_GRAPH_TYPE.GRAPH, uuid: 'g' }),
      ).toBe(true);
    });
  });

  describe('applyRecipeToBrew', () => {
    it('should copy every set parameter onto the brew', () => {
      // Arrange
      const recipe = createRecipe();
      const brew = new Brew();

      // Act
      applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.method_of_preparation).toBe('prep-espresso');
      expect(brew.mill).toBe('mill-1');
      expect(brew.grind_size).toBe('12');
      expect(brew.grind_weight).toBe(18);
      expect(brew.brew_temperature).toBe(93);
      expect(brew.brew_time).toBe(28);
      expect(brew.brew_time_milliseconds).toBe(500);
      expect(brew.brew_beverage_quantity).toBe(36);
      expect(brew.brew_beverage_quantity_type).toBe('ML' as any);
      expect(brew.method_of_preparation_tools).toEqual(['tool-1']);
    });

    it('should keep the brew value when the recipe leaves a parameter empty', () => {
      // Arrange
      const recipe = createRecipe();
      const brew = new Brew();
      brew.water = 'water-1';
      brew.brew_quantity = 40;
      brew.brew_quantity_type = 'GR' as any;

      // Act
      const written = applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.water).toBe('water-1');
      expect(brew.brew_quantity).toBe(40);
      expect(written).not.toContain('water');
      expect(written).not.toContain('brew_quantity_type');
    });

    it('should copy time and milliseconds together', () => {
      // Arrange
      const recipe = createRecipe();
      recipe.brew_time = 30;
      recipe.brew_time_milliseconds = 0;
      const brew = new Brew();
      brew.brew_time_milliseconds = 900;

      // Act
      applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.brew_time).toBe(30);
      expect(brew.brew_time_milliseconds).toBe(0);
    });

    it('should copy the bean only when includeBean is not false', () => {
      // Arrange
      const recipe = createRecipe();
      recipe.bean = 'bean-recipe';
      const brew = new Brew();
      brew.bean = 'bean-preset';

      // Act
      applyRecipeToBrew(recipe, brew, { includeBean: false });

      // Assert
      expect(brew.bean).toBe('bean-preset');

      // Act
      applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.bean).toBe('bean-recipe');
    });

    it('should not touch the brew bean for a generic recipe', () => {
      // Arrange
      const recipe = createRecipe();
      const brew = new Brew();
      brew.bean = 'bean-current';

      // Act
      applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.bean).toBe('bean-current');
    });

    it('should skip the preparation when includePreparation is false', () => {
      // Arrange
      const recipe = createRecipe();
      const brew = new Brew();
      brew.method_of_preparation = 'prep-other';

      // Act
      applyRecipeToBrew(recipe, brew, { includePreparation: false });

      // Assert
      expect(brew.method_of_preparation).toBe('prep-other');
    });

    it('should not share array or object references with the recipe', () => {
      // Arrange
      const recipe = createRecipe();
      recipe.reference_flow_profile = {
        type: REFERENCE_GRAPH_TYPE.GRAPH,
        uuid: 'graph-1',
      };
      const brew = new Brew();

      // Act
      applyRecipeToBrew(recipe, brew);
      brew.method_of_preparation_tools.push('tool-2');
      brew.reference_flow_profile.uuid = 'changed';

      // Assert
      expect(recipe.method_of_preparation_tools).toEqual(['tool-1']);
      expect(recipe.reference_flow_profile.uuid).toBe('graph-1');
    });

    it('should not copy brew-only fields', () => {
      // Arrange
      const recipe = createRecipe();
      const brew = new Brew();
      brew.rating = 4;
      brew.note = 'keep';
      brew.config.uuid = 'brew-1';

      // Act
      applyRecipeToBrew(recipe, brew);

      // Assert
      expect(brew.rating).toBe(4);
      expect(brew.note).toBe('keep');
      expect(brew.config.uuid).toBe('brew-1');
    });
  });

  describe('createRecipeFromBrew', () => {
    it('should prefill parameters from the brew', () => {
      // Arrange
      const brew = new Brew();
      brew.method_of_preparation = 'prep-v60';
      brew.bean = 'bean-1';
      brew.grind_weight = 15;
      brew.brew_quantity = 250;
      brew.brew_temperature = 94;
      brew.method_of_preparation_tools = ['tool-1'];
      brew.rating = 5;
      brew.note = 'Great cup';

      // Act
      const recipe = createRecipeFromBrew(brew);

      // Assert
      expect(recipe instanceof Recipe).toBe(true);
      expect(recipe.method_of_preparation).toBe('prep-v60');
      expect(recipe.bean).toBe('bean-1');
      expect(recipe.grind_weight).toBe(15);
      expect(recipe.brew_quantity).toBe(250);
      expect(recipe.brew_temperature).toBe(94);
      expect(recipe.method_of_preparation_tools).toEqual(['tool-1']);
      expect(recipe.name).toBe('');
      expect(recipe.note).toBe('');
      expect(recipe.config.uuid).toBe('');
    });

    it('should not share array references with the brew', () => {
      // Arrange
      const brew = new Brew();
      brew.method_of_preparation_tools = ['tool-1'];

      // Act
      const recipe = createRecipeFromBrew(brew);
      recipe.method_of_preparation_tools.push('tool-2');

      // Assert
      expect(brew.method_of_preparation_tools).toEqual(['tool-1']);
    });
  });
});
