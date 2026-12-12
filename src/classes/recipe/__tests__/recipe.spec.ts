import { REFERENCE_GRAPH_TYPE } from '../../../enums/brews/referenceGraphType';
import { PREPARATION_STYLE_TYPE } from '../../../enums/preparations/preparationStyleTypes';
import { IRecipe } from '../../../interfaces/recipe/iRecipe';
import { Recipe } from '../recipe';

describe('Recipe', () => {
  it('should create with empty defaults', () => {
    // Arrange & Act
    const recipe = new Recipe();

    // Assert
    expect(recipe.name).toBe('');
    expect(recipe.bean).toBe('');
    expect(recipe.method_of_preparation_tools).toEqual([]);
    expect(recipe.reference_flow_profile.type).toBe(REFERENCE_GRAPH_TYPE.NONE);
    expect(recipe.finished).toBe(false);
    expect(recipe.favourite).toBe(false);
  });

  it('should initialize from a stored object', () => {
    // Arrange
    const recipe = new Recipe();

    // Act
    recipe.initializeByObject({
      name: 'Hoffmann V60',
      method_of_preparation: 'prep-1',
      grind_weight: 15,
      brew_quantity: 250,
      config: { uuid: 'r-1', unix_timestamp: 1 },
    } as IRecipe);

    // Assert
    expect(recipe.name).toBe('Hoffmann V60');
    expect(recipe.grind_weight).toBe(15);
    expect(recipe.config.uuid).toBe('r-1');
  });

  it('should repair missing tools and reference graph on legacy objects', () => {
    // Arrange
    const recipe = new Recipe();

    // Act
    recipe.initializeByObject({
      name: 'Old',
      method_of_preparation_tools: undefined,
      reference_flow_profile: undefined,
    } as unknown as IRecipe);

    // Assert
    expect(recipe.method_of_preparation_tools).toEqual([]);
    expect(recipe.reference_flow_profile.type).toBe(REFERENCE_GRAPH_TYPE.NONE);
  });

  it('should be generic when no bean is set', () => {
    // Arrange
    const recipe = new Recipe();

    // Act & Assert
    expect(recipe.isGeneric()).toBe(true);
    recipe.bean = 'bean-1';
    expect(recipe.isGeneric()).toBe(false);
  });

  describe('getBrewRatio', () => {
    it('should use brew_quantity for non-espresso preparations', () => {
      // Arrange
      const recipe = new Recipe();
      recipe.grind_weight = 15;
      recipe.brew_quantity = 250;
      spyOn(recipe, 'getPreparation').and.returnValue({
        style_type: PREPARATION_STYLE_TYPE.POUR_OVER,
      } as any);

      // Act & Assert
      expect(recipe.getBrewRatio()).toBe('1 / 16.67');
    });

    it('should use brew_beverage_quantity for espresso', () => {
      // Arrange
      const recipe = new Recipe();
      recipe.grind_weight = 18;
      recipe.brew_quantity = 0;
      recipe.brew_beverage_quantity = 36;
      spyOn(recipe, 'getPreparation').and.returnValue({
        style_type: PREPARATION_STYLE_TYPE.ESPRESSO,
      } as any);

      // Act & Assert
      expect(recipe.getBrewRatio()).toBe('1 / 2.00');
    });

    it('should return a placeholder when values are missing', () => {
      // Arrange
      const recipe = new Recipe();
      spyOn(recipe, 'getPreparation').and.returnValue(undefined);

      // Act & Assert
      expect(recipe.getBrewRatio()).toBe('1 / ?');
    });
  });

  it('should return undefined for linked entities when no uuid is set', () => {
    // Arrange
    const recipe = new Recipe();

    // Act & Assert
    expect(recipe.getPreparation()).toBeUndefined();
    expect(recipe.getBean()).toBeUndefined();
    expect(recipe.getMill()).toBeUndefined();
    expect(recipe.getWater()).toBeUndefined();
  });
});
